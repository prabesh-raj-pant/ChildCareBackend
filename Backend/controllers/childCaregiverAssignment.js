import logger from "../middlewares/logger.js";
import ChildCaregiverAssignment from "../models/childCaregiverAssignment.js";
import Child from "../models/child.js";
import CaregiverProfile from "../models/caregiverProfile.js";
import User from "../models/user.js";
import ParentProfile from "../models/parentProfile.js";
import { Op } from "sequelize";
import { createNotification } from "./notification.js";

/**
 * Middleware to check if user has Admin role
 */
export function requireAdmin(req, res, next) {
    if (req.user?.role !== "Admin") {
        return res.status(403).json({ error: "Access denied. Admin role required." });
    }
    next();
}

/**
 * Get all child-caregiver assignments
 * @route GET /assignments
 * @access Private (Admin only)
 */
export async function getAllAssignments(req, res) {
    try {
        const { isActive, childId, caregiverId, page = 1, limit = 20 } = req.query;
        
        const where = {};
        if (isActive !== undefined) {
            where.isActive = isActive === "true";
        }
        if (childId) {
            where.childId = childId;
        }
        if (caregiverId) {
            where.caregiverId = caregiverId;
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: assignments } = await ChildCaregiverAssignment.findAndCountAll({
            where,
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "dob", "gender"],
                    include: [{
                        model: ParentProfile,
                        as: "parent",
                        include: [{
                            model: User,
                            as: "user",
                            attributes: ["id", "firstName", "lastName", "email", "phoneNumber"]
                        }]
                    }]
                },
                {
                    model: CaregiverProfile,
                    as: "caregiver",
                    include: [{
                        model: User,
                        as: "user",
                        attributes: ["id", "firstName", "lastName", "email", "phoneNumber"]
                    }]
                },
                {
                    model: User,
                    as: "assignedByUser",
                    attributes: ["id", "firstName", "lastName", "email"]
                }
            ],
            order: [["createdAt", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        return res.json({
            message: "Assignments retrieved successfully",
            count,
            page: parseInt(page),
            totalPages: Math.ceil(count / parseInt(limit)),
            assignments
        });
    } catch (err) {
        logger.error({
            msg: "Get all assignments error",
            error: err?.message,
            stack: err?.stack,
            route: "/assignments",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get a single assignment by ID
 * @route GET /assignments/:id
 * @access Private (Admin only)
 */
export async function getAssignmentById(req, res) {
    try {
        const { id } = req.params;

        const assignment = await ChildCaregiverAssignment.findByPk(id, {
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "dob", "gender", "gradeClass", "allergies", "medicalConditions", "specialCareInstructions"],
                    include: [{
                        model: ParentProfile,
                        as: "parent",
                        include: [{
                            model: User,
                            as: "user",
                            attributes: ["id", "firstName", "lastName", "email", "phoneNumber"]
                        }]
                    }]
                },
                {
                    model: CaregiverProfile,
                    as: "caregiver",
                    include: [{
                        model: User,
                        as: "user",
                        attributes: ["id", "firstName", "lastName", "email", "phoneNumber"]
                    }]
                },
                {
                    model: User,
                    as: "assignedByUser",
                    attributes: ["id", "firstName", "lastName", "email"]
                }
            ]
        });

        if (!assignment) {
            return res.status(404).json({ error: "Assignment not found" });
        }

        return res.json({
            message: "Assignment retrieved successfully",
            assignment
        });
    } catch (err) {
        logger.error({
            msg: "Get assignment by ID error",
            error: err?.message,
            stack: err?.stack,
            route: "/assignments/:id",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Create a new child-caregiver assignment
 * @route POST /assignments
 * @access Private (Admin only)
 */
export async function createAssignment(req, res) {
    try {
        const adminUserId = req.user.id;
        const { childId, caregiverId, startDate, endDate, notes } = req.body;

        // Verify child exists
        const child = await Child.findByPk(childId);
        if (!child) {
            return res.status(404).json({ error: "Child not found" });
        }

        // Verify caregiver exists
        const caregiver = await CaregiverProfile.findByPk(caregiverId);
        if (!caregiver) {
            return res.status(404).json({ error: "Caregiver not found" });
        }

        // Check if an active assignment already exists for this child-caregiver pair
        const existingAssignment = await ChildCaregiverAssignment.findOne({
            where: {
                childId,
                caregiverId,
                isActive: true
            }
        });

        if (existingAssignment) {
            return res.status(409).json({ 
                error: "An active assignment already exists for this child-caregiver pair",
                existingAssignmentId: existingAssignment.id
            });
        }

        const assignment = await ChildCaregiverAssignment.create({
            childId,
            caregiverId,
            assignedBy: adminUserId,
            startDate: startDate || new Date(),
            endDate: endDate || null,
            notes,
            isActive: true
        });

        // Fetch the created assignment with associations
        const createdAssignment = await ChildCaregiverAssignment.findByPk(assignment.id, {
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "dob", "gender"]
                },
                {
                    model: CaregiverProfile,
                    as: "caregiver",
                    include: [{
                        model: User,
                        as: "user",
                        attributes: ["id", "firstName", "lastName", "email"]
                    }]
                },
                {
                    model: User,
                    as: "assignedByUser",
                    attributes: ["id", "firstName", "lastName", "email"]
                }
            ]
        });

        logger.info({
            msg: "Child-caregiver assignment created",
            assignmentId: assignment.id,
            childId,
            caregiverId,
            assignedBy: adminUserId
        });

        // Notify the caregiver about new child assignment
        try {
            const caregiverRecord = await CaregiverProfile.findByPk(caregiverId, {
                include: [{ model: User, as: "user", attributes: ["id"] }]
            });
            const childRecord = await Child.findByPk(childId, { attributes: ["fullName"] });
            if (caregiverRecord?.user?.id) {
                createNotification({
                    userId: caregiverRecord.user.id,
                    type: "child_assigned",
                    title: "New Child Assigned",
                    body: `${childRecord?.fullName || "A child"} has been assigned to you.`,
                    data: { assignmentId: assignment.id, childId, childName: childRecord?.fullName }
                });
            }
        } catch (notifErr) {
            logger.error({ msg: "Assignment notification error", error: notifErr?.message });
        }

        return res.status(201).json({
            message: "Assignment created successfully",
            assignment: createdAssignment
        });
    } catch (err) {
        logger.error({
            msg: "Create assignment error",
            error: err?.message,
            stack: err?.stack,
            route: "/assignments",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Update an existing assignment
 * @route PUT /assignments/:id
 * @access Private (Admin only)
 */
export async function updateAssignment(req, res) {
    try {
        const { id } = req.params;
        const { startDate, endDate, notes, isActive } = req.body;

        const assignment = await ChildCaregiverAssignment.findByPk(id);
        if (!assignment) {
            return res.status(404).json({ error: "Assignment not found" });
        }

        // If reactivating an assignment, check for conflicts
        if (isActive === true && !assignment.isActive) {
            const existingActiveAssignment = await ChildCaregiverAssignment.findOne({
                where: {
                    childId: assignment.childId,
                    caregiverId: assignment.caregiverId,
                    isActive: true,
                    id: { [Op.ne]: id }
                }
            });

            if (existingActiveAssignment) {
                return res.status(409).json({ 
                    error: "Cannot reactivate: An active assignment already exists for this child-caregiver pair",
                    existingAssignmentId: existingActiveAssignment.id
                });
            }
        }

        // Update fields
        if (startDate !== undefined) assignment.startDate = startDate;
        if (endDate !== undefined) assignment.endDate = endDate;
        if (notes !== undefined) assignment.notes = notes;
        if (isActive !== undefined) assignment.isActive = isActive;

        await assignment.save();

        // Fetch updated assignment with associations
        const updatedAssignment = await ChildCaregiverAssignment.findByPk(id, {
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "dob", "gender"]
                },
                {
                    model: CaregiverProfile,
                    as: "caregiver",
                    include: [{
                        model: User,
                        as: "user",
                        attributes: ["id", "firstName", "lastName", "email"]
                    }]
                },
                {
                    model: User,
                    as: "assignedByUser",
                    attributes: ["id", "firstName", "lastName", "email"]
                }
            ]
        });

        logger.info({
            msg: "Child-caregiver assignment updated",
            assignmentId: id,
            updatedBy: req.user.id
        });

        return res.json({
            message: "Assignment updated successfully",
            assignment: updatedAssignment
        });
    } catch (err) {
        logger.error({
            msg: "Update assignment error",
            error: err?.message,
            stack: err?.stack,
            route: "/assignments/:id",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Deactivate an assignment (soft delete)
 * @route DELETE /assignments/:id
 * @access Private (Admin only)
 */
export async function deactivateAssignment(req, res) {
    try {
        const { id } = req.params;

        const assignment = await ChildCaregiverAssignment.findByPk(id);
        if (!assignment) {
            return res.status(404).json({ error: "Assignment not found" });
        }

        if (!assignment.isActive) {
            return res.status(400).json({ error: "Assignment is already inactive" });
        }

        assignment.isActive = false;
        assignment.endDate = new Date();
        await assignment.save();

        logger.info({
            msg: "Child-caregiver assignment deactivated",
            assignmentId: id,
            deactivatedBy: req.user.id
        });

        return res.json({
            message: "Assignment deactivated successfully",
            assignment
        });
    } catch (err) {
        logger.error({
            msg: "Deactivate assignment error",
            error: err?.message,
            stack: err?.stack,
            route: "/assignments/:id",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get all assignments for a specific child
 * @route GET /assignments/child/:childId
 * @access Private (Admin only)
 */
export async function getAssignmentsByChild(req, res) {
    try {
        const { childId } = req.params;
        const { isActive } = req.query;

        // Verify child exists
        const child = await Child.findByPk(childId);
        if (!child) {
            return res.status(404).json({ error: "Child not found" });
        }

        const where = { childId };
        if (isActive !== undefined) {
            where.isActive = isActive === "true";
        }

        const assignments = await ChildCaregiverAssignment.findAll({
            where,
            include: [
                {
                    model: CaregiverProfile,
                    as: "caregiver",
                    include: [{
                        model: User,
                        as: "user",
                        attributes: ["id", "firstName", "lastName", "email", "phoneNumber"]
                    }]
                },
                {
                    model: User,
                    as: "assignedByUser",
                    attributes: ["id", "firstName", "lastName", "email"]
                }
            ],
            order: [["createdAt", "DESC"]]
        });

        return res.json({
            message: "Child assignments retrieved successfully",
            childId,
            count: assignments.length,
            assignments
        });
    } catch (err) {
        logger.error({
            msg: "Get assignments by child error",
            error: err?.message,
            stack: err?.stack,
            route: "/assignments/child/:childId",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get all assignments for a specific caregiver
 * @route GET /assignments/caregiver/:caregiverId
 * @access Private (Admin only)
 */
export async function getAssignmentsByCaregiver(req, res) {
    try {
        const { caregiverId } = req.params;
        const { isActive } = req.query;

        // Verify caregiver exists
        const caregiver = await CaregiverProfile.findByPk(caregiverId);
        if (!caregiver) {
            return res.status(404).json({ error: "Caregiver not found" });
        }

        const where = { caregiverId };
        if (isActive !== undefined) {
            where.isActive = isActive === "true";
        }

        const assignments = await ChildCaregiverAssignment.findAll({
            where,
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "dob", "gender", "gradeClass"],
                    include: [{
                        model: ParentProfile,
                        as: "parent",
                        include: [{
                            model: User,
                            as: "user",
                            attributes: ["id", "firstName", "lastName", "email", "phoneNumber"]
                        }]
                    }]
                },
                {
                    model: User,
                    as: "assignedByUser",
                    attributes: ["id", "firstName", "lastName", "email"]
                }
            ],
            order: [["createdAt", "DESC"]]
        });

        return res.json({
            message: "Caregiver assignments retrieved successfully",
            caregiverId,
            count: assignments.length,
            assignments
        });
    } catch (err) {
        logger.error({
            msg: "Get assignments by caregiver error",
            error: err?.message,
            stack: err?.stack,
            route: "/assignments/caregiver/:caregiverId",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Bulk assign children to a caregiver
 * @route POST /assignments/bulk
 * @access Private (Admin only)
 */
export async function bulkCreateAssignments(req, res) {
    try {
        const adminUserId = req.user.id;
        const { caregiverId, childIds, startDate, notes } = req.body;

        // Verify caregiver exists
        const caregiver = await CaregiverProfile.findByPk(caregiverId);
        if (!caregiver) {
            return res.status(404).json({ error: "Caregiver not found" });
        }

        // Verify all children exist
        const children = await Child.findAll({
            where: { id: childIds }
        });

        if (children.length !== childIds.length) {
            const foundIds = children.map(c => c.id);
            const notFoundIds = childIds.filter(id => !foundIds.includes(id));
            return res.status(404).json({ 
                error: "Some children not found",
                notFoundIds
            });
        }

        // Check for existing active assignments
        const existingAssignments = await ChildCaregiverAssignment.findAll({
            where: {
                caregiverId,
                childId: childIds,
                isActive: true
            }
        });

        if (existingAssignments.length > 0) {
            const existingChildIds = existingAssignments.map(a => a.childId);
            return res.status(409).json({
                error: "Some children already have active assignments with this caregiver",
                existingChildIds
            });
        }

        // Create assignments
        const assignmentsData = childIds.map(childId => ({
            childId,
            caregiverId,
            assignedBy: adminUserId,
            startDate: startDate || new Date(),
            notes,
            isActive: true
        }));

        const createdAssignments = await ChildCaregiverAssignment.bulkCreate(assignmentsData);

        logger.info({
            msg: "Bulk child-caregiver assignments created",
            caregiverId,
            childIds,
            count: createdAssignments.length,
            assignedBy: adminUserId
        });

        return res.status(201).json({
            message: "Bulk assignments created successfully",
            count: createdAssignments.length,
            assignments: createdAssignments
        });
    } catch (err) {
        logger.error({
            msg: "Bulk create assignments error",
            error: err?.message,
            stack: err?.stack,
            route: "/assignments/bulk",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}
