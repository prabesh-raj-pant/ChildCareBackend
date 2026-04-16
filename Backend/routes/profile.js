import express from "express";
import Joi from "joi";
import rateLimit from "express-rate-limit";
import {
  getParentProfile,
  getCaregiverProfile,
  getAdminProfile,
  getMyProfile,
  updateMyProfile,
  getCaregiverProfileForParent,
  changePassword
} from "../controllers/profile.js";
import { restrictToLoggedinUserOnly } from "../middlewares/auth.js";

const router = express.Router();

// Rate limiter for password change
const passwordChangeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: { error: "Too many password change attempts, please try again later." }
});

// Validation helper
function validate(schema) {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });
    next();
  };
}

// Update profile schema
const updateProfileSchema = Joi.object({
  firstName: Joi.string().trim().min(1).max(100).optional(),
  middleName: Joi.string().trim().allow("", null).optional(),
  lastName: Joi.string().trim().min(1).max(100).optional(),
  age: Joi.number().integer().min(18).max(120).optional(),
  address: Joi.string().trim().allow("", null).max(500).optional(),
  phoneNumber: Joi.string().trim().min(6).max(30)
    .pattern(/^[0-9+\-\s()]+$/)
    .optional()
    .messages({
      "string.pattern.base": "Phone number can only contain digits, +, -, spaces, and parentheses"
    })
}).min(1).messages({
  "object.min": "At least one field is required to update"
});

// Change password schema
const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().max(256).required().messages({
    "any.required": "Current password is required",
    "string.max": "Current password exceeds maximum length"
  }),
  newPassword: Joi.string().min(8).max(256).required().messages({
    "string.min": "New password must be at least 8 characters long",
    "string.max": "New password must not exceed 256 characters",
    "any.required": "New password is required"
  })
});

/**
 * @swagger
 * /profile/parent:
 *   get:
 *     summary: Get parent profile
 *     description: Returns the authenticated parent user's complete profile including children and pickup authorizations
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Parent profile retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Parent role required
 *       404:
 *         description: Profile not found
 */
router.get("/parent", restrictToLoggedinUserOnly, getParentProfile);

/**
 * @swagger
 * /profile/caregiver:
 *   get:
 *     summary: Get caregiver profile
 *     description: Returns the authenticated caregiver user's complete profile including professional details and certifications
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Caregiver profile retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Caregiver role required
 *       404:
 *         description: Profile not found
 */
router.get("/caregiver", restrictToLoggedinUserOnly, getCaregiverProfile);

/**
 * @swagger
 * /profile/caregiver/{caregiverId}/parent-view:
 *   get:
 *     summary: Get caregiver profile for parent
 *     description: Returns a caregiver's public profile visible to parents. Only accessible if the caregiver is assigned to one of the parent's children. Includes profile picture, name, experience, verified certificates, and contact info.
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: caregiverId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The caregiver profile ID
 *     responses:
 *       200:
 *         description: Caregiver profile retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Parent role required or caregiver not assigned to your children
 *       404:
 *         description: Caregiver profile not found
 */
// Validate caregiverId as UUID
function validateCaregiverId(req, res, next) {
  const { caregiverId } = req.params;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!caregiverId || !uuidRegex.test(caregiverId)) {
    return res.status(400).json({ error: "Invalid caregiver ID format. Must be a valid UUID." });
  }
  next();
}

router.get("/caregiver/:caregiverId/parent-view", restrictToLoggedinUserOnly, validateCaregiverId, getCaregiverProfileForParent);

/**
 * @swagger
 * /profile/admin:
 *   get:
 *     summary: Get admin profile
 *     description: Returns the authenticated admin user's profile
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Admin profile retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Admin role required
 *       404:
 *         description: Profile not found
 */
router.get("/admin", restrictToLoggedinUserOnly, getAdminProfile);

/**
 * @swagger
 * /profile/me:
 *   get:
 *     summary: Get my profile
 *     description: Returns the authenticated user's profile based on their role
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile retrieved successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Profile not found
 */
router.get("/me", restrictToLoggedinUserOnly, getMyProfile);

/**
 * @swagger
 * /profile/me:
 *   put:
 *     summary: Update my profile
 *     description: Updates the authenticated user's basic profile information
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *               middleName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               age:
 *                 type: integer
 *               address:
 *                 type: string
 *               phoneNumber:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Profile not found
 *       409:
 *         description: Phone number already registered
 */
router.put("/me", restrictToLoggedinUserOnly, validate(updateProfileSchema), updateMyProfile);

/**
 * @swagger
 * /profile/me/password:
 *   put:
 *     summary: Change password
 *     description: Changes the password for the authenticated user (Parent or Caregiver only)
 *     tags: [Profile]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 description: The user's current password
 *               newPassword:
 *                 type: string
 *                 minLength: 8
 *                 description: The new password (minimum 8 characters)
 *     responses:
 *       200:
 *         description: Password changed successfully
 *       400:
 *         description: Validation error or new password same as current
 *       401:
 *         description: Current password is incorrect
 *       403:
 *         description: Access denied - Parent or Caregiver role required
 *       404:
 *         description: User not found
 */
router.put("/me/password", restrictToLoggedinUserOnly, passwordChangeLimiter, validate(changePasswordSchema), changePassword);

export default router;
