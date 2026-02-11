import express from "express";
import Joi from "joi";
import {
    getAssignedChildren,
    createActivityLog,
    getActivityLogs,
    getActivityLogById,
    updateActivityLog,
    deleteActivityLog,
    getActivityTypes,
    getChildActivityLogsForParent
} from "../controllers/activityLog.js";
import { restrictToLoggedinUserOnly } from "../middlewares/auth.js";
import { createUploadMiddleware, handleUploadError } from "../middlewares/upload.js";

const router = express.Router();

// Upload middleware for activity photos
const uploadActivityPhoto = createUploadMiddleware({
    uploadType: "general",
    allowedTypes: "images",
    maxSize: 5 * 1024 * 1024, // 5MB
    maxFiles: 1,
    fieldName: "photo"
});

// Validation helper
function validate(schema) {
    return (req, res, next) => {
        const { error } = schema.validate(req.body);
        if (error) return res.status(400).json({ error: error.details[0].message });
        next();
    };
}

// Create activity log schema
const createActivityLogSchema = Joi.object({
    childId: Joi.string().uuid().required().messages({
        "string.guid": "childId must be a valid UUID",
        "any.required": "childId is required"
    }),
    activityType: Joi.string()
        .valid("attendance", "meal", "nap", "play", "learning", "hygiene", "incident")
        .required()
        .messages({
            "any.only": "activityType must be one of: attendance, meal, nap, play, learning, hygiene, incident",
            "any.required": "activityType is required"
        }),
    notes: Joi.string().allow("", null).optional(),
    activityTime: Joi.date().iso().optional().messages({
        "date.format": "activityTime must be a valid ISO date"
    })
});

// Update activity log schema
const updateActivityLogSchema = Joi.object({
    activityType: Joi.string()
        .valid("attendance", "meal", "nap", "play", "learning", "hygiene", "incident")
        .optional()
        .messages({
            "any.only": "activityType must be one of: attendance, meal, nap, play, learning, hygiene, incident"
        }),
    notes: Joi.string().allow("", null).optional(),
    activityTime: Joi.date().iso().optional().messages({
        "date.format": "activityTime must be a valid ISO date"
    })
});

/**
 * @swagger
 * /activity-logs/types:
 *   get:
 *     summary: Get activity types
 *     description: Returns the list of available activity types for the dropdown
 *     tags: [Activity Logs]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Activity types retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get("/types", restrictToLoggedinUserOnly, getActivityTypes);

/**
 * @swagger
 * /activity-logs/assigned-children:
 *   get:
 *     summary: Get assigned children
 *     description: Returns the list of children assigned to the logged-in caregiver for the dropdown
 *     tags: [Activity Logs]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Assigned children retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Caregiver role required
 */
router.get("/assigned-children", restrictToLoggedinUserOnly, getAssignedChildren);

/**
 * @swagger
 * /activity-logs/parent/child/{childId}:
 *   get:
 *     summary: Get activity logs for parent's child
 *     description: Returns all activity logs for a specific child belonging to the authenticated parent. Includes caregiver info for each log.
 *     tags: [Activity Logs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: childId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: ID of the child
 *       - in: query
 *         name: activityType
 *         schema:
 *           type: string
 *           enum: [attendance, meal, nap, play, learning, hygiene, incident]
 *         description: Filter by activity type
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Filter logs from this date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Filter logs until this date
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Child activity logs retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Parent role required
 *       404:
 *         description: Child not found or does not belong to parent
 */
router.get("/parent/child/:childId", restrictToLoggedinUserOnly, getChildActivityLogsForParent);

/**
 * @swagger
 * /activity-logs:
 *   get:
 *     summary: Get activity logs
 *     description: Returns activity logs created by the caregiver with optional filters
 *     tags: [Activity Logs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: childId
 *         schema:
 *           type: string
 *         description: Filter by child ID
 *       - in: query
 *         name: activityType
 *         schema:
 *           type: string
 *           enum: [attendance, meal, nap, play, learning, hygiene, incident]
 *         description: Filter by activity type
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Filter logs from this date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Filter logs until this date
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Activity logs retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Caregiver role required
 */
router.get("/", restrictToLoggedinUserOnly, getActivityLogs);

/**
 * @swagger
 * /activity-logs/{id}:
 *   get:
 *     summary: Get activity log by ID
 *     description: Returns a single activity log by ID
 *     tags: [Activity Logs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Activity log ID
 *     responses:
 *       200:
 *         description: Activity log retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Caregiver role required
 *       404:
 *         description: Activity log not found
 */
router.get("/:id", restrictToLoggedinUserOnly, getActivityLogById);

/**
 * @swagger
 * /activity-logs:
 *   post:
 *     summary: Create activity log
 *     description: Create a new activity log for a child assigned to the caregiver
 *     tags: [Activity Logs]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - childId
 *               - activityType
 *             properties:
 *               childId:
 *                 type: string
 *                 format: uuid
 *                 description: ID of the child
 *               activityType:
 *                 type: string
 *                 enum: [attendance, meal, nap, play, learning, hygiene, incident]
 *                 description: Type of activity
 *               notes:
 *                 type: string
 *                 description: Observations or notes
 *               activityTime:
 *                 type: string
 *                 format: date-time
 *                 description: Time of the activity (defaults to current time)
 *               photo:
 *                 type: string
 *                 format: binary
 *                 description: Optional photo for the activity
 *     responses:
 *       201:
 *         description: Activity log created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied or child not assigned to caregiver
 */
router.post(
    "/",
    restrictToLoggedinUserOnly,
    uploadActivityPhoto,
    handleUploadError,
    validate(createActivityLogSchema),
    createActivityLog
);

/**
 * @swagger
 * /activity-logs/{id}:
 *   put:
 *     summary: Update activity log
 *     description: Update an existing activity log
 *     tags: [Activity Logs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Activity log ID
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               activityType:
 *                 type: string
 *                 enum: [attendance, meal, nap, play, learning, hygiene, incident]
 *               notes:
 *                 type: string
 *               activityTime:
 *                 type: string
 *                 format: date-time
 *               photo:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Activity log updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Activity log not found
 */
router.put(
    "/:id",
    restrictToLoggedinUserOnly,
    uploadActivityPhoto,
    handleUploadError,
    validate(updateActivityLogSchema),
    updateActivityLog
);

/**
 * @swagger
 * /activity-logs/{id}:
 *   delete:
 *     summary: Delete activity log
 *     description: Delete an activity log
 *     tags: [Activity Logs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Activity log ID
 *     responses:
 *       204:
 *         description: Activity log deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Activity log not found
 */
router.delete("/:id", restrictToLoggedinUserOnly, deleteActivityLog);

export default router;
