/**
 * @fileoverview Doctor Unavailability Notifier Inngest Job
 * Triggered by "doctor/unavailability.marked" event.
 * Finds all affected bookings and sends notifications.
 *
 * @module lib/inngest/jobs/doctorUnavailabilityNotifier
 */

import { inngest } from "../client";
import prisma from "@/lib/prisma";
import { sendDoctorUnavailableEmail } from "@/lib/mailer";
import { sendDoctorUnavailableSMS } from "@/lib/sms";
import { formatDate } from "@/lib/utils";
import { parseISO, startOfDay, endOfDay } from "date-fns";

export const doctorUnavailabilityNotifier = inngest.createFunction(
  {
    id: "doctor-unavailability-notifier",
    name: "Doctor Unavailability Notifier",
    retries: 3,
  },
  {
    event: "doctor/unavailability.marked",
  },
  async ({ event, step, logger }) => {
    const { doctorId, startDate, endDate, reason } = event.data;

    logger.info(
      `[StatBook] Processing doctor unavailability: ` +
        `Doctor ${doctorId}, ${startDate} to ${endDate}`
    );

    // ── Step 1: Find affected consultations ───────────────────────────────

    const affectedConsultations = await step.run(
      "find-affected-consultations",
      async () => {
        const rangeStart = startOfDay(parseISO(startDate));
        const rangeEnd = endOfDay(parseISO(endDate));

        const consultations = await prisma.consultation.findMany({
          where: {
            doctorId,
            date: { gte: rangeStart, lte: rangeEnd },
            status: { notIn: ["completed", "cancelled"] },
            paymentStatus: "paid",
          },
          include: {
            user: { select: { name: true, email: true, phone: true } },
            doctor: { select: { name: true } },
            hospital: { select: { name: true } },
          },
        });

        logger.info(
          `[StatBook] Found ${consultations.length} affected consultations`
        );
        return consultations;
      }
    );

    if (affectedConsultations.length === 0) {
      logger.info("[StatBook] No affected consultations. Done.");
      return { success: true, notified: 0 };
    }

    // ── Step 2: Notify each affected user ─────────────────────────────────

    const notificationResults = await step.run(
      "notify-affected-users",
      async () => {
        const results = [];

        for (const consultation of affectedConsultations) {
          const formattedDate = consultation.date
            ? formatDate(new Date(consultation.date), "long")
            : "—";

          try {
            await Promise.allSettled([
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

            results.push({
              consultationId: consultation.consultationId,
              success: true,
            });

            logger.info(
              `[StatBook] Notified user for consultation: ${consultation.consultationId}`
            );
          } catch (err) {
            logger.error(
              `[StatBook] Failed to notify for ${consultation.consultationId}: ${err.message}`
            );
            results.push({
              consultationId: consultation.consultationId,
              success: false,
              error: err.message,
            });
          }
        }

        return results;
      }
    );

    const successCount = notificationResults.filter((r) => r.success).length;

    logger.info(
      `[StatBook] Doctor unavailability notifications: ${successCount}/${affectedConsultations.length} sent`
    );

    return {
      success: true,
      notified: successCount,
      total: affectedConsultations.length,
    };
  }
);