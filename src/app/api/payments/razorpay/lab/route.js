/**
 * @fileoverview Razorpay Lab Payment Verification API
 * POST /api/payments/razorpay/lab
 * Verifies Razorpay payment signature and confirms lab order.
 * StatBook — Your Health, Instantly Booked
 */

import { NextResponse } from "next/server";
import crypto from "crypto";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { z } from "zod";

// ── Zod Schema ────────────────────────────────────────────────────────────────
const verifySchema = z.object({
  razorpay_order_id:   z.string().min(1, "Order ID required"),
  razorpay_payment_id: z.string().min(1, "Payment ID required"),
  razorpay_signature:  z.string().min(1, "Signature required"),
  orderId:             z.string().min(1, "Lab Order ID required"),
});

// ── Auth Helper ───────────────────────────────────────────────────────────────
function verifyUser(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "user") return null;
  return payload;
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/payments/razorpay/lab
// ─────────────────────────────────────────────────────────────────────────────
export async function POST(request) {
  try {
    // ── Auth ────────────────────────────────────────────────────────────────
    const payload = verifyUser(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // ── Parse & validate ────────────────────────────────────────────────────
    const body = await request.json();
    const validation = verifySchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId,
    } = validation.data;

    // ── Verify Razorpay signature ────────────────────────────────────────────
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    const body_str  = `${razorpay_order_id}|${razorpay_payment_id}`;

    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(body_str)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      console.error("[razorpay/lab] Signature mismatch!");
      return NextResponse.json(
        { success: false, error: "Payment verification failed. Invalid signature." },
        { status: 400 }
      );
    }

    console.log("[razorpay/lab] Signature verified ✅");

    // ── Find the lab order ───────────────────────────────────────────────────
    const labOrder = await prisma.labOrder.findFirst({
      where: {
        id:     orderId,
        userId: payload.id,
      },
    });

    if (!labOrder) {
      return NextResponse.json(
        { success: false, error: "Lab order not found" },
        { status: 404 }
      );
    }

    if (labOrder.paymentStatus === "paid") {
      return NextResponse.json({
        success: true,
        message: "Payment already confirmed",
        orderId: labOrder.id,
      });
    }

    // ── Update order to confirmed ────────────────────────────────────────────
    const updatedOrder = await prisma.labOrder.update({
      where: { id: orderId },
      data: {
        paymentStatus: "paid",
        paymentId:     razorpay_payment_id,
        status:        "confirmed",
      },
    });

    console.log("[razorpay/lab] Order confirmed:", updatedOrder.id);

    // ── Update lab lastActiveAt ──────────────────────────────────────────────
    await prisma.lab.update({
      where: { id: labOrder.labId },
      data:  { lastActiveAt: new Date() },
    });

    return NextResponse.json({
      success: true,
      message: "Payment verified and lab order confirmed",
      orderId: updatedOrder.id,
      paymentId: razorpay_payment_id,
    });
  } catch (error) {
    console.error("[StatBook] razorpay/lab verify error:", error);
    return NextResponse.json(
      { success: false, error: "Payment verification failed. Please contact support." },
      { status: 500 }
    );
  }
}