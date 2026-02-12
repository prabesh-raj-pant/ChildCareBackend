import { DataTypes } from "sequelize";
import sequelize from "../connection.js";
import Child from "./child.js";
import CaregiverProfile from "./caregiverProfile.js";

/**
 * Attendance model - tracks daily attendance of children
 * Caregivers can mark attendance (check-in/check-out) for assigned children
 */
const Attendance = sequelize.define("Attendance", {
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
    date: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM("present", "absent", "late", "excused", "half-day"),
        allowNull: false,
        defaultValue: "present"
    },
    checkInTime: {
        type: DataTypes.TIME,
        allowNull: true
    },
    checkOutTime: {
        type: DataTypes.TIME,
        allowNull: true
    },
    notes: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: "attendance",
    timestamps: true,
    indexes: [
        { fields: ["childId"] },
        { fields: ["caregiverId"] },
        { fields: ["date"] },
        { fields: ["status"] },
        { fields: ["childId", "date"] },
        // Unique constraint: one attendance record per child per date
        { unique: true, fields: ["childId", "date"] }
    ]
});

// Associations
Child.hasMany(Attendance, { foreignKey: "childId", as: "attendanceRecords" });
Attendance.belongsTo(Child, { foreignKey: "childId", as: "child" });

CaregiverProfile.hasMany(Attendance, { foreignKey: "caregiverId", as: "markedAttendance" });
Attendance.belongsTo(CaregiverProfile, { foreignKey: "caregiverId", as: "caregiver" });

export default Attendance;
