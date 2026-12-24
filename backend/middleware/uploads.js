import { mkdir } from "node:fs/promises";
import multer from "multer";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { isCloudinaryConfigured, uploadToCloudinary } from "../services/cloudinary.js";

const useMemoryStorage = () => isCloudinaryConfigured() || Boolean(process.env.VERCEL);

const uploadRoot = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : fileURLToPath(new URL("../uploads/", import.meta.url));
const privateUploadRoot = path.resolve(uploadRoot, "..", "private-verification");

const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const imageExtensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};
const allowedVideoTypes = new Set(["video/mp4", "video/webm", "video/quicktime"]);
const videoExtensions = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
};
const allowedDocumentTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);
const documentExtensions = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
};

const privateDocumentFields = [
  "identityDocument",
  "ownershipDocument",
  "authorizationDocument",
  "companyDocument",
];

if (!useMemoryStorage()) {
  await Promise.all([
    mkdir(path.join(uploadRoot, "properties"), { recursive: true }),
    mkdir(privateUploadRoot, { recursive: true }),
    mkdir(path.join(uploadRoot, "profiles"), { recursive: true }),
  ]);
}

const storage = useMemoryStorage()
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination(req, file, callback) {
        if (privateDocumentFields.includes(file.fieldname)) {
          callback(null, privateUploadRoot);
          return;
        }
        const folder = file.fieldname === "profilePic" ? "profiles" : "properties";
        callback(null, path.join(uploadRoot, folder));
      },
      filename(req, file, callback) {
        const extension =
          imageExtensions[file.mimetype] ||
          videoExtensions[file.mimetype] ||
          documentExtensions[file.mimetype] ||
          path.extname(file.originalname).toLowerCase();
        callback(null, `${randomUUID()}${extension}`);
      },
    });

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024, files: 30 },
  fileFilter(req, file, callback) {
    if (["propertyVideo"].includes(file.fieldname)) {
      if (!allowedVideoTypes.has(file.mimetype)) {
        callback(new Error("Property videos must be MP4, WebM, or MOV."));
        return;
      }
      callback(null, true);
      return;
    }
    if (privateDocumentFields.includes(file.fieldname)) {
      if (!allowedDocumentTypes.has(file.mimetype)) {
        callback(new Error("Verification documents must be PDF, JPEG, or PNG."));
        return;
      }
      callback(null, true);
      return;
    }
    if (!allowedImageTypes.has(file.mimetype)) {
      callback(new Error("Only JPEG, PNG, and WebP images are supported."));
      return;
    }
    callback(null, true);
  },
});

export async function resolveUploadedUrl(req, file, { folder = "properties", isPrivate = false } = {}) {
  if (!file) return null;
  if (file.buffer) {
    const cloudFolder = isPrivate ? "hamdail/private-verification" : `hamdail/${folder}`;
    return uploadToCloudinary(file, { folder: cloudFolder });
  }
  if (isPrivate) return `private:${file.filename}`;
  return `${req.protocol}://${req.get("host")}/uploads/${folder}/${file.filename}`;
}

export const propertyImages = upload.array("images", 10);
export const propertySubmissionFiles = upload.fields([
  { name: "mainPhoto", maxCount: 1 },
  { name: "exteriorPhotos", maxCount: 10 },
  { name: "floorPhotos", maxCount: 30 },
  { name: "floorPlans", maxCount: 10 },
  { name: "additionalPhotos", maxCount: 10 },
  { name: "propertyVideo", maxCount: 1 },
  { name: "identityDocument", maxCount: 1 },
  { name: "ownershipDocument", maxCount: 1 },
  { name: "authorizationDocument", maxCount: 1 },
  { name: "companyDocument", maxCount: 1 },
]);
export const profileImage = upload.single("profilePic");
export { uploadRoot, privateUploadRoot, useMemoryStorage };
