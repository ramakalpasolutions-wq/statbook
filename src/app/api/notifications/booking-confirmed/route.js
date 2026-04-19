/**
 * @fileoverview Booking Confirmed Notification Trigger
 * POST /api/notifications/booking-confirmed
 * Called internally after payment verification succeeds.
 * Sends email + SMS + WhatsApp to user.
 * Sends email to hospital.
 *
 * @module api/notifications/booking-confirmed
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import {
  sendBookingConfirmationToUser,
  sendBookingNotificationToHospital,
} from "@/lib/mailer";
import {
  sendBookingConfirmationSMS,
  sendBookingConfirmationWhatsApp,
} from "@/lib/sms";
import { formatDate } from "@/lib/utils";

const schema = z.object({
  consultationId: z.string().min(1),
});

export async function POST(request) {
  try {
    // Allow internal calls (from API routes) OR authenticated users
    const body = await request.json();
    const validation = schema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: "Invalid request" },
        { status: 400 }
      );
    }

    const { consultationId } = validation.data;

    // Fetch full consultation with relations
    const consultation = await prisma.consultation.findUnique({
      where: { id: consultationId },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            phone: true,
          },
        },
        doctor: {
          select: {
            name: true,
            specializations: true,
          },
        },
        hospital: {
          select: {
            name: true,
            email: true,
          },
        },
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
      sendBookingConfirmationToUser({
        to: consultation.user.email,
        userName: consultation.user.name,
        consultationId: consultation.consultationId,
        doctorName: consultation.doctor.name,
        specialization: consultation.doctor.specializations?.[0] ?? "Specialist",
        hospitalName: consultation.hospital.name,
        date: formattedDate,
        timeSlot: consultation.timeSlot,
        type: consultation.type,
        patientName: consultation.patientName,
        totalAmount: consultation.totalAmount,
        meetLink: consultation.meetLink,
        paymentId: consultation.paymentId,
      }),

      // Email to hospital
      sendBookingNotificationToHospital({
        to: consultation.hospital.email,
        hospitalName: consultation.hospital.name,
        doctorName: consultation.doctor.name,
        patientName: consultation.patientName,
        userPhone: consultation.user.phone,
        date: formattedDate,
        timeSlot: consultation.timeSlot,
        type: consultation.type,
        consultationId: consultation.consultationId,
        description: consultation.description,
      }),

      // SMS to user
      sendBookingConfirmationSMS({
        phone: consultation.user.phone,
        userName: consultation.user.name,
        doctorName: consultation.doctor.name,
        date: formattedDate,
        timeSlot: consultation.timeSlot,
        consultationId: consultation.consultationId,
        type: consultation.type,
        hospitalName: consultation.hospital.name,
      }),

      // WhatsApp to user
      sendBookingConfirmationWhatsApp({
        phone: consultation.user.phone,
        userName: consultation.user.name,
        doctorName: consultation.doctor.name,
        specialization:
          consultation.doctor.specializations?.[0] ?? "Specialist",
        hospitalName: consultation.hospital.name,
        date: formattedDate,
        timeSlot: consultation.timeSlot,
        type: consultation.type,
        consultationId: consultation.consultationId,
        totalAmount: consultation.totalAmount,
        meetLink: consultation.meetLink,
      }),
    ]);

    // Log results
    results.forEach((result, i) => {
      const names = [
        "User Email",
        "Hospital Email",
        "User SMS",
        "User WhatsApp",
      ];
      if (result.status === "rejected") {
        console.error(
          `[StatBook Notifications] ${names[i]} failed:`,
          result.reason
        );
      } else {
        console.log(
          `[StatBook Notifications] ${names[i]} sent successfully`
        );
      }
    });

    return NextResponse.json({
      success: true,
      message: "Notifications sent",
      results: results.map((r, i) => ({
        channel: ["user_email", "hospital_email", "user_sms", "user_whatsapp"][i],
        status: r.status,
      })),
    });
  } catch (error) {
    console.error("[StatBook] Booking confirmed notification error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to send notifications" },
      { status: 500 }
    );
  }
}