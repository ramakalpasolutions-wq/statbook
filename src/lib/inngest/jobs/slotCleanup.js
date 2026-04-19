/**
 * @fileoverview Slot Cleanup Inngest Job
 *
 * Business Rules:
 * - Runs every hour
 * - Finds bookings with paymentStatus "pending" for more than 30 minutes
 * - Cancels the booking
 * - Releases the slot
 * - Notifies the user via email + SMS
 *
 * @module lib/inngest/jobs/slotCleanup
 */

import { inngest } from "../client";
import prisma from "@/lib/prisma";
import { sendEmail } from "@/lib/mailer";
import { sendSMS } from "@/lib/sms";
import { subMinutes } from "date-fns";
import { formatDate } from "@/lib/utils";

/**
 * Slot Cleanup Inngest Function.
 * Runs every hour at minute 0.
 */
export const slotCleanupJob = inngest.createFunction(
  {
    id: "slot-cleanup",
    name: "Slot Cleanup — Release Stale Pending Payments",
    retries: 2,
  },
  {
    // Runs every hour
    cron: "0 * * * *",
  },
  async ({ step, logger }) => {
    logger.info("[StatBook] Starting slot cleanup job...");

    // ── Step 1: Find stale pending consultations (>30 minutes) ──────────

    const staleConsultations = await step.run(
      "find-stale-consultations",
      async () => {
        const thirtyMinutesAgo = subMinutes(new Date(), 30);

        const consultations = await prisma.consultation.findMany({
          where: {
            paymentStatus: "pending",
            status: "pending",
            createdAt: {
              lt: thirtyMinutesAgo,
            },
          },
          include: {
            user: {
              select: { name: true, email: true, phone: true },
            },
            doctor: {
              select: { name: true },
            },
            hospital: {
              select: { name: true },
            },
          },
        });

        logger.info(
          `[StatBook] Found ${consultations.length} stale pending consultations`
        );

        return consultations;
      }
    );

    if (staleConsultations.length === 0) {
      logger.info("[StatBook] No stale consultations found. Slot cleanup done.");
      return {
        success: true,
        cleaned: 0,
        message: "No stale consultations.",
      };
    }

    // ── Step 2: Cancel each stale consultation ────────────────────────────

    const cleanupResults = await step.run(
      "cancel-stale-consultations",
      async () => {
        const results = [];

        for (const consultation of staleConsultations) {
          try {
            const statusHistory = [
              ...(consultation.statusHistory ?? []),
              {
                from: "pending",
                to: "cancelled",
                changedBy: "system",
                reason:
                  "Payment not completed within 30 minutes. Slot released automatically.",
                changedAt: new Date().toISOString(),
              },
            ];

            await prisma.consultation.update({
              where: { id: consultation.id },
              data: {
                status: "cancelled",
                paymentStatus: "failed",
                statusChangedBy: "system",
                statusHistory,
              },
            });

            logger.info(
              `[StatBook] Cancelled stale consultation: ${consultation.consultationId}`
            );

            results.push({
              id: consultation.id,
              consultationId: consultation.consultationId,
              success: true,
              userEmail: consultation.user?.email,
              userPhone: consultation.user?.phone,
              userName: consultation.user?.name,
              doctorName: consultation.doctor?.name,
              hospitalName: consultation.hospital?.name,
              date: consultation.date,
              timeSlot: consultation.timeSlot,
            });
          } catch (err) {
            logger.error(
              `[StatBook] Failed to cancel ${consultation.consultationId}: ${err.message}`
            );
            results.push({
              id: consultation.id,
              consultationId: consultation.consultationId,
              success: false,
              error: err.message,
            });
          }
        }

        return results;
      }
    );

    // ── Step 3: Send notifications to affected users ──────────────────────

    await step.run("notify-affected-users", async () => {
      const successfulCancellations = cleanupResults.filter(
        (r) => r.success && r.userEmail
      );

      for (const cancelled of successfulCancellations) {
        const formattedDate = cancelled.date
          ? formatDate(new Date(cancelled.date), "long")
          : "—";

        // Send email notification
        try {
          const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background: #F0F9FF; padding: 20px; }
    .card { max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #0F172A, #1E293B); padding: 24px 32px; }
    .logo-stat { color: #0EA5E9; font-size: 24px; font-weight: 900; }
    .logo-book { color: #10B981; font-size: 24px; font-weight: 900; }
    .body { padding: 32px; }
    .info-box { background: #F8FAFC; border-radius: 12px; padding: 16px; margin: 16px 0; border-left: 4px solid #EF4444; }
    .alert { background: #FEF3C7; border-left: 4px solid #F59E0B; border-radius: 8px; padding: 16px; margin: 16px 0; }
    p { font-size: 14px; color: #475569; line-height: 1.6; margin-bottom: 12px; }
    .footer { background: #F8FAFC; padding: 20px 32px; text-align: center; border-top: 1px solid #E2E8F0; }
    .footer p { font-size: 11px; color: #94A3B8; }
    .btn { display: inline-block; padding: 12px 24px; background: linear-gradient(135deg, #0EA5E9, #0284C7); color: white; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 14px; margin-top: 8px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <span class="logo-stat">Stat</span><span class="logo-book">Book</span>
    </div>
    <div class="body">
      <h2 style="color:#0F172A;font-size:20px;margin-bottom:8px;">
        ⏰ Booking Automatically Cancelled
      </h2>
      <p>Hi <strong>${cancelled.userName ?? "Patient"}</strong>,</p>
      <p>
        Your booking was automatically cancelled because the payment was not
        completed within <strong>30 minutes</strong>. Your slot has been
        released and is now available for others.
      </p>

      <div class="info-box">
        <p style="margin:0;"><strong>Booking ID:</strong> ${cancelled.consultationId}</p>
        <p style="margin:4px 0 0;"><strong>Doctor:</strong> Dr. ${cancelled.doctorName ?? "—"}</p>
        <p style="margin:4px 0 0;"><strong>Hospital:</strong> ${cancelled.hospitalName ?? "—"}</p>
        <p style="margin:4px 0 0;"><strong>Date:</strong> ${formattedDate}</p>
        <p style="margin:4px 0 0;"><strong>Time:</strong> ${cancelled.timeSlot}</p>
        <p style="margin:4px 0;color:#EF4444;font-weight:700;">Status: Cancelled (Payment Timeout)</p>
      </div>

      <div class="alert">
        <strong style="color:#D97706;">💰 Payment:</strong>
        <span style="color:#92400E;font-size:13px;">
          No payment was deducted. Any amount held will be released within
          5–7 business days if applicable.
        </span>
      </div>

      <p>
        You can easily rebook the same appointment or another available slot
        on StatBook.
      </p>

      <a href="${process.env.NEXT_PUBLIC_APP_URL}/hospitals" class="btn">
        Book Again on StatBook
      </a>

      <p style="margin-top:20px;">
        If you believe this was an error or your payment was deducted, please
        contact us immediately at
        <a href="mailto:support@statbook.in" style="color:#0EA5E9;">
          support@statbook.in
        </a>.
      </p>

      <p>Regards,<br/><strong>Team StatBook</strong></p>
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} StatBook — Your Health, Instantly Booked</p>
    </div>
  </div>
</body>
</html>
          `.trim();

          await sendEmail({
            to: cancelled.userEmail,
            subject:
              "⏰ Booking Auto-Cancelled (Payment Timeout) | StatBook",
            html: emailHtml,
            text:
              `StatBook: Your booking for Dr. ${cancelled.doctorName} on ${formattedDate} ` +
              `(ID: ${cancelled.consultationId}) was auto-cancelled due to payment timeout. ` +
              `No payment deducted. Rebook at statbook.in. - Team StatBook`,
          });

          logger.info(
            `[StatBook] Auto-cancel email sent to ${cancelled.userEmail}`
          );
        } catch (err) {
          logger.error(
            `[StatBook] Failed to send auto-cancel email: ${err.message}`
          );
        }

        // Send SMS
        if (cancelled.userPhone) {
          try {
            await sendSMS({
              to: cancelled.userPhone,
              body:
                `StatBook: Your booking ${cancelled.consultationId} ` +
                `(Dr. ${cancelled.doctorName}, ${formattedDate}) was auto-cancelled ` +
                `due to payment timeout. No charge. Rebook: statbook.in - Team StatBook`,
            });

            logger.info(
              `[StatBook] Auto-cancel SMS sent to ${cancelled.userPhone}`
            );
          } catch (err) {
            logger.error(
              `[StatBook] Failed to send auto-cancel SMS: ${err.message}`
            );
          }
        }
      }
    });

    // ── Step 4: Log Summary ───────────────────────────────────────────────

    const successCount = cleanupResults.filter((r) => r.success).length;
    const failCount = cleanupResults.filter((r) => !r.success).length;

    logger.info(
      `[StatBook] Slot cleanup complete: ${successCount} slots released, ${failCount} failures`
    );

    return {
      success: true,
      cleaned: successCount,
      failed: failCount,
      completedAt: new Date().toISOString(),
    };
  }
);

/**
 * Manual slot cleanup event trigger.
 * Can be fired manually from Super Admin for immediate cleanup.
 *
 * @example
 * await inngest.send({
 *   name: "slots/manual.cleanup",
 *   data: { triggeredBy: "super_admin" }
 * });
 */
export const manualSlotCleanup = inngest.createFunction(
  {
    id: "manual-slot-cleanup",
    name: "Manual Slot Cleanup",
    retries: 1,
  },
  {
    event: "slots/manual.cleanup",
  },
  async ({ event, step, logger }) => {
    logger.info(
      `[StatBook] Manual slot cleanup triggered by: ${event.data.triggeredBy}`
    );

    // Reuse same logic as scheduled job
    const thirtyMinutesAgo = subMinutes(new Date(), 30);

    const stale = await step.run("find-stale", async () => {
      return prisma.consultation.findMany({
        where: {
          paymentStatus: "pending",
          status: "pending",
          createdAt: { lt: thirtyMinutesAgo },
        },
        select: {
          id: true,
          consultationId: true,
          statusHistory: true,
        },
      });
    });

    const cleaned = await step.run("cancel-stale", async () => {
      let count = 0;
      for (const c of stale) {
        const statusHistory = [
          ...(c.statusHistory ?? []),
          {
            from: "pending",
            to: "cancelled",
            changedBy: "system_manual",
            reason: "Manual slot cleanup triggered by admin.",
            changedAt: new Date().toISOString(),
          },
        ];

        await prisma.consultation.update({
          where: { id: c.id },
          data: {
            status: "cancelled",
            paymentStatus: "failed",
            statusChangedBy: "system",
            statusHistory,
          },
        });
        count++;
      }
      return count;
    });

    return { success: true, cleaned };
  }
);