import { DataTypes } from "sequelize";
import sequelize from "../connection.js";
import Child from "./child.js";

const PickupAuthorization = sequelize.define("PickupAuthorization", {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    childId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: Child,
            key: "id"
        },
        onDelete: "CASCADE"
    },
    authorizedPersonName: {
        type: DataTypes.STRING,
        allowNull: false
    },
    authorizedPersonPhone: {
        type: DataTypes.STRING,
        allowNull: false
    },
    relationship: {
        type: DataTypes.STRING,
        allowNull: false
    },
    idProofType: {
        type: DataTypes.STRING,
        allowNull: true
    },
    idProofPhotoUrl: {
        type: DataTypes.STRING,
        allowNull: true
    },
    consentDaycarePolicies: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    emergencyMedicalConsent: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    }
}, {
    tableName: "pickup_authorizations",
    timestamps: true
});

// Associations
Child.hasMany(PickupAuthorization, { foreignKey: "childId", as: "pickupAuthorizations" });
PickupAuthorization.belongsTo(Child, { foreignKey: "childId", as: "child" });

export default PickupAuthorization;
