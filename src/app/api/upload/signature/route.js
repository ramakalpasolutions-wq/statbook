/**
 * @fileoverview Cloudinary Signed Upload Signature API
 * GET /api/upload/signature?folder=xxx&uploadType=xxx
 *
 * Generates a signed upload signature for direct browser-to-Cloudinary uploads.
 * More efficient for large files — bypasses our server.
 * Required params are signed server-side for security.
 *
 * @module api/upload/signature
 */

import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { verifyToken, extractToken } from "@/lib/auth";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const FOLDER_MAP = {
  hospital_logo: "statbook/hospitals/logos",
  doctor_photo: "statbook/doctors/photos",
  user_avatar: "statbook/users/avatars",
  lab_logo: "statbook/labs/logos",
};

const ALLOWED_ROLES = {
  hospital_logo: ["super_admin", "hospital_admin"],
  doctor_photo: ["super_admin", "hospital_admin"],
  user_avatar: ["user"],
  lab_logo: ["super_admin", "lab_admin"],
};

/**
 * GET /api/upload/signature
 * Returns a signed upload signature for direct Cloudinary uploads.
 *
 * Query params:
 *   - uploadType: "hospital_logo" | "doctor_photo" | "user_avatar" | "lab_logo"
 *   - entityId: (optional) entity ID for filename
 *
 * @param {Request} request
 * @returns {Promise<NextResponse>}
 */
export async function GET(request) {
  try {
    const token = extractToken(request);
    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const uploadType = searchParams.get("uploadType") ?? "misc";
    const entityId = searchParams.get("entityId") ?? null;

    // Role check
    const allowedRoles = ALLOWED_ROLES[uploadType] ?? ["super_admin"];
    if (!allowedRoles.includes(payload.role)) {
      return NextResponse.json(
        { success: false, error: "Unauthorized for this upload type" },
        { status: 403 }
      );
    }

    const folder = FOLDER_MAP[uploadType] ?? "statbook/misc";
    const timestamp = Math.round(Date.now() / 1000);
    const publicId = entityId
      ? `${entityId}_${timestamp}`
      : `${uploadType}_${payload.id}_${timestamp}`;

    const paramsToSign = {
      folder,
      public_id: publicId,
      timestamp,
      tags: `statbook,${uploadType}`,
    };

    // Generate signature
    const signature = cloudinary.utils.api_sign_request(
      paramsToSign,
      process.env.CLOUDINARY_API_SECRET
    );

    return NextResponse.json({
      success: true,
      signature,
      timestamp,
      publicId,
      folder,
      apiKey: process.env.CLOUDINARY_API_KEY,
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    });
  } catch (error) {
    console.error("[StatBook] Signature generation error:", error);
    return NextResponse.json(
      { success: false, error: "Signature generation failed" },
      { status: 500 }
    );
  }
}