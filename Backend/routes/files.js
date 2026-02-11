import express from "express";
import { restrictToLoggedinUserOnly } from "../middlewares/auth.js";
import {
    uploadIdProof,
    uploadCertification,
    uploadProfilePhoto,
    uploadChildPhoto,
    handleUploadError,
    compressImage,
    compressImages
} from "../middlewares/upload.js";
import {
    uploadIdProofPhoto,
    uploadCaregiverCertification,
    uploadUserProfilePhoto,
    uploadChildPhotoHandler,
    serveSecureFile,
    downloadSecureFile,
    deleteSecureFile,
    getFileMetadata,
    listUserFiles
} from "../controllers/file.js";

const router = express.Router();

// All file routes require authentication
router.use(restrictToLoggedinUserOnly);

/**
 * @route POST /files/upload/id-proof
 * @desc Upload ID proof photo for pickup authorization
 * @access Private (Parents only)
 */
router.post(
    "/upload/id-proof",
    uploadIdProof,
    handleUploadError,
    compressImage,
    uploadIdProofPhoto
);

/**
 * @route POST /files/upload/certifications
 * @desc Upload caregiver certifications (multiple files allowed)
 * @access Private (Caregivers only)
 */
router.post(
    "/upload/certifications",
    uploadCertification,
    handleUploadError,
    compressImages,
    uploadCaregiverCertification
);

/**
 * @route POST /files/upload/profile-photo
 * @desc Upload user profile photo
 * @access Private
 */
router.post(
    "/upload/profile-photo",
    uploadProfilePhoto,
    handleUploadError,
    compressImage,
    uploadUserProfilePhoto
);

/**
 * @route POST /files/upload/child-photo
 * @desc Upload child photo
 * @access Private (Parents only)
 */
router.post(
    "/upload/child-photo",
    uploadChildPhoto,
    handleUploadError,
    compressImage,
    uploadChildPhotoHandler
);

/**
 * @route GET /files/:fileId
 * @desc View/serve a secure file (inline)
 * @access Private (based on file access level)
 */
router.get("/:fileId", serveSecureFile);

/**
 * @route GET /files/:fileId/download
 * @desc Download a secure file
 * @access Private (based on file access level)
 */
router.get("/:fileId/download", downloadSecureFile);

/**
 * @route GET /files/:fileId/metadata
 * @desc Get file metadata
 * @access Private (based on file access level)
 */
router.get("/:fileId/metadata", getFileMetadata);

/**
 * @route DELETE /files/:fileId
 * @desc Delete a secure file (soft delete)
 * @access Private (owner only)
 */
router.delete("/:fileId", deleteSecureFile);

/**
 * @route GET /files
 * @desc List user's uploaded files
 * @access Private
 */
router.get("/", listUserFiles);

export default router;
