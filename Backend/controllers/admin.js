import logger from "../middlewares/logger.js";
import User from "../models/user.js";
import ParentProfile from "../models/parentProfile.js";
import CaregiverProfile from "../models/caregiverProfile.js";
import CaregiverProfessionalDetails from "../models/caregiverProfessionalDetails.js";
import CaregiverCertification from "../models/caregiverCertification.js";
import Child from "../models/child.js";
import PickupAuthorization from "../models/pickupAuthorization.js";
import ActivityLog from "../models/activityLog.js";
import SecureFile from "../models/secureFile.js";
import ChildCaregiverAssignment from "../models/childCaregiverAssignment.js";
import { Op } from "sequelize";
import sequelize from "../connection.js";
import bcrypt from "bcrypt";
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

// ==================== USER MANAGEMENT ====================

/**
 * Get all users with optional filtering and pagination
 * @route GET /admin/users
 * @access Private (Admin only)
 */
export async function getAllUsers(req, res) {
    try {
        const { role, isActive, search, page = 1, limit = 20 } = req.query;

        const where = {};
        if (role) where.role = role;
        if (isActive !== undefined) where.isActive = isActive === "true";
        if (search) {
            where[Op.or] = [
                { firstName: { [Op.iLike]: `%${search}%` } },
                { lastName: { [Op.iLike]: `%${search}%` } },
                { email: { [Op.iLike]: `%${search}%` } },
                { phoneNumber: { [Op.iLike]: `%${search}%` } }
            ];
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: users } = await User.findAndCountAll({
            where,
            attributes: { exclude: ["password"] },
            order: [["createdAt", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        return res.json({
            message: "Users retrieved successfully",
            count,
            page: parseInt(page),
            totalPages: Math.ceil(count / parseInt(limit)),
            users
        });
    } catch (err) {
        logger.error({ msg: "Admin get all users error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get a single user by ID
 * @route GET /admin/users/:id
 * @access Private (Admin only)
 */
export async function getUserById(req, res) {
    try {
        const { id } = req.params;

        const user = await User.findByPk(id, {
            attributes: { exclude: ["password"] },
            include: [
                {
                    model: ParentProfile,
                    as: "parentProfile",
                    include: [{
                        model: Child,
                        as: "children",
                        include: [{ model: PickupAuthorization, as: "pickupAuthorizations" }]
                    }]
                },
                {
                    model: CaregiverProfile,
                    as: "caregiverProfile",
                    include: [
                        { model: CaregiverProfessionalDetails, as: "professionalDetails" },
                        { model: CaregiverCertification, as: "certifications" }
                    ]
                }
            ]
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        return res.json({
            message: "User retrieved successfully",
            user
        });
    } catch (err) {
        logger.error({ msg: "Admin get user by ID error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Create a new user (any role)
 * @route POST /admin/users
 * @access Private (Admin only)
 */
export async function createUser(req, res) {
    try {
        const { firstName, middleName, lastName, age, address, phoneNumber, email, password, role } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({
            where: { [Op.or]: [{ email }, { phoneNumber }] }
        });

        if (existingUser) {
            return res.status(409).json({ error: "User with this email or phone number already exists" });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create user
        const user = await User.create({
            firstName,
            middleName,
            lastName,
            age,
            address,
            phoneNumber,
            email,
            password: hashedPassword,
            role: role || "Parent",
            isActive: true
        });

        // Create role-specific profile
        if (user.role === "Parent") {
            await ParentProfile.create({ userId: user.id });
        } else if (user.role === "Caregiver") {
            await CaregiverProfile.create({ userId: user.id });
        }

        const createdUser = await User.findByPk(user.id, {
            attributes: { exclude: ["password"] }
        });

        logger.info({ msg: "Admin created user", userId: user.id, role: user.role, createdBy: req.user.id });

        return res.status(201).json({
            message: "User created successfully",
            user: createdUser
        });
    } catch (err) {
        logger.error({ msg: "Admin create user error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Update a user
 * @route PUT /admin/users/:id
 * @access Private (Admin only)
 */
export async function updateUser(req, res) {
    try {
        const { id } = req.params;
        const { firstName, middleName, lastName, age, address, phoneNumber, email, role, isActive } = req.body;

        const user = await User.findByPk(id);
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Check for duplicate email/phone if changing
        if (email && email !== user.email) {
            const existing = await User.findOne({ where: { email, id: { [Op.ne]: id } } });
            if (existing) return res.status(409).json({ error: "Email already in use" });
        }
        if (phoneNumber && phoneNumber !== user.phoneNumber) {
            const existing = await User.findOne({ where: { phoneNumber, id: { [Op.ne]: id } } });
            if (existing) return res.status(409).json({ error: "Phone number already in use" });
        }

        // Handle role change
        const oldRole = user.role;
        if (role && role !== oldRole) {
            // Create new profile for new role if needed
            if (role === "Parent") {
                const existingProfile = await ParentProfile.findOne({ where: { userId: id } });
                if (!existingProfile) await ParentProfile.create({ userId: id });
            } else if (role === "Caregiver") {
                const existingProfile = await CaregiverProfile.findOne({ where: { userId: id } });
                if (!existingProfile) await CaregiverProfile.create({ userId: id });
            }
        }

        // Update fields
        if (firstName !== undefined) user.firstName = firstName;
        if (middleName !== undefined) user.middleName = middleName;
        if (lastName !== undefined) user.lastName = lastName;
        if (age !== undefined) user.age = age;
        if (address !== undefined) user.address = address;
        if (phoneNumber !== undefined) user.phoneNumber = phoneNumber;
        if (email !== undefined) user.email = email;
        if (role !== undefined) user.role = role;
        if (isActive !== undefined) user.isActive = isActive;

        await user.save();

        const updatedUser = await User.findByPk(id, { attributes: { exclude: ["password"] } });

        logger.info({ msg: "Admin updated user", userId: id, updatedBy: req.user.id });

        return res.json({
            message: "User updated successfully",
            user: updatedUser
        });
    } catch (err) {
        logger.error({ msg: "Admin update user error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Reset user password
 * @route POST /admin/users/:id/reset-password
 * @access Private (Admin only)
 */
export async function resetUserPassword(req, res) {
    try {
        const { id } = req.params;
        const { newPassword } = req.body;

        const user = await User.findByPk(id);
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        user.password = await bcrypt.hash(newPassword, 12);
        await user.save();

        logger.info({ msg: "Admin reset user password", userId: id, resetBy: req.user.id });

        return res.json({ message: "Password reset successfully" });
    } catch (err) {
        logger.error({ msg: "Admin reset password error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Delete a user (soft delete by setting isActive = false)
 * @route DELETE /admin/users/:id
 * @access Private (Admin only)
 */
export async function deleteUser(req, res) {
    try {
        const { id } = req.params;
        const { permanent } = req.query;

        const user = await User.findByPk(id);
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Prevent deleting yourself
        if (id === req.user.id) {
            return res.status(400).json({ error: "Cannot delete your own account" });
        }

        if (permanent === "true") {
            await user.destroy();
            logger.info({ msg: "Admin permanently deleted user", userId: id, deletedBy: req.user.id });
            return res.json({ message: "User permanently deleted" });
        } else {
            user.isActive = false;
            await user.save();
            logger.info({ msg: "Admin deactivated user", userId: id, deletedBy: req.user.id });
            return res.json({ message: "User deactivated successfully" });
        }
    } catch (err) {
        logger.error({ msg: "Admin delete user error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

// ==================== PARENT MANAGEMENT ====================

/**
 * Get all parents with their profiles
 * @route GET /admin/parents
 * @access Private (Admin only)
 */
export async function getAllParents(req, res) {
    try {
        const { search, page = 1, limit = 20 } = req.query;

        const userWhere = { role: "Parent" };
        if (search) {
            userWhere[Op.or] = [
                { firstName: { [Op.iLike]: `%${search}%` } },
                { lastName: { [Op.iLike]: `%${search}%` } },
                { email: { [Op.iLike]: `%${search}%` } }
            ];
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: parents } = await ParentProfile.findAndCountAll({
            include: [{
                model: User,
                as: "user",
                where: userWhere,
                attributes: { exclude: ["password"] }
            }, {
                model: Child,
                as: "children",
                include: [{ model: PickupAuthorization, as: "pickupAuthorizations" }]
            }],
            order: [[{ model: User, as: "user" }, "createdAt", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        return res.json({
            message: "Parents retrieved successfully",
            count,
            page: parseInt(page),
            totalPages: Math.ceil(count / parseInt(limit)),
            parents
        });
    } catch (err) {
        logger.error({ msg: "Admin get all parents error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

// ==================== CAREGIVER MANAGEMENT ====================

/**
 * Get all caregivers with their profiles
 * @route GET /admin/caregivers
 * @access Private (Admin only)
 */
export async function getAllCaregivers(req, res) {
    try {
        const { search, page = 1, limit = 20 } = req.query;

        const offset = (parseInt(page) - 1) * parseInt(limit);

        // Build the user where clause
        const userWhere = { role: "Caregiver" };
        if (search) {
            userWhere[Op.or] = [
                { firstName: { [Op.iLike]: `%${search}%` } },
                { lastName: { [Op.iLike]: `%${search}%` } },
                { email: { [Op.iLike]: `%${search}%` } }
            ];
        }

        // First get the count with a simpler query
        const count = await CaregiverProfile.count({
            include: [{
                model: User,
                as: "user",
                where: userWhere,
                required: true
            }]
        });

        // Then get the paginated results
        const caregivers = await CaregiverProfile.findAll({
            include: [{
                model: User,
                as: "user",
                where: userWhere,
                attributes: { exclude: ["password"] },
                required: true
            }, {
                model: CaregiverProfessionalDetails,
                as: "professionalDetails",
                required: false
            }, {
                model: CaregiverCertification,
                as: "certifications",
                required: false
            }, {
                model: ChildCaregiverAssignment,
                as: "childAssignments",
                where: { isActive: true },
                required: false,
                include: [{ model: Child, as: "child", attributes: ["id", "fullName"] }]
            }],
            order: [["createdAt", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        return res.json({
            message: "Caregivers retrieved successfully",
            count,
            page: parseInt(page),
            totalPages: Math.ceil(count / parseInt(limit)),
            caregivers
        });
    } catch (err) {
        logger.error({ msg: "Admin get all caregivers error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Update caregiver professional details
 * @route PUT /admin/caregivers/:id/professional-details
 * @access Private (Admin only)
 */
export async function updateCaregiverProfessionalDetails(req, res) {
    try {
        const { id } = req.params; // caregiver profile ID
        const { centerName, role, experience, ageGroupHandled, bio } = req.body;

        const caregiver = await CaregiverProfile.findByPk(id);
        if (!caregiver) {
            return res.status(404).json({ error: "Caregiver not found" });
        }

        let details = await CaregiverProfessionalDetails.findOne({ where: { caregiverId: id } });

        if (details) {
            if (centerName !== undefined) details.centerName = centerName;
            if (role !== undefined) details.role = role;
            if (experience !== undefined) details.experience = experience;
            if (ageGroupHandled !== undefined) details.ageGroupHandled = ageGroupHandled;
            if (bio !== undefined) details.bio = bio;
            await details.save();
        } else {
            details = await CaregiverProfessionalDetails.create({
                caregiverId: id,
                centerName,
                role,
                experience,
                ageGroupHandled,
                bio
            });
        }

        return res.json({
            message: "Professional details updated successfully",
            professionalDetails: details
        });
    } catch (err) {
        logger.error({ msg: "Admin update caregiver details error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

// ==================== CHILDREN MANAGEMENT ====================

/**
 * Get all children across all parents
 * @route GET /admin/children
 * @access Private (Admin only)
 */
export async function getAllChildren(req, res) {
    try {
        const { search, gender, page = 1, limit = 20 } = req.query;

        const where = {};
        if (search) {
            where.fullName = { [Op.iLike]: `%${search}%` };
        }
        if (gender) {
            where.gender = gender;
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: children } = await Child.findAndCountAll({
            where,
            include: [{
                model: ParentProfile,
                as: "parent",
                include: [{
                    model: User,
                    as: "user",
                    attributes: ["id", "firstName", "lastName", "email", "phoneNumber"]
                }]
            }, {
                model: PickupAuthorization,
                as: "pickupAuthorizations"
            }, {
                model: ChildCaregiverAssignment,
                as: "caregiverAssignments",
                where: { isActive: true },
                required: false,
                include: [{
                    model: CaregiverProfile,
                    as: "caregiver",
                    include: [{ model: User, as: "user", attributes: ["id", "firstName", "lastName"] }]
                }]
            }],
            order: [["createdAt", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        return res.json({
            message: "Children retrieved successfully",
            count,
            page: parseInt(page),
            totalPages: Math.ceil(count / parseInt(limit)),
            children
        });
    } catch (err) {
        logger.error({ msg: "Admin get all children error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get a single child by ID
 * @route GET /admin/children/:id
 * @access Private (Admin only)
 */
export async function getChildById(req, res) {
    try {
        const { id } = req.params;

        const child = await Child.findByPk(id, {
            include: [{
                model: ParentProfile,
                as: "parent",
                include: [{ model: User, as: "user", attributes: { exclude: ["password"] } }]
            }, {
                model: PickupAuthorization,
                as: "pickupAuthorizations"
            }, {
                model: ChildCaregiverAssignment,
                as: "caregiverAssignments",
                include: [{
                    model: CaregiverProfile,
                    as: "caregiver",
                    include: [{ model: User, as: "user", attributes: ["id", "firstName", "lastName", "email", "phoneNumber"] }]
                }, {
                    model: User,
                    as: "assignedByUser",
                    attributes: ["id", "firstName", "lastName"]
                }]
            }, {
                model: ActivityLog,
                as: "activityLogs",
                limit: 10,
                order: [["activityTime", "DESC"]]
            }]
        });

        if (!child) {
            return res.status(404).json({ error: "Child not found" });
        }

        return res.json({
            message: "Child retrieved successfully",
            child
        });
    } catch (err) {
        logger.error({ msg: "Admin get child by ID error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Update a child
 * @route PUT /admin/children/:id
 * @access Private (Admin only)
 */
export async function updateChild(req, res) {
    try {
        const { id } = req.params;
        const { fullName, dob, gender, gradeClass, allergies, medicalConditions, specialCareInstructions } = req.body;

        const child = await Child.findByPk(id);
        if (!child) {
            return res.status(404).json({ error: "Child not found" });
        }

        if (fullName !== undefined) child.fullName = fullName;
        if (dob !== undefined) child.dob = dob;
        if (gender !== undefined) child.gender = gender;
        if (gradeClass !== undefined) child.gradeClass = gradeClass;
        if (allergies !== undefined) child.allergies = allergies;
        if (medicalConditions !== undefined) child.medicalConditions = medicalConditions;
        if (specialCareInstructions !== undefined) child.specialCareInstructions = specialCareInstructions;

        await child.save();

        logger.info({ msg: "Admin updated child", childId: id, updatedBy: req.user.id });

        return res.json({
            message: "Child updated successfully",
            child
        });
    } catch (err) {
        logger.error({ msg: "Admin update child error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Delete a child
 * @route DELETE /admin/children/:id
 * @access Private (Admin only)
 */
export async function deleteChild(req, res) {
    try {
        const { id } = req.params;

        const child = await Child.findByPk(id);
        if (!child) {
            return res.status(404).json({ error: "Child not found" });
        }

        await child.destroy();

        logger.info({ msg: "Admin deleted child", childId: id, deletedBy: req.user.id });

        return res.json({ message: "Child deleted successfully" });
    } catch (err) {
        logger.error({ msg: "Admin delete child error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

// ==================== ACTIVITY LOGS MANAGEMENT ====================

/**
 * Get all activity logs across all children/caregivers
 * @route GET /admin/activity-logs
 * @access Private (Admin only)
 */
export async function getAllActivityLogs(req, res) {
    try {
        const { childId, caregiverId, activityType, startDate, endDate, page = 1, limit = 50 } = req.query;

        const where = {};
        if (childId) where.childId = childId;
        if (caregiverId) where.caregiverId = caregiverId;
        if (activityType) where.activityType = activityType;
        if (startDate || endDate) {
            where.activityTime = {};
            if (startDate) where.activityTime[Op.gte] = new Date(startDate);
            if (endDate) where.activityTime[Op.lte] = new Date(endDate);
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: activityLogs } = await ActivityLog.findAndCountAll({
            where,
            include: [{
                model: Child,
                as: "child",
                attributes: ["id", "fullName"],
                include: [{
                    model: ParentProfile,
                    as: "parent",
                    include: [{ model: User, as: "user", attributes: ["id", "firstName", "lastName"] }]
                }]
            }, {
                model: CaregiverProfile,
                as: "caregiver",
                include: [{ model: User, as: "user", attributes: ["id", "firstName", "lastName"] }]
            }],
            order: [["activityTime", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        return res.json({
            message: "Activity logs retrieved successfully",
            count,
            page: parseInt(page),
            totalPages: Math.ceil(count / parseInt(limit)),
            activityLogs
        });
    } catch (err) {
        logger.error({ msg: "Admin get all activity logs error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Delete an activity log
 * @route DELETE /admin/activity-logs/:id
 * @access Private (Admin only)
 */
export async function deleteActivityLog(req, res) {
    try {
        const { id } = req.params;

        const log = await ActivityLog.findByPk(id);
        if (!log) {
            return res.status(404).json({ error: "Activity log not found" });
        }

        await log.destroy();

        logger.info({ msg: "Admin deleted activity log", logId: id, deletedBy: req.user.id });

        return res.json({ message: "Activity log deleted successfully" });
    } catch (err) {
        logger.error({ msg: "Admin delete activity log error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

// ==================== FILE MANAGEMENT ====================

/**
 * Get all files
 * @route GET /admin/files
 * @access Private (Admin only)
 */
export async function getAllFiles(req, res) {
    try {
        const { fileCategory, uploadedBy, isActive, page = 1, limit = 50 } = req.query;

        const where = {};
        if (fileCategory) where.fileCategory = fileCategory;
        if (uploadedBy) where.uploadedBy = uploadedBy;
        if (isActive !== undefined) where.isActive = isActive === "true";

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: files } = await SecureFile.findAndCountAll({
            where,
            include: [{
                model: User,
                as: "uploader",
                attributes: ["id", "firstName", "lastName", "email"]
            }],
            order: [["createdAt", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        return res.json({
            message: "Files retrieved successfully",
            count,
            page: parseInt(page),
            totalPages: Math.ceil(count / parseInt(limit)),
            files
        });
    } catch (err) {
        logger.error({ msg: "Admin get all files error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Delete a file (soft delete)
 * @route DELETE /admin/files/:id
 * @access Private (Admin only)
 */
export async function deleteFile(req, res) {
    try {
        const { id } = req.params;
        const { permanent } = req.query;

        const file = await SecureFile.findByPk(id);
        if (!file) {
            return res.status(404).json({ error: "File not found" });
        }

        if (permanent === "true") {
            await file.destroy();
            logger.info({ msg: "Admin permanently deleted file", fileId: id, deletedBy: req.user.id });
            return res.json({ message: "File permanently deleted" });
        } else {
            file.isActive = false;
            file.deletedAt = new Date();
            await file.save();
            logger.info({ msg: "Admin soft deleted file", fileId: id, deletedBy: req.user.id });
            return res.json({ message: "File deleted successfully" });
        }
    } catch (err) {
        logger.error({ msg: "Admin delete file error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

// ==================== DASHBOARD / STATISTICS ====================

/**
 * Get dashboard statistics
 * @route GET /admin/dashboard
 * @access Private (Admin only)
 */
export async function getDashboardStats(req, res) {
    try {
        const [
            totalUsers,
            activeUsers,
            totalParents,
            totalCaregivers,
            totalAdmins,
            totalChildren,
            activeAssignments,
            totalActivityLogs,
            todayActivityLogs,
            totalFiles
        ] = await Promise.all([
            User.count(),
            User.count({ where: { isActive: true } }),
            User.count({ where: { role: "Parent" } }),
            User.count({ where: { role: "Caregiver" } }),
            User.count({ where: { role: "Admin" } }),
            Child.count(),
            ChildCaregiverAssignment.count({ where: { isActive: true } }),
            ActivityLog.count(),
            ActivityLog.count({
                where: {
                    activityTime: {
                        [Op.gte]: new Date(new Date().setHours(0, 0, 0, 0))
                    }
                }
            }),
            SecureFile.count({ where: { isActive: true } })
        ]);

        // Activity breakdown
        const activityBreakdown = await ActivityLog.findAll({
            attributes: [
                "activityType",
                [sequelize.fn("COUNT", sequelize.col("id")), "count"]
            ],
            group: ["activityType"]
        });

        // Recent registrations (last 7 days)
        const recentUsers = await User.count({
            where: {
                createdAt: {
                    [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
                }
            }
        });

        return res.json({
            message: "Dashboard statistics retrieved successfully",
            stats: {
                users: {
                    total: totalUsers,
                    active: activeUsers,
                    parents: totalParents,
                    caregivers: totalCaregivers,
                    admins: totalAdmins,
                    recentRegistrations: recentUsers
                },
                children: {
                    total: totalChildren
                },
                assignments: {
                    active: activeAssignments
                },
                activityLogs: {
                    total: totalActivityLogs,
                    today: todayActivityLogs,
                    breakdown: activityBreakdown
                },
                files: {
                    total: totalFiles
                }
            }
        });
    } catch (err) {
        logger.error({ msg: "Admin get dashboard stats error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

// ==================== CERTIFICATE VERIFICATION MANAGEMENT ====================

/**
 * Get all certificates pending verification
 * @route GET /admin/certifications
 * @access Private (Admin only)
 */
export async function getAllCertifications(req, res) {
    try {
        const { status = "all", caregiverId, page = 1, limit = 20 } = req.query;

        const where = {};
        if (status !== "all") {
            where.verificationStatus = status;
        }
        if (caregiverId) {
            where.caregiverId = caregiverId;
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: certifications } = await CaregiverCertification.findAndCountAll({
            where,
            include: [{
                model: CaregiverProfile,
                as: "caregiver",
                include: [{
                    model: User,
                    as: "user",
                    attributes: ["id", "firstName", "lastName", "email", "phoneNumber"]
                }]
            }],
            order: [["uploadedAt", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        return res.json({
            message: "Certifications retrieved successfully",
            count,
            page: parseInt(page),
            totalPages: Math.ceil(count / parseInt(limit)),
            certifications
        });
    } catch (err) {
        logger.error({ msg: "Admin get all certifications error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get a single certification by ID
 * @route GET /admin/certifications/:id
 * @access Private (Admin only)
 */
export async function getCertificationById(req, res) {
    try {
        const { id } = req.params;

        const certification = await CaregiverCertification.findByPk(id, {
            include: [{
                model: CaregiverProfile,
                as: "caregiver",
                include: [{
                    model: User,
                    as: "user",
                    attributes: { exclude: ["password"] }
                }, {
                    model: CaregiverProfessionalDetails,
                    as: "professionalDetails"
                }]
            }]
        });

        if (!certification) {
            return res.status(404).json({ error: "Certification not found" });
        }

        // Get verifier info if verified
        let verifier = null;
        if (certification.verifiedBy) {
            verifier = await User.findByPk(certification.verifiedBy, {
                attributes: ["id", "firstName", "lastName", "email"]
            });
        }

        return res.json({
            message: "Certification retrieved successfully",
            certification,
            verifier
        });
    } catch (err) {
        logger.error({ msg: "Admin get certification by ID error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Verify a caregiver certification (approve with badge)
 * @route PUT /admin/certifications/:id/verify
 * @access Private (Admin only)
 */
export async function verifyCertification(req, res) {
    try {
        const { id } = req.params;
        const { badgeType = "standard", notes } = req.body;

        const certification = await CaregiverCertification.findByPk(id, {
            include: [{
                model: CaregiverProfile,
                as: "caregiver",
                include: [{ model: User, as: "user", attributes: ["id", "firstName", "lastName", "email"] }]
            }]
        });

        if (!certification) {
            return res.status(404).json({ error: "Certification not found" });
        }

        // Update verification status
        certification.isVerified = true;
        certification.verificationStatus = "verified";
        certification.verifiedAt = new Date();
        certification.verifiedBy = req.user.id;
        certification.verificationNotes = notes || null;
        certification.badgeType = badgeType;

        await certification.save();

        logger.info({
            msg: "Admin verified certification",
            certificationId: id,
            caregiverId: certification.caregiverId,
            badgeType,
            verifiedBy: req.user.id
        });

        // Notify the caregiver about certification verification
        if (certification.caregiver?.user?.id) {
            createNotification({
                userId: certification.caregiver.user.id,
                type: "certification_verified",
                title: "Certification Verified",
                body: `Your certification has been verified and you have been awarded the "${badgeType}" badge.`,
                data: { certificationId: id, badgeType }
            });
        }

        return res.json({
            message: "Certification verified successfully",
            certification
        });
    } catch (err) {
        logger.error({ msg: "Admin verify certification error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Reject a caregiver certification
 * @route PUT /admin/certifications/:id/reject
 * @access Private (Admin only)
 */
export async function rejectCertification(req, res) {
    try {
        const { id } = req.params;
        const { notes } = req.body;

        if (!notes) {
            return res.status(400).json({ error: "Rejection notes are required" });
        }

        const certification = await CaregiverCertification.findByPk(id, {
            include: [{
                model: CaregiverProfile,
                as: "caregiver",
                include: [{ model: User, as: "user", attributes: ["id", "firstName", "lastName", "email"] }]
            }]
        });

        if (!certification) {
            return res.status(404).json({ error: "Certification not found" });
        }

        // Update verification status
        certification.isVerified = false;
        certification.verificationStatus = "rejected";
        certification.verifiedAt = new Date();
        certification.verifiedBy = req.user.id;
        certification.verificationNotes = notes;
        certification.badgeType = null;

        await certification.save();

        logger.info({
            msg: "Admin rejected certification",
            certificationId: id,
            caregiverId: certification.caregiverId,
            rejectedBy: req.user.id
        });

        return res.json({
            message: "Certification rejected",
            certification
        });
    } catch (err) {
        logger.error({ msg: "Admin reject certification error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Revoke verification badge from a certification
 * @route PUT /admin/certifications/:id/revoke
 * @access Private (Admin only)
 */
export async function revokeCertificationBadge(req, res) {
    try {
        const { id } = req.params;
        const { notes } = req.body;

        const certification = await CaregiverCertification.findByPk(id);

        if (!certification) {
            return res.status(404).json({ error: "Certification not found" });
        }

        if (!certification.isVerified) {
            return res.status(400).json({ error: "Certification is not currently verified" });
        }

        // Revoke verification
        certification.isVerified = false;
        certification.verificationStatus = "pending";
        certification.verifiedAt = null;
        certification.verifiedBy = null;
        certification.verificationNotes = notes || "Badge revoked by admin";
        certification.badgeType = null;

        await certification.save();

        logger.info({
            msg: "Admin revoked certification badge",
            certificationId: id,
            caregiverId: certification.caregiverId,
            revokedBy: req.user.id
        });

        return res.json({
            message: "Certification badge revoked successfully",
            certification
        });
    } catch (err) {
        logger.error({ msg: "Admin revoke certification error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get certification verification statistics
 * @route GET /admin/certifications/stats
 * @access Private (Admin only)
 */
export async function getCertificationStats(req, res) {
    try {
        const [total, pending, verified, rejected] = await Promise.all([
            CaregiverCertification.count(),
            CaregiverCertification.count({ where: { verificationStatus: "pending" } }),
            CaregiverCertification.count({ where: { verificationStatus: "verified" } }),
            CaregiverCertification.count({ where: { verificationStatus: "rejected" } })
        ]);

        // Badge type breakdown
        const badgeBreakdown = await CaregiverCertification.findAll({
            attributes: [
                "badgeType",
                [sequelize.fn("COUNT", sequelize.col("id")), "count"]
            ],
            where: { isVerified: true },
            group: ["badgeType"]
        });

        // Recent verifications (last 7 days)
        const recentVerifications = await CaregiverCertification.count({
            where: {
                verifiedAt: {
                    [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
                },
                verificationStatus: "verified"
            }
        });

        return res.json({
            message: "Certification statistics retrieved successfully",
            stats: {
                total,
                pending,
                verified,
                rejected,
                recentVerifications,
                badgeBreakdown
            }
        });
    } catch (err) {
        logger.error({ msg: "Admin get certification stats error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}
