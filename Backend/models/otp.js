import { DataTypes } from "sequelize";
import sequelize from "../connection.js";

const OTP = sequelize.define("OTP", {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false
    },
    role: {
        type: DataTypes.STRING,
        allowNull: false
    },
    otp: {
        type: DataTypes.STRING,
        allowNull: false
    },
    expiresAt: {
        type: DataTypes.DATE,
        allowNull: false
    },
    isUsed: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    }
}, {
    tableName: "otps",
    timestamps: true,
    indexes: [
        {
            fields: ["email", "createdAt"]
        },
        {
            fields: ["email", "otp", "isUsed"]
        }
    ]
});

export default OTP;
