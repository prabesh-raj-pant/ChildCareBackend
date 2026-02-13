import { DataTypes } from "sequelize";
import sequelize from "../connection.js";
import User from "./user.js";

/**
 * Notification model - stores notifications for Admin, Parent, and Caregiver users
 *
 * Notification types by role:
 *   Admin:     new_parent, new_caregiver, new_child, new_certification
 *   Parent:    new_message, activity_added, child_checked_in, child_checked_out
 *   Caregiver: child_assigned, new_message, certification_verified
 */
const Notification = sequelize.define("Notification", {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: User,
            key: "id"
        },
        onDelete: "CASCADE",
        comment: "The user who receives this notification"
    },
    type: {
        type: DataTypes.ENUM(
            // Admin notifications
            "new_parent",
            "new_caregiver",
            "new_child",
            "new_certification",
            // Parent notifications
            "new_message",
            "activity_added",
            "child_checked_in",
            "child_checked_out",
            // Caregiver notifications
            "child_assigned",
            // "new_message" is reused for caregivers too
            "certification_verified",
            // Booking notifications
            "new_booking",
            "booking_payment_verified",
            "booking_payment_rejected"
        ),
        allowNull: false
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false,
        comment: "Short notification title"
    },
    body: {
        type: DataTypes.TEXT,
        allowNull: false,
        comment: "Detailed notification message"
    },
    data: {
        type: DataTypes.JSONB,
        allowNull: true,
        defaultValue: {},
        comment: "Extra payload – entity IDs, names, etc."
    },
    isRead: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    readAt: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
    tableName: "notifications",
    timestamps: true,
    indexes: [
        { fields: ["userId"] },
        { fields: ["type"] },
        { fields: ["isRead"] },
        { fields: ["userId", "isRead"] },
        { fields: ["createdAt"] }
    ]
});

// Associations
User.hasMany(Notification, { foreignKey: "userId", as: "notifications" });
Notification.belongsTo(User, { foreignKey: "userId", as: "user" });

export default Notification;
