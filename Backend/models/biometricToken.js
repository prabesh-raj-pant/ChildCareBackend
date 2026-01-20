import { DataTypes } from "sequelize";
import sequelize from "../connection.js";
import User from "./user.js";

/**
 * BiometricToken model - stores biometric authentication tokens for devices
 * 
 * Flow:
 * 1. User logs in with password
 * 2. User enables biometric login - device generates a public key
 * 3. Server stores public key hash and issues a biometric token
 * 4. On biometric login: device signs a challenge with private key (after biometric verification)
 * 5. Server validates signature and issues access/refresh tokens
 */
const BiometricToken = sequelize.define("BiometricToken", {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: User,
            key: "id"
        },
        onDelete: "CASCADE"
    },
    // Device identifier (unique per device)
    deviceId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    // Hashed biometric token (stored securely on device, verified by server)
    tokenHash: {
        type: DataTypes.STRING,
        allowNull: false
    },
    // Device public key for challenge-response (optional, for advanced security)
    publicKey: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    // Device information
    deviceName: {
        type: DataTypes.STRING,
        allowNull: true
    },
    deviceType: {
        type: DataTypes.ENUM("ios", "android", "other"),
        defaultValue: "other"
    },
    // Biometric type used
    biometricType: {
        type: DataTypes.ENUM("fingerprint", "face", "iris", "other"),
        defaultValue: "fingerprint"
    },
    // Is this biometric registration active
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    // Last used timestamp
    lastUsedAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
    // Expiration (optional - biometric tokens can expire)
    expiresAt: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
    tableName: "biometric_tokens",
    timestamps: true,
    indexes: [
        { fields: ["userId"] },
        { fields: ["deviceId"] },
        { fields: ["tokenHash"] },
        { unique: true, fields: ["userId", "deviceId"] }
    ]
});

// Associations
User.hasMany(BiometricToken, { foreignKey: "userId", as: "biometricTokens" });
BiometricToken.belongsTo(User, { foreignKey: "userId", as: "user" });

export default BiometricToken;
