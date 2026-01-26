import express from "express";
import Joi from "joi";
import {
    getAllAssignments,
    getAssignmentById,
    createAssignment,
    updateAssignment,
    deactivateAssignment,
    getAssignmentsByChild,
    getAssignmentsByCaregiver,
    bulkCreateAssignments,
    requireAdmin
} from "../controllers/childCaregiverAssignment.js";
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

// Validation schemas
const createAssignmentSchema = Joi.object({
    childId: Joi.string().uuid().required(),
    caregiverId: Joi.string().uuid().required(),
    startDate: Joi.date().iso().optional(),
    endDate: Joi.date().iso().optional().allow(null),
    notes: Joi.string().max(1000).optional().allow("", null)
});

const updateAssignmentSchema = Joi.object({
    startDate: Joi.date().iso().optional(),
    endDate: Joi.date().iso().optional().allow(null),
    notes: Joi.string().max(1000).optional().allow("", null),
    isActive: Joi.boolean().optional()
});

const bulkAssignmentSchema = Joi.object({
    caregiverId: Joi.string().uuid().required(),
    childIds: Joi.array().items(Joi.string().uuid()).min(1).required(),
    startDate: Joi.date().iso().optional(),
    notes: Joi.string().max(1000).optional().allow("", null)
});

/**
 * @swagger
 * tags:
 *   name: Child-Caregiver Assignments
 *   description: Admin endpoints for managing child-caregiver assignments
 */

/**
 * @swagger
 * /assignments:
 *   get:
 *     summary: Get all child-caregiver assignments
 *     tags: [Child-Caregiver Assignments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active status
 *       - in: query
 *         name: childId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by child ID
 *       - in: query
 *         name: caregiverId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by caregiver ID
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Items per page
 *     responses:
 *       200:
 *         description: List of assignments
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Admin role required
 */
router.get("/", getAllAssignments);

/**
 * @swagger
 * /assignments/bulk:
 *   post:
 *     summary: Bulk assign multiple children to a caregiver
 *     tags: [Child-Caregiver Assignments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - caregiverId
 *               - childIds
 *             properties:
 *               caregiverId:
 *                 type: string
 *                 format: uuid
 *               childIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: uuid
 *               startDate:
 *                 type: string
 *                 format: date
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Bulk assignments created
 *       400:
 *         description: Validation error
 *       404:
 *         description: Caregiver or some children not found
 *       409:
 *         description: Some children already have active assignments
 */
router.post("/bulk", validate(bulkAssignmentSchema), bulkCreateAssignments);

/**
 * @swagger
 * /assignments/child/{childId}:
 *   get:
 *     summary: Get all assignments for a specific child
 *     tags: [Child-Caregiver Assignments]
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
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active status
 *     responses:
 *       200:
 *         description: List of assignments for the child
 *       404:
 *         description: Child not found
 */
router.get("/child/:childId", getAssignmentsByChild);

/**
 * @swagger
 * /assignments/caregiver/{caregiverId}:
 *   get:
 *     summary: Get all assignments for a specific caregiver
 *     tags: [Child-Caregiver Assignments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: caregiverId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active status
 *     responses:
 *       200:
 *         description: List of assignments for the caregiver
 *       404:
 *         description: Caregiver not found
 */
router.get("/caregiver/:caregiverId", getAssignmentsByCaregiver);

/**
 * @swagger
 * /assignments/{id}:
 *   get:
 *     summary: Get a specific assignment by ID
 *     tags: [Child-Caregiver Assignments]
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
 *         description: Assignment details
 *       404:
 *         description: Assignment not found
 */
router.get("/:id", getAssignmentById);

/**
 * @swagger
 * /assignments:
 *   post:
 *     summary: Create a new child-caregiver assignment
 *     tags: [Child-Caregiver Assignments]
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
 *               - caregiverId
 *             properties:
 *               childId:
 *                 type: string
 *                 format: uuid
 *               caregiverId:
 *                 type: string
 *                 format: uuid
 *               startDate:
 *                 type: string
 *                 format: date
 *               endDate:
 *                 type: string
 *                 format: date
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Assignment created
 *       400:
 *         description: Validation error
 *       404:
 *         description: Child or caregiver not found
 *       409:
 *         description: Active assignment already exists
 */
router.post("/", validate(createAssignmentSchema), createAssignment);

/**
 * @swagger
 * /assignments/{id}:
 *   put:
 *     summary: Update an existing assignment
 *     tags: [Child-Caregiver Assignments]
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
 *               startDate:
 *                 type: string
 *                 format: date
 *               endDate:
 *                 type: string
 *                 format: date
 *               notes:
 *                 type: string
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Assignment updated
 *       404:
 *         description: Assignment not found
 *       409:
 *         description: Cannot reactivate - conflict with existing active assignment
 */
router.put("/:id", validate(updateAssignmentSchema), updateAssignment);

/**
 * @swagger
 * /assignments/{id}:
 *   delete:
 *     summary: Deactivate an assignment (soft delete)
 *     tags: [Child-Caregiver Assignments]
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
 *         description: Assignment deactivated
 *       400:
 *         description: Assignment is already inactive
 *       404:
 *         description: Assignment not found
 */
router.delete("/:id", deactivateAssignment);

export default router;
