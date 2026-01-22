import express from "express";
import Joi from "joi";
import {
    getAllChildren,
    getChildById,
    createChild,
    updateChild,
    deleteChild,
    addPickupAuthorization,
    updatePickupAuthorization,
    deletePickupAuthorization
} from "../controllers/child.js";
import { restrictToLoggedinUserOnly } from "../middlewares/auth.js";

const router = express.Router();

// Validation helper
function validate(schema) {
    return (req, res, next) => {
        const { error } = schema.validate(req.body);
        if (error) return res.status(400).json({ error: error.details[0].message });
        next();
    };
}

// Child validation schemas
const createChildSchema = Joi.object({
    fullName: Joi.string().min(1).max(200).required(),
    dob: Joi.date().iso().required(),
    gender: Joi.string().valid("Male", "Female", "Other").required(),
    gradeClass: Joi.string().allow("", null).optional(),
    allergies: Joi.string().allow("", null).optional(),
    medicalConditions: Joi.string().allow("", null).optional(),
    specialCareInstructions: Joi.string().allow("", null).optional(),
    pickupAuthorizations: Joi.array().items(
        Joi.object({
            authorizedPersonName: Joi.string().min(1).max(200).required(),
            authorizedPersonPhone: Joi.string().min(6).max(30).required(),
            relationship: Joi.string().min(1).max(100).required(),
            idProofType: Joi.string().allow("", null).optional(),
            idProofPhotoUrl: Joi.string().uri().allow("", null).optional(),
            consentDaycarePolicies: Joi.boolean().optional(),
            emergencyMedicalConsent: Joi.boolean().optional()
        })
    ).optional()
});

const updateChildSchema = Joi.object({
    fullName: Joi.string().min(1).max(200).optional(),
    dob: Joi.date().iso().optional(),
    gender: Joi.string().valid("Male", "Female", "Other").optional(),
    gradeClass: Joi.string().allow("", null).optional(),
    allergies: Joi.string().allow("", null).optional(),
    medicalConditions: Joi.string().allow("", null).optional(),
    specialCareInstructions: Joi.string().allow("", null).optional()
});

const createPickupAuthSchema = Joi.object({
    authorizedPersonName: Joi.string().min(1).max(200).required(),
    authorizedPersonPhone: Joi.string().min(6).max(30).required(),
    relationship: Joi.string().min(1).max(100).required(),
    idProofType: Joi.string().allow("", null).optional(),
    idProofPhotoUrl: Joi.string().uri().allow("", null).optional(),
    consentDaycarePolicies: Joi.boolean().optional(),
    emergencyMedicalConsent: Joi.boolean().optional()
});

const updatePickupAuthSchema = Joi.object({
    authorizedPersonName: Joi.string().min(1).max(200).optional(),
    authorizedPersonPhone: Joi.string().min(6).max(30).optional(),
    relationship: Joi.string().min(1).max(100).optional(),
    idProofType: Joi.string().allow("", null).optional(),
    consentDaycarePolicies: Joi.boolean().optional(),
    emergencyMedicalConsent: Joi.boolean().optional()
});

/**
 * @swagger
 * /children:
 *   get:
 *     summary: Get all children
 *     description: Returns all children for the authenticated parent
 *     tags: [Children]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Children retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Parent role required
 *       404:
 *         description: Parent profile not found
 */
router.get("/", restrictToLoggedinUserOnly, getAllChildren);

/**
 * @swagger
 * /children/{id}:
 *   get:
 *     summary: Get child by ID
 *     description: Returns a specific child by ID for the authenticated parent
 *     tags: [Children]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Child ID
 *     responses:
 *       200:
 *         description: Child retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Parent role required
 *       404:
 *         description: Child not found
 */
router.get("/:id", restrictToLoggedinUserOnly, getChildById);

/**
 * @swagger
 * /children:
 *   post:
 *     summary: Create a new child
 *     description: Creates a new child for the authenticated parent
 *     tags: [Children]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - fullName
 *               - dob
 *               - gender
 *             properties:
 *               fullName:
 *                 type: string
 *               dob:
 *                 type: string
 *                 format: date
 *               gender:
 *                 type: string
 *                 enum: [Male, Female, Other]
 *               gradeClass:
 *                 type: string
 *               allergies:
 *                 type: string
 *               medicalConditions:
 *                 type: string
 *               specialCareInstructions:
 *                 type: string
 *               pickupAuthorizations:
 *                 type: array
 *     responses:
 *       201:
 *         description: Child created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Parent role required
 */
router.post("/", restrictToLoggedinUserOnly, validate(createChildSchema), createChild);

/**
 * @swagger
 * /children/{id}:
 *   put:
 *     summary: Update a child
 *     description: Updates a child's information
 *     tags: [Children]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Child ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Child updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Parent role required
 *       404:
 *         description: Child not found
 */
router.put("/:id", restrictToLoggedinUserOnly, validate(updateChildSchema), updateChild);

/**
 * @swagger
 * /children/{id}:
 *   delete:
 *     summary: Delete a child
 *     description: Deletes a child and all associated pickup authorizations
 *     tags: [Children]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Child ID
 *     responses:
 *       200:
 *         description: Child deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Parent role required
 *       404:
 *         description: Child not found
 */
router.delete("/:id", restrictToLoggedinUserOnly, deleteChild);

/**
 * @swagger
 * /children/{id}/pickup-authorizations:
 *   post:
 *     summary: Add pickup authorization
 *     description: Adds a new pickup authorization for a child
 *     tags: [Children]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Child ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - authorizedPersonName
 *               - authorizedPersonPhone
 *               - relationship
 *     responses:
 *       201:
 *         description: Pickup authorization added successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Parent role required
 *       404:
 *         description: Child not found
 */
router.post("/:id/pickup-authorizations", restrictToLoggedinUserOnly, validate(createPickupAuthSchema), addPickupAuthorization);

/**
 * @swagger
 * /children/{childId}/pickup-authorizations/{authId}:
 *   put:
 *     summary: Update pickup authorization
 *     description: Updates an existing pickup authorization
 *     tags: [Children]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: childId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Child ID
 *       - in: path
 *         name: authId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Pickup Authorization ID
 *     responses:
 *       200:
 *         description: Pickup authorization updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Parent role required
 *       404:
 *         description: Child or pickup authorization not found
 */
router.put("/:childId/pickup-authorizations/:authId", restrictToLoggedinUserOnly, validate(updatePickupAuthSchema), updatePickupAuthorization);

/**
 * @swagger
 * /children/{childId}/pickup-authorizations/{authId}:
 *   delete:
 *     summary: Delete pickup authorization
 *     description: Deletes a pickup authorization
 *     tags: [Children]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: childId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Child ID
 *       - in: path
 *         name: authId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Pickup Authorization ID
 *     responses:
 *       200:
 *         description: Pickup authorization deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied - Parent role required
 *       404:
 *         description: Child or pickup authorization not found
 */
router.delete("/:childId/pickup-authorizations/:authId", restrictToLoggedinUserOnly, deletePickupAuthorization);

export default router;
