import crypto from "crypto";
import { v4 as uuidv4 } from "uuid";
import logger from "../middlewares/logger.js";
import {
  signAccessToken,
  createRefreshToken
} from "../service/auth.js";
import { generateFileApiUrl, transformProfileWithImageUrls } from "./file.js";

// Import models
import User from "../models/user.js";
import BiometricToken from "../models/biometricToken.js";
import ParentProfile from "../models/parentProfile.js";
import CaregiverProfile from "../models/caregiverProfile.js";
import Child from "../models/child.js";
import PickupAuthorization from "../models/pickupAuthorization.js";
import CaregiverProfessionalDetails from "../models/caregiverProfessionalDetails.js";
import CaregiverCertification from "../models/caregiverCertification.js";

// Biometric token expiry (in days)
const BIOMETRIC_TOKEN_EXPIRY_DAYS = parseInt(process.env.BIOMETRIC_TOKEN_EXPIRY_DAYS || "90", 10);

/**
 * Generate a secure biometric token
 */
function generateBiometricToken() {
    return crypto.randomBytes(64).toString("hex");
}

/**
 * Hash a biometric token for storage
 */
function hashToken(token) {
    return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * Enable biometric login for a user
 * Called after successful password login
 */
export async function enableBiometricLogin(req, res) {
    try {
        const { deviceId, deviceName, deviceType, biometricType } = req.body;
        const userId = req.user.id;

        if (!deviceId) {
            return res.status(400).json({ error: "deviceId is required" });
        }

        // Check if biometric already exists for this device
        const existing = await BiometricToken.findOne({
            where: { userId, deviceId }
        });

        // Generate new biometric token
        const rawToken = generateBiometricToken();
        const tokenHash = hashToken(rawToken);
        const expiresAt = new Date(Date.now() + BIOMETRIC_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

        if (existing) {
            // Update existing biometric registration
            await existing.update({
                tokenHash,
                deviceName,
                deviceType: deviceType || "other",
                biometricType: biometricType || "fingerprint",
                isActive: true,
                expiresAt
            });
        } else {
            // Create new biometric registration
            await BiometricToken.create({
                userId,
                deviceId,
                tokenHash,
                deviceName,
                deviceType: deviceType || "other",
                biometricType: biometricType || "fingerprint",
                isActive: true,
                expiresAt
            });
        }

        return res.status(200).json({
            message: "Biometric login enabled successfully",
            biometricToken: rawToken, // Send this to device to store securely
            expiresAt,
            deviceId
        });
    } catch (err) {
        logger.error({
            msg: "Enable biometric error",
            error: err?.message,
            stack: err?.stack
        });
        return res.status(500).json({ error: "Server error" });
    }
}

/**
 * Disable biometric login for a device
 */
export async function disableBiometricLogin(req, res) {
    try {
        const { deviceId } = req.body;
        const userId = req.user.id;

        if (!deviceId) {
            return res.status(400).json({ error: "deviceId is required" });
        }

        const biometric = await BiometricToken.findOne({
            where: { userId, deviceId }
        });

        if (!biometric) {
            return res.status(404).json({ error: "Biometric registration not found" });
        }

        await biometric.destroy();

        return res.status(200).json({
            message: "Biometric login disabled successfully"
        });
    } catch (err) {
        logger.error({
            msg: "Disable biometric error",
            error: err?.message,
            stack: err?.stack
        });
        return res.status(500).json({ error: "Server error" });
    }
}

/**
 * Biometric login for Parent
 */
export async function biometricLoginParent(req, res) {
    try {
        const { biometricToken, deviceId } = req.body;

        if (!biometricToken || !deviceId) {
            return res.status(400).json({ error: "biometricToken and deviceId are required" });
        }

        // Hash the token to compare
        const tokenHash = hashToken(biometricToken);

        // Find the biometric registration
        const biometric = await BiometricToken.findOne({
            where: { tokenHash, deviceId, isActive: true }
        });

        if (!biometric) {
            return res.status(401).json({ error: "Invalid biometric credentials" });
        }

        // Check if expired
        if (biometric.expiresAt && biometric.expiresAt < new Date()) {
            await biometric.update({ isActive: false });
            return res.status(401).json({ error: "Biometric token expired. Please login with password." });
        }

        // Get the user and verify role
        const user = await User.findOne({
            where: { id: biometric.userId, role: "Parent" }
        });

        if (!user) {
            return res.status(401).json({ error: "User not found or role mismatch" });
        }

        // Update last used
        await biometric.update({ lastUsedAt: new Date() });

        // Get parent profile with children
        const parentProfile = await ParentProfile.findOne({
            where: { userId: user.id },
            include: [{
                model: Child,
                as: "children",
                include: [{
                    model: PickupAuthorization,
                    as: "pickupAuthorizations"
                }]
            }]
        });

        // Generate tokens
        const accessToken = signAccessToken(user);
        const { raw: refreshToken, expiresAt } = await createRefreshToken(user.id, deviceId);

        // Transform profile to include image API URLs
        const transformedProfile = parentProfile
          ? transformProfileWithImageUrls(
              parentProfile.toJSON ? parentProfile.toJSON() : parentProfile,
              'parent'
            )
          : null;

        return res.json({
            message: "Biometric login successful",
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
                profilePhotoUrl: user.profilePhotoUrl,
                profilePhotoApiUrl: generateFileApiUrl(user.profilePhotoUrl)
            },
            profile: transformedProfile,
            accessToken,
            refreshToken,
            accessExpiresIn: process.env.ACCESS_EXPIRES_IN || "15m",
            refreshExpiresAt: expiresAt,
            deviceId
        });
    } catch (err) {
        logger.error({
            msg: "Biometric login parent error",
            error: err?.message,
            stack: err?.stack
        });
        return res.status(500).json({ error: "Server error" });
    }
}

/**
 * Biometric login for Caregiver
 */
export async function biometricLoginCaregiver(req, res) {
    try {
        const { biometricToken, deviceId } = req.body;

        if (!biometricToken || !deviceId) {
            return res.status(400).json({ error: "biometricToken and deviceId are required" });
        }

        // Hash the token to compare
        const tokenHash = hashToken(biometricToken);

        // Find the biometric registration
        const biometric = await BiometricToken.findOne({
            where: { tokenHash, deviceId, isActive: true }
        });

        if (!biometric) {
            return res.status(401).json({ error: "Invalid biometric credentials" });
        }

        // Check if expired
        if (biometric.expiresAt && biometric.expiresAt < new Date()) {
            await biometric.update({ isActive: false });
            return res.status(401).json({ error: "Biometric token expired. Please login with password." });
        }

        // Get the user and verify role
        const user = await User.findOne({
            where: { id: biometric.userId, role: "Caregiver" }
        });

        if (!user) {
            return res.status(401).json({ error: "User not found or role mismatch" });
        }

        // Update last used
        await biometric.update({ lastUsedAt: new Date() });

        // Get caregiver profile with professional details
        const caregiverProfile = await CaregiverProfile.findOne({
            where: { userId: user.id },
            include: [
                { model: CaregiverProfessionalDetails, as: "professionalDetails" },
                { model: CaregiverCertification, as: "certifications" }
            ]
        });

        // Generate tokens
        const accessToken = signAccessToken(user);
        const { raw: refreshToken, expiresAt } = await createRefreshToken(user.id, deviceId);

        // Transform profile to include image API URLs
        const transformedProfile = caregiverProfile
          ? transformProfileWithImageUrls(
              caregiverProfile.toJSON ? caregiverProfile.toJSON() : caregiverProfile,
              'caregiver'
            )
          : null;

        return res.json({
            message: "Biometric login successful",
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
                profilePhotoUrl: user.profilePhotoUrl,
                profilePhotoApiUrl: generateFileApiUrl(user.profilePhotoUrl)
            },
            profile: transformedProfile,
            accessToken,
            refreshToken,
            accessExpiresIn: process.env.ACCESS_EXPIRES_IN || "15m",
            refreshExpiresAt: expiresAt,
            deviceId
        });
    } catch (err) {
        logger.error({
            msg: "Biometric login caregiver error",
            error: err?.message,
            stack: err?.stack
        });
        return res.status(500).json({ error: "Server error" });
    }
}

/**
 * List user's registered biometric devices
 */
export async function listBiometricDevices(req, res) {
    try {
        const userId = req.user.id;

        const devices = await BiometricToken.findAll({
            where: { userId, isActive: true },
            attributes: ["id", "deviceId", "deviceName", "deviceType", "biometricType", "lastUsedAt", "expiresAt", "createdAt"]
        });

        return res.json({ devices });
    } catch (err) {
        logger.error({
            msg: "List biometric devices error",
            error: err?.message,
            stack: err?.stack
        });
        return res.status(500).json({ error: "Server error" });
    }
}

/**
 * Revoke all biometric tokens for a user (security feature)
 */
export async function revokeAllBiometricTokens(req, res) {
    try {
        const userId = req.user.id;

        await BiometricToken.destroy({
            where: { userId }
        });

        return res.status(200).json({
            message: "All biometric registrations revoked successfully"
        });
    } catch (err) {
        logger.error({
            msg: "Revoke all biometric error",
            error: err?.message,
            stack: err?.stack
        });
        return res.status(500).json({ error: "Server error" });
    }
}
