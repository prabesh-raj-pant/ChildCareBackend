import bcrypt from "bcrypt";
import { v4 as uuidv4 } from "uuid";
import logger from "../middlewares/logger.js";
import {
  signAccessToken,
  createRefreshToken
} from "../service/auth.js";
import sequelize from "../connection.js";

// Import models
import User from "../models/user.js";

const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || "12", 10);

/**
 * Admin Signup - Creates admin user (typically should be restricted or seeded)
 * In production, you might want to disable this or require a secret key
 */
export async function handleAdminSignup(req, res) {
  const {
    firstName,
    middleName,
    lastName,
    age,
    address,
    phoneNumber,
    email,
    password,
    adminSecretKey
  } = req.body ?? {};

  // Require a secret key for admin creation
  const expectedSecretKey = process.env.ADMIN_SECRET_KEY;
  if (!expectedSecretKey) {
    logger.error({ msg: "ADMIN_SECRET_KEY is not configured. Admin signup is disabled." });
    return res.status(503).json({ error: "Admin registration is not configured. Contact system administrator." });
  }
  if (adminSecretKey !== expectedSecretKey) {
    return res.status(403).json({ error: "Invalid admin secret key" });
  }

  const transaction = await sequelize.transaction();

  try {
    // Check if email already exists
    const existing = await User.findOne({ where: { email }, transaction });
    if (existing) {
      await transaction.rollback();
      return res.status(409).json({ error: "Email already registered" });
    }

    // Check if phone number already exists
    const existingPhone = await User.findOne({ where: { phoneNumber }, transaction });
    if (existingPhone) {
      await transaction.rollback();
      return res.status(409).json({ error: "Phone number already registered" });
    }

    // Hash password
    const hashed = await bcrypt.hash(password, SALT_ROUNDS);

    // Create user with Admin role
    const user = await User.create({
      firstName,
      middleName,
      lastName,
      age,
      address,
      phoneNumber,
      email,
      password: hashed,
      role: "Admin"
    }, { transaction });

    // Commit transaction
    await transaction.commit();

    logger.info({
      msg: "Admin user created",
      userId: user.id,
      email: user.email
    });

    return res.status(201).json({
      message: "Admin registered successfully",
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    await transaction.rollback();

    logger.error({
      msg: "Admin signup error",
      error: err?.message || err,
      stack: err?.stack,
      route: "/auth/admin/signup",
      body: { email, phoneNumber, firstName, lastName }
    });

    if (err.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({ error: "Duplicate field", details: err.errors?.map(e => e.message) });
    }
    if (err.name === "SequelizeValidationError") {
      return res.status(400).json({ error: "Validation failed", details: err.errors?.map(e => e.message) });
    }

    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}

/**
 * Admin Login - Returns access + refresh tokens
 */
export async function handleAdminLogin(req, res) {
  try {
    const { email, password, deviceId } = req.body;

    // Find user with Admin role
    const user = await User.findOne({ where: { email, role: "Admin" } });
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials or not an admin account" });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({ error: "Account is deactivated. Contact support." });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const accessToken = signAccessToken(user);
    const device = deviceId || uuidv4();
    const { raw: refreshToken, expiresAt } = await createRefreshToken(user.id, device);

    logger.info({
      msg: "Admin login successful",
      userId: user.id,
      email: user.email,
      deviceId: device
    });

    return res.json({
      message: "Admin logged in successfully",
      user: {
        id: user.id,
        firstName: user.firstName,
        middleName: user.middleName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        age: user.age,
        address: user.address,
        role: user.role,
        profilePhotoUrl: user.profilePhotoUrl
      },
      profile: {
        role: "Admin",
        permissions: [
          "manage_users",
          "manage_parents",
          "manage_caregivers",
          "manage_children",
          "manage_assignments",
          "manage_activity_logs",
          "manage_files",
          "view_dashboard"
        ]
      },
      accessToken,
      refreshToken,
      accessExpiresIn: process.env.ACCESS_EXPIRES_IN || "15m",
      refreshExpiresAt: expiresAt,
      deviceId: device
    });
  } catch (err) {
    logger.error({
      msg: "Admin login error",
      error: err?.message,
      stack: err?.stack,
      route: "/auth/admin/login",
      body: { email: req.body?.email }
    });
    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}
