/**
 * @fileoverview Doctor Admin Reschedule — Fixed for Next.js 15
 * PATCH /api/doctor-admin/consultations/[id]/reschedule
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { parseISO } from "date-fns";

const schema = z.object({
  newDate: z.string().min(1),
  newTimeSlot: z.string().min(1),
  reason: z.string().optional(),
});

export async function PATCH(request, { params }) {
  try {
    // ── Next.js 15: await params ──────────────────────────────────────────
    const { id } = await params;

    const token = extractToken(request);
    const payload = verifyToken(token);

    if (!payload || payload.role !== "doctor_admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = schema.safeParse(body);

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
        doctorId: true,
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
        changedBy: "doctor_admin",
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
        statusChangedBy: "doctor_admin",
        statusHistory,
      },
    });

    return NextResponse.json({ success: true, consultation: updated });
  } catch (error) {
    console.error("[StatBook] Doctor reschedule error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to reschedule: ${error.message}` },
      { status: 500 }
    );
  }
}