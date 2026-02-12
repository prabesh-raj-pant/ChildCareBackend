import express from "express";
import Joi from "joi";
import {
    getAttendanceStatuses,
    markAttendance,
    bulkMarkAttendance,
    updateAttendance,
    getAttendanceByDate,
    getChildAttendanceHistory,
    deleteAttendance,
    getAttendanceReport
} from "../controllers/attendance.js";
import { restrictToLoggedinUserOnly } from "../middlewares/auth.js";

const router = express.Router();

// All routes require authentication
router.use(restrictToLoggedinUserOnly);

// Validation helper
function validate(schema) {
    return (req, res, next) => {
        const { error } = schema.validate(req.body);
        if (error) return res.status(400).json({ error: error.details[0].message });
        next();
    };
}

// Validation schemas
const markAttendanceSchema = Joi.object({
    childId: Joi.string().uuid().required().messages({
        "string.guid": "childId must be a valid UUID",
        "any.required": "childId is required"
    }),
    date: Joi.date().iso().required().messages({
        "date.format": "date must be a valid ISO date (YYYY-MM-DD)",
        "any.required": "date is required"
    }),
    status: Joi.string()
        .valid("present", "absent", "late", "excused", "half-day")
        .optional()
        .default("present")
        .messages({
            "any.only": "status must be one of: present, absent, late, excused, half-day"
        }),
    checkInTime: Joi.string()
        .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
        .optional()
        .allow(null, "")
        .messages({
            "string.pattern.base": "checkInTime must be in HH:MM or HH:MM:SS format"
        }),
    checkOutTime: Joi.string()
        .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
        .optional()
        .allow(null, "")
        .messages({
            "string.pattern.base": "checkOutTime must be in HH:MM or HH:MM:SS format"
        }),
    notes: Joi.string().max(1000).optional().allow("", null)
});

const bulkAttendanceSchema = Joi.object({
    date: Joi.date().iso().required().messages({
        "date.format": "date must be a valid ISO date (YYYY-MM-DD)",
        "any.required": "date is required"
    }),
    attendanceRecords: Joi.array().items(
        Joi.object({
            childId: Joi.string().uuid().required(),
            status: Joi.string()
                .valid("present", "absent", "late", "excused", "half-day")
                .optional()
                .default("present"),
            checkInTime: Joi.string()
                .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
                .optional()
                .allow(null, ""),
            checkOutTime: Joi.string()
                .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
                .optional()
                .allow(null, ""),
            notes: Joi.string().max(1000).optional().allow("", null)
        })
    ).min(1).required().messages({
        "array.min": "At least one attendance record is required",
        "any.required": "attendanceRecords is required"
    })
});

const updateAttendanceSchema = Joi.object({
    status: Joi.string()
        .valid("present", "absent", "late", "excused", "half-day")
        .optional()
        .messages({
            "any.only": "status must be one of: present, absent, late, excused, half-day"
        }),
    checkInTime: Joi.string()
        .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
        .optional()
        .allow(null, "")
        .messages({
            "string.pattern.base": "checkInTime must be in HH:MM or HH:MM:SS format"
        }),
    checkOutTime: Joi.string()
        .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
        .optional()
        .allow(null, "")
        .messages({
            "string.pattern.base": "checkOutTime must be in HH:MM or HH:MM:SS format"
        }),
    notes: Joi.string().max(1000).optional().allow("", null)
});

/**
 * @swagger
 * tags:
 *   name: Attendance
 *   description: Daily attendance management for children
 */

/**
 * @swagger
 * /attendance/statuses:
 *   get:
 *     summary: Get available attendance statuses
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Attendance statuses retrieved successfully
 */
router.get("/statuses", getAttendanceStatuses);

/**
 * @swagger
 * /attendance/date/{date}:
 *   get:
 *     summary: Get attendance for a specific date
 *     tags: [Attendance]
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
 *         description: Attendance retrieved successfully
 */
router.get("/date/:date", getAttendanceByDate);

/**
 * @swagger
 * /attendance/child/{childId}:
 *   get:
 *     summary: Get attendance history for a child
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: childId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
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
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 30
 *     responses:
 *       200:
 *         description: Attendance history retrieved successfully
 */
router.get("/child/:childId", getChildAttendanceHistory);

/**
 * @swagger
 * /attendance/report:
 *   get:
 *     summary: Get attendance report (Admin only)
 *     tags: [Attendance]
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
 *         description: Attendance report retrieved successfully
 */
router.get("/report", getAttendanceReport);

/**
 * @swagger
 * /attendance:
 *   post:
 *     summary: Mark attendance for a child
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - childId
 *               - date
 *             properties:
 *               childId:
 *                 type: string
 *                 format: uuid
 *               date:
 *                 type: string
 *                 format: date
 *               status:
 *                 type: string
 *                 enum: [present, absent, late, excused, half-day]
 *               checkInTime:
 *                 type: string
 *                 format: time
 *               checkOutTime:
 *                 type: string
 *                 format: time
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Attendance marked successfully
 */
router.post("/", validate(markAttendanceSchema), markAttendance);

/**
 * @swagger
 * /attendance/bulk:
 *   post:
 *     summary: Bulk mark attendance for multiple children
 *     tags: [Attendance]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - date
 *               - attendanceRecords
 *             properties:
 *               date:
 *                 type: string
 *                 format: date
 *               attendanceRecords:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     childId:
 *                       type: string
 *                       format: uuid
 *                     status:
 *                       type: string
 *                       enum: [present, absent, late, excused, half-day]
 *                     checkInTime:
 *                       type: string
 *                       format: time
 *                     checkOutTime:
 *                       type: string
 *                       format: time
 *                     notes:
 *                       type: string
 *     responses:
 *       201:
 *         description: Bulk attendance marked successfully
 */
router.post("/bulk", validate(bulkAttendanceSchema), bulkMarkAttendance);

/**
 * @swagger
 * /attendance/{id}:
 *   put:
 *     summary: Update attendance record
 *     tags: [Attendance]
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
 *               status:
 *                 type: string
 *                 enum: [present, absent, late, excused, half-day]
 *               checkInTime:
 *                 type: string
 *                 format: time
 *               checkOutTime:
 *                 type: string
 *                 format: time
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Attendance updated successfully
 */
router.put("/:id", validate(updateAttendanceSchema), updateAttendance);

/**
 * @swagger
 * /attendance/{id}:
 *   delete:
 *     summary: Delete attendance record
 *     tags: [Attendance]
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
 *         description: Attendance deleted successfully
 */
router.delete("/:id", deleteAttendance);

export default router;
