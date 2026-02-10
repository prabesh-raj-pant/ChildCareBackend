import { DataTypes } from "sequelize";
import sequelize from "../connection.js";
import CaregiverProfile from "./caregiverProfile.js";

const CaregiverCertification = sequelize.define("CaregiverCertification", {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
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
    certificateName: {
        type: DataTypes.STRING,
        allowNull: true,
        comment: "Name or title of the certification"
    },
    certificateUrl: {
        type: DataTypes.STRING,
        allowNull: false
    },
    uploadedAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    // Verification Badge Fields
    isVerified: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        comment: "Whether the certificate has been verified by admin"
    },
    verificationStatus: {
        type: DataTypes.ENUM("pending", "verified", "rejected"),
        defaultValue: "pending"
        // Note: comment removed due to Sequelize bug with ENUM + comment in ALTER
    },
    verifiedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: "Timestamp when the certificate was verified"
    },
    verifiedBy: {
        type: DataTypes.UUID,
        allowNull: true,
        comment: "Admin user ID who verified the certificate"
    },
    verificationNotes: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: "Notes from admin regarding verification decision"
    },
    badgeType: {
        type: DataTypes.STRING,
        allowNull: true,
        comment: "Type of verification badge (e.g., gold, silver, standard)"
    }
}, {
    tableName: "caregiver_certifications",
    timestamps: true
});

// Associations
CaregiverProfile.hasMany(CaregiverCertification, { foreignKey: "caregiverId", as: "certifications" });
CaregiverCertification.belongsTo(CaregiverProfile, { foreignKey: "caregiverId", as: "caregiver" });

export default CaregiverCertification;
