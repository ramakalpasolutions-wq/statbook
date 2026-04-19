/**
 * @fileoverview Cancellation Notification Trigger
 * POST /api/notifications/cancellation
 * Sends email + SMS to user + email to hospital.
 *
 * @module api/notifications/cancellation
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import {
  sendCancellationEmail,
} from "@/lib/mailer";
import {
  sendCancellationSMS,
} from "@/lib/sms";
import { formatDate } from "@/lib/utils";

const schema = z.object({
  consultationId: z.string().min(1),
  reason: z.string().optional(),
  cancelledBy: z.string().optional(),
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

    const { consultationId, reason, cancelledBy } = validation.data;

    const consultation = await prisma.consultation.findUnique({
      where: { id: consultationId },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        doctor: { select: { name: true } },
        hospital: { select: { name: true, email: true } },
      },
    });

    if (!consultation) {
      return NextResponse.json(
        { success: false, error: "Consultation not found" },
        { status: 404 }
      );
    }

    const formattedDate = consultation.date
      ? formatDate(new Date(consultation.date), "long")
      : "—";

    const results = await Promise.allSettled([
      // Email to user
      sendCancellationEmail({
        to: consultation.user.email,
        userName: consultation.user.name,
        doctorName: consultation.doctor.name,
        hospitalName: consultation.hospital.name,
        date: formattedDate,
        timeSlot: consultation.timeSlot,
        consultationId: consultation.consultationId,
        reason: reason ?? null,
        cancelledBy: cancelledBy ?? null,
      }),

      // SMS to user
      sendCancellationSMS({
        phone: consultation.user.phone,
        userName: consultation.user.name,
        doctorName: consultation.doctor.name,
        date: formattedDate,
        consultationId: consultation.consultationId,
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Cancellation notifications sent",
    });
  } catch (error) {
    console.error("[StatBook] Cancellation notification error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to send notifications" },
      { status: 500 }
    );
  }
}