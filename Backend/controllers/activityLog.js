import logger from "../middlewares/logger.js";
import crypto from "crypto";
import fs from "fs";

// Import models
import ActivityLog from "../models/activityLog.js";
import ChildCaregiverAssignment from "../models/childCaregiverAssignment.js";
import CaregiverProfile from "../models/caregiverProfile.js";
import Child from "../models/child.js";
import SecureFile from "../models/secureFile.js";
import ParentProfile from "../models/parentProfile.js";
import User from "../models/user.js";
import { generateFileApiUrl } from "./file.js";
import { deleteFile } from "../middlewares/upload.js";
import { createNotification } from "./notification.js";

/**
 * Calculate file hash for integrity verification
 */
function calculateFileHash(filePath) {
    return new Promise((resolve, reject) => {
        const hash = crypto.createHash("sha256");
        const stream = fs.createReadStream(filePath);
        stream.on("error", reject);
        stream.on("data", chunk => hash.update(chunk));
        stream.on("end", () => resolve(hash.digest("hex")));
    });
}

/**
 * Get assigned children for a caregiver
 * Returns list of children assigned to the logged-in caregiver
 * @route GET /activity-logs/assigned-children
 * @access Private (Caregiver only)
 */
export async function getAssignedChildren(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        // Verify user is a caregiver
        if (userRole !== "Caregiver") {
            return res.status(403).json({ error: "Access denied. Caregiver role required." });
        }

        // Get caregiver profile
        const caregiverProfile = await CaregiverProfile.findOne({
            where: { userId }
        });

        if (!caregiverProfile) {
            return res.status(404).json({ error: "Caregiver profile not found" });
        }

        // Get active child assignments
        const assignments = await ChildCaregiverAssignment.findAll({
            where: {
                caregiverId: caregiverProfile.id,
                isActive: true
            },
            include: [{
                model: Child,
                as: "child",
                attributes: ["id", "fullName", "dob", "gender", "gradeClass", "photoUrl"]
            }],
            order: [["createdAt", "DESC"]]
        });

        // Transform to include photo API URLs
        const children = assignments.map(assignment => {
            const child = assignment.child.toJSON ? assignment.child.toJSON() : { ...assignment.child };
            return {
                id: child.id,
                fullName: child.fullName,
                dob: child.dob,
                gender: child.gender,
                gradeClass: child.gradeClass,
                photoUrl: child.photoUrl,
                photoApiUrl: generateFileApiUrl(child.photoUrl),
                assignmentId: assignment.id,
                assignedAt: assignment.createdAt
            };
        });

        return res.json({
            message: "Assigned children retrieved successfully",
            children
        });
    } catch (err) {
        logger.error({
            msg: "Get assigned children error",
            error: err?.message,
            stack: err?.stack,
            route: "/activity-logs/assigned-children",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Create activity log for a child
 * @route POST /activity-logs
 * @access Private (Caregiver only)
 */
export async function createActivityLog(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        // Verify user is a caregiver
        if (userRole !== "Caregiver") {
            return res.status(403).json({ error: "Access denied. Caregiver role required." });
        }

        const { childId, activityType, notes, activityTime } = req.body;

        // Get caregiver profile
        const caregiverProfile = await CaregiverProfile.findOne({
            where: { userId }
        });

        if (!caregiverProfile) {
            // Delete uploaded file if exists
            if (req.file) await deleteFile(req.file.path);
            return res.status(404).json({ error: "Caregiver profile not found" });
        }

        // Verify child is assigned to this caregiver
        const assignment = await ChildCaregiverAssignment.findOne({
            where: {
                childId,
                caregiverId: caregiverProfile.id,
                isActive: true
            }
        });

        if (!assignment) {
            // Delete uploaded file if exists
            if (req.file) await deleteFile(req.file.path);
            return res.status(403).json({ 
                error: "You are not authorized to log activities for this child. Child is not assigned to you." 
            });
        }

        // Handle photo upload if provided
        let photoFileId = null;
        if (req.file) {
            // Calculate file hash
            const fileHash = await calculateFileHash(req.file.path);

            // Create secure file record
            const secureFile = await SecureFile.create({
                originalName: req.file.originalname,
                storedName: req.file.filename,
                fileCategory: "general",
                mimeType: req.file.mimetype,
                fileSize: req.file.size,
                uploadedBy: userId,
                entityType: "ActivityLog",
                entityId: null, // Will update after activity log creation
                fileHash,
                accessLevel: "caregiver"
            });

            photoFileId = secureFile.id;
        }

        // Create activity log
        const activityLog = await ActivityLog.create({
            childId,
            caregiverId: caregiverProfile.id,
            activityType,
            notes: notes || null,
            photoUrl: photoFileId,
            activityTime: activityTime || new Date()
        });

        // Update secure file with entity ID
        if (photoFileId) {
            await SecureFile.update(
                { entityId: activityLog.id },
                { where: { id: photoFileId } }
            );
        }

        // Fetch the created activity with child info
        const createdLog = await ActivityLog.findByPk(activityLog.id, {
            include: [{
                model: Child,
                as: "child",
                attributes: ["id", "fullName", "photoUrl"]
            }]
        });

        const responseData = createdLog.toJSON ? createdLog.toJSON() : { ...createdLog };
        responseData.photoApiUrl = generateFileApiUrl(responseData.photoUrl);
        if (responseData.child) {
            responseData.child.photoApiUrl = generateFileApiUrl(responseData.child.photoUrl);
        }

        // Notify the parent about the new activity
        try {
            const childRecord = await Child.findByPk(childId, {
                include: [{ model: ParentProfile, as: "parent" }]
            });
            if (childRecord?.parent?.userId) {
                const caregiverUser = await User.findByPk(userId, { attributes: ["firstName", "lastName"] });
                createNotification({
                    userId: childRecord.parent.userId,
                    type: "activity_added",
                    title: "New Activity Logged",
                    body: `${caregiverUser?.firstName || "Caregiver"} logged a ${activityType} activity for ${childRecord.fullName}.`,
                    data: { activityLogId: activityLog.id, childId, activityType, childName: childRecord.fullName }
                });
            }
        } catch (notifErr) {
            logger.error({ msg: "Activity notification error", error: notifErr?.message });
        }

        return res.status(201).json({
            message: "Activity log created successfully",
            activityLog: responseData
        });
    } catch (err) {
        logger.error({
            msg: "Create activity log error",
            error: err?.message,
            stack: err?.stack,
            route: "POST /activity-logs",
            userId: req.user?.id
        });
        // Clean up uploaded file on error
        if (req.file) await deleteFile(req.file.path);
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get activity logs created by the caregiver
 * @route GET /activity-logs
 * @access Private (Caregiver only)
 */
export async function getActivityLogs(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        // Verify user is a caregiver
        if (userRole !== "Caregiver") {
            return res.status(403).json({ error: "Access denied. Caregiver role required." });
        }

        const { childId, activityType, startDate, endDate, page = 1, limit = 20 } = req.query;

        // Get caregiver profile
        const caregiverProfile = await CaregiverProfile.findOne({
            where: { userId }
        });

        if (!caregiverProfile) {
            return res.status(404).json({ error: "Caregiver profile not found" });
        }

        // Build filter conditions
        const where = { caregiverId: caregiverProfile.id };

        if (childId) {
            // Verify child is assigned to this caregiver
            const assignment = await ChildCaregiverAssignment.findOne({
                where: {
                    childId,
                    caregiverId: caregiverProfile.id,
                    isActive: true
                }
            });

            if (!assignment) {
                return res.status(403).json({ 
                    error: "You are not authorized to view logs for this child." 
                });
            }
            where.childId = childId;
        }

        if (activityType) {
            where.activityType = activityType;
        }

        // Date range filter
        if (startDate || endDate) {
            const { Op } = (await import("sequelize")).default;
            where.activityTime = {};
            if (startDate) {
                where.activityTime[Op.gte] = new Date(startDate);
            }
            if (endDate) {
                where.activityTime[Op.lte] = new Date(endDate);
            }
        }

        // Pagination
        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: activityLogs } = await ActivityLog.findAndCountAll({
            where,
            include: [{
                model: Child,
                as: "child",
                attributes: ["id", "fullName", "photoUrl"]
            }],
            order: [["activityTime", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        // Transform to include photo API URLs
        const logs = activityLogs.map(log => {
            const logData = log.toJSON ? log.toJSON() : { ...log };
            logData.photoApiUrl = generateFileApiUrl(logData.photoUrl);
            if (logData.child) {
                logData.child.photoApiUrl = generateFileApiUrl(logData.child.photoUrl);
            }
            return logData;
        });

        return res.json({
            message: "Activity logs retrieved successfully",
            activityLogs: logs,
            pagination: {
                total: count,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(count / parseInt(limit))
            }
        });
    } catch (err) {
        logger.error({
            msg: "Get activity logs error",
            error: err?.message,
            stack: err?.stack,
            route: "GET /activity-logs",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get a single activity log by ID
 * @route GET /activity-logs/:id
 * @access Private (Caregiver only)
 */
export async function getActivityLogById(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        const { id } = req.params;

        // Verify user is a caregiver
        if (userRole !== "Caregiver") {
            return res.status(403).json({ error: "Access denied. Caregiver role required." });
        }

        // Get caregiver profile
        const caregiverProfile = await CaregiverProfile.findOne({
            where: { userId }
        });

        if (!caregiverProfile) {
            return res.status(404).json({ error: "Caregiver profile not found" });
        }

        // Get activity log
        const activityLog = await ActivityLog.findOne({
            where: {
                id,
                caregiverId: caregiverProfile.id
            },
            include: [{
                model: Child,
                as: "child",
                attributes: ["id", "fullName", "dob", "gender", "gradeClass", "photoUrl"]
            }]
        });

        if (!activityLog) {
            return res.status(404).json({ error: "Activity log not found" });
        }

        const logData = activityLog.toJSON ? activityLog.toJSON() : { ...activityLog };
        logData.photoApiUrl = generateFileApiUrl(logData.photoUrl);
        if (logData.child) {
            logData.child.photoApiUrl = generateFileApiUrl(logData.child.photoUrl);
        }

        return res.json({
            message: "Activity log retrieved successfully",
            activityLog: logData
        });
    } catch (err) {
        logger.error({
            msg: "Get activity log by ID error",
            error: err?.message,
            stack: err?.stack,
            route: "GET /activity-logs/:id",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Update an activity log
 * @route PUT /activity-logs/:id
 * @access Private (Caregiver only)
 */
export async function updateActivityLog(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        const { id } = req.params;

        // Verify user is a caregiver
        if (userRole !== "Caregiver") {
            if (req.file) await deleteFile(req.file.path);
            return res.status(403).json({ error: "Access denied. Caregiver role required." });
        }

        const { activityType, notes, activityTime } = req.body;

        // Get caregiver profile
        const caregiverProfile = await CaregiverProfile.findOne({
            where: { userId }
        });

        if (!caregiverProfile) {
            if (req.file) await deleteFile(req.file.path);
            return res.status(404).json({ error: "Caregiver profile not found" });
        }

        // Get activity log
        const activityLog = await ActivityLog.findOne({
            where: {
                id,
                caregiverId: caregiverProfile.id
            }
        });

        if (!activityLog) {
            if (req.file) await deleteFile(req.file.path);
            return res.status(404).json({ error: "Activity log not found" });
        }

        // Handle photo upload if provided
        let photoFileId = activityLog.photoUrl;
        if (req.file) {
            // Calculate file hash
            const fileHash = await calculateFileHash(req.file.path);

            // Create secure file record
            const secureFile = await SecureFile.create({
                originalName: req.file.originalname,
                storedName: req.file.filename,
                fileCategory: "general",
                mimeType: req.file.mimetype,
                fileSize: req.file.size,
                uploadedBy: userId,
                entityType: "ActivityLog",
                entityId: activityLog.id,
                fileHash,
                accessLevel: "caregiver"
            });

            photoFileId = secureFile.id;
        }

        // Update activity log
        await activityLog.update({
            activityType: activityType || activityLog.activityType,
            notes: notes !== undefined ? notes : activityLog.notes,
            photoUrl: photoFileId,
            activityTime: activityTime || activityLog.activityTime
        });

        // Fetch updated log with child info
        const updatedLog = await ActivityLog.findByPk(activityLog.id, {
            include: [{
                model: Child,
                as: "child",
                attributes: ["id", "fullName", "photoUrl"]
            }]
        });

        const logData = updatedLog.toJSON ? updatedLog.toJSON() : { ...updatedLog };
        logData.photoApiUrl = generateFileApiUrl(logData.photoUrl);
        if (logData.child) {
            logData.child.photoApiUrl = generateFileApiUrl(logData.child.photoUrl);
        }

        return res.json({
            message: "Activity log updated successfully",
            activityLog: logData
        });
    } catch (err) {
        logger.error({
            msg: "Update activity log error",
            error: err?.message,
            stack: err?.stack,
            route: "PUT /activity-logs/:id",
            userId: req.user?.id
        });
        if (req.file) await deleteFile(req.file.path);
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Delete an activity log
 * @route DELETE /activity-logs/:id
 * @access Private (Caregiver only)
 */
export async function deleteActivityLog(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        const { id } = req.params;

        // Verify user is a caregiver
        if (userRole !== "Caregiver") {
            return res.status(403).json({ error: "Access denied. Caregiver role required." });
        }

        // Get caregiver profile
        const caregiverProfile = await CaregiverProfile.findOne({
            where: { userId }
        });

        if (!caregiverProfile) {
            return res.status(404).json({ error: "Caregiver profile not found" });
        }

        // Get activity log
        const activityLog = await ActivityLog.findOne({
            where: {
                id,
                caregiverId: caregiverProfile.id
            }
        });

        if (!activityLog) {
            return res.status(404).json({ error: "Activity log not found" });
        }

        // Delete the activity log
        await activityLog.destroy();

        return res.status(204).send();
    } catch (err) {
        logger.error({
            msg: "Delete activity log error",
            error: err?.message,
            stack: err?.stack,
            route: "DELETE /activity-logs/:id",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get activity types enum values
 * @route GET /activity-logs/types
 * @access Private (Caregiver only)
 */
export async function getActivityTypes(req, res) {
    try {
        const activityTypes = [
            { value: "attendance", label: "Attendance" },
            { value: "meal", label: "Meal" },
            { value: "nap", label: "Nap" },
            { value: "play", label: "Play" },
            { value: "learning", label: "Learning" },
            { value: "hygiene", label: "Hygiene" },
            { value: "incident", label: "Incident" }
        ];

        return res.json({
            message: "Activity types retrieved successfully",
            activityTypes
        });
    } catch (err) {
        logger.error({
            msg: "Get activity types error",
            error: err?.message,
            stack: err?.stack,
            route: "GET /activity-logs/types"
        });
        return res.status(500).json({ error: "Server error" });
    }
}

/**
 * Get activity logs for a parent's child
 * Parents can view all activity logs for their own children
 * @route GET /activity-logs/parent/child/:childId
 * @access Private (Parent only)
 */
export async function getChildActivityLogsForParent(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        const { childId } = req.params;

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

        // Verify child belongs to this parent
        const child = await Child.findOne({
            where: {
                id: childId,
                parentId: parentProfile.id
            }
        });

        if (!child) {
            return res.status(404).json({ error: "Child not found or does not belong to you." });
        }

        const { activityType, startDate, endDate, page = 1, limit = 20 } = req.query;

        // Build filter conditions
        const where = { childId };

        if (activityType) {
            where.activityType = activityType;
        }

        // Date range filter
        if (startDate || endDate) {
            const { Op } = (await import("sequelize")).default;
            where.activityTime = {};
            if (startDate) {
                where.activityTime[Op.gte] = new Date(startDate);
            }
            if (endDate) {
                where.activityTime[Op.lte] = new Date(endDate);
            }
        }

        // Pagination
        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: activityLogs } = await ActivityLog.findAndCountAll({
            where,
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "photoUrl"]
                },
                {
                    model: CaregiverProfile,
                    as: "caregiver",
                    attributes: ["id", "userId"],
                    include: [{
                        model: User,
                        as: "user",
                        attributes: ["firstName", "lastName", "profilePhotoUrl"]
                    }]
                }
            ],
            order: [["activityTime", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        // Transform to include photo API URLs
        const logs = activityLogs.map(log => {
            const logData = log.toJSON ? log.toJSON() : { ...log };
            logData.photoApiUrl = generateFileApiUrl(logData.photoUrl);
            if (logData.child) {
                logData.child.photoApiUrl = generateFileApiUrl(logData.child.photoUrl);
            }
            if (logData.caregiver?.user) {
                logData.caregiver.user.profilePhotoApiUrl = generateFileApiUrl(logData.caregiver.user.profilePhotoUrl);
            }
            return logData;
        });

        return res.json({
            message: "Child activity logs retrieved successfully",
            child: {
                id: child.id,
                fullName: child.fullName
            },
            activityLogs: logs,
            pagination: {
                total: count,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(count / parseInt(limit))
            }
        });
    } catch (err) {
        logger.error({
            msg: "Get child activity logs for parent error",
            error: err?.message,
            stack: err?.stack,
            route: "GET /activity-logs/parent/child/:childId",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}
