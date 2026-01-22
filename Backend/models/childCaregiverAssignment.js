import { DataTypes } from "sequelize";
import sequelize from "../connection.js";
import Child from "./child.js";
import CaregiverProfile from "./caregiverProfile.js";
import User from "./user.js";

/**
 * ChildCaregiverAssignment model - tracks which children are assigned to which caregivers
 * Created by admin to assign children to caregivers for care
 */
const ChildCaregiverAssignment = sequelize.define("ChildCaregiverAssignment", {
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
    assignedBy: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: User,
            key: "id"
        },
        comment: "Admin user who made the assignment"
    },
    startDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
    endDate: {
        type: DataTypes.DATEONLY,
        allowNull: true,
        comment: "Null means ongoing assignment"
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    notes: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: "child_caregiver_assignments",
    timestamps: true,
    indexes: [
        { fields: ["childId"] },
        { fields: ["caregiverId"] },
        { fields: ["isActive"] },
        { unique: true, fields: ["childId", "caregiverId", "isActive"], where: { isActive: true } }
    ]
});

// Associations
Child.hasMany(ChildCaregiverAssignment, { foreignKey: "childId", as: "caregiverAssignments" });
ChildCaregiverAssignment.belongsTo(Child, { foreignKey: "childId", as: "child" });

CaregiverProfile.hasMany(ChildCaregiverAssignment, { foreignKey: "caregiverId", as: "childAssignments" });
ChildCaregiverAssignment.belongsTo(CaregiverProfile, { foreignKey: "caregiverId", as: "caregiver" });

User.hasMany(ChildCaregiverAssignment, { foreignKey: "assignedBy", as: "madeAssignments" });
ChildCaregiverAssignment.belongsTo(User, { foreignKey: "assignedBy", as: "assignedByUser" });

export default ChildCaregiverAssignment;
