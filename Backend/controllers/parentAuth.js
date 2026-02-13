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
import ParentProfile from "../models/parentProfile.js";
import Child from "../models/child.js";
import PickupAuthorization from "../models/pickupAuthorization.js";

const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || "12", 10);

/**
 * Parent Signup - Creates parent user with children and pickup authorizations
 */
export async function handleParentSignup(req, res) {
  const {
    firstName,
    middleName,
    lastName,
    age,
    address,
    phoneNumber,
    email,
    password,
    children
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

    // Create user with Parent role
    const user = await User.create({
      firstName,
      middleName,
      lastName,
      age,
      address,
      phoneNumber,
      email,
      password: hashed,
      role: "Parent"
    }, { transaction });

    // Create parent profile
    const parentProfile = await ParentProfile.create({
      userId: user.id
    }, { transaction });

    // Create children and their pickup authorizations
    const createdChildren = [];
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

        const createdAuthorizations = [];
        // Create pickup authorizations for this child
        if (childData.pickupAuthorizations && childData.pickupAuthorizations.length > 0) {
          for (const authData of childData.pickupAuthorizations) {
            const auth = await PickupAuthorization.create({
              childId: child.id,
              authorizedPersonName: authData.authorizedPersonName,
              authorizedPersonPhone: authData.authorizedPersonPhone,
              relationship: authData.relationship,
              idProofType: authData.idProofType,
              idProofPhotoUrl: authData.idProofPhotoUrl,
              consentDaycarePolicies: authData.consentDaycarePolicies,
              emergencyMedicalConsent: authData.emergencyMedicalConsent
            }, { transaction });
            createdAuthorizations.push(auth.id);
          }
        }

        createdChildren.push({
          id: child.id,
          fullName: child.fullName,
          pickupAuthorizations: createdAuthorizations
        });
      }
    }

    // Commit transaction
    await transaction.commit();

    // Notify all admins about new parent registration
    notifyRole({
      role: "Admin",
      type: "new_parent",
      title: "New Parent Registered",
      body: `${firstName} ${lastName} has registered as a new parent.`,
      data: { userId: user.id, parentProfileId: parentProfile.id, email }
    });

    // Notify admins about new children added during signup
    if (createdChildren.length > 0) {
      for (const child of createdChildren) {
        notifyRole({
          role: "Admin",
          type: "new_child",
          title: "New Child Added",
          body: `${child.fullName} has been added by parent ${firstName} ${lastName}.`,
          data: { childId: child.id, childName: child.fullName, parentUserId: user.id }
        });
      }
    }

    return res.status(201).json({ 
      message: "Parent registered successfully", 
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role
      },
      parentProfileId: parentProfile.id,
      children: createdChildren
    });
  } catch (err) {
    // Rollback transaction on error
    await transaction.rollback();

    logger.error({
      msg: "Parent signup error",
      error: err?.message || err,
      stack: err?.stack,
      route: "/auth/parent/signup",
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
 * Parent Login - Returns access + refresh tokens with parent profile data
 */
export async function handleParentLogin(req, res) {
  try {
    const { email, password, deviceId } = req.body;
    
    // Find user with Parent role specifically
    const user = await User.findOne({ where: { email, role: "Parent" } });
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: "Invalid credentials" });

    // Get parent profile with children and pickup authorizations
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

    const accessToken = signAccessToken(user);
    const device = deviceId || uuidv4();
    const { raw: refreshToken, expiresAt } = await createRefreshToken(user.id, device);

    // Transform profile to include image API URLs
    const transformedProfile = parentProfile
      ? transformProfileWithImageUrls(
          parentProfile.toJSON ? parentProfile.toJSON() : parentProfile,
          'parent'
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
      msg: "Parent login error", 
      error: err?.message, 
      stack: err?.stack, 
      route: "/auth/parent/login" 
    });
    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}
