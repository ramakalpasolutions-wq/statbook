/**
 * @fileoverview Razorpay Lab Payment Verification
 * POST /api/payments/razorpay/lab
 * Verifies Razorpay lab payment signature and marks order as paid.
 */

import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

const schema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
  orderId: z.string().min(1),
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
    const validation = schema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: "Invalid data" },
        { status: 400 }
      );
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId,
    } = validation.data;

    // Verify signature
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return NextResponse.json(
        { success: false, error: "Invalid payment signature" },
        { status: 400 }
      );
    }

    // Find and update lab order
    const order = await prisma.labOrder.findFirst({
      where: { id: orderId, userId: payload.id },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: "Order not found" },
        { status: 404 }
      );
    }

    await prisma.labOrder.update({
      where: { id: orderId },
      data: {
        status: "confirmed",
        paymentStatus: "paid",
        paymentId: razorpay_payment_id,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Lab order confirmed!",
    });
  } catch (error) {
    console.error("[StatBook] Lab payment verification error:", error);
    return NextResponse.json(
      { success: false, error: "Verification failed" },
      { status: 500 }
    );
  }
}