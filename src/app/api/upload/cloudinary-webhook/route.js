/**
 * @fileoverview Cloudinary Upload Webhook Handler
 * POST /api/upload/cloudinary-webhook
 *
 * Receives Cloudinary upload notifications and logs them.
 * Optional — useful for audit trails and debugging.
 *
 * @module api/upload/cloudinary-webhook
 */

import { NextResponse } from "next/server";
import crypto from "crypto";

/**
 * Verifies the Cloudinary webhook signature.
 *
 * @param {string} body        - Raw request body string
 * @param {string} timestamp   - X-Cld-Timestamp header
 * @param {string} signature   - X-Cld-Signature header
 * @returns {boolean} True if valid
 */
function verifyCloudinaryWebhook(body, timestamp, signature) {
  const expectedSignature = crypto
    .createHash("sha256")
    .update(`${body}${timestamp}${process.env.CLOUDINARY_API_SECRET}`)
    .digest("hex");

  return expectedSignature === signature;
}

export async function POST(request) {
  try {
    const body = await request.text();
    const timestamp = request.headers.get("x-cld-timestamp");
    const signature = request.headers.get("x-cld-signature");

    // Verify signature in production
    if (
      process.env.NODE_ENV === "production" &&
      timestamp &&
      signature
    ) {
      const isValid = verifyCloudinaryWebhook(body, timestamp, signature);
      if (!isValid) {
        return NextResponse.json(
          { success: false, error: "Invalid webhook signature" },
          { status: 401 }
        );
      }
    }

    const payload = JSON.parse(body);

    console.log("[StatBook Cloudinary Webhook] Upload notification:", {
      publicId: payload.public_id,
      resourceType: payload.resource_type,
      format: payload.format,
      bytes: payload.bytes,
      folder: payload.folder,
      tags: payload.tags,
      uploadedAt: new Date().toISOString(),
    });

    // Could save upload audit log to DB here if needed
    // await prisma.uploadLog.create({ ... });

    return NextResponse.json({ success: true, received: true });
  } catch (error) {
    console.error("[StatBook] Cloudinary webhook error:", error);
    return NextResponse.json(
      { success: false, error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}