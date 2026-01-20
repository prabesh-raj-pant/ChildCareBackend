import { DataTypes } from "sequelize";
import sequelize from "../connection.js";
import CaregiverProfile from "./caregiverProfile.js";

const CaregiverProfessionalDetails = sequelize.define("CaregiverProfessionalDetails", {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    caregiverId: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true,
        references: {
            model: CaregiverProfile,
            key: "id"
        },
        onDelete: "CASCADE"
    },
    centerName: {
        type: DataTypes.STRING,
        allowNull: true
    },
    role: {
        type: DataTypes.STRING,
        allowNull: true
    },
    experience: {
        type: DataTypes.INTEGER,
        allowNull: true,
        comment: "Experience in years"
    },
    ageGroupHandled: {
        type: DataTypes.STRING,
        allowNull: true,
        comment: "e.g., 0-2, 2-5, 5-10"
    },
    bio: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: "caregiver_professional_details",
    timestamps: true
});

// Associations
CaregiverProfile.hasOne(CaregiverProfessionalDetails, { foreignKey: "caregiverId", as: "professionalDetails" });
CaregiverProfessionalDetails.belongsTo(CaregiverProfile, { foreignKey: "caregiverId", as: "caregiver" });

export default CaregiverProfessionalDetails;
