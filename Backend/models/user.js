import { DataTypes } from "sequelize";
import sequelize from "../connection.js";

const User = sequelize.define("User", {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    firstName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    middleName: {
        type: DataTypes.STRING,
        allowNull: true
    },
    lastName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    age: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    address: {
        type: DataTypes.STRING,
        allowNull: true
    },
    phoneNumber: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
            isEmail: true
        }
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    },
    role: {
        type: DataTypes.ENUM('Parent', 'Caregiver', 'Admin'),
        defaultValue: 'Parent'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    // Reference to SecureFile for user's profile photo
    profilePhotoUrl: {
        type: DataTypes.UUID,
        allowNull: true,
        comment: "References SecureFile.id for the user's profile photo"
    }
}, {
    tableName: "users",
    timestamps: true
});

export default User;