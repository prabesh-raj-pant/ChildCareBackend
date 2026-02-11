import { Router } from "express";
import { restrictToLoggedinUserOnly } from "../middlewares/auth.js";
import { uploadMessagePhoto, handleUploadError, compressImage } from "../middlewares/upload.js";
import {
    getConversations,
    createConversation,
    getMessages,
    sendMessage,
    markMessageRead,
    markConversationRead
} from "../controllers/message.js";

const router = Router();

// all message routes require authentication
router.use(restrictToLoggedinUserOnly);

// conversations
router.get("/conversations", getConversations);
router.post("/conversations", createConversation);

// messages within a conversation (supports multipart/form-data with optional photo)
router.get("/conversations/:conversationId", getMessages);
router.post("/conversations/:conversationId", uploadMessagePhoto, handleUploadError, compressImage, sendMessage);

// read receipts
router.put("/:messageId/read", markMessageRead);
router.put("/conversations/:conversationId/read", markConversationRead);

export default router;
