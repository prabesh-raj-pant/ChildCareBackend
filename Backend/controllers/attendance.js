import logger from "../middlewares/logger.js";
import Attendance from "../models/attendance.js";
import ChildCaregiverAssignment from "../models/childCaregiverAssignment.js";
import CaregiverProfile from "../models/caregiverProfile.js";
import Child from "../models/child.js";
import ParentProfile from "../models/parentProfile.js";
import User from "../models/user.js";
import { Op } from "sequelize";
import { generateFileApiUrl } from "./file.js";
import { createNotification } from "./notification.js";

/**
 * Get attendance statuses available
 * @route GET /attendance/statuses
 * @access Private (Caregiver)
 */
export async function getAttendanceStatuses(req, res) {
    try {
        const statuses = [
            { value: "present", label: "Present", description: "Child is present for the day" },
            { value: "absent", label: "Absent", description: "Child is absent for the day" },
            { value: "late", label: "Late", description: "Child arrived late" },
            { value: "excused", label: "Excused", description: "Child has an excused absence" },
            { value: "half-day", label: "Half Day", description: "Child attended for half day" }
        ];

        return res.json({
            message: "Attendance statuses retrieved successfully",
            statuses
        });
    } catch (err) {
        logger.error({
            msg: "Get attendance statuses error",
            error: err?.message,
            stack: err?.stack,
            route: "/attendance/statuses",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Mark attendance for a child
 * @route POST /attendance
 * @access Private (Caregiver only)
 */
export async function markAttendance(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        // Verify user is a caregiver
        if (userRole !== "Caregiver") {
            return res.status(403).json({ error: "Access denied. Caregiver role required." });
        }

        const { childId, date, status, checkInTime, checkOutTime, notes } = req.body;

        // Get caregiver profile
        const caregiverProfile = await CaregiverProfile.findOne({
            where: { userId }
        });

        if (!caregiverProfile) {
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
            return res.status(403).json({ 
                error: "You are not authorized to mark attendance for this child. Child is not assigned to you." 
            });
        }

        // Check if attendance already exists for this child on this date
        const existingAttendance = await Attendance.findOne({
            where: {
                childId,
                date
            }
        });

        if (existingAttendance) {
            return res.status(409).json({ 
                error: "Attendance already marked for this child on this date. Use PUT to update." 
            });
        }

        // Create attendance record
        const attendance = await Attendance.create({
            childId,
            caregiverId: caregiverProfile.id,
            date,
            status: status || "present",
            checkInTime: checkInTime || null,
            checkOutTime: checkOutTime || null,
            notes: notes || null
        });

        // Fetch with associations for response
        const attendanceWithDetails = await Attendance.findByPk(attendance.id, {
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "dob", "gender", "gradeClass", "photoUrl"]
                },
                {
                    model: CaregiverProfile,
                    as: "caregiver",
                    include: [{
                        model: User,
                        as: "user",
                        attributes: ["id", "firstName", "lastName"]
                    }]
                }
            ]
        });

        logger.info({
            msg: "Attendance marked successfully",
            attendanceId: attendance.id,
            childId,
            date,
            status,
            caregiverId: caregiverProfile.id
        });

        // Notify parent about check-in / check-out
        try {
            const childRecord = await Child.findByPk(childId, {
                include: [{ model: ParentProfile, as: "parent" }]
            });
            if (childRecord?.parent?.userId) {
                const caregiverUser = await User.findByPk(userId, { attributes: ["firstName", "lastName"] });
                const caregiverName = `${caregiverUser?.firstName || "Caregiver"} ${caregiverUser?.lastName || ""}`.trim();

                if (checkInTime) {
                    createNotification({
                        userId: childRecord.parent.userId,
                        type: "child_checked_in",
                        title: "Child Checked In",
                        body: `${childRecord.fullName} has been checked in at ${checkInTime} by ${caregiverName}.`,
                        data: { attendanceId: attendance.id, childId, childName: childRecord.fullName, checkInTime, date }
                    });
                }
                if (checkOutTime) {
                    createNotification({
                        userId: childRecord.parent.userId,
                        type: "child_checked_out",
                        title: "Child Checked Out",
                        body: `${childRecord.fullName} has been checked out at ${checkOutTime} by ${caregiverName}.`,
                        data: { attendanceId: attendance.id, childId, childName: childRecord.fullName, checkOutTime, date }
                    });
                }
            }
        } catch (notifErr) {
            logger.error({ msg: "Attendance notification error", error: notifErr?.message });
        }

        return res.status(201).json({
            message: "Attendance marked successfully",
            attendance: attendanceWithDetails
        });
    } catch (err) {
        logger.error({
            msg: "Mark attendance error",
            error: err?.message,
            stack: err?.stack,
            route: "/attendance",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Bulk mark attendance for multiple children
 * @route POST /attendance/bulk
 * @access Private (Caregiver only)
 */
export async function bulkMarkAttendance(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        // Verify user is a caregiver
        if (userRole !== "Caregiver") {
            return res.status(403).json({ error: "Access denied. Caregiver role required." });
        }

        const { date, attendanceRecords } = req.body;

        // Get caregiver profile
        const caregiverProfile = await CaregiverProfile.findOne({
            where: { userId }
        });

        if (!caregiverProfile) {
            return res.status(404).json({ error: "Caregiver profile not found" });
        }

        // Get all assigned children for this caregiver
        const assignments = await ChildCaregiverAssignment.findAll({
            where: {
                caregiverId: caregiverProfile.id,
                isActive: true
            }
        });

        const assignedChildIds = assignments.map(a => a.childId);

        // Validate all children in the request are assigned to this caregiver
        const requestedChildIds = attendanceRecords.map(r => r.childId);
        const unauthorizedChildren = requestedChildIds.filter(id => !assignedChildIds.includes(id));

        if (unauthorizedChildren.length > 0) {
            return res.status(403).json({
                error: "Some children are not assigned to you",
                unauthorizedChildIds: unauthorizedChildren
            });
        }

        // Check for existing attendance records
        const existingRecords = await Attendance.findAll({
            where: {
                childId: { [Op.in]: requestedChildIds },
                date
            }
        });

        const existingChildIds = existingRecords.map(r => r.childId);

        // Prepare records to create (excluding those that already exist)
        const recordsToCreate = attendanceRecords
            .filter(r => !existingChildIds.includes(r.childId))
            .map(r => ({
                childId: r.childId,
                caregiverId: caregiverProfile.id,
                date,
                status: r.status || "present",
                checkInTime: r.checkInTime || null,
                checkOutTime: r.checkOutTime || null,
                notes: r.notes || null
            }));

        // Bulk create attendance records
        const createdRecords = await Attendance.bulkCreate(recordsToCreate);

        logger.info({
            msg: "Bulk attendance marked successfully",
            date,
            createdCount: createdRecords.length,
            skippedCount: existingChildIds.length,
            caregiverId: caregiverProfile.id
        });

        return res.status(201).json({
            message: "Bulk attendance marked successfully",
            created: createdRecords.length,
            skipped: existingChildIds.length,
            skippedChildIds: existingChildIds
        });
    } catch (err) {
        logger.error({
            msg: "Bulk mark attendance error",
            error: err?.message,
            stack: err?.stack,
            route: "/attendance/bulk",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Update attendance record
 * @route PUT /attendance/:id
 * @access Private (Caregiver only)
 */
export async function updateAttendance(req, res) {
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

        // Find the attendance record
        const attendance = await Attendance.findByPk(id);

        if (!attendance) {
            return res.status(404).json({ error: "Attendance record not found" });
        }

        // Verify the attendance was marked by this caregiver or child is assigned
        const assignment = await ChildCaregiverAssignment.findOne({
            where: {
                childId: attendance.childId,
                caregiverId: caregiverProfile.id,
                isActive: true
            }
        });

        if (!assignment) {
            return res.status(403).json({ 
                error: "You are not authorized to update this attendance record." 
            });
        }

        const { status, checkInTime, checkOutTime, notes } = req.body;

        // Update the record
        await attendance.update({
            status: status !== undefined ? status : attendance.status,
            checkInTime: checkInTime !== undefined ? checkInTime : attendance.checkInTime,
            checkOutTime: checkOutTime !== undefined ? checkOutTime : attendance.checkOutTime,
            notes: notes !== undefined ? notes : attendance.notes
        });

        // Fetch with associations for response
        const updatedAttendance = await Attendance.findByPk(attendance.id, {
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "dob", "gender", "gradeClass", "photoUrl"]
                },
                {
                    model: CaregiverProfile,
                    as: "caregiver",
                    include: [{
                        model: User,
                        as: "user",
                        attributes: ["id", "firstName", "lastName"]
                    }]
                }
            ]
        });

        logger.info({
            msg: "Attendance updated successfully",
            attendanceId: id,
            caregiverId: caregiverProfile.id
        });

        // Notify parent about updated check-in / check-out
        try {
            const childRecord = await Child.findByPk(attendance.childId, {
                include: [{ model: ParentProfile, as: "parent" }]
            });
            if (childRecord?.parent?.userId) {
                const caregiverUser = await User.findByPk(userId, { attributes: ["firstName", "lastName"] });
                const caregiverName = `${caregiverUser?.firstName || "Caregiver"} ${caregiverUser?.lastName || ""}`.trim();

                if (checkInTime !== undefined && checkInTime) {
                    createNotification({
                        userId: childRecord.parent.userId,
                        type: "child_checked_in",
                        title: "Child Checked In",
                        body: `${childRecord.fullName} has been checked in at ${checkInTime} by ${caregiverName}.`,
                        data: { attendanceId: id, childId: attendance.childId, childName: childRecord.fullName, checkInTime }
                    });
                }
                if (checkOutTime !== undefined && checkOutTime) {
                    createNotification({
                        userId: childRecord.parent.userId,
                        type: "child_checked_out",
                        title: "Child Checked Out",
                        body: `${childRecord.fullName} has been checked out at ${checkOutTime} by ${caregiverName}.`,
                        data: { attendanceId: id, childId: attendance.childId, childName: childRecord.fullName, checkOutTime }
                    });
                }
            }
        } catch (notifErr) {
            logger.error({ msg: "Attendance update notification error", error: notifErr?.message });
        }

        return res.json({
            message: "Attendance updated successfully",
            attendance: updatedAttendance
        });
    } catch (err) {
        logger.error({
            msg: "Update attendance error",
            error: err?.message,
            stack: err?.stack,
            route: `/attendance/${req.params.id}`,
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get attendance records by date
 * @route GET /attendance/date/:date
 * @access Private (Caregiver)
 */
export async function getAttendanceByDate(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        const { date } = req.params;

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

        // Get assigned children
        const assignments = await ChildCaregiverAssignment.findAll({
            where: {
                caregiverId: caregiverProfile.id,
                isActive: true
            },
            include: [{
                model: Child,
                as: "child",
                attributes: ["id", "fullName", "dob", "gender", "gradeClass", "photoUrl"]
            }]
        });

        const assignedChildIds = assignments.map(a => a.childId);

        // Get attendance records for the date
        const attendanceRecords = await Attendance.findAll({
            where: {
                childId: { [Op.in]: assignedChildIds },
                date
            },
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "dob", "gender", "gradeClass", "photoUrl"]
                }
            ]
        });

        // Create a map of childId to attendance record
        const attendanceMap = {};
        attendanceRecords.forEach(record => {
            attendanceMap[record.childId] = record;
        });

        // Build response with all assigned children showing attendance status
        const childrenAttendance = assignments.map(assignment => {
            const child = assignment.child.toJSON ? assignment.child.toJSON() : { ...assignment.child };
            const attendance = attendanceMap[child.id];

            return {
                childId: child.id,
                fullName: child.fullName,
                dob: child.dob,
                gender: child.gender,
                gradeClass: child.gradeClass,
                photoUrl: child.photoUrl,
                photoApiUrl: generateFileApiUrl(child.photoUrl),
                attendance: attendance ? {
                    id: attendance.id,
                    status: attendance.status,
                    checkInTime: attendance.checkInTime,
                    checkOutTime: attendance.checkOutTime,
                    notes: attendance.notes,
                    markedAt: attendance.createdAt
                } : null,
                isMarked: !!attendance
            };
        });

        const markedCount = childrenAttendance.filter(c => c.isMarked).length;
        const unmarkedCount = childrenAttendance.filter(c => !c.isMarked).length;

        return res.json({
            message: "Attendance retrieved successfully",
            date,
            summary: {
                total: childrenAttendance.length,
                marked: markedCount,
                unmarked: unmarkedCount,
                present: attendanceRecords.filter(r => r.status === "present").length,
                absent: attendanceRecords.filter(r => r.status === "absent").length,
                late: attendanceRecords.filter(r => r.status === "late").length,
                excused: attendanceRecords.filter(r => r.status === "excused").length,
                halfDay: attendanceRecords.filter(r => r.status === "half-day").length
            },
            children: childrenAttendance
        });
    } catch (err) {
        logger.error({
            msg: "Get attendance by date error",
            error: err?.message,
            stack: err?.stack,
            route: `/attendance/date/${req.params.date}`,
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get attendance history for a child
 * @route GET /attendance/child/:childId
 * @access Private (Caregiver or Parent)
 */
export async function getChildAttendanceHistory(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        const { childId } = req.params;
        const { startDate, endDate, page = 1, limit = 30 } = req.query;

        // Verify access
        if (userRole === "Caregiver") {
            // Get caregiver profile
            const caregiverProfile = await CaregiverProfile.findOne({
                where: { userId }
            });

            if (!caregiverProfile) {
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
                return res.status(403).json({ 
                    error: "You are not authorized to view attendance for this child." 
                });
            }
        } else if (userRole === "Parent") {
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
                return res.status(403).json({ 
                    error: "You are not authorized to view attendance for this child." 
                });
            }
        } else {
            return res.status(403).json({ error: "Access denied." });
        }

        // Build query
        const where = { childId };

        if (startDate && endDate) {
            where.date = {
                [Op.between]: [startDate, endDate]
            };
        } else if (startDate) {
            where.date = {
                [Op.gte]: startDate
            };
        } else if (endDate) {
            where.date = {
                [Op.lte]: endDate
            };
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: attendanceRecords } = await Attendance.findAndCountAll({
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
                    include: [{
                        model: User,
                        as: "user",
                        attributes: ["id", "firstName", "lastName"]
                    }]
                }
            ],
            order: [["date", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        // Calculate summary statistics
        const allRecords = await Attendance.findAll({ where, attributes: ["status"] });
        const summary = {
            total: allRecords.length,
            present: allRecords.filter(r => r.status === "present").length,
            absent: allRecords.filter(r => r.status === "absent").length,
            late: allRecords.filter(r => r.status === "late").length,
            excused: allRecords.filter(r => r.status === "excused").length,
            halfDay: allRecords.filter(r => r.status === "half-day").length
        };

        return res.json({
            message: "Attendance history retrieved successfully",
            childId,
            count,
            page: parseInt(page),
            totalPages: Math.ceil(count / parseInt(limit)),
            summary,
            attendance: attendanceRecords
        });
    } catch (err) {
        logger.error({
            msg: "Get child attendance history error",
            error: err?.message,
            stack: err?.stack,
            route: `/attendance/child/${req.params.childId}`,
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Delete attendance record
 * @route DELETE /attendance/:id
 * @access Private (Caregiver only)
 */
export async function deleteAttendance(req, res) {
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

        // Find the attendance record
        const attendance = await Attendance.findByPk(id);

        if (!attendance) {
            return res.status(404).json({ error: "Attendance record not found" });
        }

        // Verify the child is assigned to this caregiver
        const assignment = await ChildCaregiverAssignment.findOne({
            where: {
                childId: attendance.childId,
                caregiverId: caregiverProfile.id,
                isActive: true
            }
        });

        if (!assignment) {
            return res.status(403).json({ 
                error: "You are not authorized to delete this attendance record." 
            });
        }

        await attendance.destroy();

        logger.info({
            msg: "Attendance deleted successfully",
            attendanceId: id,
            caregiverId: caregiverProfile.id
        });

        return res.json({
            message: "Attendance record deleted successfully"
        });
    } catch (err) {
        logger.error({
            msg: "Delete attendance error",
            error: err?.message,
            stack: err?.stack,
            route: `/attendance/${req.params.id}`,
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get attendance report by date range (Admin)
 * @route GET /attendance/report
 * @access Private (Admin only)
 */
export async function getAttendanceReport(req, res) {
    try {
        const userRole = req.user.role;

        if (userRole !== "Admin") {
            return res.status(403).json({ error: "Access denied. Admin role required." });
        }

        const { startDate, endDate, caregiverId, childId, page = 1, limit = 50 } = req.query;

        const where = {};

        if (startDate && endDate) {
            where.date = {
                [Op.between]: [startDate, endDate]
            };
        } else if (startDate) {
            where.date = {
                [Op.gte]: startDate
            };
        } else if (endDate) {
            where.date = {
                [Op.lte]: endDate
            };
        }

        if (caregiverId) {
            where.caregiverId = caregiverId;
        }

        if (childId) {
            where.childId = childId;
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: attendanceRecords } = await Attendance.findAndCountAll({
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
                    model: CaregiverProfile,
                    as: "caregiver",
                    include: [{
                        model: User,
                        as: "user",
                        attributes: ["id", "firstName", "lastName", "email"]
                    }]
                }
            ],
            order: [["date", "DESC"], ["createdAt", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        // Calculate overall statistics
        const allRecords = await Attendance.findAll({ where, attributes: ["status"] });
        const summary = {
            total: allRecords.length,
            present: allRecords.filter(r => r.status === "present").length,
            absent: allRecords.filter(r => r.status === "absent").length,
            late: allRecords.filter(r => r.status === "late").length,
            excused: allRecords.filter(r => r.status === "excused").length,
            halfDay: allRecords.filter(r => r.status === "half-day").length
        };

        return res.json({
            message: "Attendance report retrieved successfully",
            count,
            page: parseInt(page),
            totalPages: Math.ceil(count / parseInt(limit)),
            summary,
            attendance: attendanceRecords
        });
    } catch (err) {
        logger.error({
            msg: "Get attendance report error",
            error: err?.message,
            stack: err?.stack,
            route: "/attendance/report",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Admin: Get all attendance records (all children, all time)
 * @route GET /admin/attendance
 * @access Private (Admin only)
 */
export async function adminGetAllAttendance(req, res) {
    try {
        const userRole = req.user.role;

        if (userRole !== "Admin") {
            return res.status(403).json({ error: "Access denied. Admin role required." });
        }

        const { startDate, endDate, caregiverId, childId, status, page = 1, limit = 50 } = req.query;

        const where = {};

        if (startDate && endDate) {
            where.date = {
                [Op.between]: [startDate, endDate]
            };
        } else if (startDate) {
            where.date = {
                [Op.gte]: startDate
            };
        } else if (endDate) {
            where.date = {
                [Op.lte]: endDate
            };
        }

        if (caregiverId) {
            where.caregiverId = caregiverId;
        }

        if (childId) {
            where.childId = childId;
        }

        if (status) {
            where.status = status;
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: attendanceRecords } = await Attendance.findAndCountAll({
            where,
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "dob", "gender", "gradeClass", "photoUrl"],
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
                        attributes: ["id", "firstName", "lastName", "email"]
                    }]
                }
            ],
            order: [["date", "DESC"], ["createdAt", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        // Calculate overall statistics
        const allRecords = await Attendance.findAll({ where, attributes: ["status"] });
        const summary = {
            total: allRecords.length,
            present: allRecords.filter(r => r.status === "present").length,
            absent: allRecords.filter(r => r.status === "absent").length,
            late: allRecords.filter(r => r.status === "late").length,
            excused: allRecords.filter(r => r.status === "excused").length,
            halfDay: allRecords.filter(r => r.status === "half-day").length
        };

        return res.json({
            message: "All attendance records retrieved successfully",
            count,
            page: parseInt(page),
            totalPages: Math.ceil(count / parseInt(limit)),
            summary,
            attendance: attendanceRecords
        });
    } catch (err) {
        logger.error({
            msg: "Admin get all attendance error",
            error: err?.message,
            stack: err?.stack,
            route: "/admin/attendance",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Admin: Get attendance for a specific date (all children)
 * @route GET /admin/attendance/date/:date
 * @access Private (Admin only)
 */
export async function adminGetAttendanceByDate(req, res) {
    try {
        const userRole = req.user.role;

        if (userRole !== "Admin") {
            return res.status(403).json({ error: "Access denied. Admin role required." });
        }

        const { date } = req.params;

        // Get all children
        const allChildren = await Child.findAll({
            attributes: ["id", "fullName", "dob", "gender", "gradeClass", "photoUrl"],
            include: [{
                model: ParentProfile,
                as: "parent",
                include: [{
                    model: User,
                    as: "user",
                    attributes: ["id", "firstName", "lastName", "email", "phoneNumber"]
                }]
            }]
        });

        // Get attendance records for the date
        const attendanceRecords = await Attendance.findAll({
            where: { date },
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "dob", "gender", "gradeClass", "photoUrl"]
                },
                {
                    model: CaregiverProfile,
                    as: "caregiver",
                    include: [{
                        model: User,
                        as: "user",
                        attributes: ["id", "firstName", "lastName"]
                    }]
                }
            ]
        });

        // Create a map of childId to attendance record
        const attendanceMap = {};
        attendanceRecords.forEach(record => {
            attendanceMap[record.childId] = record;
        });

        // Build response with all children showing attendance status
        const childrenAttendance = allChildren.map(child => {
            const childData = child.toJSON ? child.toJSON() : { ...child };
            const attendance = attendanceMap[childData.id];

            return {
                childId: childData.id,
                fullName: childData.fullName,
                dob: childData.dob,
                gender: childData.gender,
                gradeClass: childData.gradeClass,
                photoUrl: childData.photoUrl,
                parent: childData.parent,
                attendance: attendance ? {
                    id: attendance.id,
                    status: attendance.status,
                    checkInTime: attendance.checkInTime,
                    checkOutTime: attendance.checkOutTime,
                    notes: attendance.notes,
                    markedBy: attendance.caregiver,
                    markedAt: attendance.createdAt
                } : null,
                isMarked: !!attendance
            };
        });

        const markedCount = childrenAttendance.filter(c => c.isMarked).length;
        const unmarkedCount = childrenAttendance.filter(c => !c.isMarked).length;

        return res.json({
            message: "Attendance for date retrieved successfully",
            date,
            summary: {
                total: childrenAttendance.length,
                marked: markedCount,
                unmarked: unmarkedCount,
                present: attendanceRecords.filter(r => r.status === "present").length,
                absent: attendanceRecords.filter(r => r.status === "absent").length,
                late: attendanceRecords.filter(r => r.status === "late").length,
                excused: attendanceRecords.filter(r => r.status === "excused").length,
                halfDay: attendanceRecords.filter(r => r.status === "half-day").length
            },
            children: childrenAttendance
        });
    } catch (err) {
        logger.error({
            msg: "Admin get attendance by date error",
            error: err?.message,
            stack: err?.stack,
            route: `/admin/attendance/date/${req.params.date}`,
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Admin: Get attendance statistics/dashboard
 * @route GET /admin/attendance/stats
 * @access Private (Admin only)
 */
export async function adminGetAttendanceStats(req, res) {
    try {
        const userRole = req.user.role;

        if (userRole !== "Admin") {
            return res.status(403).json({ error: "Access denied. Admin role required." });
        }

        const { startDate, endDate } = req.query;

        const where = {};
        if (startDate && endDate) {
            where.date = {
                [Op.between]: [startDate, endDate]
            };
        }

        // Get total counts
        const totalRecords = await Attendance.count({ where });
        const presentCount = await Attendance.count({ where: { ...where, status: "present" } });
        const absentCount = await Attendance.count({ where: { ...where, status: "absent" } });
        const lateCount = await Attendance.count({ where: { ...where, status: "late" } });
        const excusedCount = await Attendance.count({ where: { ...where, status: "excused" } });
        const halfDayCount = await Attendance.count({ where: { ...where, status: "half-day" } });

        // Get unique children count
        const uniqueChildren = await Attendance.count({
            where,
            distinct: true,
            col: "childId"
        });

        // Get today's attendance
        const today = new Date().toISOString().split("T")[0];
        const todayRecords = await Attendance.count({ where: { date: today } });
        const todayPresent = await Attendance.count({ where: { date: today, status: "present" } });
        const todayAbsent = await Attendance.count({ where: { date: today, status: "absent" } });
        const todayLate = await Attendance.count({ where: { date: today, status: "late" } });

        // Get total children count
        const totalChildren = await Child.count();

        // Calculate attendance rate
        const attendanceRate = totalRecords > 0 
            ? ((presentCount + lateCount + halfDayCount) / totalRecords * 100).toFixed(2)
            : 0;

        return res.json({
            message: "Attendance statistics retrieved successfully",
            stats: {
                overall: {
                    totalRecords,
                    present: presentCount,
                    absent: absentCount,
                    late: lateCount,
                    excused: excusedCount,
                    halfDay: halfDayCount,
                    uniqueChildren,
                    attendanceRate: `${attendanceRate}%`
                },
                today: {
                    date: today,
                    totalChildren,
                    marked: todayRecords,
                    unmarked: totalChildren - todayRecords,
                    present: todayPresent,
                    absent: todayAbsent,
                    late: todayLate
                }
            }
        });
    } catch (err) {
        logger.error({
            msg: "Admin get attendance stats error",
            error: err?.message,
            stack: err?.stack,
            route: "/admin/attendance/stats",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Admin: Delete attendance record
 * @route DELETE /admin/attendance/:id
 * @access Private (Admin only)
 */
export async function adminDeleteAttendance(req, res) {
    try {
        const userRole = req.user.role;

        if (userRole !== "Admin") {
            return res.status(403).json({ error: "Access denied. Admin role required." });
        }

        const { id } = req.params;

        const attendance = await Attendance.findByPk(id);

        if (!attendance) {
            return res.status(404).json({ error: "Attendance record not found" });
        }

        await attendance.destroy();

        logger.info({
            msg: "Admin deleted attendance record",
            attendanceId: id,
            deletedBy: req.user.id
        });

        return res.json({
            message: "Attendance record deleted successfully"
        });
    } catch (err) {
        logger.error({
            msg: "Admin delete attendance error",
            error: err?.message,
            stack: err?.stack,
            route: `/admin/attendance/${req.params.id}`,
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}
