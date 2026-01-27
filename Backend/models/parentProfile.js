import { DataTypes } from "sequelize";
import sequelize from "../connection.js";
import User from "./user.js";
 
const ParentProfile = sequelize.define("ParentProfile", {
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
    tableName: "parent_profiles",
    timestamps: true
});

// Associations
User.hasOne(ParentProfile, { foreignKey: "userId", as: "parentProfile" });
ParentProfile.belongsTo(User, { foreignKey: "userId", as: "user" });

export default ParentProfile;
