import { DataTypes } from "sequelize";
import sequelize from "../connection.js";
import Conversation from "./conversation.js";
import User from "./user.js";

/**
 * Message model - individual messages inside a conversation
 */
const Message = sequelize.define("Message", {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    conversationId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: Conversation,
            key: "id"
        },
        onDelete: "CASCADE"
    },
    senderUserId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: User,
            key: "id"
        },
        onDelete: "CASCADE"
    },
    content: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    messageType: {
        type: DataTypes.ENUM("text", "image", "file"),
        defaultValue: "text"
    },
    mediaUrl: {
        type: DataTypes.UUID,
        allowNull: true,
        comment: "References SecureFile.id for image/file attachments"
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
    tableName: "messages",
    timestamps: true,
    indexes: [
        { fields: ["conversationId"] },
        { fields: ["senderUserId"] },
        { fields: ["createdAt"] },
        { fields: ["conversationId", "createdAt"] }
    ]
});

// Associations
Conversation.hasMany(Message, { foreignKey: "conversationId", as: "messages" });
Message.belongsTo(Conversation, { foreignKey: "conversationId", as: "conversation" });

User.hasMany(Message, { foreignKey: "senderUserId", as: "sentMessages" });
Message.belongsTo(User, { foreignKey: "senderUserId", as: "sender" });

export default Message;
