import express from "express";
import rateLimit from "express-rate-limit";
import Joi from "joi";
import { handleAdminSignup, handleAdminLogin } from "../controllers/adminAuth.js";
import { handleRefreshToken, handleLogout, handleListDevices, handleRevokeDevice } from "../controllers/user.js";
import { restrictToLoggedinUserOnly } from "../middlewares/auth.js";

const router = express.Router();

// Stricter rate limiting for admin auth
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10, // More restrictive for admin
  message: { error: "Too many requests, please try again later" }
});

// Validation helper
function validate(schema) {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });
    next();
  };
}

// Admin signup schema
const adminSignupSchema = Joi.object({
  firstName: Joi.string().min(1).max(100).required(),
  middleName: Joi.string().allow("", null),
  lastName: Joi.string().min(1).max(100).required(),
  age: Joi.number().integer().min(18).required(),
  address: Joi.string().allow("", null),
  phoneNumber: Joi.string().min(6).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string()
    .min(8)
    .max(256)
    .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).+$'))
    .required()
    .messages({
      'string.pattern.base': 'Password must include at least one uppercase letter, one lowercase letter, one number and one special character.',
      'string.min': 'Password must be at least {#limit} characters long.'
    }),
  adminSecretKey: Joi.string().optional()
});

// Admin login schema
const adminLoginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
  deviceId: Joi.string().optional()
});

// Refresh token schema
const refreshSchema = Joi.object({
  refreshToken: Joi.string().required(),
  deviceId: Joi.string().optional()
});

// Logout schema
const logoutSchema = Joi.object({
  refreshToken: Joi.string().required()
});

/**
 * @swagger
 * tags:
 *   name: Admin Authentication
 *   description: Admin signup, login, and token management
 */

/**
 * @swagger
 * /auth/admin/signup:
 *   post:
 *     summary: Register a new admin account
 *     tags: [Admin Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminSignup'
 *     responses:
 *       201:
 *         description: Admin registered successfully
 *       400:
 *         description: Validation error
 *       403:
 *         description: Invalid admin secret key
 *       409:
 *         description: Email or phone already registered
 */
router.post("/signup", authLimiter, validate(adminSignupSchema), handleAdminSignup);

/**
 * @swagger
 * /auth/admin/login:
 *   post:
 *     summary: Login as admin
 *     tags: [Admin Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *               deviceId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Invalid credentials
 *       403:
 *         description: Account deactivated
 */
router.post("/login", authLimiter, validate(adminLoginSchema), handleAdminLogin);

/**
 * @swagger
 * /auth/admin/refresh:
 *   post:
 *     summary: Refresh access token
 *     tags: [Admin Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *               deviceId:
 *                 type: string
 *     responses:
 *       200:
 *         description: New tokens generated
 *       401:
 *         description: Invalid refresh token
 */
router.post("/refresh", validate(refreshSchema), handleRefreshToken);

/**
 * @swagger
 * /auth/admin/logout:
 *   post:
 *     summary: Logout and revoke refresh token
 *     tags: [Admin Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       204:
 *         description: Logged out successfully
 */
router.post("/logout", validate(logoutSchema), handleLogout);

/**
 * @swagger
 * /auth/admin/devices:
 *   get:
 *     summary: List all logged-in devices
 *     tags: [Admin Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of devices
 */
router.get("/devices", restrictToLoggedinUserOnly, handleListDevices);

/**
 * @swagger
 * /auth/admin/devices/{deviceId}:
 *   delete:
 *     summary: Revoke a specific device
 *     tags: [Admin Authentication]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: deviceId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Device revoked
 *       404:
 *         description: Device not found
 */
router.delete("/devices/:deviceId", restrictToLoggedinUserOnly, handleRevokeDevice);

export default router;
