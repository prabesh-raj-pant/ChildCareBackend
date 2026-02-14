import express from "express";
import Joi from "joi";
import {
    createBooking,
    uploadPaymentProof,
    getMyBookings,
    getBookingById,
    cancelBooking,
    getMyBookingHistory
} from "../controllers/booking.js";
import { restrictToLoggedinUserOnly } from "../middlewares/auth.js";
import { createUploadMiddleware, handleUploadError, compressImage } from "../middlewares/upload.js";

const router = express.Router();

// All routes require authentication
router.use(restrictToLoggedinUserOnly);

// ── upload middleware for payment proof (PDF or image, max 10 MB) ───────────
const uploadPayment = createUploadMiddleware({
    uploadType: "paymentProofs",
    allowedTypes: "all",        // images + PDF
    maxSize: 10 * 1024 * 1024,  // 10 MB
    maxFiles: 1,
    fieldName: "paymentProof"
});

// ── validation helpers ─────────────────────────────────────────────────────
function validate(schema) {
    return (req, res, next) => {
        const { error } = schema.validate(req.body);
        if (error) return res.status(400).json({ error: error.details[0].message });
        next();
    };
}

const createBookingSchema = Joi.object({
    childId: Joi.string().uuid().required().messages({
        "string.guid": "childId must be a valid UUID",
        "any.required": "childId is required"
    }),
    bookingDate: Joi.date().iso().required().messages({
        "date.format": "bookingDate must be a valid ISO date (YYYY-MM-DD)",
        "any.required": "bookingDate is required"
    }),
    bookingPeriod: Joi.string()
        .valid("one_day", "weekly", "monthly", "six_months")
        .required()
        .messages({
            "any.only": "bookingPeriod must be one of: one_day, weekly, monthly, six_months",
            "any.required": "bookingPeriod is required"
        }),
    startTime: Joi.string()
        .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
        .required()
        .messages({
            "string.pattern.base": "startTime must be in HH:MM or HH:MM:SS format",
            "any.required": "startTime is required"
        }),
    endTime: Joi.string()
        .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
        .required()
        .messages({
            "string.pattern.base": "endTime must be in HH:MM or HH:MM:SS format",
            "any.required": "endTime is required"
        }),
    enrichmentActivity: Joi.boolean().optional().default(false),
    notes: Joi.string().allow("", null).optional()
});

// ── routes ─────────────────────────────────────────────────────────────────

// POST   /bookings                – create booking (auto-fills parent info)
router.post("/", validate(createBookingSchema), createBooking);

// GET    /bookings                – list my bookings (with filters)
router.get("/", getMyBookings);

// GET    /bookings/history         – booking/payment history for parent
router.get("/history", getMyBookingHistory);

// GET    /bookings/:id            – get single booking
router.get("/:id", getBookingById);

// POST   /bookings/:id/payment    – upload payment proof (PDF/image)
router.post("/:id/payment", uploadPayment, handleUploadError, compressImage, uploadPaymentProof);

// PUT    /bookings/:id/cancel     – cancel a booking
router.put("/:id/cancel", cancelBooking);

export default router;
