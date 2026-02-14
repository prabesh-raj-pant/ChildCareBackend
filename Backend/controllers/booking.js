import logger from "../middlewares/logger.js";
import crypto from "crypto";
import fs from "fs";
import Booking from "../models/booking.js";
import ParentProfile from "../models/parentProfile.js";
import Child from "../models/child.js";
import User from "../models/user.js";
import SecureFile from "../models/secureFile.js";
import { Op } from "sequelize";
import { generateFileApiUrl } from "./file.js";
import { deleteFile } from "../middlewares/upload.js";
import { notifyRole } from "./notification.js";

// ─── helpers ───────────────────────────────────────────────────────────────────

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
 * Enrich a booking object with API URLs for the payment proof file
 */
function enrichBooking(booking) {
    const data = booking.toJSON ? booking.toJSON() : { ...booking };
    if (data.paymentProofFileId) {
        data.paymentProofApiUrl = generateFileApiUrl(data.paymentProofFileId);
    }
    if (data.child?.photoUrl) {
        data.child.photoApiUrl = generateFileApiUrl(data.child.photoUrl);
    }
    return data;
}

// ─── pricing ───────────────────────────────────────────────────────────────────

/**
 * Pricing table (NPR)
 *
 * bookingPeriod     | minPrice (≤3h) | additionalRate/hr (>3h) | fullDay (12h)
 * ──────────────────|────────────────|─────────────────────────|──────────────
 * one_day           |       300      |          22.22          |     500
 * weekly            |     1,800      |          77.78          |   2,500
 * monthly           |     7,200      |          33.33          |   7,500
 * six_months        |    30,000      |         444.44          |  34,000
 *
 * Enrichment Activity = NPR 1,500 (flat, added to total if checked)
 */
const PRICING = {
    one_day:    { minPrice: 300,   additionalRate: 22.22  },
    weekly:     { minPrice: 1800,  additionalRate: 77.78  },
    monthly:    { minPrice: 7200,  additionalRate: 33.33  },
    six_months: { minPrice: 30000, additionalRate: 444.44 }
};

const ENRICHMENT_PRICE = 1500;

/**
 * Calculate total hours from HH:MM strings.
 * If endTime <= startTime the span wraps past midnight.
 */
function calculateHours(startTime, endTime) {
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    let diff = (eh * 60 + em) - (sh * 60 + sm);
    if (diff <= 0) diff += 24 * 60; // overnight
    return parseFloat((diff / 60).toFixed(2));
}

/**
 * Return { totalHours, basePrice, enrichmentPrice, totalPrice }
 */
function calculateBookingPrice(bookingPeriod, startTime, endTime, enrichmentActivity) {
    const tier = PRICING[bookingPeriod];
    if (!tier) throw new Error(`Unknown bookingPeriod: ${bookingPeriod}`);

    const totalHours = calculateHours(startTime, endTime);

    let basePrice;
    if (totalHours <= 3) {
        basePrice = tier.minPrice;
    } else {
        basePrice = tier.minPrice + ((totalHours - 3) * tier.additionalRate);
    }
    basePrice = parseFloat(basePrice.toFixed(2));

    const enrichmentPrice = enrichmentActivity ? ENRICHMENT_PRICE : 0;
    const totalPrice = parseFloat((basePrice + enrichmentPrice).toFixed(2));

    return { totalHours, basePrice, enrichmentPrice, totalPrice };
}

// ─── parent controllers ────────────────────────────────────────────────────────

/**
 * Create a new booking slot
 * Parent info (name, email, phone) is auto-filled from the logged-in user.
 * @route POST /bookings
 * @access Private (Parent only)
 */
export async function createBooking(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        if (userRole !== "Parent") {
            return res.status(403).json({ error: "Access denied. Parent role required." });
        }

        const {
            childId,
            bookingDate,
            bookingPeriod,
            startTime,
            endTime,
            enrichmentActivity,
            notes
        } = req.body;

        // Fetch parent profile
        const parentProfile = await ParentProfile.findOne({ where: { userId } });
        if (!parentProfile) {
            return res.status(404).json({ error: "Parent profile not found" });
        }

        // Verify child belongs to this parent
        const child = await Child.findOne({
            where: { id: childId, parentId: parentProfile.id }
        });
        if (!child) {
            return res.status(404).json({ error: "Child not found or does not belong to you." });
        }

        // Auto-fill parent info from User record
        const user = await User.findByPk(userId, {
            attributes: ["firstName", "middleName", "lastName", "email", "phoneNumber"]
        });
        const parentName = [user.firstName, user.middleName, user.lastName]
            .filter(Boolean)
            .join(" ");

        // ── calculate pricing ──
        const useEnrichment = enrichmentActivity || false;
        const pricing = calculateBookingPrice(bookingPeriod, startTime, endTime, useEnrichment);

        const booking = await Booking.create({
            parentId: parentProfile.id,
            childId,
            parentName,
            parentEmail: user.email,
            parentPhone: user.phoneNumber,
            bookingDate,
            bookingPeriod,
            startTime,
            endTime,
            enrichmentActivity: useEnrichment,
            totalHours: pricing.totalHours,
            basePrice: pricing.basePrice,
            enrichmentPrice: pricing.enrichmentPrice,
            totalPrice: pricing.totalPrice,
            notes: notes || null,
            paymentStatus: "pending",
            status: "active"
        });

        // Fetch with associations
        const fullBooking = await Booking.findByPk(booking.id, {
            include: [{
                model: Child,
                as: "child",
                attributes: ["id", "fullName", "dob", "gender", "gradeClass", "photoUrl"]
            }]
        });

        logger.info({
            msg: "Booking created",
            bookingId: booking.id,
            parentId: parentProfile.id,
            childId,
            bookingPeriod
        });

        // Notify admins about new booking
        notifyRole({
            role: "Admin",
            type: "new_booking",
            title: "New Booking Created",
            body: `${parentName} booked a ${bookingPeriod.replace("_", " ")} slot for ${child.fullName}. Total: NPR ${pricing.totalPrice}`,
            data: { bookingId: booking.id, childId, parentUserId: userId, bookingPeriod, totalPrice: pricing.totalPrice }
        });

        return res.status(201).json({
            message: "Booking created successfully. Please upload payment proof.",
            booking: enrichBooking(fullBooking)
        });
    } catch (err) {
        logger.error({ msg: "Create booking error", error: err?.message, stack: err?.stack, userId: req.user?.id });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Upload payment proof (PDF / image) for a booking
 * @route POST /bookings/:id/payment
 * @access Private (Parent only – must own booking)
 */
export async function uploadPaymentProof(req, res) {
    try {
        const userId = req.user.id;
        const { id } = req.params;

        if (req.user.role !== "Parent") {
            if (req.file) await deleteFile(req.file.path);
            return res.status(403).json({ error: "Access denied. Parent role required." });
        }

        if (!req.file) {
            return res.status(400).json({ error: "No file uploaded. Please upload a PDF or image." });
        }

        const parentProfile = await ParentProfile.findOne({ where: { userId } });
        if (!parentProfile) {
            await deleteFile(req.file.path);
            return res.status(404).json({ error: "Parent profile not found" });
        }

        const booking = await Booking.findOne({
            where: { id, parentId: parentProfile.id }
        });
        if (!booking) {
            await deleteFile(req.file.path);
            return res.status(404).json({ error: "Booking not found or does not belong to you." });
        }

        if (booking.paymentStatus === "verified") {
            await deleteFile(req.file.path);
            return res.status(400).json({ error: "Payment is already verified." });
        }

        // Calculate file hash
        const fileHash = await calculateFileHash(req.file.path);

        // Create secure file record
        const secureFile = await SecureFile.create({
            originalName: req.file.originalname,
            storedName: req.file.filename,
            fileCategory: "paymentProofs",
            mimeType: req.file.mimetype,
            fileSize: req.file.size,
            uploadedBy: userId,
            entityType: "Booking",
            entityId: booking.id,
            fileHash,
            accessLevel: "admin"
        });

        // If there was a previous proof file, we keep it (history) but update the booking pointer
        await booking.update({
            paymentProofFileId: secureFile.id,
            paymentStatus: "uploaded"
        });

        const updatedBooking = await Booking.findByPk(booking.id, {
            include: [{
                model: Child,
                as: "child",
                attributes: ["id", "fullName", "photoUrl"]
            }]
        });

        logger.info({ msg: "Payment proof uploaded", bookingId: id, fileId: secureFile.id });

        // Notify admins
        notifyRole({
            role: "Admin",
            type: "new_booking",
            title: "Payment Proof Uploaded",
            body: `${booking.parentName} uploaded payment proof for booking #${id.substring(0, 8)}.`,
            data: { bookingId: id, fileId: secureFile.id }
        });

        return res.json({
            message: "Payment proof uploaded successfully. Awaiting admin verification.",
            booking: enrichBooking(updatedBooking)
        });
    } catch (err) {
        if (req.file) await deleteFile(req.file.path);
        logger.error({ msg: "Upload payment proof error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get all bookings for the logged-in parent
 * @route GET /bookings
 * @access Private (Parent only)
 */
export async function getMyBookings(req, res) {
    try {
        const userId = req.user.id;
        if (req.user.role !== "Parent") {
            return res.status(403).json({ error: "Access denied. Parent role required." });
        }

        const { status, paymentStatus, childId, page = 1, limit = 20 } = req.query;

        const parentProfile = await ParentProfile.findOne({ where: { userId } });
        if (!parentProfile) {
            return res.status(404).json({ error: "Parent profile not found" });
        }

        const where = { parentId: parentProfile.id };
        if (status) where.status = status;
        if (paymentStatus) where.paymentStatus = paymentStatus;
        if (childId) where.childId = childId;

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: bookings } = await Booking.findAndCountAll({
            where,
            include: [{
                model: Child,
                as: "child",
                attributes: ["id", "fullName", "dob", "gender", "gradeClass", "photoUrl"]
            }],
            order: [["createdAt", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        return res.json({
            message: "Bookings retrieved successfully",
            bookings: bookings.map(enrichBooking),
            pagination: {
                total: count,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(count / parseInt(limit))
            }
        });
    } catch (err) {
        logger.error({ msg: "Get my bookings error", error: err?.message, userId: req.user?.id });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get a single booking by ID
 * @route GET /bookings/:id
 * @access Private (Parent only – must own booking)
 */
export async function getBookingById(req, res) {
    try {
        const userId = req.user.id;
        const { id } = req.params;

        if (req.user.role !== "Parent") {
            return res.status(403).json({ error: "Access denied. Parent role required." });
        }

        const parentProfile = await ParentProfile.findOne({ where: { userId } });
        if (!parentProfile) {
            return res.status(404).json({ error: "Parent profile not found" });
        }

        const booking = await Booking.findOne({
            where: { id, parentId: parentProfile.id },
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "dob", "gender", "gradeClass", "photoUrl"]
                },
                {
                    model: User,
                    as: "verifiedByUser",
                    attributes: ["id", "firstName", "lastName"]
                }
            ]
        });

        if (!booking) {
            return res.status(404).json({ error: "Booking not found" });
        }

        return res.json({
            message: "Booking retrieved successfully",
            booking: enrichBooking(booking)
        });
    } catch (err) {
        logger.error({ msg: "Get booking error", error: err?.message, userId: req.user?.id });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Cancel a booking
 * @route PUT /bookings/:id/cancel
 * @access Private (Parent only – must own booking)
 */
export async function cancelBooking(req, res) {
    try {
        const userId = req.user.id;
        const { id } = req.params;

        if (req.user.role !== "Parent") {
            return res.status(403).json({ error: "Access denied. Parent role required." });
        }

        const parentProfile = await ParentProfile.findOne({ where: { userId } });
        if (!parentProfile) {
            return res.status(404).json({ error: "Parent profile not found" });
        }

        const booking = await Booking.findOne({
            where: { id, parentId: parentProfile.id }
        });
        if (!booking) {
            return res.status(404).json({ error: "Booking not found" });
        }

        if (booking.status === "cancelled") {
            return res.status(400).json({ error: "Booking is already cancelled." });
        }

        await booking.update({ status: "cancelled" });

        logger.info({ msg: "Booking cancelled", bookingId: id, userId });

        return res.json({
            message: "Booking cancelled successfully",
            booking: enrichBooking(booking)
        });
    } catch (err) {
        logger.error({ msg: "Cancel booking error", error: err?.message, userId: req.user?.id });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

// ─── admin controllers ─────────────────────────────────────────────────────────

/**
 * Get all bookings (admin)
 * @route GET /admin/bookings
 * @access Private (Admin only)
 */
export async function adminGetAllBookings(req, res) {
    try {
        const { status, paymentStatus, bookingPeriod, childId, parentId, search, page = 1, limit = 20 } = req.query;

        const where = {};
        if (status) where.status = status;
        if (paymentStatus) where.paymentStatus = paymentStatus;
        if (bookingPeriod) where.bookingPeriod = bookingPeriod;
        if (childId) where.childId = childId;
        if (parentId) where.parentId = parentId;
        if (search) {
            where[Op.or] = [
                { parentName: { [Op.iLike]: `%${search}%` } },
                { parentEmail: { [Op.iLike]: `%${search}%` } },
                { parentPhone: { [Op.iLike]: `%${search}%` } }
            ];
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: bookings } = await Booking.findAndCountAll({
            where,
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "dob", "gender", "gradeClass", "photoUrl"]
                },
                {
                    model: ParentProfile,
                    as: "parent",
                    include: [{
                        model: User,
                        as: "user",
                        attributes: ["id", "firstName", "lastName", "email", "phoneNumber"]
                    }]
                },
                {
                    model: User,
                    as: "verifiedByUser",
                    attributes: ["id", "firstName", "lastName"]
                }
            ],
            order: [["createdAt", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        return res.json({
            message: "Bookings retrieved successfully",
            count,
            page: parseInt(page),
            totalPages: Math.ceil(count / parseInt(limit)),
            bookings: bookings.map(enrichBooking)
        });
    } catch (err) {
        logger.error({ msg: "Admin get bookings error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get a single booking by ID (admin)
 * @route GET /admin/bookings/:id
 * @access Private (Admin only)
 */
export async function adminGetBookingById(req, res) {
    try {
        const { id } = req.params;

        const booking = await Booking.findByPk(id, {
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "dob", "gender", "gradeClass", "photoUrl"]
                },
                {
                    model: ParentProfile,
                    as: "parent",
                    include: [{
                        model: User,
                        as: "user",
                        attributes: ["id", "firstName", "lastName", "email", "phoneNumber", "profilePhotoUrl"]
                    }]
                },
                {
                    model: User,
                    as: "verifiedByUser",
                    attributes: ["id", "firstName", "lastName", "email"]
                }
            ]
        });

        if (!booking) {
            return res.status(404).json({ error: "Booking not found" });
        }

        return res.json({
            message: "Booking retrieved successfully",
            booking: enrichBooking(booking)
        });
    } catch (err) {
        logger.error({ msg: "Admin get booking error", error: err?.message });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Verify payment for a booking
 * @route PUT /admin/bookings/:id/verify-payment
 * @access Private (Admin only)
 */
export async function adminVerifyPayment(req, res) {
    try {
        const adminUserId = req.user.id;
        const { id } = req.params;
        const { notes } = req.body;

        const booking = await Booking.findByPk(id, {
            include: [{
                model: ParentProfile,
                as: "parent",
                include: [{ model: User, as: "user", attributes: ["id"] }]
            }]
        });

        if (!booking) {
            return res.status(404).json({ error: "Booking not found" });
        }

        if (!booking.paymentProofFileId) {
            return res.status(400).json({ error: "No payment proof has been uploaded for this booking." });
        }

        if (booking.paymentStatus === "verified") {
            return res.status(400).json({ error: "Payment is already verified." });
        }

        await booking.update({
            paymentStatus: "verified",
            paymentVerifiedBy: adminUserId,
            paymentVerifiedAt: new Date(),
            paymentNotes: notes || null
        });

        logger.info({ msg: "Admin verified payment", bookingId: id, adminUserId });

        // Notify the parent
        if (booking.parent?.user?.id) {
            const { createNotification } = await import("./notification.js");
            createNotification({
                userId: booking.parent.user.id,
                type: "booking_payment_verified",
                title: "Payment Verified",
                body: `Your payment for booking #${id.substring(0, 8)} has been verified.`,
                data: { bookingId: id }
            });
        }

        const updated = await Booking.findByPk(id, {
            include: [
                { model: Child, as: "child", attributes: ["id", "fullName", "photoUrl"] },
                { model: User, as: "verifiedByUser", attributes: ["id", "firstName", "lastName"] }
            ]
        });

        return res.json({
            message: "Payment verified successfully",
            booking: enrichBooking(updated)
        });
    } catch (err) {
        logger.error({ msg: "Admin verify payment error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Reject payment for a booking
 * @route PUT /admin/bookings/:id/reject-payment
 * @access Private (Admin only)
 */
export async function adminRejectPayment(req, res) {
    try {
        const adminUserId = req.user.id;
        const { id } = req.params;
        const { notes } = req.body;

        if (!notes) {
            return res.status(400).json({ error: "Rejection notes are required." });
        }

        const booking = await Booking.findByPk(id, {
            include: [{
                model: ParentProfile,
                as: "parent",
                include: [{ model: User, as: "user", attributes: ["id"] }]
            }]
        });

        if (!booking) {
            return res.status(404).json({ error: "Booking not found" });
        }

        if (!booking.paymentProofFileId) {
            return res.status(400).json({ error: "No payment proof has been uploaded for this booking." });
        }

        await booking.update({
            paymentStatus: "rejected",
            paymentVerifiedBy: adminUserId,
            paymentVerifiedAt: new Date(),
            paymentNotes: notes
        });

        logger.info({ msg: "Admin rejected payment", bookingId: id, adminUserId });

        // Notify the parent
        if (booking.parent?.user?.id) {
            const { createNotification } = await import("./notification.js");
            createNotification({
                userId: booking.parent.user.id,
                type: "booking_payment_rejected",
                title: "Payment Rejected",
                body: `Your payment for booking #${id.substring(0, 8)} was rejected. Reason: ${notes}`,
                data: { bookingId: id, reason: notes }
            });
        }

        const updated = await Booking.findByPk(id, {
            include: [
                { model: Child, as: "child", attributes: ["id", "fullName", "photoUrl"] },
                { model: User, as: "verifiedByUser", attributes: ["id", "firstName", "lastName"] }
            ]
        });

        return res.json({
            message: "Payment rejected",
            booking: enrichBooking(updated)
        });
    } catch (err) {
        logger.error({ msg: "Admin reject payment error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get booking statistics (admin dashboard)
 * @route GET /admin/bookings/stats
 * @access Private (Admin only)
 */
export async function adminGetBookingStats(req, res) {
    try {
        const [
            totalBookings,
            activeBookings,
            pendingPayments,
            uploadedPayments,
            verifiedPayments,
            rejectedPayments,
            cancelledBookings
        ] = await Promise.all([
            Booking.count(),
            Booking.count({ where: { status: "active" } }),
            Booking.count({ where: { paymentStatus: "pending" } }),
            Booking.count({ where: { paymentStatus: "uploaded" } }),
            Booking.count({ where: { paymentStatus: "verified" } }),
            Booking.count({ where: { paymentStatus: "rejected" } }),
            Booking.count({ where: { status: "cancelled" } })
        ]);

        return res.json({
            message: "Booking statistics retrieved successfully",
            stats: {
                totalBookings,
                activeBookings,
                cancelledBookings,
                payments: {
                    pending: pendingPayments,
                    uploaded: uploadedPayments,
                    verified: verifiedPayments,
                    rejected: rejectedPayments
                }
            }
        });
    } catch (err) {
        logger.error({ msg: "Admin booking stats error", error: err?.message });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Delete a booking (admin)
 * @route DELETE /admin/bookings/:id
 * @access Private (Admin only)
 */
export async function adminDeleteBooking(req, res) {
    try {
        const { id } = req.params;

        const booking = await Booking.findByPk(id);
        if (!booking) {
            return res.status(404).json({ error: "Booking not found" });
        }

        await booking.destroy();

        logger.info({ msg: "Admin deleted booking", bookingId: id, adminUserId: req.user.id });

        return res.json({
            message: "Booking deleted successfully",
            deletedId: id
        });
    } catch (err) {
        logger.error({ msg: "Admin delete booking error", error: err?.message });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

// ─── history endpoints ─────────────────────────────────────────────────────────

/**
 * Get booking/payment history for the logged-in parent
 * Shows completed, cancelled, and verified/rejected bookings
 * @route GET /bookings/history
 * @access Private (Parent only)
 */
export async function getMyBookingHistory(req, res) {
    try {
        const userId = req.user.id;
        if (req.user.role !== "Parent") {
            return res.status(403).json({ error: "Access denied. Parent role required." });
        }

        const { childId, paymentStatus, status, fromDate, toDate, page = 1, limit = 20 } = req.query;

        const parentProfile = await ParentProfile.findOne({ where: { userId } });
        if (!parentProfile) {
            return res.status(404).json({ error: "Parent profile not found" });
        }

        const where = { parentId: parentProfile.id };

        // Filter by status (default to non-active = history)
        if (status) {
            where.status = status;
        }

        // Filter by payment status
        if (paymentStatus) {
            where.paymentStatus = paymentStatus;
        }

        // Filter by child
        if (childId) {
            where.childId = childId;
        }

        // Date range filter
        if (fromDate || toDate) {
            where.bookingDate = {};
            if (fromDate) where.bookingDate[Op.gte] = fromDate;
            if (toDate) where.bookingDate[Op.lte] = toDate;
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: bookings } = await Booking.findAndCountAll({
            where,
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "dob", "gender", "gradeClass", "photoUrl"]
                },
                {
                    model: User,
                    as: "verifiedByUser",
                    attributes: ["id", "firstName", "lastName"]
                }
            ],
            order: [["updatedAt", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        // Summary stats for the parent
        const [totalPaid, totalPending, totalRejected] = await Promise.all([
            Booking.sum("totalPrice", { where: { parentId: parentProfile.id, paymentStatus: "verified" } }),
            Booking.sum("totalPrice", { where: { parentId: parentProfile.id, paymentStatus: { [Op.in]: ["pending", "uploaded"] } } }),
            Booking.count({ where: { parentId: parentProfile.id, paymentStatus: "rejected" } })
        ]);

        return res.json({
            message: "Booking history retrieved successfully",
            bookings: bookings.map(enrichBooking),
            summary: {
                totalPaidAmount: totalPaid || 0,
                totalPendingAmount: totalPending || 0,
                rejectedCount: totalRejected
            },
            pagination: {
                total: count,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(count / parseInt(limit))
            }
        });
    } catch (err) {
        logger.error({ msg: "Get booking history error", error: err?.message, userId: req.user?.id });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get payment history for admin – focus on payment verifications/rejections
 * @route GET /admin/bookings/payment-history
 * @access Private (Admin only)
 */
export async function adminGetPaymentHistory(req, res) {
    try {
        const {
            paymentStatus,
            verifiedBy,
            fromDate,
            toDate,
            search,
            page = 1,
            limit = 20
        } = req.query;

        const where = {};

        // Only show bookings that have had payment activity (uploaded, verified, rejected)
        if (paymentStatus) {
            where.paymentStatus = paymentStatus;
        } else {
            // Default: show all that have had payment proof uploaded at some point
            where.paymentStatus = { [Op.in]: ["uploaded", "verified", "rejected"] };
        }

        // Filter by admin who verified
        if (verifiedBy) {
            where.paymentVerifiedBy = verifiedBy;
        }

        // Date range for verification date
        if (fromDate || toDate) {
            where.paymentVerifiedAt = {};
            if (fromDate) where.paymentVerifiedAt[Op.gte] = new Date(fromDate);
            if (toDate) where.paymentVerifiedAt[Op.lte] = new Date(toDate + "T23:59:59.999Z");
        }

        // Search by parent info
        if (search) {
            where[Op.or] = [
                { parentName: { [Op.iLike]: `%${search}%` } },
                { parentEmail: { [Op.iLike]: `%${search}%` } },
                { parentPhone: { [Op.iLike]: `%${search}%` } }
            ];
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: bookings } = await Booking.findAndCountAll({
            where,
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "photoUrl"]
                },
                {
                    model: ParentProfile,
                    as: "parent",
                    include: [{
                        model: User,
                        as: "user",
                        attributes: ["id", "firstName", "lastName", "email"]
                    }]
                },
                {
                    model: User,
                    as: "verifiedByUser",
                    attributes: ["id", "firstName", "lastName", "email"]
                }
            ],
            order: [["paymentVerifiedAt", "DESC"], ["updatedAt", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        // Summary stats
        const [
            totalVerifiedAmount,
            totalRejectedCount,
            totalPendingAmount,
            verifiedCount,
            uploadedCount
        ] = await Promise.all([
            Booking.sum("totalPrice", { where: { paymentStatus: "verified" } }),
            Booking.count({ where: { paymentStatus: "rejected" } }),
            Booking.sum("totalPrice", { where: { paymentStatus: { [Op.in]: ["pending", "uploaded"] } } }),
            Booking.count({ where: { paymentStatus: "verified" } }),
            Booking.count({ where: { paymentStatus: "uploaded" } })
        ]);

        return res.json({
            message: "Payment history retrieved successfully",
            bookings: bookings.map(enrichBooking),
            summary: {
                totalVerifiedAmount: totalVerifiedAmount || 0,
                totalPendingAmount: totalPendingAmount || 0,
                verifiedCount,
                uploadedCount,
                rejectedCount: totalRejectedCount
            },
            pagination: {
                total: count,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(count / parseInt(limit))
            }
        });
    } catch (err) {
        logger.error({ msg: "Admin payment history error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get all booking history for admin (completed, cancelled, all statuses)
 * @route GET /admin/bookings/history
 * @access Private (Admin only)
 */
export async function adminGetBookingHistory(req, res) {
    try {
        const {
            status,
            paymentStatus,
            bookingPeriod,
            childId,
            parentId,
            fromDate,
            toDate,
            search,
            page = 1,
            limit = 20
        } = req.query;

        const where = {};

        if (status) where.status = status;
        if (paymentStatus) where.paymentStatus = paymentStatus;
        if (bookingPeriod) where.bookingPeriod = bookingPeriod;
        if (childId) where.childId = childId;
        if (parentId) where.parentId = parentId;

        // Date range for booking date
        if (fromDate || toDate) {
            where.bookingDate = {};
            if (fromDate) where.bookingDate[Op.gte] = fromDate;
            if (toDate) where.bookingDate[Op.lte] = toDate;
        }

        if (search) {
            where[Op.or] = [
                { parentName: { [Op.iLike]: `%${search}%` } },
                { parentEmail: { [Op.iLike]: `%${search}%` } },
                { parentPhone: { [Op.iLike]: `%${search}%` } }
            ];
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows: bookings } = await Booking.findAndCountAll({
            where,
            include: [
                {
                    model: Child,
                    as: "child",
                    attributes: ["id", "fullName", "dob", "gender", "gradeClass", "photoUrl"]
                },
                {
                    model: ParentProfile,
                    as: "parent",
                    include: [{
                        model: User,
                        as: "user",
                        attributes: ["id", "firstName", "lastName", "email", "phoneNumber"]
                    }]
                },
                {
                    model: User,
                    as: "verifiedByUser",
                    attributes: ["id", "firstName", "lastName"]
                }
            ],
            order: [["createdAt", "DESC"]],
            limit: parseInt(limit),
            offset
        });

        // Summary stats
        const [
            totalRevenue,
            totalBookingsCount,
            completedCount,
            cancelledCount,
            activeCount
        ] = await Promise.all([
            Booking.sum("totalPrice", { where: { paymentStatus: "verified" } }),
            Booking.count(),
            Booking.count({ where: { status: "completed" } }),
            Booking.count({ where: { status: "cancelled" } }),
            Booking.count({ where: { status: "active" } })
        ]);

        return res.json({
            message: "Booking history retrieved successfully",
            bookings: bookings.map(enrichBooking),
            summary: {
                totalRevenue: totalRevenue || 0,
                totalBookings: totalBookingsCount,
                activeCount,
                completedCount,
                cancelledCount
            },
            pagination: {
                total: count,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(count / parseInt(limit))
            }
        });
    } catch (err) {
        logger.error({ msg: "Admin booking history error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}
