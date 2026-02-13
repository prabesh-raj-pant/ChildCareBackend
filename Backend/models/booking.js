import { DataTypes } from "sequelize";
import sequelize from "../connection.js";
import User from "./user.js";
import ParentProfile from "./parentProfile.js";
import Child from "./child.js";

/**
 * Booking model – parents book care-slots for their children.
 *
 * bookingPeriod: one_day | weekly | monthly | six_months
 * paymentStatus: pending | uploaded | verified | rejected
 */
const Booking = sequelize.define("Booking", {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },

    // ── who is booking ────────────────────────────────────────────────────
    parentId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: ParentProfile, key: "id" },
        onDelete: "CASCADE",
        comment: "Parent profile that made the booking"
    },
    childId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: Child, key: "id" },
        onDelete: "CASCADE",
        comment: "Child the booking is for"
    },

    // ── auto-filled parent info (snapshot at booking time) ────────────────
    parentName: {
        type: DataTypes.STRING,
        allowNull: false,
        comment: "Auto-filled from logged-in user"
    },
    parentEmail: {
        type: DataTypes.STRING,
        allowNull: false,
        comment: "Auto-filled from logged-in user"
    },
    parentPhone: {
        type: DataTypes.STRING,
        allowNull: false,
        comment: "Auto-filled from logged-in user"
    },

    // ── schedule ──────────────────────────────────────────────────────────
    bookingDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        comment: "Start date of the booking"
    },
    bookingPeriod: {
        type: DataTypes.ENUM("one_day", "weekly", "monthly", "six_months"),
        allowNull: false
    },
    startTime: {
        type: DataTypes.TIME,
        allowNull: false
    },
    endTime: {
        type: DataTypes.TIME,
        allowNull: false
    },

    // ── extras ────────────────────────────────────────────────────────────
    enrichmentActivity: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        comment: "Whether enrichment activities are requested"
    },

    // ── pricing (NPR) ─────────────────────────────────────────────────────
    totalHours: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
        comment: "Calculated hours between startTime and endTime"
    },
    basePrice: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        comment: "Price based on bookingPeriod and hours (NPR)"
    },
    enrichmentPrice: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 0,
        comment: "NPR 1500 if enrichmentActivity is true, else 0"
    },
    totalPrice: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        comment: "basePrice + enrichmentPrice (NPR)"
    },

    // ── payment ───────────────────────────────────────────────────────────
    paymentStatus: {
        type: DataTypes.ENUM("pending", "uploaded", "verified", "rejected"),
        defaultValue: "pending"
    },
    paymentProofFileId: {
        type: DataTypes.UUID,
        allowNull: true,
        comment: "References SecureFile.id for payment proof (PDF/image)"
    },
    paymentVerifiedBy: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: User, key: "id" },
        comment: "Admin who verified/rejected the payment"
    },
    paymentVerifiedAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
    paymentNotes: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: "Admin notes on payment verification/rejection"
    },

    // ── booking status ────────────────────────────────────────────────────
    status: {
        type: DataTypes.ENUM("active", "cancelled", "completed"),
        defaultValue: "active"
    },
    notes: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: "Optional notes from parent"
    }
}, {
    tableName: "bookings",
    timestamps: true,
    indexes: [
        { fields: ["parentId"] },
        { fields: ["childId"] },
        { fields: ["bookingDate"] },
        { fields: ["bookingPeriod"] },
        { fields: ["paymentStatus"] },
        { fields: ["status"] },
        { fields: ["parentId", "status"] },
        { fields: ["childId", "bookingDate"] }
    ]
});

// ── associations ───────────────────────────────────────────────────────────────
ParentProfile.hasMany(Booking, { foreignKey: "parentId", as: "bookings" });
Booking.belongsTo(ParentProfile, { foreignKey: "parentId", as: "parent" });

Child.hasMany(Booking, { foreignKey: "childId", as: "bookings" });
Booking.belongsTo(Child, { foreignKey: "childId", as: "child" });

User.hasMany(Booking, { foreignKey: "paymentVerifiedBy", as: "verifiedBookings" });
Booking.belongsTo(User, { foreignKey: "paymentVerifiedBy", as: "verifiedByUser" });

export default Booking;
