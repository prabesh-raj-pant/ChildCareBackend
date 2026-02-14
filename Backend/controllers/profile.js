import logger from "../middlewares/logger.js";
import bcrypt from "bcrypt";

// Import all models
import User from "../models/user.js";
import ParentProfile from "../models/parentProfile.js";
import CaregiverProfile from "../models/caregiverProfile.js";
import Child from "../models/child.js";
import PickupAuthorization from "../models/pickupAuthorization.js";
import CaregiverProfessionalDetails from "../models/caregiverProfessionalDetails.js";
import CaregiverCertification from "../models/caregiverCertification.js";
import ChildCaregiverAssignment from "../models/childCaregiverAssignment.js";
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

/**
 * Get Caregiver Profile for Parent - Returns a caregiver's public profile
 * Parents can view caregiver profiles for caregivers assigned to their children
 * Includes: profile picture, name, experience, verified certificates, and contact info
 * @route GET /profile/caregiver/:caregiverId/parent-view
 * @access Private (Parent only)
 */
export async function getCaregiverProfileForParent(req, res) {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    const { caregiverId } = req.params;

    // Verify user is a parent
    if (userRole !== "Parent") {
      return res.status(403).json({ error: "Access denied. Parent role required." });
    }

    // Get parent profile
    const parentProfile = await ParentProfile.findOne({
      where: { userId }
    });

    if (!parentProfile) {
      return res.status(404).json({ error: "Parent profile not found" });
    }

    // Verify the caregiver is assigned to at least one of the parent's children
    const parentChildren = await Child.findAll({
      where: { parentId: parentProfile.id },
      attributes: ["id"]
    });

    const childIds = parentChildren.map(c => c.id);

    if (childIds.length === 0) {
      return res.status(403).json({ error: "No children found. You can only view caregivers assigned to your children." });
    }

    const { Op } = (await import("sequelize")).default;
    const assignment = await ChildCaregiverAssignment.findOne({
      where: {
        childId: { [Op.in]: childIds },
        caregiverId,
        isActive: true
      }
    });

    if (!assignment) {
      return res.status(403).json({
        error: "Access denied. This caregiver is not assigned to any of your children."
      });
    }

    // Fetch caregiver profile with user info, professional details, and verified certifications
    const caregiverProfile = await CaregiverProfile.findByPk(caregiverId, {
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "firstName", "middleName", "lastName", "email", "phoneNumber", "profilePhotoUrl"]
        },
        {
          model: CaregiverProfessionalDetails,
          as: "professionalDetails"
        },
        {
          model: CaregiverCertification,
          as: "certifications",
          where: { isVerified: true },
          required: false,
          attributes: ["id", "certificateName", "certificateUrl", "isVerified", "verificationStatus", "verifiedAt", "badgeType"]
        }
      ]
    });

    if (!caregiverProfile) {
      return res.status(404).json({ error: "Caregiver profile not found" });
    }

    const profileData = caregiverProfile.toJSON ? caregiverProfile.toJSON() : { ...caregiverProfile };

    // Build the public caregiver profile response
    const response = {
      caregiverId: profileData.id,
      name: {
        firstName: profileData.user?.firstName,
        middleName: profileData.user?.middleName,
        lastName: profileData.user?.lastName,
        fullName: [profileData.user?.firstName, profileData.user?.middleName, profileData.user?.lastName].filter(Boolean).join(" ")
      },
      profilePhoto: {
        profilePhotoUrl: profileData.user?.profilePhotoUrl,
        profilePhotoApiUrl: generateFileApiUrl(profileData.user?.profilePhotoUrl)
      },
      contact: {
        email: profileData.user?.email,
        phoneNumber: profileData.user?.phoneNumber
      },
      experience: profileData.professionalDetails ? {
        centerName: profileData.professionalDetails.centerName,
        role: profileData.professionalDetails.role,
        experienceYears: profileData.professionalDetails.experience,
        ageGroupHandled: profileData.professionalDetails.ageGroupHandled,
        bio: profileData.professionalDetails.bio
      } : null,
      verifiedCertificates: (profileData.certifications || []).map(cert => ({
        id: cert.id,
        certificateName: cert.certificateName,
        certificateUrl: cert.certificateUrl,
        certificateApiUrl: generateFileApiUrl(cert.certificateUrl),
        verificationStatus: cert.verificationStatus,
        verifiedAt: cert.verifiedAt,
        badgeType: cert.badgeType
      }))
    };

    return res.json({
      message: "Caregiver profile retrieved successfully",
      caregiver: response
    });
  } catch (err) {
    logger.error({
      msg: "Get caregiver profile for parent error",
      error: err?.message,
      stack: err?.stack,
      route: "/profile/caregiver/:caregiverId/parent-view",
      userId: req.user?.id
    });
    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}

const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || "12", 10);

/**
 * Change password for the logged-in user (Parent or Caregiver)
 * @route PUT /profile/me/password
 * @access Private (Parent or Caregiver)
 */
export async function changePassword(req, res) {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    // Only Parents and Caregivers can use this endpoint
    if (userRole !== "Parent" && userRole !== "Caregiver") {
      return res.status(403).json({ error: "Access denied. Parent or Caregiver role required." });
    }

    const { currentPassword, newPassword } = req.body;

    // Validate inputs
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: "Current password and new password are required." });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: "New password must be at least 8 characters long." });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ error: "New password must be different from current password." });
    }

    // Get the user with password
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: "Current password is incorrect." });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);

    // Update password
    await user.update({ password: hashedPassword });

    logger.info({
      msg: "Password changed successfully",
      userId,
      role: userRole
    });

    return res.json({
      message: "Password changed successfully"
    });
  } catch (err) {
    logger.error({
      msg: "Change password error",
      error: err?.message,
      stack: err?.stack,
      route: "/profile/me/password",
      userId: req.user?.id
    });
    const resp = { error: "Server error" };
    if (process.env.NODE_ENV !== "production") resp.details = err?.message;
    return res.status(500).json(resp);
  }
}
