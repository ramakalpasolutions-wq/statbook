/**
 * @fileoverview Reschedule Notification Trigger
 * POST /api/notifications/reschedule
 * Sends email + SMS to user.
 *
 * @module api/notifications/reschedule
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { sendRescheduleEmail } from "@/lib/mailer";
import { sendRescheduleSMS } from "@/lib/sms";
import { formatDate } from "@/lib/utils";

const schema = z.object({
  consultationId: z.string().min(1),
  oldDate: z.string().min(1),
  oldTimeSlot: z.string().min(1),
  reason: z.string().optional(),
});

export async function POST(request) {
  try {
    const body = await request.json();
    const validation = schema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: "Invalid request" },
        { status: 400 }
      );
    }

    const { consultationId, oldDate, oldTimeSlot, reason } = validation.data;

    const consultation = await prisma.consultation.findUnique({
      where: { id: consultationId },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        doctor: { select: { name: true } },
        hospital: { select: { name: true } },
      },
    });

    if (!consultation) {
      return NextResponse.json(
        { success: false, error: "Consultation not found" },
        { status: 404 }
      );
    }

    const newFormattedDate = consultation.date
      ? formatDate(new Date(consultation.date), "long")
      : "—";

    await Promise.allSettled([
      // Email to user
      sendRescheduleEmail({
        to: consultation.user.email,
        userName: consultation.user.name,
        doctorName: consultation.doctor.name,
        hospitalName: consultation.hospital.name,
        oldDate,
        oldTimeSlot,
        newDate: newFormattedDate,
        newTimeSlot: consultation.timeSlot,
        consultationId: consultation.consultationId,
        reason: reason ?? null,
      }),

      // SMS to user
      sendRescheduleSMS({
        phone: consultation.user.phone,
        userName: consultation.user.name,
        doctorName: consultation.doctor.name,
        newDate: newFormattedDate,
        newTimeSlot: consultation.timeSlot,
        consultationId: consultation.consultationId,
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Reschedule notifications sent",
    });
  } catch (error) {
    console.error("[StatBook] Reschedule notification error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to send notifications" },
      { status: 500 }
    );
  }
}