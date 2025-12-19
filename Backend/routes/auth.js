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

const signupSchema = Joi.object({
  firstName: Joi.string().min(1).max(100).required(),
  middleName: Joi.string().allow("", null),
  lastName: Joi.string().min(1).max(100).required(),
  age: Joi.number().integer().min(0).required(),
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
  role: Joi.string().valid("Parent", "Caretaker").default("Parent")
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
  deviceId: Joi.string().optional(),
  role: Joi.string().valid("Parent", "Caretaker").required()
});

const refreshSchema = Joi.object({
  refreshToken: Joi.string().required(),
  deviceId: Joi.string().optional()
});

const logoutSchema = Joi.object({
  refreshToken: Joi.string().required()
});

// routes
router.post("/signup", authLimiter, validate(signupSchema), handleUserSignup);
router.post("/login", authLimiter, validate(loginSchema), handleUserLogin);
router.post("/refresh", authLimiter, validate(refreshSchema), handleRefreshToken);
router.post("/logout", authLimiter, validate(logoutSchema), handleLogout);

export default router;