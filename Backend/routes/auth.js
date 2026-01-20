import express from "express";
import rateLimit from "express-rate-limit";
import Joi from "joi";
import { handleUserSignup, handleUserLogin, handleRefreshToken, handleLogout } from "../controllers/user.js";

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

// Base signup schema for common fields
const baseSignupFields = {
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
  role: Joi.string().valid("Parent", "Caregiver").required()
};

// Parent-specific signup schema (includes children and pickup authorizations)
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

const parentSignupSchema = Joi.object({
  ...baseSignupFields,
  role: Joi.string().valid("Parent").required(),
  children: Joi.array().items(childSchema).min(1).required()
});

// Caregiver-specific signup schema (includes professional details and certifications)
const caregiverSignupSchema = Joi.object({
  ...baseSignupFields,
  role: Joi.string().valid("Caregiver").required(),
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

// Dynamic validation based on role
function validateSignup(req, res, next) {
  const { role } = req.body;
  let schema;
  
  if (role === "Parent") {
    schema = parentSignupSchema;
  } else if (role === "Caregiver") {
    schema = caregiverSignupSchema;
  } else {
    return res.status(400).json({ error: "Invalid role. Must be 'Parent' or 'Caregiver'" });
  }
  
  const { error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.details[0].message });
  next();
}

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
  deviceId: Joi.string().optional(),
  role: Joi.string().valid("Parent", "Caregiver").required()
});

const refreshSchema = Joi.object({
  refreshToken: Joi.string().required(),
  deviceId: Joi.string().optional()
});

const logoutSchema = Joi.object({
  refreshToken: Joi.string().required()
});

// routes
router.post("/signup", authLimiter, validateSignup, handleUserSignup);
router.post("/login", authLimiter, validate(loginSchema), handleUserLogin);
router.post("/refresh", authLimiter, validate(refreshSchema), handleRefreshToken);
router.post("/logout", authLimiter, validate(logoutSchema), handleLogout);

export default router;