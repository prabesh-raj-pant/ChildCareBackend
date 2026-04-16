import { Op } from "sequelize";
import bcrypt from "bcrypt";
import crypto from "crypto";
import nodemailer from "nodemailer";
import logger from "../middlewares/logger.js";
import User from "../models/user.js";
import OTP from "../models/otp.js";

const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || "12", 10);
const OTP_EXPIRY_MINUTES = 3;
const MAX_OTP_PER_HOUR = 5;

// Nodemailer SMTP configuration
const transporter = nodemailer.createTransport({
    service: "gmail",
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
        user: "prabeshpant035@gmail.com",
        pass: "dede nhqa qkpy aopc"
    }
});

/**
 * Generate a 6-digit numeric OTP
 */
function generateOtp() {
    return crypto.randomInt(100000, 999999).toString();
}

/**
 * Send OTP to user's email via Nodemailer
 */
async function sendOtpEmail(email, otp, userName) {
    try {
        const info = await transporter.sendMail({
            from: `"ChildCare App" <${process.env.SMTP_USER}>`,
            to: email,
            subject: "Your Password Reset OTP",
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #e0e0e0; border-radius: 8px;">
                    <h2 style="color: #333;">Password Reset Request</h2>
                    <p>Hello <strong>${userName}</strong>,</p>
                    <p>Your OTP for password reset is:</p>
                    <div style="text-align: center; margin: 24px 0;">
                        <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #1a73e8; background: #f0f4ff; padding: 12px 24px; border-radius: 8px;">${otp}</span>
                    </div>
                    <p>This code will expire in <strong>${OTP_EXPIRY_MINUTES} minutes</strong>.</p>
                    <p style="color: #888; font-size: 13px;">If you did not request this, please ignore this email.</p>
                </div>
            `
        });
        logger.info({ msg: "OTP email sent", email, messageId: info.messageId });
        return true;
    } catch (err) {
        logger.error({ msg: "Failed to send OTP email", email, error: err?.message });
        return false;
    }
}

/**
 * Request OTP — verifies email + role, checks rate limit, generates & stores OTP
 * @route POST /auth/forgot-password
 */
export async function requestOtp(req, res) {
    try {
        const { email, role } = req.body;

        // Check if user exists with matching email and role
        const user = await User.findOne({ where: { email, role } });
        if (!user) {
            return res.status(404).json({
                error: "No account found with this email and role combination."
            });
        }

        // Rate limiting: max 5 OTP requests per email per hour
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        const otpCount = await OTP.count({
            where: {
                email,
                createdAt: { [Op.gte]: oneHourAgo }
            }
        });

        if (otpCount >= MAX_OTP_PER_HOUR) {
            return res.status(429).json({
                error: "Too many OTP requests. Maximum 5 OTPs per hour. Please try again later."
            });
        }

        // Invalidate any previous unused OTPs for this email
        await OTP.update(
            { isUsed: true },
            {
                where: {
                    email,
                    isUsed: false
                }
            }
        );

        // Generate OTP and expiry
        const otp = generateOtp();
        const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

        // Store OTP in database
        await OTP.create({
            email,
            role,
            otp,
            expiresAt
        });

        // Send OTP via EmailJS
        const userName = `${user.firstName} ${user.lastName}`;
        const emailSent = await sendOtpEmail(email, otp, userName);

        if (!emailSent) {
            return res.status(500).json({
                error: "Failed to send OTP email. Please try again later."
            });
        }

        logger.info({
            msg: "OTP generated and emailed for forgot password",
            email,
            role,
            expiresAt
        });

        return res.json({
            message: "OTP has been sent to your email. It will expire in 3 minutes.",
            expiresAt
        });
    } catch (err) {
        logger.error({
            msg: "Request OTP error",
            error: err?.message,
            stack: err?.stack,
            route: "/auth/forgot-password"
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Verify OTP — checks if the OTP is valid, unexpired, and unused
 * @route POST /auth/verify-otp
 */
export async function verifyOtp(req, res) {
    try {
        const { email, otp } = req.body;

        // Find a matching, unused, unexpired OTP
        const otpRecord = await OTP.findOne({
            where: {
                email,
                otp,
                isUsed: false,
                expiresAt: { [Op.gt]: new Date() }
            },
            order: [["createdAt", "DESC"]]
        });

        if (!otpRecord) {
            return res.status(400).json({
                error: "Invalid or expired OTP. Please request a new one."
            });
        }

        logger.info({
            msg: "OTP verified successfully",
            email
        });

        return res.json({
            message: "OTP verified successfully. You can now reset your password.",
            verified: true
        });
    } catch (err) {
        logger.error({
            msg: "Verify OTP error",
            error: err?.message,
            stack: err?.stack,
            route: "/auth/verify-otp"
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Reset Password — verifies OTP again and updates the user's password
 * @route POST /auth/reset-password
 */
export async function resetPassword(req, res) {
    try {
        const { email, otp, newPassword } = req.body;

        // Find a matching, unused, unexpired OTP
        const otpRecord = await OTP.findOne({
            where: {
                email,
                otp,
                isUsed: false,
                expiresAt: { [Op.gt]: new Date() }
            },
            order: [["createdAt", "DESC"]]
        });

        if (!otpRecord) {
            return res.status(400).json({
                error: "Invalid or expired OTP. Please request a new one."
            });
        }

        // Find the user with matching email and role
        const user = await User.findOne({
            where: { email, role: otpRecord.role }
        });

        if (!user) {
            return res.status(404).json({
                error: "User not found."
            });
        }

        // Ensure the new password is different from the current one
        const isSamePassword = await bcrypt.compare(newPassword, user.password);
        if (isSamePassword) {
            return res.status(400).json({
                error: "New password must be different from your current password."
            });
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);

        // Update user password
        await user.update({ password: hashedPassword });

        // Mark OTP as used
        await otpRecord.update({ isUsed: true });

        logger.info({
            msg: "Password reset successfully via OTP",
            email,
            role: otpRecord.role,
            userId: user.id
        });

        return res.json({
            message: "Password has been reset successfully. You can now login with your new password."
        });
    } catch (err) {
        logger.error({
            msg: "Reset password error",
            error: err?.message,
            stack: err?.stack,
            route: "/auth/reset-password"
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}
