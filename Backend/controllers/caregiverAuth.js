import bcrypt from "bcrypt";
import { v4 as uuidv4 } from "uuid";
import logger from "../middlewares/logger.js";
import {
  signAccessToken,
  createRefreshToken
} from "../service/auth.js";
import sequelize from "../connection.js";
import { generateFileApiUrl, transformProfileWithImageUrls } from "./file.js";
import { notifyRole } from "./notification.js";

// Import models
import User from "../models/user.js";
import CaregiverProfile from "../models/caregiverProfile.js";
import CaregiverProfessionalDetails from "../models/caregiverProfessionalDetails.js";
import CaregiverCertification from "../models/caregiverCertification.js";

const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || "12", 10);

/**
 * Caregiver Signup - Creates caregiver user with professional details and certifications
 */
export async function handleCaregiverSignup(req, res) {
  const {
    firstName,
    middleName,
    lastName,
    age,
    address,
    phoneNumber,
    email,
    password,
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

    // Create user with Caregiver role
    const user = await User.create({
      firstName,
      middleName,
      lastName,
      age,
      address,
      phoneNumber,
      email,
      password: hashed,
      role: "Caregiver"
    }, { transaction });

    // Create caregiver profile
    const caregiverProfile = await CaregiverProfile.create({
      userId: user.id
    }, { transaction });

    // Create professional details if provided
    let createdProfessionalDetails = null;
    if (professionalDetails) {
      createdProfessionalDetails = await CaregiverProfessionalDetails.create({
        caregiverId: caregiverProfile.id,
        centerName: professionalDetails.centerName,
        role: professionalDetails.role,
        experience: professionalDetails.experience,
        ageGroupHandled: professionalDetails.ageGroupHandled,
        bio: professionalDetails.bio
      }, { transaction });
    }

    // Create certifications if provided
    const createdCertifications = [];
    if (certifications && certifications.length > 0) {
      for (const certData of certifications) {
        const cert = await CaregiverCertification.create({
          caregiverId: caregiverProfile.id,
          certificateUrl: certData.certificateUrl
        }, { transaction });
        createdCertifications.push({
          id: cert.id,
          certificateUrl: cert.certificateUrl
        });
      }
    }

    // Commit transaction
    await transaction.commit();

    // Notify all admins about new caregiver registration
    notifyRole({
      role: "Admin",
      type: "new_caregiver",
      title: "New Caregiver Registered",
      body: `${firstName} ${lastName} has registered as a new caregiver.`,
      data: { userId: user.id, caregiverProfileId: caregiverProfile.id, email }
    });

    // Notify admins about new certifications uploaded during signup
    if (createdCertifications.length > 0) {
      notifyRole({
        role: "Admin",
        type: "new_certification",
        title: "New Certifications Uploaded",
        body: `${firstName} ${lastName} uploaded ${createdCertifications.length} certification(s) pending review.`,
        data: { userId: user.id, caregiverProfileId: caregiverProfile.id, count: createdCertifications.length }
      });
    }

    return res.status(201).json({ 
      message: "Caregiver registered successfully", 
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role
      },
      caregiverProfileId: caregiverProfile.id,
      professionalDetails: createdProfessionalDetails ? {
        id: createdProfessionalDetails.id,
        centerName: createdProfessionalDetails.centerName,
        role: createdProfessionalDetails.role,
        experience: createdProfessionalDetails.experience
      } : null,
      certifications: createdCertifications
    });
  } catch (err) {
    // Rollback transaction on error
    await transaction.rollback();

    logger.error({
      msg: "Caregiver signup error",
      error: err?.message || err,
      stack: err?.stack,
      route: "/auth/caregiver/signup",
      body: { email, phoneNumber, firstName, lastName }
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
 * Caregiver Login - Returns access + refresh tokens with caregiver profile data
 */
export async function handleCaregiverLogin(req, res) {
  try {
    const { email, password, deviceId } = req.body;
    
    // Find user with Caregiver role specifically
    const user = await User.findOne({ where: { email, role: "Caregiver" } });
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: "Invalid credentials" });

    // Get caregiver profile with professional details and certifications
    const caregiverProfile = await CaregiverProfile.findOne({
      where: { userId: user.id },
      include: [
        { model: CaregiverProfessionalDetails, as: "professionalDetails" },
        { model: CaregiverCertification, as: "certifications" }
      ]
    });

    const accessToken = signAccessToken(user);
    const device = deviceId || uuidv4();
    const { raw: refreshToken, expiresAt } = await createRefreshToken(user.id, device);

    // Transform profile to include image API URLs
    const transformedProfile = caregiverProfile
      ? transformProfileWithImageUrls(
          caregiverProfile.toJSON ? caregiverProfile.toJSON() : caregiverProfile,
          'caregiver'
        )
      : null;

    return res.json({
      message: "Login successful",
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
      deviceId: device
    });
  } catch (err) {
    logger.error({ 
      msg: "Caregiver login error", 
      error: err?.message, 
      stack: err?.stack, 
      route: "/auth/caregiver/login" 
    });
    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}
