/**
 * @fileoverview Doctor Unavailable Notification Trigger
 * POST /api/notifications/doctor-unavailable
 * Notifies ALL affected users when a doctor marks unavailability.
 *
 * @module api/notifications/doctor-unavailable
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { sendDoctorUnavailableEmail } from "@/lib/mailer";
import { sendDoctorUnavailableSMS } from "@/lib/sms";
import { formatDate } from "@/lib/utils";
import { isWithinInterval, parseISO, startOfDay, endOfDay } from "date-fns";

const schema = z.object({
  doctorId: z.string().min(1),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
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

    const { doctorId, startDate, endDate, reason } = validation.data;

    const rangeStart = startOfDay(parseISO(startDate));
    const rangeEnd = endOfDay(parseISO(endDate));

    // Find all active consultations affected by this unavailability range
    const affectedConsultations = await prisma.consultation.findMany({
      where: {
        doctorId,
        date: {
          gte: rangeStart,
          lte: rangeEnd,
        },
        status: { notIn: ["completed", "cancelled"] },
        paymentStatus: "paid",
      },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        doctor: { select: { name: true } },
        hospital: { select: { name: true } },
      },
    });

    if (affectedConsultations.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No affected consultations found. No notifications sent.",
        affected: 0,
      });
    }

    // Send notifications to all affected users
    const notificationPromises = affectedConsultations.map((consultation) => {
      const formattedDate = consultation.date
        ? formatDate(new Date(consultation.date), "long")
        : "—";

      return Promise.allSettled([
        sendDoctorUnavailableEmail({
          to: consultation.user.email,
          userName: consultation.user.name,
          doctorName: consultation.doctor.name,
          hospitalName: consultation.hospital.name,
          date: formattedDate,
          timeSlot: consultation.timeSlot,
          consultationId: consultation.consultationId,
          reason: reason ?? null,
        }),
        sendDoctorUnavailableSMS({
          phone: consultation.user.phone,
          userName: consultation.user.name,
          doctorName: consultation.doctor.name,
          date: formattedDate,
          consultationId: consultation.consultationId,
        }),
      ]);
    });

    await Promise.allSettled(notificationPromises);

    console.log(
      `[StatBook] Doctor unavailable notifications sent to ${affectedConsultations.length} users`
    );

    return NextResponse.json({
      success: true,
      message: `Notifications sent to ${affectedConsultations.length} affected users`,
      affected: affectedConsultations.length,
    });
  } catch (error) {
    console.error("[StatBook] Doctor unavailable notification error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to send notifications" },
      { status: 500 }
    );
  }
}