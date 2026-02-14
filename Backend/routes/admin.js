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
    // Certificate Verification Management
    getAllCertifications,
    getCertificationById,
    verifyCertification,
    rejectCertification,
    revokeCertificationBadge,
    getCertificationStats,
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
import {
    adminGetAllAttendance,
    adminGetAttendanceByDate,
    adminGetAttendanceStats,
    adminDeleteAttendance
} from "../controllers/attendance.js";
import {
    adminGetAllBookings,
    adminGetBookingById,
    adminVerifyPayment,
    adminRejectPayment,
    adminGetBookingStats,
    adminDeleteBooking,
    adminGetPaymentHistory,
    adminGetBookingHistory
} from "../controllers/booking.js";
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

const verifyCertificationSchema = Joi.object({
    badgeType: Joi.string().valid("gold", "silver", "standard").optional().default("standard"),
    notes: Joi.string().max(1000).optional().allow("", null)
});

const rejectCertificationSchema = Joi.object({
    notes: Joi.string().min(1).max(1000).required()
});

const revokeCertificationSchema = Joi.object({
    notes: Joi.string().max(1000).optional().allow("", null)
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

// ==================== Certification Verification Routes ====================

/**
 * @swagger
 * /admin/certifications/stats:
 *   get:
 *     summary: Get certification verification statistics
 *     tags: [Admin - Certifications]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Certification statistics
 */
router.get("/certifications/stats", getCertificationStats);

/**
 * @swagger
 * /admin/certifications:
 *   get:
 *     summary: Get all certifications with optional filtering
 *     tags: [Admin - Certifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [all, pending, verified, rejected]
 *         description: Filter by verification status
 *       - in: query
 *         name: caregiverId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by caregiver profile ID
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
 *         description: List of certifications
 */
router.get("/certifications", getAllCertifications);

/**
 * @swagger
 * /admin/certifications/{id}:
 *   get:
 *     summary: Get certification by ID with caregiver details
 *     tags: [Admin - Certifications]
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
 *         description: Certification details
 *       404:
 *         description: Certification not found
 */
router.get("/certifications/:id", getCertificationById);

/**
 * @swagger
 * /admin/certifications/{id}/verify:
 *   put:
 *     summary: Verify a caregiver certification and assign badge
 *     tags: [Admin - Certifications]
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
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               badgeType:
 *                 type: string
 *                 enum: [gold, silver, standard]
 *                 default: standard
 *                 description: Type of verification badge to assign
 *               notes:
 *                 type: string
 *                 description: Optional notes about the verification
 *     responses:
 *       200:
 *         description: Certification verified successfully
 *       404:
 *         description: Certification not found
 */
router.put("/certifications/:id/verify", validate(verifyCertificationSchema), verifyCertification);

/**
 * @swagger
 * /admin/certifications/{id}/reject:
 *   put:
 *     summary: Reject a caregiver certification
 *     tags: [Admin - Certifications]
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
 *             required:
 *               - notes
 *             properties:
 *               notes:
 *                 type: string
 *                 description: Reason for rejection (required)
 *     responses:
 *       200:
 *         description: Certification rejected
 *       400:
 *         description: Rejection notes required
 *       404:
 *         description: Certification not found
 */
router.put("/certifications/:id/reject", validate(rejectCertificationSchema), rejectCertification);

/**
 * @swagger
 * /admin/certifications/{id}/revoke:
 *   put:
 *     summary: Revoke verification badge from a certification
 *     tags: [Admin - Certifications]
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
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               notes:
 *                 type: string
 *                 description: Optional reason for revoking the badge
 *     responses:
 *       200:
 *         description: Badge revoked successfully
 *       400:
 *         description: Certification is not currently verified
 *       404:
 *         description: Certification not found
 */
router.put("/certifications/:id/revoke", validate(revokeCertificationSchema), revokeCertificationBadge);

// ==================== Attendance Management Routes ====================

/**
 * @swagger
 * /admin/attendance/stats:
 *   get:
 *     summary: Get attendance statistics
 *     tags: [Admin - Attendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *     responses:
 *       200:
 *         description: Attendance statistics retrieved
 */
router.get("/attendance/stats", adminGetAttendanceStats);

/**
 * @swagger
 * /admin/attendance/date/{date}:
 *   get:
 *     summary: Get attendance for a specific date (all children)
 *     tags: [Admin - Attendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: date
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         description: Date in YYYY-MM-DD format
 *     responses:
 *       200:
 *         description: Attendance for date retrieved
 */
router.get("/attendance/date/:date", adminGetAttendanceByDate);

/**
 * @swagger
 * /admin/attendance:
 *   get:
 *     summary: Get all attendance records (all children, all time)
 *     tags: [Admin - Attendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *         name: caregiverId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: childId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [present, absent, late, excused, half-day]
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *     responses:
 *       200:
 *         description: All attendance records retrieved
 */
router.get("/attendance", adminGetAllAttendance);

/**
 * @swagger
 * /admin/attendance/{id}:
 *   delete:
 *     summary: Delete an attendance record
 *     tags: [Admin - Attendance]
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
 *         description: Attendance record deleted
 *       404:
 *         description: Attendance record not found
 */
router.delete("/attendance/:id", adminDeleteAttendance);

// ==================== Booking Management Routes ====================

const verifyPaymentSchema = Joi.object({
    notes: Joi.string().max(1000).optional().allow("", null)
});

const rejectPaymentSchema = Joi.object({
    notes: Joi.string().min(1).max(1000).required()
});

/**
 * @swagger
 * /admin/bookings/stats:
 *   get:
 *     summary: Get booking statistics
 *     tags: [Admin - Bookings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Booking statistics
 */
router.get("/bookings/stats", adminGetBookingStats);

/**
 * @swagger
 * /admin/bookings/history:
 *   get:
 *     summary: Get full booking history with filters
 *     tags: [Admin - Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, cancelled, completed]
 *       - in: query
 *         name: paymentStatus
 *         schema:
 *           type: string
 *           enum: [pending, uploaded, verified, rejected]
 *       - in: query
 *         name: fromDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: toDate
 *         schema:
 *           type: string
 *           format: date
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
 *         description: Booking history with summary stats
 */
router.get("/bookings/history", adminGetBookingHistory);

/**
 * @swagger
 * /admin/bookings/payment-history:
 *   get:
 *     summary: Get payment verification history
 *     tags: [Admin - Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: paymentStatus
 *         schema:
 *           type: string
 *           enum: [uploaded, verified, rejected]
 *       - in: query
 *         name: verifiedBy
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: fromDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: toDate
 *         schema:
 *           type: string
 *           format: date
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
 *         description: Payment history with summary stats
 */
router.get("/bookings/payment-history", adminGetPaymentHistory);

/**
 * @swagger
 * /admin/bookings:
 *   get:
 *     summary: Get all bookings with filtering and pagination
 *     tags: [Admin - Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, cancelled, completed]
 *       - in: query
 *         name: paymentStatus
 *         schema:
 *           type: string
 *           enum: [pending, uploaded, verified, rejected]
 *       - in: query
 *         name: bookingPeriod
 *         schema:
 *           type: string
 *           enum: [one_day, weekly, monthly, six_months]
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
 *         description: List of bookings
 */
router.get("/bookings", adminGetAllBookings);

/**
 * @swagger
 * /admin/bookings/{id}:
 *   get:
 *     summary: Get booking by ID with full details
 *     tags: [Admin - Bookings]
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
 *         description: Booking details
 *       404:
 *         description: Booking not found
 */
router.get("/bookings/:id", adminGetBookingById);

/**
 * @swagger
 * /admin/bookings/{id}/verify-payment:
 *   put:
 *     summary: Verify payment proof for a booking
 *     tags: [Admin - Bookings]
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
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Payment verified
 *       400:
 *         description: No payment proof uploaded or already verified
 *       404:
 *         description: Booking not found
 */
router.put("/bookings/:id/verify-payment", validate(verifyPaymentSchema), adminVerifyPayment);

/**
 * @swagger
 * /admin/bookings/{id}/reject-payment:
 *   put:
 *     summary: Reject payment proof for a booking
 *     tags: [Admin - Bookings]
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
 *             required:
 *               - notes
 *             properties:
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Payment rejected
 *       400:
 *         description: No payment proof or notes required
 *       404:
 *         description: Booking not found
 */
router.put("/bookings/:id/reject-payment", validate(rejectPaymentSchema), adminRejectPayment);

/**
 * @swagger
 * /admin/bookings/{id}:
 *   delete:
 *     summary: Delete a booking
 *     tags: [Admin - Bookings]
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
 *         description: Booking deleted
 *       404:
 *         description: Booking not found
 */
router.delete("/bookings/:id", adminDeleteBooking);

export default router;
