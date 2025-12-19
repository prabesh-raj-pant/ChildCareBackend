import bcrypt from "bcrypt";
import User from "../models/user.js";
import { v4 as uuidv4 } from "uuid";
import logger from "../middlewares/logger.js";
import {
  signAccessToken,
  createRefreshToken,
  findRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken
} from "../service/auth.js";
import RefreshToken from "../models/refreshToken.js";

const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || "12", 10);

/**
 * Signup
 */
export async function handleUserSignup(req, res) {
  const {
    firstName,
    middleName,
    lastName,
    age,
    phoneNumber,
    email,
    password,
    role
  } = req.body ?? {};

  try {
    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ error: "Email already registered" });

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({
      firstName,
      middleName,
      lastName,
      age,
      phoneNumber,
      email,
      password: hashed,
      role
    });

    return res.status(201).json({ message: "User created", id: user._id });
  } catch (err) {
    // log full error for diagnostics
    logger.error({
      msg: "Signup error",
      error: err?.message || err,
      stack: err?.stack,
      route: "/auth/signup",
      body: { email, phoneNumber, firstName, lastName }
    });

    if (err.code === 11000) {
      return res.status(409).json({ error: "Duplicate field", details: err.keyValue });
    }
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: "Validation failed", details: err.errors });
    }

    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}

/**
 * Login (returns access + refresh tokens for mobile)
 */
export async function handleUserLogin(req, res) {
  try {
    const { email, password, deviceId } = req.body;
    const user = await User.findOne({ email }).select("+password");
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: "Invalid credentials" });

    const accessToken = signAccessToken(user);
    const device = deviceId || uuidv4();
    const { raw: refreshToken, expiresAt } = await createRefreshToken(user._id, device);

    return res.json({
      message: "Logged in",
      id: user._id,
      accessToken,
      refreshToken,
      accessExpiresIn: process.env.ACCESS_EXPIRES_IN || "15m",
      refreshExpiresAt: expiresAt,
      deviceId: device
    });
  } catch (err) {
    logger.error({ msg: "Login error", error: err?.message, stack: err?.stack, route: "/auth/login", body: req.body });
    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}

/**
 * Refresh: validate and rotate refresh token, return new pair
 */
export async function handleRefreshToken(req, res) {
  try {
    const { refreshToken, deviceId } = req.body ?? {};
    const existing = await findRefreshToken(refreshToken);
    if (!existing) return res.status(401).json({ error: "Invalid or expired refresh token" });

    const rotated = await rotateRefreshToken(refreshToken, deviceId || existing.deviceId);
    if (!rotated) return res.status(401).json({ error: "Invalid refresh token" });

    const user = await User.findById(rotated.userId);
    if (!user) return res.status(401).json({ error: "User not found" });

    const accessToken = signAccessToken(user);
    return res.json({
      accessToken,
      refreshToken: rotated.raw,
      accessExpiresIn: process.env.ACCESS_EXPIRES_IN || "15m",
      refreshExpiresAt: rotated.expiresAt,
      deviceId: rotated.deviceId
    });
  } catch (err) {
    logger.error({ msg: "Refresh error", error: err?.message, stack: err?.stack, route: "/auth/refresh", body: { deviceId: req.body?.deviceId } });
    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}

/**
 * Logout: revoke refresh token (mobile should clear stored tokens)
 */
export async function handleLogout(req, res) {
  try {
    const { refreshToken } = req.body ?? {};
    await revokeRefreshToken(refreshToken);
    return res.status(204).send();
  } catch (err) {
    logger.error({ msg: "Logout error", error: err?.message, stack: err?.stack, route: "/auth/logout" });
    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}

// list devices for authenticated user
export async function handleListDevices(req, res) {
  const userId = req.user.id;
  const tokens = await RefreshToken.find({ user: userId }).select("deviceId deviceName userAgent ip createdAt expiresAt -_id");
  return res.json({ devices: tokens });
}

// revoke single device by deviceId
export async function handleRevokeDevice(req, res) {
  const userId = req.user.id;
  const { deviceId } = req.params;
  const doc = await RefreshToken.findOneAndDelete({ user: userId, deviceId });
  if (!doc) return res.status(404).json({ error: "Device not found" });
  return res.status(204).send();
}