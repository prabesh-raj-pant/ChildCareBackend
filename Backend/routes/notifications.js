import express from "express";
import {
    getNotifications,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteReadNotifications
} from "../controllers/notification.js";
import { restrictToLoggedinUserOnly } from "../middlewares/auth.js";

const router = express.Router();

// All routes require authentication
router.use(restrictToLoggedinUserOnly);

// GET  /notifications              – list notifications (query: ?isRead=true/false&type=...&page=1&limit=20)
router.get("/", getNotifications);

// GET  /notifications/unread-count – unread badge count
router.get("/unread-count", getUnreadCount);

// PUT  /notifications/read-all     – mark every notification as read
router.put("/read-all", markAllAsRead);

// PUT  /notifications/:id/read     – mark single notification as read
router.put("/:id/read", markAsRead);

// DELETE /notifications/read       – delete all read notifications
router.delete("/read", deleteReadNotifications);

// DELETE /notifications/:id        – delete single notification
router.delete("/:id", deleteNotification);

export default router;
