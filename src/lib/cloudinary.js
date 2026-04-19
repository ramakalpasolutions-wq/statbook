/**
 * @fileoverview Cloudinary Configuration for StatBook
 * Used for uploading invoices, hospital logos, doctor photos, and avatars.
 *
 * @module lib/cloudinary
 */

import { v2 as cloudinary } from "cloudinary";

// ── Configure Cloudinary ──────────────────────────────────────────────────────

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

/**
 * Uploads a file buffer or base64 string to Cloudinary.
 *
 * @param {Buffer | string} fileData - File buffer or base64 data URI
 * @param {Object}          options  - Cloudinary upload options
 * @param {string}          options.folder      - Cloudinary folder path
 * @param {string}          [options.publicId]  - Custom public ID
 * @param {string}          [options.resourceType] - "image" | "raw" | "auto"
 * @returns {Promise<{ secure_url: string, public_id: string }>}
 *
 * @example
 * const result = await uploadToCloudinary(buffer, {
 *   folder: "statbook/invoices",
 *   publicId: "INV-20240915-ABCD",
 *   resourceType: "raw",
 * });
 * console.log(result.secure_url); // "https://res.cloudinary.com/..."
 */
export async function uploadToCloudinary(fileData, options = {}) {
  const {
    folder = "statbook",
    publicId,
    resourceType = "auto",
  } = options;

  return new Promise((resolve, reject) => {
    const uploadOptions = {
      folder,
      resource_type: resourceType,
      ...(publicId ? { public_id: publicId } : {}),
    };

    // Handle buffer upload
    if (Buffer.isBuffer(fileData)) {
      const stream = cloudinary.uploader.upload_stream(
        uploadOptions,
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.end(fileData);
    } else {
      // Handle base64 or URL
      cloudinary.uploader.upload(fileData, uploadOptions, (error, result) => {
        if (error) reject(error);
        else resolve(result);
      });
    }
  });
}

/**
 * Deletes a file from Cloudinary by public ID.
 *
 * @param {string} publicId      - Cloudinary public ID
 * @param {string} [resourceType] - "image" | "raw" | "video"
 * @returns {Promise<Object>} Cloudinary deletion result
 *
 * @example
 * await deleteFromCloudinary("statbook/invoices/INV-20240915-ABCD", "raw");
 */
export async function deleteFromCloudinary(publicId, resourceType = "image") {
  return cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
  });
}

/**
 * Generates a signed Cloudinary URL for private/restricted files.
 *
 * @param {string} publicId  - Cloudinary public ID
 * @param {Object} [options] - URL generation options
 * @returns {string} Signed URL
 */
export function generateSignedUrl(publicId, options = {}) {
  return cloudinary.url(publicId, {
    sign_url: true,
    ...options,
  });
}

export default cloudinary;