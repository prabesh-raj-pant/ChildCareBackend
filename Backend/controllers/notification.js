import logger from "../middlewares/logger.js";
import Notification from "../models/notification.js";
import User from "../models/user.js";
import { Op } from "sequelize";
import { getIO } from "../socket.js";

// ─── helper: create & push notification ────────────────────────────────────────

/**
 * Create a notification row and push it via Socket.IO to the user's personal room.
 * Can be called from any controller.
 *
 * @param {Object} opts
 * @param {string} opts.userId   – recipient user id
 * @param {string} opts.type     – notification type enum value
 * @param {string} opts.title    – short title
 * @param {string} opts.body     – longer description
 * @param {Object} [opts.data]   – arbitrary JSON payload (entity ids, names…)
 * @returns {Promise<Notification>}
 */
export async function createNotification({ userId, type, title, body, data = {} }) {
    try {
        const notification = await Notification.create({
            userId,
            type,
            title,
            body,
            data
        });

        // Push real-time event via Socket.IO
        try {
            const io = getIO();
            io.to(`user:${userId}`).emit("notification", {
                id: notification.id,
                type: notification.type,
                title: notification.title,
                body: notification.body,
                data: notification.data,
                isRead: false,
                createdAt: notification.createdAt
            });
        } catch {
            // Socket.IO may not be initialised during tests / seeding – ignore
        }

        return notification;
    } catch (err) {
        logger.error({ msg: "Failed to create notification", error: err?.message, userId, type });
        return null;
    }
}

/**
 * Send a notification to ALL users with a given role (e.g. all admins).
 */
export async function notifyRole({ role, type, title, body, data = {} }) {
    try {
        const users = await User.findAll({
            where: { role, isActive: true },
            attributes: ["id"]
        });
        const results = await Promise.all(
            users.map((u) => createNotification({ userId: u.id, type, title, body, data }))
        );
        return results.filter(Boolean);
    } catch (err) {
        logger.error({ msg: "Failed to notify role", error: err?.message, role, type });
        return [];
    }
}

// ─── REST controllers ──────────────────────────────────────────────────────────

/**
 * Get notifications for the authenticated user
 * @route GET /notifications
 * @access Private
 */
export async function getNotifications(req, res) {
    try {
        const userId = req.user.id;
        const { isRead, type, page = 1, limit = 20 } = req.query;

        const where = { userId };
        if (isRead !== undefined) where.isRead = isRead === "true";
        if (type) where.type = type;

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: notifications } = await Notification.findAndCountAll({
            where,
            order: [["createdAt", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        return res.json({
            message: "Notifications retrieved successfully",
            notifications,
            unreadCount: await Notification.count({ where: { userId, isRead: false } }),
            pagination: {
                total: count,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(count / parseInt(limit))
            }
        });
    } catch (err) {
        logger.error({ msg: "Get notifications error", error: err?.message, userId: req.user?.id });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get unread notification count
 * @route GET /notifications/unread-count
 * @access Private
 */
export async function getUnreadCount(req, res) {
    try {
        const count = await Notification.count({
            where: { userId: req.user.id, isRead: false }
        });
        return res.json({ unreadCount: count });
    } catch (err) {
        logger.error({ msg: "Get unread count error", error: err?.message, userId: req.user?.id });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Mark a single notification as read
 * @route PUT /notifications/:id/read
 * @access Private
 */
export async function markAsRead(req, res) {
    try {
        const { id } = req.params;
        const notification = await Notification.findOne({
            where: { id, userId: req.user.id }
        });

        if (!notification) {
            return res.status(404).json({ error: "Notification not found" });
        }

        await notification.update({ isRead: true, readAt: new Date() });

        return res.json({
            message: "Notification marked as read",
            notification
        });
    } catch (err) {
        logger.error({ msg: "Mark as read error", error: err?.message, userId: req.user?.id });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Mark all notifications as read
 * @route PUT /notifications/read-all
 * @access Private
 */
export async function markAllAsRead(req, res) {
    try {
        const [updatedCount] = await Notification.update(
            { isRead: true, readAt: new Date() },
            { where: { userId: req.user.id, isRead: false } }
        );

        return res.json({
            message: "All notifications marked as read",
            updatedCount
        });
    } catch (err) {
        logger.error({ msg: "Mark all as read error", error: err?.message, userId: req.user?.id });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Delete a notification
 * @route DELETE /notifications/:id
 * @access Private
 */
export async function deleteNotification(req, res) {
    try {
        const { id } = req.params;
        const notification = await Notification.findOne({
            where: { id, userId: req.user.id }
        });

        if (!notification) {
            return res.status(404).json({ error: "Notification not found" });
        }

        await notification.destroy();

        return res.json({
            message: "Notification deleted successfully",
            deletedId: id
        });
    } catch (err) {
        logger.error({ msg: "Delete notification error", error: err?.message, userId: req.user?.id });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Delete all read notifications
 * @route DELETE /notifications/read
 * @access Private
 */
export async function deleteReadNotifications(req, res) {
    try {
        const deletedCount = await Notification.destroy({
            where: { userId: req.user.id, isRead: true }
        });

        return res.json({
            message: "Read notifications deleted successfully",
            deletedCount
        });
    } catch (err) {
        logger.error({ msg: "Delete read notifications error", error: err?.message, userId: req.user?.id });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}
