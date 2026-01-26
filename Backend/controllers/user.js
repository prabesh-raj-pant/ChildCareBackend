import bcrypt from "bcrypt";
import { v4 as uuidv4 } from "uuid";
import logger from "../middlewares/logger.js";
import {
  signAccessToken,
  createRefreshToken,
  findRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken
} from "../service/auth.js";
import sequelize from "../connection.js";

// Import all models
import User from "../models/user.js";
import RefreshToken from "../models/refreshToken.js";
import ParentProfile from "../models/parentProfile.js";
import CaregiverProfile from "../models/caregiverProfile.js";
import Child from "../models/child.js";
import PickupAuthorization from "../models/pickupAuthorization.js";
import CaregiverProfessionalDetails from "../models/caregiverProfessionalDetails.js";
import CaregiverCertification from "../models/caregiverCertification.js";

const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || "12", 10);

/**
 * Signup - Creates user with role-specific profile
 */
export async function handleUserSignup(req, res) {
  const {
    firstName,
    middleName,
    lastName,
    age,
    address,
    phoneNumber,
    email,
    password,
    role,
    // Parent-specific fields
    children,
    // Caregiver-specific fields
    professionalDetails,
    certifications
  } = req.body ?? {};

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

    // Create user
    const user = await User.create({
      firstName,
      middleName,
      lastName,
      age,
      address,
      phoneNumber,
      email,
      password: hashed,
      role
    }, { transaction });

    // Create role-specific profile
    if (role === "Parent") {
      // Create parent profile
      const parentProfile = await ParentProfile.create({
        userId: user.id
      }, { transaction });

      // Create children and their pickup authorizations
      if (children && children.length > 0) {
        for (const childData of children) {
          const child = await Child.create({
            parentId: parentProfile.id,
            fullName: childData.fullName,
            dob: childData.dob,
            gender: childData.gender,
            gradeClass: childData.gradeClass,
            allergies: childData.allergies,
            medicalConditions: childData.medicalConditions,
            specialCareInstructions: childData.specialCareInstructions
          }, { transaction });

          // Create pickup authorizations for this child
          if (childData.pickupAuthorizations && childData.pickupAuthorizations.length > 0) {
            for (const authData of childData.pickupAuthorizations) {
              await PickupAuthorization.create({
                childId: child.id,
                authorizedPersonName: authData.authorizedPersonName,
                authorizedPersonPhone: authData.authorizedPersonPhone,
                relationship: authData.relationship,
                idProofType: authData.idProofType,
                idProofPhotoUrl: authData.idProofPhotoUrl,
                consentDaycarePolicies: authData.consentDaycarePolicies,
                emergencyMedicalConsent: authData.emergencyMedicalConsent
              }, { transaction });
            }
          }
        }
      }
    } else if (role === "Caregiver") {
      // Create caregiver profile
      const caregiverProfile = await CaregiverProfile.create({
        userId: user.id
      }, { transaction });

      // Create professional details
      if (professionalDetails) {
        await CaregiverProfessionalDetails.create({
          caregiverId: caregiverProfile.id,
          centerName: professionalDetails.centerName,
          role: professionalDetails.role,
          experience: professionalDetails.experience,
          ageGroupHandled: professionalDetails.ageGroupHandled,
          bio: professionalDetails.bio
        }, { transaction });
      }

      // Create certifications
      if (certifications && certifications.length > 0) {
        for (const certData of certifications) {
          await CaregiverCertification.create({
            caregiverId: caregiverProfile.id,
            certificateUrl: certData.certificateUrl
          }, { transaction });
        }
      }
    }

    // Commit transaction
    await transaction.commit();

    return res.status(201).json({ 
      message: "User created successfully", 
      id: user.id,
      role: user.role
    });
  } catch (err) {
    // Rollback transaction on error
    await transaction.rollback();

    // Log full error for diagnostics
    logger.error({
      msg: "Signup error",
      error: err?.message || err,
      stack: err?.stack,
      route: "/auth/signup",
      body: { email, phoneNumber, firstName, lastName, role }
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
 * Login (returns access + refresh tokens for mobile)
 */
export async function handleUserLogin(req, res) {
  try {
    const { email, password, deviceId, role } = req.body;
    
    // Find user with the specific role
    const user = await User.findOne({ where: { email, role } });
    if (!user) return res.status(401).json({ error: "Invalid credentials or role mismatch" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: "Invalid credentials" });

    // Get profile data based on role
    let profileData = null;
    if (role === "Parent") {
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
      profileData = parentProfile;
    } else if (role === "Caregiver") {
      const caregiverProfile = await CaregiverProfile.findOne({
        where: { userId: user.id },
        include: [
          { model: CaregiverProfessionalDetails, as: "professionalDetails" },
          { model: CaregiverCertification, as: "certifications" }
        ]
      });
      profileData = caregiverProfile;
    } else if (role === "Admin") {
      // Admin users don't have a separate profile - they have full system access
      profileData = { role: "Admin", permissions: ["full_access"] };
    }

    const accessToken = signAccessToken(user);
    const device = deviceId || uuidv4();
    const { raw: refreshToken, expiresAt } = await createRefreshToken(user.id, device);

    return res.json({
      message: "Logged in",
      user: {
        id: user.id,
        firstName: user.firstName,
        middleName: user.middleName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        age: user.age,
        address: user.address,
        role: user.role
      },
      profile: profileData,
      accessToken,
      refreshToken,
      accessExpiresIn: process.env.ACCESS_EXPIRES_IN || "15m",
      refreshExpiresAt: expiresAt,
      deviceId: device
    });
  } catch (err) {
    logger.error({ msg: "Login error", error: err?.message, stack: err?.stack, route: "/auth/login", body: req.body });
    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}

/**
 * Refresh: validate and rotate refresh token, return new pair
 */
export async function handleRefreshToken(req, res) {
  try {
    const { refreshToken, deviceId } = req.body ?? {};
    const existing = await findRefreshToken(refreshToken);
    if (!existing) return res.status(401).json({ error: "Invalid or expired refresh token" });

    const rotated = await rotateRefreshToken(refreshToken, deviceId || existing.deviceId);
    if (!rotated) return res.status(401).json({ error: "Invalid refresh token" });

    const user = await User.findByPk(rotated.userId);
    if (!user) return res.status(401).json({ error: "User not found" });

    const accessToken = signAccessToken(user);
    return res.json({
      accessToken,
      refreshToken: rotated.raw,
      accessExpiresIn: process.env.ACCESS_EXPIRES_IN || "15m",
      refreshExpiresAt: rotated.expiresAt,
      deviceId: rotated.deviceId
    });
  } catch (err) {
    logger.error({ msg: "Refresh error", error: err?.message, stack: err?.stack, route: "/auth/refresh", body: { deviceId: req.body?.deviceId } });
    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}

/**
 * Logout: revoke refresh token (mobile should clear stored tokens)
 */
export async function handleLogout(req, res) {
  try {
    const { refreshToken } = req.body ?? {};
    await revokeRefreshToken(refreshToken);
    return res.status(204).send();
  } catch (err) {
    logger.error({ msg: "Logout error", error: err?.message, stack: err?.stack, route: "/auth/logout" });
    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}

// list devices for authenticated user
export async function handleListDevices(req, res) {
  const userId = req.user.id;
  const tokens = await RefreshToken.findAll({
    where: { userId },
    attributes: ["deviceId", "deviceName", "userAgent", "ip", "createdAt", "expiresAt"]
  });
  return res.json({ devices: tokens });
}

// revoke single device by deviceId
export async function handleRevokeDevice(req, res) {
  const userId = req.user.id;
  const { deviceId } = req.params;
  const deleted = await RefreshToken.destroy({ where: { userId, deviceId } });
  if (!deleted) return res.status(404).json({ error: "Device not found" });
  return res.status(204).send();
}