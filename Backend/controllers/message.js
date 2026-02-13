import { Op } from "sequelize";
import crypto from "crypto";
import fs from "fs";
import Conversation from "../models/conversation.js";
import Message from "../models/message.js";
import SecureFile from "../models/secureFile.js";
import ChildCaregiverAssignment from "../models/childCaregiverAssignment.js";
import Child from "../models/child.js";
import ParentProfile from "../models/parentProfile.js";
import CaregiverProfile from "../models/caregiverProfile.js";
import User from "../models/user.js";
import { getIO } from "../socket.js";
import { deleteFile } from "../middlewares/upload.js";
import { createNotification } from "./notification.js";

// ─── helpers ───────────────────────────────────────────────────────────────────

/**
 * Verify the logged-in user is a participant (parent or caregiver) in the
 * conversation and return the conversation row.
 */
async function getConversationForUser(conversationId, userId) {
    const conversation = await Conversation.findOne({
        where: {
            id: conversationId,
            [Op.or]: [
                { parentUserId: userId },
                { caregiverUserId: userId }
            ]
        }
    });
    return conversation;
}

// ─── controllers ───────────────────────────────────────────────────────────────

/**
 * GET /messages/conversations
 * List all conversations for the logged-in user (parent or caregiver).
 */
export async function getConversations(req, res) {
    const userId = req.user.id;
    const role = req.user.role;

    const whereClause = role === "Parent"
        ? { parentUserId: userId }
        : { caregiverUserId: userId };

    const conversations = await Conversation.findAll({
        where: whereClause,
        include: [
            {
                model: ChildCaregiverAssignment,
                as: "assignment",
                include: [
                    { model: Child, as: "child", attributes: ["id", "fullName", "photoUrl"] }
                ]
            },
            { model: User, as: "parentUser", attributes: ["id", "firstName", "lastName", "profilePhotoUrl"] },
            { model: User, as: "caregiverUser", attributes: ["id", "firstName", "lastName", "profilePhotoUrl"] }
        ],
        order: [["lastMessageAt", "DESC NULLS LAST"]]
    });

    return res.json({ conversations });
}

/**
 * POST /messages/conversations
 * Create (or return existing) conversation for a given child-caregiver assignment.
 * Body: { assignmentId }
 */
export async function createConversation(req, res) {
    const { assignmentId } = req.body;
    const userId = req.user.id;

    if (!assignmentId) {
        return res.status(400).json({ error: "assignmentId is required" });
    }

    // verify assignment exists & is active
    const assignment = await ChildCaregiverAssignment.findOne({
        where: { id: assignmentId, isActive: true },
        include: [
            {
                model: Child,
                as: "child",
                include: [{ model: ParentProfile, as: "parent" }]
            },
            {
                model: CaregiverProfile,
                as: "caregiver"
            }
        ]
    });

    if (!assignment) {
        return res.status(404).json({ error: "Active assignment not found" });
    }

    const parentUserId = assignment.child.parent.userId;
    const caregiverUserId = assignment.caregiver.userId;

    // ensure the requester is either the parent or the caregiver
    if (userId !== parentUserId && userId !== caregiverUserId) {
        return res.status(403).json({ error: "You are not a participant of this assignment" });
    }

    // find or create
    let [conversation, created] = await Conversation.findOrCreate({
        where: { assignmentId },
        defaults: { parentUserId, caregiverUserId }
    });

    if (!created) {
        // reload with associations
        conversation = await Conversation.findByPk(conversation.id, {
            include: [
                {
                    model: ChildCaregiverAssignment,
                    as: "assignment",
                    include: [{ model: Child, as: "child", attributes: ["id", "fullName", "photoUrl"] }]
                },
                { model: User, as: "parentUser", attributes: ["id", "firstName", "lastName", "profilePhotoUrl"] },
                { model: User, as: "caregiverUser", attributes: ["id", "firstName", "lastName", "profilePhotoUrl"] }
            ]
        });
    }

    return res.status(created ? 201 : 200).json({ conversation });
}

/**
 * GET /messages/conversations/:conversationId
 * Fetch paginated messages for a conversation.
 * Query: ?page=1&limit=50
 */
export async function getMessages(req, res) {
    const { conversationId } = req.params;
    const userId = req.user.id;
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || "50", 10), 1), 100);
    const offset = (page - 1) * limit;

    const conversation = await getConversationForUser(conversationId, userId);
    if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
    }

    const { count, rows: messages } = await Message.findAndCountAll({
        where: { conversationId },
        include: [
            { model: User, as: "sender", attributes: ["id", "firstName", "lastName", "profilePhotoUrl"] }
        ],
        order: [["createdAt", "DESC"]],
        limit,
        offset
    });

    // Attach mediaApiUrl for image/file messages
    const enrichedMessages = messages.map(msg => {
        const data = msg.toJSON();
        if (data.mediaUrl) {
            data.mediaApiUrl = `/files/${data.mediaUrl}`;
        }
        return data;
    });

    return res.json({
        messages: enrichedMessages,
        pagination: {
            total: count,
            page,
            limit,
            totalPages: Math.ceil(count / limit)
        }
    });
}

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
 * POST /messages/conversations/:conversationId
 * Send a message (REST fallback; the primary path is via Socket.IO).
 * Body: { content, messageType? }
 * File: photo (multipart/form-data) – optional image attachment
 */
export async function sendMessage(req, res) {
    const { conversationId } = req.params;
    const userId = req.user.id;
    const { content, messageType } = req.body;
    const file = req.file; // multer-processed photo

    const hasPhoto = !!file;
    const hasContent = content && content.trim();

    if (!hasContent && !hasPhoto) {
        return res.status(400).json({ error: "Message content or photo is required" });
    }

    const conversation = await getConversationForUser(conversationId, userId);
    if (!conversation) {
        if (file) await deleteFile(file.path);
        return res.status(404).json({ error: "Conversation not found" });
    }

    let mediaUrl = null;

    // If a photo was uploaded, create a SecureFile record
    if (hasPhoto) {
        try {
            const fileHash = await calculateFileHash(file.path);

            const secureFile = await SecureFile.create({
                originalName: file.originalname,
                storedName: file.filename,
                fileCategory: "messagePhotos",
                mimeType: file.mimetype,
                fileSize: file.size,
                uploadedBy: userId,
                entityType: "Message",
                entityId: null, // will update after message creation
                fileHash,
                accessLevel: "parent" // accessible by both conversation participants
            });

            mediaUrl = secureFile.id;
        } catch (err) {
            await deleteFile(file.path);
            return res.status(500).json({ error: "Failed to process uploaded photo" });
        }
    }

    const resolvedType = hasPhoto ? "image" : (messageType || "text");

    const message = await Message.create({
        conversationId,
        senderUserId: userId,
        content: hasContent ? content.trim() : null,
        messageType: resolvedType,
        mediaUrl
    });

    // Link the SecureFile back to the message
    if (mediaUrl) {
        await SecureFile.update({ entityId: message.id }, { where: { id: mediaUrl } });
    }

    // update last activity
    await conversation.update({ lastMessageAt: new Date() });

    // load sender info for the response / socket emission
    const fullMessage = await Message.findByPk(message.id, {
        include: [
            { model: User, as: "sender", attributes: ["id", "firstName", "lastName", "profilePhotoUrl"] }
        ]
    });

    // Attach the image API URL for convenience
    const responseData = fullMessage.toJSON();
    if (responseData.mediaUrl) {
        responseData.mediaApiUrl = `/files/${responseData.mediaUrl}`;
    }

    // emit via Socket.IO to both participants
    const io = getIO();
    const room = `conversation:${conversationId}`;
    io.to(room).emit("new_message", responseData);

    // Persist notification for the recipient
    const recipientUserId = conversation.parentUserId === userId
        ? conversation.caregiverUserId
        : conversation.parentUserId;
    const senderUser = fullMessage.sender;
    const senderName = `${senderUser.firstName} ${senderUser.lastName}`;
    const preview = content?.trim()?.substring(0, 100) || "📷 Photo";
    createNotification({
        userId: recipientUserId,
        type: "new_message",
        title: "New Message",
        body: `${senderName}: ${preview}`,
        data: { conversationId, messageId: fullMessage.id, senderName }
    });

    return res.status(201).json({ message: responseData });
}

/**
 * PUT /messages/:messageId/read
 * Mark a single message as read.
 */
export async function markMessageRead(req, res) {
    const { messageId } = req.params;
    const userId = req.user.id;

    const message = await Message.findByPk(messageId, {
        include: [{ model: Conversation, as: "conversation" }]
    });

    if (!message) {
        return res.status(404).json({ error: "Message not found" });
    }

    // only the receiver (non-sender) can mark as read
    const conv = message.conversation;
    const isParticipant = conv.parentUserId === userId || conv.caregiverUserId === userId;
    if (!isParticipant) {
        return res.status(403).json({ error: "Forbidden" });
    }

    if (message.senderUserId === userId) {
        return res.status(400).json({ error: "Cannot mark your own message as read" });
    }

    await message.update({ isRead: true, readAt: new Date() });

    // notify sender via socket
    const io = getIO();
    io.to(`conversation:${conv.id}`).emit("message_read", {
        messageId: message.id,
        readAt: message.readAt
    });

    return res.json({ message });
}

/**
 * PUT /messages/conversations/:conversationId/read
 * Mark all unread messages in a conversation as read (for the logged-in user).
 */
export async function markConversationRead(req, res) {
    const { conversationId } = req.params;
    const userId = req.user.id;

    const conversation = await getConversationForUser(conversationId, userId);
    if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
    }

    const [updatedCount] = await Message.update(
        { isRead: true, readAt: new Date() },
        {
            where: {
                conversationId,
                senderUserId: { [Op.ne]: userId },
                isRead: false
            }
        }
    );

    // notify the other participant
    const io = getIO();
    io.to(`conversation:${conversationId}`).emit("conversation_read", {
        conversationId,
        readBy: userId,
        count: updatedCount
    });

    return res.json({ updatedCount });
}
