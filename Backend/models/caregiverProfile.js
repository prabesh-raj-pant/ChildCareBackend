import { DataTypes } from "sequelize";
import sequelize from "../connection.js";
import User from "./user.js";

const CaregiverProfile = sequelize.define("CaregiverProfile", {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true,
        references: {
            model: User,
            key: "id"
        },
        onDelete: "CASCADE"
    }
}, {
    tableName: "caregiver_profiles",
    timestamps: true
});

// Associations
User.hasOne(CaregiverProfile, { foreignKey: "userId", as: "caregiverProfile" });
CaregiverProfile.belongsTo(User, { foreignKey: "userId", as: "user" });

export default CaregiverProfile;
