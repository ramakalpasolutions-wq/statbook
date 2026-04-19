/**
 * @fileoverview Cloudinary Image Upload API
 * POST /api/upload/image
 *
 * Handles server-side signed uploads for:
 * - Hospital logos
 * - Doctor photos
 * - User avatars
 * - Lab logos
 * - Invoice files
 *
 * Uses signed uploads for security (not unsigned presets in production).
 * Returns the Cloudinary secure_url for the uploaded image.
 *
 * @module api/upload/image
 */

import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { verifyToken, extractToken } from "@/lib/auth";

// ── Configure Cloudinary ──────────────────────────────────────────────────────

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

/**
 * Folder map — determines Cloudinary folder by role and entity type.
 *
 * @type {Object.<string, string>}
 */
const FOLDER_MAP = {
  hospital_logo: "statbook/hospitals/logos",
  doctor_photo: "statbook/doctors/photos",
  user_avatar: "statbook/users/avatars",
  lab_logo: "statbook/labs/logos",
  invoice: "statbook/invoices",
  misc: "statbook/misc",
};

/**
 * Allowed roles per upload type.
 * @type {Object.<string, string[]>}
 */
const ALLOWED_ROLES = {
  hospital_logo: ["super_admin", "hospital_admin"],
  doctor_photo: ["super_admin", "hospital_admin"],
  user_avatar: ["user"],
  lab_logo: ["super_admin", "lab_admin"],
  invoice: ["super_admin"],
  misc: ["super_admin"],
};

/**
 * POST /api/upload/image
 * Accepts multipart/form-data with:
 *   - file: The image file
 *   - type: Upload type (hospital_logo | doctor_photo | user_avatar | lab_logo)
 *   - entityId: (optional) ID to use as filename for deduplication
 *
 * @param {Request} request
 * @returns {Promise<NextResponse>}
 */
export async function POST(request) {
  try {
    // ── Auth check ────────────────────────────────────────────────────────
    const token = extractToken(request);
    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    // ── Parse form data ───────────────────────────────────────────────────
    const formData = await request.formData();
    const file = formData.get("file");
    const uploadType = formData.get("type") ?? "misc";
    const entityId = formData.get("entityId") ?? null;

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { success: false, error: "No file provided" },
        { status: 400 }
      );
    }

    // ── Role authorization ────────────────────────────────────────────────
    const allowedRoles = ALLOWED_ROLES[uploadType] ?? ["super_admin"];
    if (!allowedRoles.includes(payload.role)) {
      return NextResponse.json(
        {
          success: false,
          error: `Your role (${payload.role}) cannot upload ${uploadType}`,
        },
        { status: 403 }
      );
    }

    // ── File validation ───────────────────────────────────────────────────
    const maxSize = 5 * 1024 * 1024; // 5MB
    const allowedTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (file.size > maxSize) {
      return NextResponse.json(
        { success: false, error: "File size must be under 5MB" },
        { status: 400 }
      );
    }

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid file type. Allowed: ${allowedTypes.join(", ")}`,
        },
        { status: 400 }
      );
    }

    // ── Convert file to buffer ────────────────────────────────────────────
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // ── Determine folder and public ID ────────────────────────────────────
    const folder = FOLDER_MAP[uploadType] ?? FOLDER_MAP.misc;
    const publicId = entityId
      ? `${entityId}_${Date.now()}`
      : `${uploadType}_${payload.id}_${Date.now()}`;

    // ── Upload to Cloudinary ──────────────────────────────────────────────
    const uploadResult = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          public_id: publicId,
          resource_type: "image",
          transformation: [
            // Auto optimize quality
            { quality: "auto", fetch_format: "auto" },
            // Limit max dimensions
            {
              width: 1200,
              height: 1200,
              crop: "limit",
            },
          ],
          // Add StatBook metadata tags
          tags: ["statbook", uploadType, payload.role],
          context: {
            uploaded_by: payload.id,
            upload_type: uploadType,
            platform: "statbook",
          },
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      uploadStream.end(buffer);
    });

    console.log(
      `[StatBook Cloudinary] Uploaded ${uploadType} for ${payload.role} (${payload.id}): ${uploadResult.secure_url}`
    );

    return NextResponse.json({
      success: true,
      url: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      width: uploadResult.width,
      height: uploadResult.height,
      format: uploadResult.format,
      size: uploadResult.bytes,
    });
  } catch (error) {
    console.error("[StatBook] Cloudinary upload error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Image upload failed. Please try again.",
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/upload/image
 * Deletes an image from Cloudinary by public ID.
 * Only super admins can delete images.
 *
 * @param {Request} request
 * @returns {Promise<NextResponse>}
 */
export async function DELETE(request) {
  try {
    const token = extractToken(request);
    const payload = verifyToken(token);
    if (!payload || payload.role !== "super_admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { publicId } = await request.json();
    if (!publicId) {
      return NextResponse.json(
        { success: false, error: "publicId is required" },
        { status: 400 }
      );
    }

    const result = await cloudinary.uploader.destroy(publicId);

    return NextResponse.json({
      success: true,
      result: result.result,
    });
  } catch (error) {
    console.error("[StatBook] Cloudinary delete error:", error);
    return NextResponse.json(
      { success: false, error: "Delete failed" },
      { status: 500 }
    );
  }
}