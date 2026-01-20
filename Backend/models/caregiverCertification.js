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
    certificateUrl: {
        type: DataTypes.STRING,
        allowNull: false
    },
    uploadedAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: "caregiver_certifications",
    timestamps: true
});

// Associations
CaregiverProfile.hasMany(CaregiverCertification, { foreignKey: "caregiverId", as: "certifications" });
CaregiverCertification.belongsTo(CaregiverProfile, { foreignKey: "caregiverId", as: "caregiver" });

export default CaregiverCertification;
