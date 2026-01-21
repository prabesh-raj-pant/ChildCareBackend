import { DataTypes } from "sequelize";
import sequelize from "../connection.js";
import ParentProfile from "./parentProfile.js";

const Child = sequelize.define("Child", {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    parentId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: ParentProfile,
            key: "id"
        },
        onDelete: "CASCADE"
    },
    fullName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    dob: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    gender: {
        type: DataTypes.ENUM('Male', 'Female', 'Other'),
        allowNull: false
    },
    gradeClass: {
        type: DataTypes.STRING,
        allowNull: true
    },
    allergies: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    medicalConditions: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    specialCareInstructions: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    // Reference to SecureFile for child's photo
    photoUrl: {
        type: DataTypes.UUID,
        allowNull: true,
        comment: "References SecureFile.id for the child's photo"
    }
}, {
    tableName: "children",
    timestamps: true
});

// Associations
ParentProfile.hasMany(Child, { foreignKey: "parentId", as: "children" });
Child.belongsTo(ParentProfile, { foreignKey: "parentId", as: "parent" });

export default Child;
