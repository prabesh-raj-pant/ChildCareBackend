import logger from "../middlewares/logger.js";

// Import all models
import User from "../models/user.js";
import ParentProfile from "../models/parentProfile.js";
import CaregiverProfile from "../models/caregiverProfile.js";
import Child from "../models/child.js";
import PickupAuthorization from "../models/pickupAuthorization.js";
import CaregiverProfessionalDetails from "../models/caregiverProfessionalDetails.js";
import CaregiverCertification from "../models/caregiverCertification.js";
import { generateFileApiUrl, transformProfileWithImageUrls } from "./file.js";

/**
 * Get Parent Profile - Returns the authenticated parent's complete profile
 * @route GET /profile/parent
 * @access Private (Parent only)
 */
export async function getParentProfile(req, res) {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    // Verify user is a parent
    if (userRole !== "Parent") {
      return res.status(403).json({ error: "Access denied. Parent role required." });
    }

    // Get user basic info
    const user = await User.findByPk(userId, {
      attributes: { exclude: ["password"] }
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Get parent profile with children and pickup authorizations
    const parentProfile = await ParentProfile.findOne({
      where: { userId },
      include: [{
        model: Child,
        as: "children",
        include: [{
          model: PickupAuthorization,
          as: "pickupAuthorizations"
        }]
      }]
    });

    if (!parentProfile) {
      return res.status(404).json({ error: "Parent profile not found" });
    }

    // Transform profile to include image API URLs
    const transformedProfile = transformProfileWithImageUrls(
      parentProfile.toJSON ? parentProfile.toJSON() : parentProfile,
      'parent'
    );

    return res.json({
      message: "Parent profile retrieved successfully",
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
        isActive: user.isActive,
        profilePhotoUrl: user.profilePhotoUrl,
        profilePhotoApiUrl: generateFileApiUrl(user.profilePhotoUrl),
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      },
      profile: transformedProfile
    });
  } catch (err) {
    logger.error({
      msg: "Get parent profile error",
      error: err?.message,
      stack: err?.stack,
      route: "/profile/parent",
      userId: req.user?.id
    });
    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}

/**
 * Get Caregiver Profile - Returns the authenticated caregiver's complete profile
 * @route GET /profile/caregiver
 * @access Private (Caregiver only)
 */
export async function getCaregiverProfile(req, res) {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    // Verify user is a caregiver
    if (userRole !== "Caregiver") {
      return res.status(403).json({ error: "Access denied. Caregiver role required." });
    }

    // Get user basic info
    const user = await User.findByPk(userId, {
      attributes: { exclude: ["password"] }
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Get caregiver profile with professional details and certifications
    const caregiverProfile = await CaregiverProfile.findOne({
      where: { userId },
      include: [
        { model: CaregiverProfessionalDetails, as: "professionalDetails" },
        { model: CaregiverCertification, as: "certifications" }
      ]
    });

    if (!caregiverProfile) {
      return res.status(404).json({ error: "Caregiver profile not found" });
    }

    // Transform profile to include image API URLs
    const transformedProfile = transformProfileWithImageUrls(
      caregiverProfile.toJSON ? caregiverProfile.toJSON() : caregiverProfile,
      'caregiver'
    );

    return res.json({
      message: "Caregiver profile retrieved successfully",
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
        isActive: user.isActive,
        profilePhotoUrl: user.profilePhotoUrl,
        profilePhotoApiUrl: generateFileApiUrl(user.profilePhotoUrl),
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      },
      profile: transformedProfile
    });
  } catch (err) {
    logger.error({
      msg: "Get caregiver profile error",
      error: err?.message,
      stack: err?.stack,
      route: "/profile/caregiver",
      userId: req.user?.id
    });
    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}

/**
 * Get Admin Profile - Returns the authenticated admin's profile
 * @route GET /profile/admin
 * @access Private (Admin only)
 */
export async function getAdminProfile(req, res) {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    // Verify user is an admin
    if (userRole !== "Admin") {
      return res.status(403).json({ error: "Access denied. Admin role required." });
    }

    // Get user basic info
    const user = await User.findByPk(userId, {
      attributes: { exclude: ["password"] }
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    return res.json({
      message: "Admin profile retrieved successfully",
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
        isActive: user.isActive,
        profilePhotoUrl: user.profilePhotoUrl,
        profilePhotoApiUrl: generateFileApiUrl(user.profilePhotoUrl),
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    });
  } catch (err) {
    logger.error({
      msg: "Get admin profile error",
      error: err?.message,
      stack: err?.stack,
      route: "/profile/admin",
      userId: req.user?.id
    });
    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}

/**
 * Get My Profile - Returns the authenticated user's profile based on their role
 * @route GET /profile/me
 * @access Private (All authenticated users)
 */
export async function getMyProfile(req, res) {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    // Get user basic info
    const user = await User.findByPk(userId, {
      attributes: { exclude: ["password"] }
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    let profile = null;

    // Get role-specific profile data
    if (userRole === "Parent") {
      profile = await ParentProfile.findOne({
        where: { userId },
        include: [{
          model: Child,
          as: "children",
          include: [{
            model: PickupAuthorization,
            as: "pickupAuthorizations"
          }]
        }]
      });
      if (profile) {
        profile = transformProfileWithImageUrls(
          profile.toJSON ? profile.toJSON() : profile,
          'parent'
        );
      }
    } else if (userRole === "Caregiver") {
      profile = await CaregiverProfile.findOne({
        where: { userId },
        include: [
          { model: CaregiverProfessionalDetails, as: "professionalDetails" },
          { model: CaregiverCertification, as: "certifications" }
        ]
      });
      if (profile) {
        profile = transformProfileWithImageUrls(
          profile.toJSON ? profile.toJSON() : profile,
          'caregiver'
        );
      }
    }
    // Admin doesn't have a separate profile table

    return res.json({
      message: "Profile retrieved successfully",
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
        isActive: user.isActive,
        profilePhotoUrl: user.profilePhotoUrl,
        profilePhotoApiUrl: generateFileApiUrl(user.profilePhotoUrl),
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      },
      profile
    });
  } catch (err) {
    logger.error({
      msg: "Get my profile error",
      error: err?.message,
      stack: err?.stack,
      route: "/profile/me",
      userId: req.user?.id
    });
    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}

/**
 * Update Profile - Updates the authenticated user's basic info
 * @route PUT /profile/me
 * @access Private (All authenticated users)
 */
export async function updateMyProfile(req, res) {
  try {
    const userId = req.user.id;
    const { firstName, middleName, lastName, age, address, phoneNumber } = req.body;

    // Get user
    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Check if phone number is being changed and if it's already taken
    if (phoneNumber && phoneNumber !== user.phoneNumber) {
      const existingPhone = await User.findOne({ where: { phoneNumber } });
      if (existingPhone) {
        return res.status(409).json({ error: "Phone number already registered" });
      }
    }

    // Update allowed fields
    await user.update({
      firstName: firstName || user.firstName,
      middleName: middleName !== undefined ? middleName : user.middleName,
      lastName: lastName || user.lastName,
      age: age || user.age,
      address: address !== undefined ? address : user.address,
      phoneNumber: phoneNumber || user.phoneNumber
    });

    return res.json({
      message: "Profile updated successfully",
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
        isActive: user.isActive,
        profilePhotoUrl: user.profilePhotoUrl,
        profilePhotoApiUrl: generateFileApiUrl(user.profilePhotoUrl),
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    });
  } catch (err) {
    logger.error({
      msg: "Update profile error",
      error: err?.message,
      stack: err?.stack,
      route: "/profile/me",
      userId: req.user?.id
    });
    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}
