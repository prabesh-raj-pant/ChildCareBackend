import { DataTypes } from "sequelize";
import sequelize from "../connection.js";
import User from "./user.js";

/**
 * SecureFile model - stores metadata about uploaded files
 * Actual files are stored in the filesystem, not in the database
 */
const SecureFile = sequelize.define("SecureFile", {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    // Original filename (for display purposes)
    originalName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    // Secure filename stored on disk
    storedName: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    // File type category (idProofs, certifications, profilePhotos, etc.)
    fileCategory: {
        type: DataTypes.ENUM("idProofs", "certifications", "profilePhotos", "childPhotos", "messagePhotos", "paymentProofs", "general"),
        allowNull: false
    },
    // MIME type
    mimeType: {
        type: DataTypes.STRING,
        allowNull: false
    },
    // File size in bytes
    fileSize: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    // User who uploaded the file
    uploadedBy: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: User,
            key: "id"
        },
        onDelete: "CASCADE"
    },
    // Associated entity type (e.g., 'PickupAuthorization', 'CaregiverCertification')
    entityType: {
        type: DataTypes.STRING,
        allowNull: true
    },
    // Associated entity ID
    entityId: {
        type: DataTypes.UUID,
        allowNull: true
    },
    // File hash for integrity verification
    fileHash: {
        type: DataTypes.STRING,
        allowNull: true
    },
    // Access control - who can view this file
    accessLevel: {
        type: DataTypes.ENUM("owner", "parent", "caregiver", "admin", "public"),
        defaultValue: "owner"
    },
    // Is the file active/not deleted
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    // Soft delete timestamp
    deletedAt: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
    tableName: "secure_files",
    timestamps: true,
    indexes: [
        { fields: ["uploadedBy"] },
        { fields: ["storedName"] },
        { fields: ["entityType", "entityId"] },
        { fields: ["fileCategory"] }
    ]
});

// Associations
User.hasMany(SecureFile, { foreignKey: "uploadedBy", as: "uploadedFiles" });
SecureFile.belongsTo(User, { foreignKey: "uploadedBy", as: "uploader" });

export default SecureFile;
