import express from "express";
import Joi from "joi";
import {
    requireAdmin,
    // User Management
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    resetUserPassword,
    deleteUser,
    // Parent Management
    getAllParents,
    // Caregiver Management
    getAllCaregivers,
    updateCaregiverProfessionalDetails,
    // Children Management
    getAllChildren,
    getChildById,
    updateChild,
    deleteChild,
    // Activity Logs Management
    getAllActivityLogs,
    deleteActivityLog,
    // File Management
    getAllFiles,
    deleteFile,
    // Dashboard
    getDashboardStats
} from "../controllers/admin.js";
import { restrictToLoggedinUserOnly } from "../middlewares/auth.js";

const router = express.Router();

// All routes require authentication and admin role
router.use(restrictToLoggedinUserOnly);
router.use(requireAdmin);

// Validation helper
function validate(schema) {
    return (req, res, next) => {
        const { error } = schema.validate(req.body);
        if (error) return res.status(400).json({ error: error.details[0].message });
        next();
    };
}

// ==================== Validation Schemas ====================

const createUserSchema = Joi.object({
    firstName: Joi.string().min(1).max(100).required(),
    middleName: Joi.string().max(100).optional().allow("", null),
    lastName: Joi.string().min(1).max(100).required(),
    age: Joi.number().integer().min(18).required(),
    address: Joi.string().optional().allow("", null),
    phoneNumber: Joi.string().min(6).max(30).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(8).max(256).required(),
    role: Joi.string().valid("Parent", "Caregiver", "Admin").optional()
});

const updateUserSchema = Joi.object({
    firstName: Joi.string().min(1).max(100).optional(),
    middleName: Joi.string().max(100).optional().allow("", null),
    lastName: Joi.string().min(1).max(100).optional(),
    age: Joi.number().integer().min(18).optional(),
    address: Joi.string().optional().allow("", null),
    phoneNumber: Joi.string().min(6).max(30).optional(),
    email: Joi.string().email().optional(),
    role: Joi.string().valid("Parent", "Caregiver", "Admin").optional(),
    isActive: Joi.boolean().optional()
});

const resetPasswordSchema = Joi.object({
    newPassword: Joi.string().min(8).max(256).required()
});

const updateCaregiverDetailsSchema = Joi.object({
    centerName: Joi.string().max(200).optional().allow("", null),
    role: Joi.string().max(100).optional().allow("", null),
    experience: Joi.number().integer().min(0).optional().allow(null),
    ageGroupHandled: Joi.string().max(50).optional().allow("", null),
    bio: Joi.string().max(2000).optional().allow("", null)
});

const updateChildSchema = Joi.object({
    fullName: Joi.string().min(1).max(200).optional(),
    dob: Joi.date().iso().optional(),
    gender: Joi.string().valid("Male", "Female", "Other").optional(),
    gradeClass: Joi.string().optional().allow("", null),
    allergies: Joi.string().optional().allow("", null),
    medicalConditions: Joi.string().optional().allow("", null),
    specialCareInstructions: Joi.string().optional().allow("", null)
});

// ==================== Dashboard ====================

/**
 * @swagger
 * /admin/dashboard:
 *   get:
 *     summary: Get dashboard statistics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard statistics
 */
router.get("/dashboard", getDashboardStats);

// ==================== User Routes ====================

/**
 * @swagger
 * /admin/users:
 *   get:
 *     summary: Get all users with filtering and pagination
 *     tags: [Admin - Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [Parent, Caregiver, Admin]
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of users
 */
router.get("/users", getAllUsers);

/**
 * @swagger
 * /admin/users/{id}:
 *   get:
 *     summary: Get user by ID with full profile
 *     tags: [Admin - Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: User details
 *       404:
 *         description: User not found
 */
router.get("/users/:id", getUserById);

/**
 * @swagger
 * /admin/users:
 *   post:
 *     summary: Create a new user
 *     tags: [Admin - Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateUser'
 *     responses:
 *       201:
 *         description: User created
 *       409:
 *         description: User already exists
 */
router.post("/users", validate(createUserSchema), createUser);

/**
 * @swagger
 * /admin/users/{id}:
 *   put:
 *     summary: Update a user
 *     tags: [Admin - Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateUser'
 *     responses:
 *       200:
 *         description: User updated
 *       404:
 *         description: User not found
 */
router.put("/users/:id", validate(updateUserSchema), updateUser);

/**
 * @swagger
 * /admin/users/{id}/reset-password:
 *   post:
 *     summary: Reset user password
 *     tags: [Admin - Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               newPassword:
 *                 type: string
 *     responses:
 *       200:
 *         description: Password reset successfully
 */
router.post("/users/:id/reset-password", validate(resetPasswordSchema), resetUserPassword);

/**
 * @swagger
 * /admin/users/{id}:
 *   delete:
 *     summary: Delete or deactivate a user
 *     tags: [Admin - Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: permanent
 *         schema:
 *           type: boolean
 *         description: If true, permanently delete. Otherwise soft delete.
 *     responses:
 *       200:
 *         description: User deleted/deactivated
 */
router.delete("/users/:id", deleteUser);

// ==================== Parent Routes ====================

/**
 * @swagger
 * /admin/parents:
 *   get:
 *     summary: Get all parents with profiles and children
 *     tags: [Admin - Parents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of parents
 */
router.get("/parents", getAllParents);

// ==================== Caregiver Routes ====================

/**
 * @swagger
 * /admin/caregivers:
 *   get:
 *     summary: Get all caregivers with profiles and assignments
 *     tags: [Admin - Caregivers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of caregivers
 */
router.get("/caregivers", getAllCaregivers);

/**
 * @swagger
 * /admin/caregivers/{id}/professional-details:
 *   put:
 *     summary: Update caregiver professional details
 *     tags: [Admin - Caregivers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Caregiver profile ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateCaregiverDetails'
 *     responses:
 *       200:
 *         description: Details updated
 */
router.put("/caregivers/:id/professional-details", validate(updateCaregiverDetailsSchema), updateCaregiverProfessionalDetails);

// ==================== Children Routes ====================

/**
 * @swagger
 * /admin/children:
 *   get:
 *     summary: Get all children across all parents
 *     tags: [Admin - Children]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: gender
 *         schema:
 *           type: string
 *           enum: [Male, Female, Other]
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of children
 */
router.get("/children", getAllChildren);

/**
 * @swagger
 * /admin/children/{id}:
 *   get:
 *     summary: Get child by ID with full details
 *     tags: [Admin - Children]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Child details
 */
router.get("/children/:id", getChildById);

/**
 * @swagger
 * /admin/children/{id}:
 *   put:
 *     summary: Update a child
 *     tags: [Admin - Children]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateChild'
 *     responses:
 *       200:
 *         description: Child updated
 */
router.put("/children/:id", validate(updateChildSchema), updateChild);

/**
 * @swagger
 * /admin/children/{id}:
 *   delete:
 *     summary: Delete a child
 *     tags: [Admin - Children]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Child deleted
 */
router.delete("/children/:id", deleteChild);

// ==================== Activity Logs Routes ====================

/**
 * @swagger
 * /admin/activity-logs:
 *   get:
 *     summary: Get all activity logs with filtering
 *     tags: [Admin - Activity Logs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: childId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: caregiverId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: activityType
 *         schema:
 *           type: string
 *           enum: [attendance, meal, nap, play, learning, hygiene, incident]
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of activity logs
 */
router.get("/activity-logs", getAllActivityLogs);

/**
 * @swagger
 * /admin/activity-logs/{id}:
 *   delete:
 *     summary: Delete an activity log
 *     tags: [Admin - Activity Logs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Activity log deleted
 */
router.delete("/activity-logs/:id", deleteActivityLog);

// ==================== Files Routes ====================

/**
 * @swagger
 * /admin/files:
 *   get:
 *     summary: Get all files with filtering
 *     tags: [Admin - Files]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: fileCategory
 *         schema:
 *           type: string
 *           enum: [idProofs, certifications, profilePhotos, childPhotos, general]
 *       - in: query
 *         name: uploadedBy
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of files
 */
router.get("/files", getAllFiles);

/**
 * @swagger
 * /admin/files/{id}:
 *   delete:
 *     summary: Delete a file
 *     tags: [Admin - Files]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: permanent
 *         schema:
 *           type: boolean
 *         description: If true, permanently delete. Otherwise soft delete.
 *     responses:
 *       200:
 *         description: File deleted
 */
router.delete("/files/:id", deleteFile);

export default router;
