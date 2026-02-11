import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Secure upload directory (outside public folder)
const UPLOAD_BASE_DIR = process.env.UPLOAD_DIR || path.join(__dirname, "..", "secure_uploads");

// Subdirectories for different file types
const UPLOAD_DIRS = {
    idProofs: path.join(UPLOAD_BASE_DIR, "id_proofs"),
    certifications: path.join(UPLOAD_BASE_DIR, "certifications"),
    profilePhotos: path.join(UPLOAD_BASE_DIR, "profile_photos"),
    childPhotos: path.join(UPLOAD_BASE_DIR, "child_photos"),
    messagePhotos: path.join(UPLOAD_BASE_DIR, "message_photos"),
    general: path.join(UPLOAD_BASE_DIR, "general")
};

// Create directories if they don't exist
Object.values(UPLOAD_DIRS).forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); // Restricted permissions
    }
});

// Allowed MIME types
const ALLOWED_MIME_TYPES = {
    images: ["image/jpeg", "image/png", "image/gif", "image/webp"],
    documents: ["application/pdf", "image/jpeg", "image/png"],
    all: ["image/jpeg", "image/png", "image/gif", "image/webp", "application/pdf"]
};

// Max file sizes (in bytes)
const MAX_FILE_SIZES = {
    image: 5 * 1024 * 1024,      // 5MB
    document: 10 * 1024 * 1024,  // 10MB
    default: 5 * 1024 * 1024     // 5MB
};

/**
 * Generate a secure random filename
 */
function generateSecureFilename(originalName) {
    const ext = path.extname(originalName).toLowerCase();
    const randomBytes = crypto.randomBytes(32).toString("hex");
    const timestamp = Date.now();
    return `${timestamp}_${randomBytes}${ext}`;
}

/**
 * Create multer storage configuration
 */
function createStorage(uploadType = "general") {
    return multer.diskStorage({
        destination: (req, file, cb) => {
            const dir = UPLOAD_DIRS[uploadType] || UPLOAD_DIRS.general;
            cb(null, dir);
        },
        filename: (req, file, cb) => {
            const secureFilename = generateSecureFilename(file.originalname);
            cb(null, secureFilename);
        }
    });
}

/**
 * File filter to validate MIME types
 */
function createFileFilter(allowedTypes = "all") {
    const types = ALLOWED_MIME_TYPES[allowedTypes] || ALLOWED_MIME_TYPES.all;
    
    return (req, file, cb) => {
        if (types.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error(`Invalid file type. Allowed types: ${types.join(", ")}`), false);
        }
    };
}

/**
 * Create upload middleware for ID proof photos
 */
export const uploadIdProof = multer({
    storage: createStorage("idProofs"),
    fileFilter: createFileFilter("images"),
    limits: {
        fileSize: MAX_FILE_SIZES.image,
        files: 1
    }
}).single("idProofPhoto");

/**
 * Create upload middleware for caregiver certifications
 */
export const uploadCertification = multer({
    storage: createStorage("certifications"),
    fileFilter: createFileFilter("documents"),
    limits: {
        fileSize: MAX_FILE_SIZES.document,
        files: 5 // Allow multiple certifications
    }
}).array("certifications", 5);

/**
 * Create upload middleware for profile photos
 */
export const uploadProfilePhoto = multer({
    storage: createStorage("profilePhotos"),
    fileFilter: createFileFilter("images"),
    limits: {
        fileSize: MAX_FILE_SIZES.image,
        files: 1
    }
}).single("profilePhoto");

/**
 * Create upload middleware for child photos
 */
export const uploadChildPhoto = multer({
    storage: createStorage("childPhotos"),
    fileFilter: createFileFilter("images"),
    limits: {
        fileSize: MAX_FILE_SIZES.image,
        files: 1
    }
}).single("childPhoto");

/**
 * Create upload middleware for message photos
 */
export const uploadMessagePhoto = multer({
    storage: createStorage("messagePhotos"),
    fileFilter: createFileFilter("images"),
    limits: {
        fileSize: MAX_FILE_SIZES.image,
        files: 1
    }
}).single("photo");

/**
 * Generic upload middleware factory
 */
export function createUploadMiddleware(options = {}) {
    const {
        uploadType = "general",
        allowedTypes = "all",
        maxSize = MAX_FILE_SIZES.default,
        maxFiles = 1,
        fieldName = "file"
    } = options;

    const upload = multer({
        storage: createStorage(uploadType),
        fileFilter: createFileFilter(allowedTypes),
        limits: {
            fileSize: maxSize,
            files: maxFiles
        }
    });

    return maxFiles > 1 ? upload.array(fieldName, maxFiles) : upload.single(fieldName);
}

/**
 * Error handling middleware for multer errors
 */
export function handleUploadError(err, req, res, next) {
    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({ error: "File too large" });
        }
        if (err.code === "LIMIT_FILE_COUNT") {
            return res.status(400).json({ error: "Too many files" });
        }
        if (err.code === "LIMIT_UNEXPECTED_FILE") {
            return res.status(400).json({ error: "Unexpected file field" });
        }
        return res.status(400).json({ error: err.message });
    }
    
    if (err) {
        return res.status(400).json({ error: err.message });
    }
    
    next();
}

/**
 * Delete a file securely
 */
export async function deleteFile(filePath) {
    try {
        // Ensure the file is within our upload directory (prevent path traversal)
        const resolvedPath = path.resolve(filePath);
        if (!resolvedPath.startsWith(path.resolve(UPLOAD_BASE_DIR))) {
            throw new Error("Invalid file path");
        }

        if (fs.existsSync(resolvedPath)) {
            await fs.promises.unlink(resolvedPath);
            return true;
        }
        return false;
    } catch (error) {
        console.error("Error deleting file:", error);
        return false;
    }
}

/**
 * Get file path for secure access
 */
export function getSecureFilePath(filename, uploadType = "general") {
    const dir = UPLOAD_DIRS[uploadType] || UPLOAD_DIRS.general;
    const filePath = path.join(dir, filename);
    
    // Prevent path traversal
    const resolvedPath = path.resolve(filePath);
    if (!resolvedPath.startsWith(path.resolve(dir))) {
        return null;
    }
    
    return resolvedPath;
}

export { UPLOAD_DIRS, UPLOAD_BASE_DIR };
