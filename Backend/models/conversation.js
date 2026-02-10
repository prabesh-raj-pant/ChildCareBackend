import { DataTypes } from "sequelize";
import sequelize from "../connection.js";
import User from "./user.js";
import ChildCaregiverAssignment from "./childCaregiverAssignment.js";

/**
 * Conversation model - represents a messaging thread between a parent and
 * the caregiver assigned to their child.  One conversation per assignment.
 */
const Conversation = sequelize.define("Conversation", {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    assignmentId: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true,
        references: {
            model: ChildCaregiverAssignment,
            key: "id"
        },
        onDelete: "CASCADE",
        comment: "The child-caregiver assignment this conversation is about"
    },
    parentUserId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: User, key: "id" },
        onDelete: "CASCADE"
    },
    caregiverUserId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: User, key: "id" },
        onDelete: "CASCADE"
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    lastMessageAt: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
    tableName: "conversations",
    timestamps: true,
    indexes: [
        { fields: ["parentUserId"] },
        { fields: ["caregiverUserId"] },
        { fields: ["assignmentId"] }
    ]
});

// Associations
ChildCaregiverAssignment.hasOne(Conversation, { foreignKey: "assignmentId", as: "conversation" });
Conversation.belongsTo(ChildCaregiverAssignment, { foreignKey: "assignmentId", as: "assignment" });

User.hasMany(Conversation, { foreignKey: "parentUserId", as: "parentConversations" });
Conversation.belongsTo(User, { foreignKey: "parentUserId", as: "parentUser" });

User.hasMany(Conversation, { foreignKey: "caregiverUserId", as: "caregiverConversations" });
Conversation.belongsTo(User, { foreignKey: "caregiverUserId", as: "caregiverUser" });

export default Conversation;
