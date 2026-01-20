import dotenv from "dotenv";
dotenv.config(); // ensure env is loaded when this module is evaluated

import jwt from "jsonwebtoken";
import crypto from "crypto";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";
import RefreshToken from "../models/refreshToken.js";

const ACCESS_EXPIRES_IN = process.env.ACCESS_EXPIRES_IN || "15m";
const REFRESH_EXPIRES_DAYS = parseInt(process.env.REFRESH_EXPIRES_DAYS || "30", 10);
const JWT_ALGORITHM = process.env.JWT_ALGORITHM || "HS256";

let PRIVATE_KEY = null;
let PUBLIC_KEY = null;
const HS_SECRET = process.env.JWT_SECRET || null;

if (JWT_ALGORITHM.toUpperCase().startsWith("RS")) {
  if (process.env.JWT_PRIVATE_KEY) {
    PRIVATE_KEY = process.env.JWT_PRIVATE_KEY.replace(/\\n/g, "\n");
  } else if (process.env.JWT_PRIVATE_KEY_PATH && fs.existsSync(process.env.JWT_PRIVATE_KEY_PATH)) {
    PRIVATE_KEY = fs.readFileSync(process.env.JWT_PRIVATE_KEY_PATH, "utf8");
  }

  if (process.env.JWT_PUBLIC_KEY) {
    PUBLIC_KEY = process.env.JWT_PUBLIC_KEY.replace(/\\n/g, "\n");
  } else if (process.env.JWT_PUBLIC_KEY_PATH && fs.existsSync(process.env.JWT_PUBLIC_KEY_PATH)) {
    PUBLIC_KEY = fs.readFileSync(process.env.JWT_PUBLIC_KEY_PATH, "utf8");
  }

  if (!PRIVATE_KEY || !PUBLIC_KEY) {
    throw new Error("RS* selected but RSA keys missing. Provide JWT_PRIVATE_KEY / JWT_PUBLIC_KEY or paths.");
  }
} else {
  if (!HS_SECRET) {
    throw new Error("HS* algorithm selected but JWT_SECRET is not set.");
  }
}

function signingKey() {
  return JWT_ALGORITHM.toUpperCase().startsWith("RS") ? PRIVATE_KEY : HS_SECRET;
}
function verificationKey() {
  return JWT_ALGORITHM.toUpperCase().startsWith("RS") ? PUBLIC_KEY : HS_SECRET;
}

export function signAccessToken(user) {
  const payload = { sub: String(user.id), email: user.email, role: user.role };
  const options = { expiresIn: ACCESS_EXPIRES_IN, algorithm: JWT_ALGORITHM };
  return jwt.sign(payload, signingKey(), options);
}

export function verifyAccessToken(token) {
  if (!token) return null;
  try {
    const raw = token.replace(/^Bearer\s+/i, "");
    // limit allowed algorithms
    return jwt.verify(raw, verificationKey(), { algorithms: [JWT_ALGORITHM] });
  } catch (err) {
    // return null on invalid/expired tokens
    return null;
  }
}

// Refresh token lifecycle
export async function createRefreshToken(userId, deviceId = uuidv4(), meta = {}) {
  const raw = uuidv4() + "." + crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");
  const now = Date.now();
  const expiresAt = new Date(now + REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000);

  await RefreshToken.create({
    userId,
    deviceId,
    tokenHash,
    deviceName: meta.deviceName,
    userAgent: meta.userAgent,
    ip: meta.ip,
    expiresAt
  });

  return { raw, deviceId, expiresAt, deviceName: meta.deviceName };
}

export async function findRefreshToken(raw) {
  if (!raw) return null;
  const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");
  const doc = await RefreshToken.findOne({ where: { tokenHash } });
  if (!doc) return null;
  if (doc.expiresAt < new Date()) return null;
  return doc;
}

export async function revokeRefreshToken(raw) {
  if (!raw) return;
  const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");
  await RefreshToken.destroy({ where: { tokenHash } });
}

export async function rotateRefreshToken(oldRaw, deviceId = uuidv4()) {
  const existing = await findRefreshToken(oldRaw);
  if (!existing) return null;
  const userId = existing.userId;
  // delete old token atomically
  await RefreshToken.destroy({ where: { id: existing.id } });
  const created = await createRefreshToken(userId, deviceId);
  return { userId, ...created };
}