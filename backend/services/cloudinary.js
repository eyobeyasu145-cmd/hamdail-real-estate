import { createHash } from "node:crypto";

export function getCloudinaryConfig() {
  const urlValue = process.env.CLOUDINARY_URL?.trim();
  if (urlValue) {
    try {
      const parsed = new URL(urlValue);
      if (parsed.protocol === "cloudinary:" && parsed.hostname && parsed.username && parsed.password) {
        return {
          cloudName: decodeURIComponent(parsed.hostname),
          apiKey: decodeURIComponent(parsed.username),
          apiSecret: decodeURIComponent(parsed.password),
        };
      }
    } catch {
      return null;
    }
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (cloudName && apiKey && apiSecret) {
    return { cloudName, apiKey, apiSecret };
  }
  return null;
}

export function isCloudinaryConfigured() {
  return Boolean(getCloudinaryConfig());
}

function signCloudinaryParams(params, apiSecret) {
  const sorted = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== "")
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(`${sorted}${apiSecret}`).digest("hex");
}

export async function uploadToCloudinary(file, { folder = "hamdail/properties" } = {}) {
  const config = getCloudinaryConfig();
  if (!config) {
    throw new Error(
      "Cloudinary is not configured. Set CLOUDINARY_URL or CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
    );
  }
  if (!file?.buffer) {
    throw new Error("Uploaded file buffer is missing.");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const resourceType = file.mimetype?.startsWith("video/")
    ? "video"
    : file.mimetype === "application/pdf"
      ? "raw"
      : "image";

  const paramsToSign = { folder, timestamp };
  const signature = signCloudinaryParams(paramsToSign, config.apiSecret);

  const form = new FormData();
  const blob = new Blob([file.buffer], { type: file.mimetype || "application/octet-stream" });
  form.append("file", blob, file.originalname || "upload");
  form.append("api_key", config.apiKey);
  form.append("timestamp", String(timestamp));
  form.append("folder", folder);
  form.append("signature", signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/${resourceType}/upload`;
  const response = await fetch(endpoint, { method: "POST", body: form });
  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.secure_url) {
    const message = result?.error?.message || "Cloudinary upload failed.";
    throw new Error(message);
  }

  return result.secure_url;
}
