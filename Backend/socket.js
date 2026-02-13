import { Server } from "socket.io";
import { Op } from "sequelize";
import { verifyAccessToken } from "./service/auth.js";
import Conversation from "./models/conversation.js";
import Message from "./models/message.js";
import User from "./models/user.js";
import { createNotification } from "./controllers/notification.js";

let io = null;

/**
 * Initialise Socket.IO on the existing HTTP server.
 * Call once from index.js after creating the server.
 */
export function initSocket(httpServer) {
    const corsOrigin = process.env.CORS_ORIGIN || "*";
    
    io = new Server(httpServer, {
        cors: {
            origin: corsOrigin === "*" ? true : corsOrigin.split(",").map(o => o.trim()),
            methods: ["GET", "POST"],
            credentials: true
        },
        transports: ["polling", "websocket"],
        allowUpgrades: true,
        pingTimeout: 60000,
        pingInterval: 25000,
        // Allow connections even with self-signed certs in development
        allowEIO3: true
    });

    // ── authentication middleware ───────────────────────────────────────────
    io.use((socket, next) => {
        const token = socket.handshake.auth?.token || socket.handshake.query?.token;
        if (!token) return next(new Error("Authentication required"));

        const payload = verifyAccessToken(token);
        if (!payload) return next(new Error("Invalid or expired token"));

        socket.user = {
            id: payload.sub,
            email: payload.email,
            role: payload.role
        };
        next();
    });

    // ── connection handler ─────────────────────────────────────────────────
    io.on("connection", async (socket) => {
        const userId = socket.user.id;
        console.log(`[socket] user connected: ${userId}`);

        // join a personal room so we can push notifications regardless of
        // which conversation is open
        socket.join(`user:${userId}`);

        // ── auto-join all conversation rooms the user belongs to ───────────
        try {
            const conversations = await Conversation.findAll({
                where: {
                    [Op.or]: [
                        { parentUserId: userId },
                        { caregiverUserId: userId }
                    ],
                    isActive: true
                },
                attributes: ["id"]
            });
            conversations.forEach((c) => socket.join(`conversation:${c.id}`));
        } catch (err) {
            console.error("[socket] error auto-joining rooms", err);
        }

        // ── join a specific conversation room (manual) ─────────────────────
        socket.on("join_conversation", async (conversationId) => {
            try {
                const conv = await Conversation.findOne({
                    where: {
                        id: conversationId,
                        [Op.or]: [
                            { parentUserId: userId },
                            { caregiverUserId: userId }
                        ]
                    }
                });
                if (conv) {
                    socket.join(`conversation:${conversationId}`);
                    socket.emit("joined_conversation", { conversationId });
                } else {
                    socket.emit("error_message", { error: "Conversation not found or access denied" });
                }
            } catch (err) {
                socket.emit("error_message", { error: "Failed to join conversation" });
            }
        });

        // ── send message via socket ────────────────────────────────────────
        // For image messages, upload the photo via REST first, then pass
        // the returned mediaUrl (SecureFile ID) here.
        socket.on("send_message", async ({ conversationId, content, messageType, mediaUrl }) => {
            try {
                const hasContent = content && content.trim();
                const hasMedia = !!mediaUrl;

                if (!hasContent && !hasMedia) {
                    return socket.emit("error_message", { error: "Message content or mediaUrl is required" });
                }

                const conv = await Conversation.findOne({
                    where: {
                        id: conversationId,
                        [Op.or]: [
                            { parentUserId: userId },
                            { caregiverUserId: userId }
                        ]
                    }
                });

                if (!conv) {
                    return socket.emit("error_message", { error: "Conversation not found or access denied" });
                }

                const resolvedType = hasMedia ? "image" : (messageType || "text");

                const message = await Message.create({
                    conversationId,
                    senderUserId: userId,
                    content: hasContent ? content.trim() : null,
                    messageType: resolvedType,
                    mediaUrl: mediaUrl || null
                });

                await conv.update({ lastMessageAt: new Date() });

                const fullMessage = await Message.findByPk(message.id, {
                    include: [
                        { model: User, as: "sender", attributes: ["id", "firstName", "lastName", "profilePhotoUrl"] }
                    ]
                });

                // Attach the image API URL for convenience
                const messageData = fullMessage.toJSON();
                if (messageData.mediaUrl) {
                    messageData.mediaApiUrl = `/files/${messageData.mediaUrl}`;
                }

                // broadcast to the conversation room (including sender)
                io.to(`conversation:${conversationId}`).emit("new_message", messageData);

                // push a lightweight notification to the other user's personal room
                const recipientUserId = conv.parentUserId === userId
                    ? conv.caregiverUserId
                    : conv.parentUserId;
                const preview = hasContent
                    ? content.trim().substring(0, 100)
                    : "📷 Photo";
                io.to(`user:${recipientUserId}`).emit("notification", {
                    type: "new_message",
                    conversationId,
                    preview,
                    senderName: `${fullMessage.sender.firstName} ${fullMessage.sender.lastName}`,
                    createdAt: fullMessage.createdAt
                });

                // Persist notification in database
                createNotification({
                    userId: recipientUserId,
                    type: "new_message",
                    title: "New Message",
                    body: `${fullMessage.sender.firstName} ${fullMessage.sender.lastName}: ${preview}`,
                    data: { conversationId, messageId: fullMessage.id }
                });
            } catch (err) {
                console.error("[socket] send_message error", err);
                socket.emit("error_message", { error: "Failed to send message" });
            }
        });

        // ── typing indicators ──────────────────────────────────────────────
        socket.on("typing_start", ({ conversationId }) => {
            socket.to(`conversation:${conversationId}`).emit("typing_start", {
                conversationId,
                userId
            });
        });

        socket.on("typing_stop", ({ conversationId }) => {
            socket.to(`conversation:${conversationId}`).emit("typing_stop", {
                conversationId,
                userId
            });
        });

        // ── mark messages read via socket ──────────────────────────────────
        socket.on("mark_read", async ({ conversationId }) => {
            try {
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

                io.to(`conversation:${conversationId}`).emit("conversation_read", {
                    conversationId,
                    readBy: userId,
                    count: updatedCount
                });
            } catch (err) {
                socket.emit("error_message", { error: "Failed to mark messages as read" });
            }
        });

        // ── disconnect ─────────────────────────────────────────────────────
        socket.on("disconnect", () => {
            console.log(`[socket] user disconnected: ${userId}`);
        });
    });

    return io;
}

/**
 * Get the Socket.IO server instance.
 * Used by REST controllers to emit events.
 */
export function getIO() {
    if (!io) {
        throw new Error("Socket.IO has not been initialised. Call initSocket(httpServer) first.");
    }
    return io;
}
