import { DataTypes } from "sequelize";
import sequelize from "../connection.js";
import Child from "./child.js";
import CaregiverProfile from "./caregiverProfile.js";

/**
 * ActivityLog model - caregivers log activities for children assigned to them
 * Tracks various activities like attendance, meals, naps, play, learning, hygiene, incidents
 */
const ActivityLog = sequelize.define("ActivityLog", {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    childId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: Child,
            key: "id"
        },
        onDelete: "CASCADE"
    },
    caregiverId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: CaregiverProfile,
            key: "id"
        },
        onDelete: "CASCADE"
    },
    activityType: {
        type: DataTypes.ENUM(
            "attendance",
            "meal",
            "nap",
            "play",
            "learning",
            "hygiene",
            "incident"
        ),
        allowNull: false
    },
    notes: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: "Observations or notes about the activity"
    },
    // Reference to SecureFile for activity photo (optional)
    photoUrl: {
        type: DataTypes.UUID,
        allowNull: true,
        comment: "References SecureFile.id for activity photo"
    },
    // Time when the activity occurred/was logged
    activityTime: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        comment: "Time when the activity was logged"
    }
}, {
    tableName: "activity_logs",
    timestamps: true,
    indexes: [
        { fields: ["childId"] },
        { fields: ["caregiverId"] },
        { fields: ["activityType"] },
        { fields: ["activityTime"] },
        { fields: ["childId", "activityType"] },
        { fields: ["caregiverId", "activityTime"] }
    ]
});

// Associations
Child.hasMany(ActivityLog, { foreignKey: "childId", as: "activityLogs" });
ActivityLog.belongsTo(Child, { foreignKey: "childId", as: "child" });

CaregiverProfile.hasMany(ActivityLog, { foreignKey: "caregiverId", as: "activityLogs" });
ActivityLog.belongsTo(CaregiverProfile, { foreignKey: "caregiverId", as: "caregiver" });

export default ActivityLog;
