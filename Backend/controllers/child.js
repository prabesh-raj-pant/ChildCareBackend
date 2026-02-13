import logger from "../middlewares/logger.js";
import Child from "../models/child.js";
import ParentProfile from "../models/parentProfile.js";
import PickupAuthorization from "../models/pickupAuthorization.js";
import User from "../models/user.js";
import { generateFileApiUrl } from "./file.js";
import { notifyRole } from "./notification.js";

/**
 * Transform child data to include image API URLs
 */
function transformChildWithImageUrls(childData) {
    if (!childData) return childData;
    
    const transformed = childData.toJSON ? childData.toJSON() : { ...childData };
    
    if (transformed.photoUrl) {
        transformed.photoApiUrl = generateFileApiUrl(transformed.photoUrl);
    }
    
    if (transformed.pickupAuthorizations && Array.isArray(transformed.pickupAuthorizations)) {
        transformed.pickupAuthorizations = transformed.pickupAuthorizations.map(auth => {
            const authData = auth.toJSON ? auth.toJSON() : { ...auth };
            if (authData.idProofPhotoUrl) {
                authData.idProofPhotoApiUrl = generateFileApiUrl(authData.idProofPhotoUrl);
            }
            return authData;
        });
    }
    
    return transformed;
}

/**
 * Get all children for the authenticated parent
 * @route GET /children
 * @access Private (Parent only)
 */
export async function getAllChildren(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        if (userRole !== "Parent") {
            return res.status(403).json({ error: "Access denied. Parent role required." });
        }

        const parentProfile = await ParentProfile.findOne({ where: { userId } });
        if (!parentProfile) {
            return res.status(404).json({ error: "Parent profile not found" });
        }

        const children = await Child.findAll({
            where: { parentId: parentProfile.id },
            include: [{
                model: PickupAuthorization,
                as: "pickupAuthorizations"
            }],
            order: [["createdAt", "DESC"]]
        });

        const transformedChildren = children.map(child => transformChildWithImageUrls(child));

        return res.json({
            message: "Children retrieved successfully",
            count: transformedChildren.length,
            children: transformedChildren
        });
    } catch (err) {
        logger.error({
            msg: "Get all children error",
            error: err?.message,
            stack: err?.stack,
            route: "/children",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Get a single child by ID
 * @route GET /children/:id
 * @access Private (Parent only - must own the child)
 */
export async function getChildById(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        const { id } = req.params;

        if (userRole !== "Parent") {
            return res.status(403).json({ error: "Access denied. Parent role required." });
        }

        const parentProfile = await ParentProfile.findOne({ where: { userId } });
        if (!parentProfile) {
            return res.status(404).json({ error: "Parent profile not found" });
        }

        const child = await Child.findOne({
            where: { id, parentId: parentProfile.id },
            include: [{
                model: PickupAuthorization,
                as: "pickupAuthorizations"
            }]
        });

        if (!child) {
            return res.status(404).json({ error: "Child not found" });
        }

        const transformedChild = transformChildWithImageUrls(child);

        return res.json({
            message: "Child retrieved successfully",
            child: transformedChild
        });
    } catch (err) {
        logger.error({
            msg: "Get child by ID error",
            error: err?.message,
            stack: err?.stack,
            route: "/children/:id",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Create a new child
 * @route POST /children
 * @access Private (Parent only)
 */
export async function createChild(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        if (userRole !== "Parent") {
            return res.status(403).json({ error: "Access denied. Parent role required." });
        }

        const parentProfile = await ParentProfile.findOne({ where: { userId } });
        if (!parentProfile) {
            return res.status(404).json({ error: "Parent profile not found" });
        }

        const {
            fullName,
            dob,
            gender,
            gradeClass,
            allergies,
            medicalConditions,
            specialCareInstructions,
            pickupAuthorizations
        } = req.body;

        // Create the child
        const child = await Child.create({
            parentId: parentProfile.id,
            fullName,
            dob,
            gender,
            gradeClass,
            allergies,
            medicalConditions,
            specialCareInstructions
        });

        // Create pickup authorizations if provided
        let createdPickupAuths = [];
        if (pickupAuthorizations && Array.isArray(pickupAuthorizations)) {
            for (const auth of pickupAuthorizations) {
                const pickupAuth = await PickupAuthorization.create({
                    childId: child.id,
                    authorizedPersonName: auth.authorizedPersonName,
                    authorizedPersonPhone: auth.authorizedPersonPhone,
                    relationship: auth.relationship,
                    idProofType: auth.idProofType,
                    idProofPhotoUrl: auth.idProofPhotoUrl,
                    consentDaycarePolicies: auth.consentDaycarePolicies || false,
                    emergencyMedicalConsent: auth.emergencyMedicalConsent || false
                });
                createdPickupAuths.push(pickupAuth);
            }
        }

        // Fetch the complete child with associations
        const completeChild = await Child.findByPk(child.id, {
            include: [{
                model: PickupAuthorization,
                as: "pickupAuthorizations"
            }]
        });

        const transformedChild = transformChildWithImageUrls(completeChild);

        logger.info({
            msg: "Child created successfully",
            childId: child.id,
            parentId: parentProfile.id,
            userId
        });

        // Notify all admins about new child
        const parentUser = await User.findByPk(userId, { attributes: ["firstName", "lastName"] });
        notifyRole({
            role: "Admin",
            type: "new_child",
            title: "New Child Added",
            body: `${fullName} has been added by parent ${parentUser?.firstName || ""} ${parentUser?.lastName || ""}.`,
            data: { childId: child.id, childName: fullName, parentUserId: userId }
        });

        return res.status(201).json({
            message: "Child created successfully",
            child: transformedChild
        });
    } catch (err) {
        logger.error({
            msg: "Create child error",
            error: err?.message,
            stack: err?.stack,
            route: "/children",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Update a child
 * @route PUT /children/:id
 * @access Private (Parent only - must own the child)
 */
export async function updateChild(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        const { id } = req.params;

        if (userRole !== "Parent") {
            return res.status(403).json({ error: "Access denied. Parent role required." });
        }

        const parentProfile = await ParentProfile.findOne({ where: { userId } });
        if (!parentProfile) {
            return res.status(404).json({ error: "Parent profile not found" });
        }

        const child = await Child.findOne({
            where: { id, parentId: parentProfile.id }
        });

        if (!child) {
            return res.status(404).json({ error: "Child not found" });
        }

        const {
            fullName,
            dob,
            gender,
            gradeClass,
            allergies,
            medicalConditions,
            specialCareInstructions
        } = req.body;

        // Update only provided fields
        const updateData = {};
        if (fullName !== undefined) updateData.fullName = fullName;
        if (dob !== undefined) updateData.dob = dob;
        if (gender !== undefined) updateData.gender = gender;
        if (gradeClass !== undefined) updateData.gradeClass = gradeClass;
        if (allergies !== undefined) updateData.allergies = allergies;
        if (medicalConditions !== undefined) updateData.medicalConditions = medicalConditions;
        if (specialCareInstructions !== undefined) updateData.specialCareInstructions = specialCareInstructions;

        await child.update(updateData);

        // Fetch updated child with associations
        const updatedChild = await Child.findByPk(child.id, {
            include: [{
                model: PickupAuthorization,
                as: "pickupAuthorizations"
            }]
        });

        const transformedChild = transformChildWithImageUrls(updatedChild);

        logger.info({
            msg: "Child updated successfully",
            childId: child.id,
            userId
        });

        return res.json({
            message: "Child updated successfully",
            child: transformedChild
        });
    } catch (err) {
        logger.error({
            msg: "Update child error",
            error: err?.message,
            stack: err?.stack,
            route: "/children/:id",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Delete a child
 * @route DELETE /children/:id
 * @access Private (Parent only - must own the child)
 */
export async function deleteChild(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        const { id } = req.params;

        if (userRole !== "Parent") {
            return res.status(403).json({ error: "Access denied. Parent role required." });
        }

        const parentProfile = await ParentProfile.findOne({ where: { userId } });
        if (!parentProfile) {
            return res.status(404).json({ error: "Parent profile not found" });
        }

        const child = await Child.findOne({
            where: { id, parentId: parentProfile.id }
        });

        if (!child) {
            return res.status(404).json({ error: "Child not found" });
        }

        const childId = child.id;
        const childName = child.fullName;

        // Delete the child (pickup authorizations will be cascade deleted)
        await child.destroy();

        logger.info({
            msg: "Child deleted successfully",
            childId,
            childName,
            userId
        });

        return res.json({
            message: "Child deleted successfully",
            deletedChildId: childId
        });
    } catch (err) {
        logger.error({
            msg: "Delete child error",
            error: err?.message,
            stack: err?.stack,
            route: "/children/:id",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Add pickup authorization for a child
 * @route POST /children/:id/pickup-authorizations
 * @access Private (Parent only - must own the child)
 */
export async function addPickupAuthorization(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        const { id } = req.params;

        if (userRole !== "Parent") {
            return res.status(403).json({ error: "Access denied. Parent role required." });
        }

        const parentProfile = await ParentProfile.findOne({ where: { userId } });
        if (!parentProfile) {
            return res.status(404).json({ error: "Parent profile not found" });
        }

        const child = await Child.findOne({
            where: { id, parentId: parentProfile.id }
        });

        if (!child) {
            return res.status(404).json({ error: "Child not found" });
        }

        const {
            authorizedPersonName,
            authorizedPersonPhone,
            relationship,
            idProofType,
            idProofPhotoUrl,
            consentDaycarePolicies,
            emergencyMedicalConsent
        } = req.body;

        const pickupAuth = await PickupAuthorization.create({
            childId: child.id,
            authorizedPersonName,
            authorizedPersonPhone,
            relationship,
            idProofType,
            idProofPhotoUrl,
            consentDaycarePolicies: consentDaycarePolicies || false,
            emergencyMedicalConsent: emergencyMedicalConsent || false
        });

        const transformedAuth = pickupAuth.toJSON();
        if (transformedAuth.idProofPhotoUrl) {
            transformedAuth.idProofPhotoApiUrl = generateFileApiUrl(transformedAuth.idProofPhotoUrl);
        }

        logger.info({
            msg: "Pickup authorization added successfully",
            pickupAuthId: pickupAuth.id,
            childId: child.id,
            userId
        });

        return res.status(201).json({
            message: "Pickup authorization added successfully",
            pickupAuthorization: transformedAuth
        });
    } catch (err) {
        logger.error({
            msg: "Add pickup authorization error",
            error: err?.message,
            stack: err?.stack,
            route: "/children/:id/pickup-authorizations",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Update pickup authorization
 * @route PUT /children/:childId/pickup-authorizations/:authId
 * @access Private (Parent only - must own the child)
 */
export async function updatePickupAuthorization(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        const { childId, authId } = req.params;

        if (userRole !== "Parent") {
            return res.status(403).json({ error: "Access denied. Parent role required." });
        }

        const parentProfile = await ParentProfile.findOne({ where: { userId } });
        if (!parentProfile) {
            return res.status(404).json({ error: "Parent profile not found" });
        }

        const child = await Child.findOne({
            where: { id: childId, parentId: parentProfile.id }
        });

        if (!child) {
            return res.status(404).json({ error: "Child not found" });
        }

        const pickupAuth = await PickupAuthorization.findOne({
            where: { id: authId, childId: child.id }
        });

        if (!pickupAuth) {
            return res.status(404).json({ error: "Pickup authorization not found" });
        }

        const {
            authorizedPersonName,
            authorizedPersonPhone,
            relationship,
            idProofType,
            consentDaycarePolicies,
            emergencyMedicalConsent
        } = req.body;

        const updateData = {};
        if (authorizedPersonName !== undefined) updateData.authorizedPersonName = authorizedPersonName;
        if (authorizedPersonPhone !== undefined) updateData.authorizedPersonPhone = authorizedPersonPhone;
        if (relationship !== undefined) updateData.relationship = relationship;
        if (idProofType !== undefined) updateData.idProofType = idProofType;
        if (consentDaycarePolicies !== undefined) updateData.consentDaycarePolicies = consentDaycarePolicies;
        if (emergencyMedicalConsent !== undefined) updateData.emergencyMedicalConsent = emergencyMedicalConsent;

        await pickupAuth.update(updateData);

        const transformedAuth = pickupAuth.toJSON();
        if (transformedAuth.idProofPhotoUrl) {
            transformedAuth.idProofPhotoApiUrl = generateFileApiUrl(transformedAuth.idProofPhotoUrl);
        }

        logger.info({
            msg: "Pickup authorization updated successfully",
            pickupAuthId: pickupAuth.id,
            childId: child.id,
            userId
        });

        return res.json({
            message: "Pickup authorization updated successfully",
            pickupAuthorization: transformedAuth
        });
    } catch (err) {
        logger.error({
            msg: "Update pickup authorization error",
            error: err?.message,
            stack: err?.stack,
            route: "/children/:childId/pickup-authorizations/:authId",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Delete pickup authorization
 * @route DELETE /children/:childId/pickup-authorizations/:authId
 * @access Private (Parent only - must own the child)
 */
export async function deletePickupAuthorization(req, res) {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        const { childId, authId } = req.params;

        if (userRole !== "Parent") {
            return res.status(403).json({ error: "Access denied. Parent role required." });
        }

        const parentProfile = await ParentProfile.findOne({ where: { userId } });
        if (!parentProfile) {
            return res.status(404).json({ error: "Parent profile not found" });
        }

        const child = await Child.findOne({
            where: { id: childId, parentId: parentProfile.id }
        });

        if (!child) {
            return res.status(404).json({ error: "Child not found" });
        }

        const pickupAuth = await PickupAuthorization.findOne({
            where: { id: authId, childId: child.id }
        });

        if (!pickupAuth) {
            return res.status(404).json({ error: "Pickup authorization not found" });
        }

        const deletedAuthId = pickupAuth.id;
        await pickupAuth.destroy();

        logger.info({
            msg: "Pickup authorization deleted successfully",
            pickupAuthId: deletedAuthId,
            childId: child.id,
            userId
        });

        return res.json({
            message: "Pickup authorization deleted successfully",
            deletedPickupAuthorizationId: deletedAuthId
        });
    } catch (err) {
        logger.error({
            msg: "Delete pickup authorization error",
            error: err?.message,
            stack: err?.stack,
            route: "/children/:childId/pickup-authorizations/:authId",
            userId: req.user?.id
        });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}
