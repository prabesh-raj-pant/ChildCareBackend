import fs from "fs";
import path from "path";
import crypto from "crypto";
import mime from "mime-types";
import SecureFile from "../models/secureFile.js";
import User from "../models/user.js";
import ParentProfile from "../models/parentProfile.js";
import CaregiverProfile from "../models/caregiverProfile.js";
import Child from "../models/child.js";
import PickupAuthorization from "../models/pickupAuthorization.js";
import CaregiverCertification from "../models/caregiverCertification.js";
import Message from "../models/message.js";
import Conversation from "../models/conversation.js";
import { getSecureFilePath, deleteFile, UPLOAD_DIRS } from "../middlewares/upload.js";
import logger from "../middlewares/logger.js";

/**
 * Generate the API URL for accessing a secure file
 * This URL can be used by frontend to fetch/preview the image through authenticated API
 * @param {string|null} fileId - The UUID of the secure file
 * @returns {string|null} The API URL to access the file, or null if no fileId
 */
export function generateFileApiUrl(fileId) {
    if (!fileId) return null;
    return `/files/${fileId}`;
}

/**
 * Transform profile data to include proper image API URLs
 * Converts file IDs stored in database to API URLs that frontend can use
 * @param {Object} profileData - The profile data object
 * @param {string} type - Type of profile: 'parent', 'caregiver', or 'user'
 * @returns {Object} Profile data with image URLs
 */
export function transformProfileWithImageUrls(profileData, type = 'user') {
    if (!profileData) return profileData;
    
    const transformed = { ...profileData };
    
    // Transform user profile photo
    if (transformed.profilePhotoUrl) {
        transformed.profilePhotoApiUrl = generateFileApiUrl(transformed.profilePhotoUrl);
    }
    
    // Transform children photos (for parent profiles)
    if (transformed.children && Array.isArray(transformed.children)) {
        transformed.children = transformed.children.map(child => {
            const childData = child.toJSON ? child.toJSON() : { ...child };
            if (childData.photoUrl) {
                childData.photoApiUrl = generateFileApiUrl(childData.photoUrl);
            }
            // Transform pickup authorization ID proof photos
            if (childData.pickupAuthorizations && Array.isArray(childData.pickupAuthorizations)) {
                childData.pickupAuthorizations = childData.pickupAuthorizations.map(auth => {
                    const authData = auth.toJSON ? auth.toJSON() : { ...auth };
                    if (authData.idProofPhotoUrl) {
                        authData.idProofPhotoApiUrl = generateFileApiUrl(authData.idProofPhotoUrl);
                    }
                    return authData;
                });
            }
            return childData;
        });
    }
    
    // Transform certification URLs (for caregiver profiles)
    if (transformed.certifications && Array.isArray(transformed.certifications)) {
        transformed.certifications = transformed.certifications.map(cert => {
            const certData = cert.toJSON ? cert.toJSON() : { ...cert };
            if (certData.certificateUrl) {
                certData.certificateApiUrl = generateFileApiUrl(certData.certificateUrl);
            }
            return certData;
        });
    }
    
    return transformed;
}

/**
 * Calculate file hash for integrity verification
 */
function calculateFileHash(filePath) {
    return new Promise((resolve, reject) => {
        const hash = crypto.createHash("sha256");
        const stream = fs.createReadStream(filePath);
        stream.on("error", reject);
        stream.on("data", chunk => hash.update(chunk));
        stream.on("end", () => resolve(hash.digest("hex")));
    });
}

/**
 * Upload ID proof photo for pickup authorization
 */
export async function uploadIdProofPhoto(req, res) {
    try {
        if (!req.file) {
            return res.status(400).json({ error: "No file uploaded" });
        }

        const { pickupAuthorizationId } = req.body;
        if (!pickupAuthorizationId) {
            // Delete the uploaded file since we can't associate it
            await deleteFile(req.file.path);
            return res.status(400).json({ error: "pickupAuthorizationId is required" });
        }

        // Verify the pickup authorization belongs to the user's child
        const authorization = await PickupAuthorization.findByPk(pickupAuthorizationId, {
            include: [{
                model: Child,
                as: "child",
                include: [{
                    model: ParentProfile,
                    as: "parent"
                }]
            }]
        });

        if (!authorization) {
            await deleteFile(req.file.path);
            return res.status(404).json({ error: "Pickup authorization not found" });
        }

        // Check if user owns this authorization (through their parent profile)
        if (authorization.child.parent.userId !== req.user.id) {
            await deleteFile(req.file.path);
            return res.status(403).json({ error: "Not authorized to upload for this authorization" });
        }

        // Calculate file hash
        const fileHash = await calculateFileHash(req.file.path);

        // Create secure file record
        const secureFile = await SecureFile.create({
            originalName: req.file.originalname,
            storedName: req.file.filename,
            fileCategory: "idProofs",
            mimeType: req.file.mimetype,
            fileSize: req.file.size,
            uploadedBy: req.user.id,
            entityType: "PickupAuthorization",
            entityId: pickupAuthorizationId,
            fileHash,
            accessLevel: "parent"
        });

        // Update pickup authorization with file reference
        await authorization.update({
            idProofPhotoUrl: secureFile.id
        });

        return res.status(201).json({
            message: "ID proof uploaded successfully",
            fileId: secureFile.id,
            originalName: secureFile.originalName,
            imageUrl: `/files/${secureFile.id}`
        });
    } catch (err) {
        logger.error({ msg: "Upload ID proof error", error: err?.message, stack: err?.stack });
        if (req.file) await deleteFile(req.file.path);
        return res.status(500).json({ error: "Server error" });
    }
}

/**
 * Upload caregiver certification
 */
export async function uploadCaregiverCertification(req, res) {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: "No files uploaded" });
        }

        // Get caregiver profile
        const caregiverProfile = await CaregiverProfile.findOne({
            where: { userId: req.user.id }
        });

        if (!caregiverProfile) {
            // Delete uploaded files
            for (const file of req.files) {
                await deleteFile(file.path);
            }
            return res.status(403).json({ error: "Only caregivers can upload certifications" });
        }

        // Parse certificate names if provided (can be a JSON array string or array)
        let certificateNames = [];
        if (req.body.certificateNames) {
            try {
                certificateNames = typeof req.body.certificateNames === 'string' 
                    ? JSON.parse(req.body.certificateNames) 
                    : req.body.certificateNames;
            } catch (e) {
                // If parsing fails, treat as single name for all files
                certificateNames = [req.body.certificateNames];
            }
        }

        const uploadedFiles = [];

        for (let i = 0; i < req.files.length; i++) {
            const file = req.files[i];
            // Calculate file hash
            const fileHash = await calculateFileHash(file.path);

            // Create secure file record
            const secureFile = await SecureFile.create({
                originalName: file.originalname,
                storedName: file.filename,
                fileCategory: "certifications",
                mimeType: file.mimetype,
                fileSize: file.size,
                uploadedBy: req.user.id,
                entityType: "CaregiverCertification",
                entityId: null, // Will be updated after creating certification
                fileHash,
                accessLevel: "caregiver"
            });

            // Get certificate name for this file (use index or default to null)
            const certName = certificateNames[i] || null;

            // Create caregiver certification record
            const certification = await CaregiverCertification.create({
                caregiverId: caregiverProfile.id,
                certificateUrl: secureFile.id,
                certificateName: certName
            });

            // Update secure file with entity ID
            await secureFile.update({ entityId: certification.id });

            uploadedFiles.push({
                fileId: secureFile.id,
                certificationId: certification.id,
                certificateName: certName,
                originalName: file.originalname,
                imageUrl: `/files/${secureFile.id}`
            });
        }

        return res.status(201).json({
            message: "Certifications uploaded successfully",
            files: uploadedFiles
        });
    } catch (err) {
        logger.error({ msg: "Upload certification error", error: err?.message, stack: err?.stack });
        if (req.files) {
            for (const file of req.files) {
                await deleteFile(file.path);
            }
        }
        return res.status(500).json({ error: "Server error" });
    }
}

/**
 * Upload profile photo
 */
export async function uploadUserProfilePhoto(req, res) {
    try {
        if (!req.file) {
            return res.status(400).json({ error: "No file uploaded" });
        }

        // Calculate file hash
        const fileHash = await calculateFileHash(req.file.path);

        // Check if user already has a profile photo and soft delete it
        const existingPhoto = await SecureFile.findOne({
            where: {
                uploadedBy: req.user.id,
                fileCategory: "profilePhotos",
                entityType: "User",
                isActive: true
            }
        });

        if (existingPhoto) {
            await existingPhoto.update({ isActive: false, deletedAt: new Date() });
            // Optionally delete the actual file
            const oldFilePath = getSecureFilePath(existingPhoto.storedName, "profilePhotos");
            if (oldFilePath) await deleteFile(oldFilePath);
        }

        // Create secure file record
        const secureFile = await SecureFile.create({
            originalName: req.file.originalname,
            storedName: req.file.filename,
            fileCategory: "profilePhotos",
            mimeType: req.file.mimetype,
            fileSize: req.file.size,
            uploadedBy: req.user.id,
            entityType: "User",
            entityId: req.user.id,
            fileHash,
            accessLevel: "public" // Profile photos can be viewed by others
        });

        // Update user with profile photo reference
        await User.update(
            { profilePhotoUrl: secureFile.id },
            { where: { id: req.user.id } }
        );

        return res.status(201).json({
            message: "Profile photo uploaded successfully",
            fileId: secureFile.id,
            originalName: secureFile.originalName,
            imageUrl: `/files/${secureFile.id}`
        });
    } catch (err) {
        logger.error({ msg: "Upload profile photo error", error: err?.message, stack: err?.stack });
        if (req.file) await deleteFile(req.file.path);
        return res.status(500).json({ error: "Server error" });
    }
}

/**
 * Upload child photo
 */
export async function uploadChildPhotoHandler(req, res) {
    try {
        if (!req.file) {
            return res.status(400).json({ error: "No file uploaded" });
        }

        const { childId } = req.body;
        if (!childId) {
            await deleteFile(req.file.path);
            return res.status(400).json({ error: "childId is required" });
        }

        // Verify the child belongs to the user
        const child = await Child.findByPk(childId, {
            include: [{
                model: ParentProfile,
                as: "parent"
            }]
        });

        if (!child) {
            await deleteFile(req.file.path);
            return res.status(404).json({ error: "Child not found" });
        }

        if (child.parent.userId !== req.user.id) {
            await deleteFile(req.file.path);
            return res.status(403).json({ error: "Not authorized to upload for this child" });
        }

        // Calculate file hash
        const fileHash = await calculateFileHash(req.file.path);

        // Check if child already has a photo and soft delete it
        const existingPhoto = await SecureFile.findOne({
            where: {
                entityType: "Child",
                entityId: childId,
                fileCategory: "childPhotos",
                isActive: true
            }
        });

        if (existingPhoto) {
            await existingPhoto.update({ isActive: false, deletedAt: new Date() });
            const oldFilePath = getSecureFilePath(existingPhoto.storedName, "childPhotos");
            if (oldFilePath) await deleteFile(oldFilePath);
        }

        // Create secure file record
        const secureFile = await SecureFile.create({
            originalName: req.file.originalname,
            storedName: req.file.filename,
            fileCategory: "childPhotos",
            mimeType: req.file.mimetype,
            fileSize: req.file.size,
            uploadedBy: req.user.id,
            entityType: "Child",
            entityId: childId,
            fileHash,
            accessLevel: "parent" // Only parent and authorized caregivers can view
        });

        // Update child with photo reference
        await child.update({ photoUrl: secureFile.id });

        return res.status(201).json({
            message: "Child photo uploaded successfully",
            fileId: secureFile.id,
            originalName: secureFile.originalName,
            imageUrl: `/files/${secureFile.id}`
        });
    } catch (err) {
        logger.error({ msg: "Upload child photo error", error: err?.message, stack: err?.stack });
        if (req.file) await deleteFile(req.file.path);
        return res.status(500).json({ error: "Server error" });
    }
}

/**
 * Serve a secure file (with authorization check)
 */
export async function serveSecureFile(req, res) {
    try {
        const { fileId } = req.params;

        // Find the file record
        const secureFile = await SecureFile.findOne({
            where: { id: fileId, isActive: true }
        });

        if (!secureFile) {
            return res.status(404).json({ error: "File not found" });
        }

        // Authorization check based on access level
        const isAuthorized = await checkFileAccess(secureFile, req.user);
        if (!isAuthorized) {
            return res.status(403).json({ error: "Not authorized to view this file" });
        }

        // Get the file path
        const filePath = getSecureFilePath(secureFile.storedName, secureFile.fileCategory);
        if (!filePath || !fs.existsSync(filePath)) {
            return res.status(404).json({ error: "File not found on disk" });
        }

        // Verify file integrity (optional, can be enabled for sensitive files)
        if (secureFile.fileHash) {
            const currentHash = await calculateFileHash(filePath);
            if (currentHash !== secureFile.fileHash) {
                logger.error({ msg: "File integrity check failed", fileId, expected: secureFile.fileHash, actual: currentHash });
                return res.status(500).json({ error: "File integrity check failed" });
            }
        }

        // Set appropriate headers
        res.setHeader("Content-Type", secureFile.mimeType);
        res.setHeader("Content-Disposition", `inline; filename="${secureFile.originalName}"`);
        res.setHeader("Content-Length", secureFile.fileSize);
        res.setHeader("Cache-Control", "private, max-age=3600");
        res.setHeader("X-Content-Type-Options", "nosniff");

        // Stream the file
        const fileStream = fs.createReadStream(filePath);
        fileStream.pipe(res);
    } catch (err) {
        logger.error({ msg: "Serve file error", error: err?.message, stack: err?.stack });
        return res.status(500).json({ error: "Server error" });
    }
}

/**
 * Download a secure file (with authorization check)
 */
export async function downloadSecureFile(req, res) {
    try {
        const { fileId } = req.params;

        // Find the file record
        const secureFile = await SecureFile.findOne({
            where: { id: fileId, isActive: true }
        });

        if (!secureFile) {
            return res.status(404).json({ error: "File not found" });
        }

        // Authorization check
        const isAuthorized = await checkFileAccess(secureFile, req.user);
        if (!isAuthorized) {
            return res.status(403).json({ error: "Not authorized to download this file" });
        }

        // Get the file path
        const filePath = getSecureFilePath(secureFile.storedName, secureFile.fileCategory);
        if (!filePath || !fs.existsSync(filePath)) {
            return res.status(404).json({ error: "File not found on disk" });
        }

        // Set download headers
        res.setHeader("Content-Type", secureFile.mimeType);
        res.setHeader("Content-Disposition", `attachment; filename="${secureFile.originalName}"`);
        res.setHeader("Content-Length", secureFile.fileSize);

        // Stream the file
        const fileStream = fs.createReadStream(filePath);
        fileStream.pipe(res);
    } catch (err) {
        logger.error({ msg: "Download file error", error: err?.message, stack: err?.stack });
        return res.status(500).json({ error: "Server error" });
    }
}

/**
 * Delete a secure file (soft delete)
 */
export async function deleteSecureFile(req, res) {
    try {
        const { fileId } = req.params;

        const secureFile = await SecureFile.findOne({
            where: { id: fileId, isActive: true }
        });

        if (!secureFile) {
            return res.status(404).json({ error: "File not found" });
        }

        // Only the uploader can delete the file
        if (secureFile.uploadedBy !== req.user.id) {
            return res.status(403).json({ error: "Not authorized to delete this file" });
        }

        // Soft delete
        await secureFile.update({ isActive: false, deletedAt: new Date() });

        // Optionally delete the actual file from disk
        const filePath = getSecureFilePath(secureFile.storedName, secureFile.fileCategory);
        if (filePath) {
            await deleteFile(filePath);
        }

        return res.status(200).json({ message: "File deleted successfully" });
    } catch (err) {
        logger.error({ msg: "Delete file error", error: err?.message, stack: err?.stack });
        return res.status(500).json({ error: "Server error" });
    }
}

/**
 * Get file metadata
 */
export async function getFileMetadata(req, res) {
    try {
        const { fileId } = req.params;

        const secureFile = await SecureFile.findOne({
            where: { id: fileId, isActive: true },
            attributes: ["id", "originalName", "mimeType", "fileSize", "fileCategory", "createdAt"]
        });

        if (!secureFile) {
            return res.status(404).json({ error: "File not found" });
        }

        // Authorization check
        const fullFile = await SecureFile.findByPk(fileId);
        const isAuthorized = await checkFileAccess(fullFile, req.user);
        if (!isAuthorized) {
            return res.status(403).json({ error: "Not authorized to view this file" });
        }

        return res.json(secureFile);
    } catch (err) {
        logger.error({ msg: "Get file metadata error", error: err?.message, stack: err?.stack });
        return res.status(500).json({ error: "Server error" });
    }
}

/**
 * Check if user has access to a file based on access level and ownership
 */
async function checkFileAccess(secureFile, user) {
    if (!user) return false;

    // Owner always has access
    if (secureFile.uploadedBy === user.id) {
        return true;
    }

    // Admins have access to all files for administrative purposes
    if (user.role === "Admin") {
        return true;
    }

    // Public files are accessible to all authenticated users
    if (secureFile.accessLevel === "public") {
        return true;
    }

    // Check based on access level
    switch (secureFile.accessLevel) {
        case "owner":
            return secureFile.uploadedBy === user.id;

        case "parent":
            // Message photos: both conversation participants (parent & caregiver) can access
            if (secureFile.entityType === "Message") {
                const message = await Message.findByPk(secureFile.entityId, {
                    include: [{ model: Conversation, as: "conversation" }]
                });
                if (!message || !message.conversation) return false;
                const conv = message.conversation;
                return conv.parentUserId === user.id || conv.caregiverUserId === user.id;
            }

            // Parents can access their own files and files related to their children
            if (user.role === "Parent") {
                const parentProfile = await ParentProfile.findOne({ where: { userId: user.id } });
                if (!parentProfile) return false;

                // Check if file is related to parent's child
                if (secureFile.entityType === "Child") {
                    const child = await Child.findOne({
                        where: { id: secureFile.entityId, parentId: parentProfile.id }
                    });
                    return !!child;
                }

                if (secureFile.entityType === "PickupAuthorization") {
                    const authorization = await PickupAuthorization.findByPk(secureFile.entityId, {
                        include: [{
                            model: Child,
                            as: "child",
                            where: { parentId: parentProfile.id }
                        }]
                    });
                    return !!authorization;
                }
            }
            return false;

        case "caregiver":
            // Caregivers can access their own certifications
            if (user.role === "Caregiver") {
                const caregiverProfile = await CaregiverProfile.findOne({ where: { userId: user.id } });
                if (!caregiverProfile) return false;

                if (secureFile.entityType === "CaregiverCertification") {
                    const cert = await CaregiverCertification.findOne({
                        where: { id: secureFile.entityId, caregiverId: caregiverProfile.id }
                    });
                    return !!cert;
                }
            }
            // Parents can view caregiver certifications (for trust/verification)
            if (user.role === "Parent" && secureFile.entityType === "CaregiverCertification") {
                return true;
            }
            return false;

        case "admin":
            // Only admins can access admin-level files
            return user.role === "Admin";

        default:
            return false;
    }
}

/**
 * List user's uploaded files
 */
export async function listUserFiles(req, res) {
    try {
        const { category } = req.query;

        const where = {
            uploadedBy: req.user.id,
            isActive: true
        };

        if (category) {
            where.fileCategory = category;
        }

        const files = await SecureFile.findAll({
            where,
            attributes: ["id", "originalName", "mimeType", "fileSize", "fileCategory", "createdAt"],
            order: [["createdAt", "DESC"]]
        });

        return res.json({ files });
    } catch (err) {
        logger.error({ msg: "List files error", error: err?.message, stack: err?.stack });
        return res.status(500).json({ error: "Server error" });
    }
}

/**
 * Update caregiver certification (name)
 * @route PUT /files/certifications/:certificationId
 * @access Private (Caregiver only - owner)
 */
export async function updateCaregiverCertification(req, res) {
    try {
        const { certificationId } = req.params;
        const { certificateName } = req.body;

        // Get caregiver profile
        const caregiverProfile = await CaregiverProfile.findOne({
            where: { userId: req.user.id }
        });

        if (!caregiverProfile) {
            return res.status(403).json({ error: "Access denied. Caregiver role required." });
        }

        // Find the certification
        const certification = await CaregiverCertification.findByPk(certificationId);

        if (!certification) {
            return res.status(404).json({ error: "Certification not found" });
        }

        // Check ownership
        if (certification.caregiverId !== caregiverProfile.id) {
            return res.status(403).json({ error: "Not authorized to update this certification" });
        }

        // Update the certification name
        await certification.update({ certificateName });

        return res.json({
            message: "Certification updated successfully",
            certification: {
                id: certification.id,
                certificateName: certification.certificateName,
                certificateUrl: certification.certificateUrl,
                certificateApiUrl: generateFileApiUrl(certification.certificateUrl),
                isVerified: certification.isVerified,
                verificationStatus: certification.verificationStatus,
                badgeType: certification.badgeType,
                uploadedAt: certification.uploadedAt,
                updatedAt: certification.updatedAt
            }
        });
    } catch (err) {
        logger.error({ msg: "Update certification error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}

/**
 * Delete caregiver certification
 * @route DELETE /files/certifications/:certificationId
 * @access Private (Caregiver only - owner)
 */
export async function deleteCaregiverCertification(req, res) {
    try {
        const { certificationId } = req.params;

        // Get caregiver profile
        const caregiverProfile = await CaregiverProfile.findOne({
            where: { userId: req.user.id }
        });

        if (!caregiverProfile) {
            return res.status(403).json({ error: "Access denied. Caregiver role required." });
        }

        // Find the certification
        const certification = await CaregiverCertification.findByPk(certificationId);

        if (!certification) {
            return res.status(404).json({ error: "Certification not found" });
        }

        // Check ownership
        if (certification.caregiverId !== caregiverProfile.id) {
            return res.status(403).json({ error: "Not authorized to delete this certification" });
        }

        // Get the associated secure file
        const secureFile = await SecureFile.findOne({
            where: { id: certification.certificateUrl, isActive: true }
        });

        // Delete the certification record
        await certification.destroy();

        // Soft delete and remove the actual file if it exists
        if (secureFile) {
            await secureFile.update({ isActive: false, deletedAt: new Date() });
            const filePath = getSecureFilePath(secureFile.storedName, secureFile.fileCategory);
            if (filePath) {
                await deleteFile(filePath);
            }
        }

        return res.json({
            message: "Certification deleted successfully"
        });
    } catch (err) {
        logger.error({ msg: "Delete certification error", error: err?.message, stack: err?.stack });
        const resp = { error: "Server error" };
        if (process.env.NODE_ENV !== "production") resp.details = err?.message;
        return res.status(500).json(resp);
    }
}
