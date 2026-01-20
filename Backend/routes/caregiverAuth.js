import express from "express";
import rateLimit from "express-rate-limit";
import Joi from "joi";
import { handleCaregiverSignup, handleCaregiverLogin } from "../controllers/caregiverAuth.js";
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

// Caregiver signup schema
const caregiverSignupSchema = Joi.object({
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
  professionalDetails: Joi.object({
    centerName: Joi.string().allow("", null),
    role: Joi.string().allow("", null),
    experience: Joi.number().integer().min(0).allow(null),
    ageGroupHandled: Joi.string().allow("", null),
    bio: Joi.string().allow("", null)
  }).optional(),
  certifications: Joi.array().items(Joi.object({
    certificateUrl: Joi.string().uri().required()
  })).optional()
});

// Caregiver login schema
const caregiverLoginSchema = Joi.object({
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
 * @route POST /auth/caregiver/signup
 * @desc Register a new caregiver with professional details
 * @access Public
 */
router.post("/signup", authLimiter, validate(caregiverSignupSchema), handleCaregiverSignup);

/**
 * @route POST /auth/caregiver/login
 * @desc Login as caregiver
 * @access Public
 */
router.post("/login", authLimiter, validate(caregiverLoginSchema), handleCaregiverLogin);

/**
 * @route POST /auth/caregiver/refresh
 * @desc Refresh access token
 * @access Public
 */
router.post("/refresh", authLimiter, validate(refreshSchema), handleRefreshToken);

/**
 * @route POST /auth/caregiver/logout
 * @desc Logout and revoke refresh token
 * @access Public
 */
router.post("/logout", authLimiter, validate(logoutSchema), handleLogout);

export default router;
