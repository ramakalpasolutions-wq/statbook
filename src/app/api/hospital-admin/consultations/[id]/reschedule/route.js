/**
 * @fileoverview Reschedule Consultation — Complete Fixed
 * PATCH /api/hospital-admin/consultations/[id]/reschedule
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { parseISO } from "date-fns";

const rescheduleSchema = z.object({
  newDate: z.string().min(1, "New date is required"),
  newTimeSlot: z.string().min(1, "Time slot is required"),
  reason: z.string().optional(),
});

export async function PATCH(request, context) {
  try {
    // ── Next.js 15: await context.params ─────────────────────────────────
    const params = await context?.params;
    const id = params?.id;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Consultation ID is required" },
        { status: 400 }
      );
    }

    const token = extractToken(request);
    const payload = verifyToken(token);

    if (!payload || payload.role !== "hospital_admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = rescheduleSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const { newDate, newTimeSlot, reason } = validation.data;

    const consultation = await prisma.consultation.findUnique({
      where: { id },
      select: {
        id: true,
        hospitalId: true,
        status: true,
        statusHistory: true,
        date: true,
        timeSlot: true,
      },
    });

    if (!consultation) {
      return NextResponse.json(
        { success: false, error: "Consultation not found" },
        { status: 404 }
      );
    }

    const statusHistory = [
      ...(consultation.statusHistory ?? []),
      {
        from: consultation.status,
        to: "rescheduled",
        changedBy: "hospital_admin",
        changedById: payload.id,
        changedAt: new Date().toISOString(),
        previousDate: consultation.date,
        previousSlot: consultation.timeSlot,
        reason: reason ?? "",
      },
    ];

    const updated = await prisma.consultation.update({
      where: { id },
      data: {
        status: "rescheduled",
        date: parseISO(newDate),
        timeSlot: newTimeSlot,
        statusChangedBy: "hospital_admin",
        statusHistory,
      },
    });

    // Fire-and-forget notification
    try {
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
      fetch(`${appUrl}/api/notifications/reschedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consultationId: id,
          oldDate: consultation.date?.toISOString() ?? "",
          oldTimeSlot: consultation.timeSlot,
          reason: reason ?? null,
        }),
      }).catch(() => {});
    } catch {
      // Non-critical
    }

    return NextResponse.json({ success: true, consultation: updated });
  } catch (error) {
    console.error(
      "[StatBook] Reschedule consultation error:",
      error.message
    );
    return NextResponse.json(
      { success: false, error: `Failed to reschedule: ${error.message}` },
      { status: 500 }
    );
  }
}