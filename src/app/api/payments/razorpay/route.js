/**
 * @fileoverview Razorpay Payment Verification API — with Notifications
 * POST /api/payments/razorpay
 * Verifies payment + updates DB + triggers booking confirmed notifications.
 */

import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

const verifySchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
  consultationId: z.string().min(1),
});

export async function POST(request) {
  try {
    const token = extractToken(request);
    const payload = verifyToken(token);
    if (!payload || payload.role !== "user") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = verifySchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: "Invalid payment data" },
        { status: 400 }
      );
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      consultationId,
    } = validation.data;

    // ── Verify signature ────────────────────────────────────────────────────

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return NextResponse.json(
        { success: false, error: "Payment verification failed. Invalid signature." },
        { status: 400 }
      );
    }

    // ── Find consultation ───────────────────────────────────────────────────

    const consultation = await prisma.consultation.findFirst({
      where: { id: consultationId, userId: payload.id },
      select: {
        id: true,
        status: true,
        paymentStatus: true,
        statusHistory: true,
        hospitalId: true,
      },
    });

    if (!consultation) {
      return NextResponse.json(
        { success: false, error: "Consultation not found" },
        { status: 404 }
      );
    }

    if (consultation.paymentStatus === "paid") {
      return NextResponse.json({
        success: true,
        message: "Payment already verified",
      });
    }

    // ── Update to confirmed + paid ──────────────────────────────────────────

    const statusHistory = [
      ...(consultation.statusHistory ?? []),
      {
        from: consultation.status,
        to: "confirmed",
        changedBy: "payment_gateway",
        paymentId: razorpay_payment_id,
        changedAt: new Date().toISOString(),
      },
    ];

    await prisma.consultation.update({
      where: { id: consultationId },
      data: {
        status: "confirmed",
        paymentStatus: "paid",
        paymentId: razorpay_payment_id,
        statusChangedBy: "payment_gateway",
        statusHistory,
      },
    });

    // ── Update hospital lastActiveAt ────────────────────────────────────────

    await prisma.hospital.update({
      where: { id: consultation.hospitalId },
      data: { lastActiveAt: new Date() },
    });

    // ── Trigger notifications (fire and forget) ─────────────────────────────

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

    fetch(`${appUrl}/api/notifications/booking-confirmed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consultationId }),
    }).catch((err) => {
      console.error(
        "[StatBook] Failed to trigger booking notifications:",
        err.message
      );
    });

    return NextResponse.json({
      success: true,
      message: "Payment verified successfully. Booking confirmed!",
    });
  } catch (error) {
    console.error("[StatBook] Razorpay verification error:", error);
    return NextResponse.json(
      { success: false, error: "Payment verification failed." },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    success: true,
    message: "StatBook payment endpoint is active",
  });
}