/**
 * @fileoverview Payment Retry Handler
 * POST /api/user/booking/retry
 * Handles payment failure and retry logic (max 2 retries).
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

const MAX_RETRIES = 2;

const schema = z.object({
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
    const validation = schema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: "Invalid request" },
        { status: 400 }
      );
    }

    const { consultationId } = validation.data;

    const consultation = await prisma.consultation.findFirst({
      where: { id: consultationId, userId: payload.id },
      select: {
        id: true,
        status: true,
        paymentStatus: true,
        statusHistory: true,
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
        message: "Payment already completed",
        action: "none",
      });
    }

    // Count failed payment attempts
    const failedAttempts = (consultation.statusHistory ?? []).filter(
      (h) => h.to === "payment_failed"
    ).length;

    if (failedAttempts >= MAX_RETRIES) {
      // Cancel booking — max retries exceeded
      const statusHistory = [
        ...(consultation.statusHistory ?? []),
        {
          from: consultation.status,
          to: "cancelled",
          changedBy: "system",
          reason: `Payment failed after ${MAX_RETRIES} attempts. Slot released.`,
          changedAt: new Date().toISOString(),
        },
      ];

      await prisma.consultation.update({
        where: { id: consultationId },
        data: {
          status: "cancelled",
          paymentStatus: "failed",
          statusChangedBy: "system",
          statusHistory,
        },
      });

      return NextResponse.json({
        success: true,
        action: "cancelled",
        message: `Booking cancelled after ${MAX_RETRIES} failed payment attempts. Your slot has been released.`,
      });
    }

    // Record failed attempt — allow retry
    const statusHistory = [
      ...(consultation.statusHistory ?? []),
      {
        from: consultation.status,
        to: "payment_failed",
        changedBy: "system",
        attempt: failedAttempts + 1,
        changedAt: new Date().toISOString(),
      },
    ];

    await prisma.consultation.update({
      where: { id: consultationId },
      data: { statusHistory },
    });

    return NextResponse.json({
      success: true,
      action: "retry",
      attemptsLeft: MAX_RETRIES - failedAttempts - 1,
      message: `Payment attempt ${failedAttempts + 1} failed. You have ${MAX_RETRIES - failedAttempts - 1} retry attempt(s) left.`,
    });
  } catch (error) {
    console.error("[StatBook] Payment retry error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process retry" },
      { status: 500 }
    );
  }
}