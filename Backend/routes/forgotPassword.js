import express from "express";
import rateLimit from "express-rate-limit";
import Joi from "joi";
import { requestOtp, verifyOtp, resetPassword } from "../controllers/forgotPassword.js";

const router = express.Router();

// Rate limiter for forgot password routes
const forgotPasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 15,
    message: { error: "Too many requests, please try again later." }
});

// Validation helper
function validate(schema) {
    return (req, res, next) => {
        const { error } = schema.validate(req.body);
        if (error) return res.status(400).json({ error: error.details[0].message });
        next();
    };
}

// Schemas
const requestOtpSchema = Joi.object({
    email: Joi.string().email().required(),
    role: Joi.string().valid("Parent", "Caregiver").required()
});

const verifyOtpSchema = Joi.object({
    email: Joi.string().email().required(),
    otp: Joi.string().length(6).pattern(/^\d+$/).required()
        .messages({ "string.pattern.base": "OTP must be a 6-digit number" })
});

const resetPasswordSchema = Joi.object({
    email: Joi.string().email().required(),
    otp: Joi.string().length(6).pattern(/^\d+$/).required()
        .messages({ "string.pattern.base": "OTP must be a 6-digit number" }),
    newPassword: Joi.string().min(8).max(256).required()
        .messages({
            "string.min": "New password must be at least 8 characters long",
            "string.max": "New password must not exceed 256 characters"
        })
});

// Routes (all public — no auth required)
router.post("/forgot-password", forgotPasswordLimiter, validate(requestOtpSchema), requestOtp);
router.post("/verify-otp", forgotPasswordLimiter, validate(verifyOtpSchema), verifyOtp);
router.post("/reset-password", forgotPasswordLimiter, validate(resetPasswordSchema), resetPassword);

export default router;
