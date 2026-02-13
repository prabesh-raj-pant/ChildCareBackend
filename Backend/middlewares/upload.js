import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import sharp from "sharp";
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
    paymentProofs: path.join(UPLOAD_BASE_DIR, "payment_proofs"),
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

// Max file sizes (in bytes) — multer limit is generous; we compress afterwards
const MAX_FILE_SIZES = {
    image: 10 * 1024 * 1024,     // 10MB (pre-compression intake)
    document: 10 * 1024 * 1024,  // 10MB
    default: 10 * 1024 * 1024    // 10MB
};

// ─── Image compression settings ────────────────────────────────────────────
const COMPRESS_TARGET_MIN = 200 * 1024;  // 200 KB
const COMPRESS_TARGET_MAX = 1 * 1024 * 1024; // 1 MB
const COMPRESSIBLE_MIMES = ["image/jpeg", "image/png", "image/webp"];

/**
 * Middleware: compress a single uploaded image (req.file) to 200 KB – 1 MB.
 * GIFs are skipped (sharp would lose animation).
 * If the file is already under 1 MB it is left untouched.
 * Replaces the file on disk and updates req.file.size / path / filename.
 */
export async function compressImage(req, res, next) {
    try {
        if (!req.file) return next();
        if (!COMPRESSIBLE_MIMES.includes(req.file.mimetype)) return next();

        const originalSize = req.file.size;
        // Already small enough → skip
        if (originalSize <= COMPRESS_TARGET_MAX) return next();

        const filePath = req.file.path;
        const ext = path.extname(req.file.filename).toLowerCase();

        // Determine output format
        let sharpPipeline = sharp(filePath).rotate(); // auto-orient EXIF
        const isJpeg = ext === ".jpg" || ext === ".jpeg" || req.file.mimetype === "image/jpeg";
        const isPng = ext === ".png" || req.file.mimetype === "image/png";
        const isWebp = ext === ".webp" || req.file.mimetype === "image/webp";

        // Resize if very large dimensions (keep aspect ratio)
        const metadata = await sharp(filePath).metadata();
        const MAX_DIM = 2048;
        if (metadata.width > MAX_DIM || metadata.height > MAX_DIM) {
            sharpPipeline = sharpPipeline.resize({
                width: MAX_DIM,
                height: MAX_DIM,
                fit: "inside",
                withoutEnlargement: true
            });
        }

        // Iteratively lower quality until we hit the target range
        let quality = 80;
        let buffer;
        const MIN_QUALITY = 20;

        while (quality >= MIN_QUALITY) {
            let pipeline = sharpPipeline.clone();
            if (isJpeg) pipeline = pipeline.jpeg({ quality, mozjpeg: true });
            else if (isPng) pipeline = pipeline.png({ quality, effort: 8 });
            else if (isWebp) pipeline = pipeline.webp({ quality });

            buffer = await pipeline.toBuffer();

            if (buffer.length <= COMPRESS_TARGET_MAX) break;
            quality -= 10;
        }

        // Write compressed buffer back to disk
        await fs.promises.writeFile(filePath, buffer);

        // Update req.file metadata so downstream code has correct size
        req.file.size = buffer.length;

        console.log(
            `[compress] ${req.file.originalname}: ${(originalSize / 1024).toFixed(0)} KB → ${(buffer.length / 1024).toFixed(0)} KB (q=${quality})`
        );

        next();
    } catch (err) {
        console.error("[compress] image compression failed, continuing with original:", err.message);
        // Non-fatal — continue with the uncompressed file
        next();
    }
}

/**
 * Middleware: compress multiple uploaded images (req.files) to 200 KB – 1 MB each.
 */
export async function compressImages(req, res, next) {
    try {
        if (!req.files || req.files.length === 0) return next();

        for (const file of req.files) {
            if (!COMPRESSIBLE_MIMES.includes(file.mimetype)) continue;
            if (file.size <= COMPRESS_TARGET_MAX) continue;

            const originalSize = file.size;
            const filePath = file.path;
            const ext = path.extname(file.filename).toLowerCase();

            let sharpPipeline = sharp(filePath).rotate();
            const isJpeg = ext === ".jpg" || ext === ".jpeg" || file.mimetype === "image/jpeg";
            const isPng = ext === ".png" || file.mimetype === "image/png";
            const isWebp = ext === ".webp" || file.mimetype === "image/webp";

            const metadata = await sharp(filePath).metadata();
            const MAX_DIM = 2048;
            if (metadata.width > MAX_DIM || metadata.height > MAX_DIM) {
                sharpPipeline = sharpPipeline.resize({
                    width: MAX_DIM,
                    height: MAX_DIM,
                    fit: "inside",
                    withoutEnlargement: true
                });
            }

            let quality = 80;
            let buffer;
            const MIN_QUALITY = 20;

            while (quality >= MIN_QUALITY) {
                let pipeline = sharpPipeline.clone();
                if (isJpeg) pipeline = pipeline.jpeg({ quality, mozjpeg: true });
                else if (isPng) pipeline = pipeline.png({ quality, effort: 8 });
                else if (isWebp) pipeline = pipeline.webp({ quality });
                buffer = await pipeline.toBuffer();
                if (buffer.length <= COMPRESS_TARGET_MAX) break;
                quality -= 10;
            }

            await fs.promises.writeFile(filePath, buffer);
            file.size = buffer.length;

            console.log(
                `[compress] ${file.originalname}: ${(originalSize / 1024).toFixed(0)} KB → ${(buffer.length / 1024).toFixed(0)} KB (q=${quality})`
            );
        }

        next();
    } catch (err) {
        console.error("[compress] multi-image compression failed, continuing:", err.message);
        next();
    }
}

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
