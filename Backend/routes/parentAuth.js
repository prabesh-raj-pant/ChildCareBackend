import express from "express";
import rateLimit from "express-rate-limit";
import Joi from "joi";
import { handleParentSignup, handleParentLogin } from "../controllers/parentAuth.js";
import { handleRefreshToken, handleLogout } from "../controllers/user.js";

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: "Too many requests, please try again later" }
});

// validation helpers
function validate(schema) {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });
    next();
  };
}

// Child schema for parent signup
const childSchema = Joi.object({
  fullName: Joi.string().min(1).max(200).required(),
  dob: Joi.date().iso().required(),
  gender: Joi.string().valid("Male", "Female", "Other").required(),
  gradeClass: Joi.string().allow("", null),
  allergies: Joi.string().allow("", null),
  medicalConditions: Joi.string().allow("", null),
  specialCareInstructions: Joi.string().allow("", null),
  pickupAuthorizations: Joi.array().items(Joi.object({
    authorizedPersonName: Joi.string().min(1).max(200).required(),
    authorizedPersonPhone: Joi.string().min(6).max(30).required(),
    relationship: Joi.string().min(1).max(100).required(),
    idProofType: Joi.string().allow("", null),
    idProofPhotoUrl: Joi.string().uri().allow("", null),
    consentDaycarePolicies: Joi.boolean().default(false),
    emergencyMedicalConsent: Joi.boolean().default(false)
  })).optional()
});

// Parent signup schema
const parentSignupSchema = Joi.object({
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
  children: Joi.array().items(childSchema).min(1).required()
});

// Parent login schema
const parentLoginSchema = Joi.object({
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
 * @route POST /auth/parent/signup
 * @desc Register a new parent with children
 * @access Public
 */
router.post("/signup", authLimiter, validate(parentSignupSchema), handleParentSignup);

/**
 * @route POST /auth/parent/login
 * @desc Login as parent
 * @access Public
 */
router.post("/login", authLimiter, validate(parentLoginSchema), handleParentLogin);

/**
 * @route POST /auth/parent/refresh
 * @desc Refresh access token
 * @access Public
 */
router.post("/refresh", authLimiter, validate(refreshSchema), handleRefreshToken);

/**
 * @route POST /auth/parent/logout
 * @desc Logout and revoke refresh token
 * @access Public
 */
router.post("/logout", authLimiter, validate(logoutSchema), handleLogout);

export default router;
