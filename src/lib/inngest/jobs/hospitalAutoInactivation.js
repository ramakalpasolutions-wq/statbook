/**
 * @fileoverview Hospital Auto-Inactivation Job
 *
 * Business Rule:
 * - Runs every day at midnight IST
 * - If hospital.lastActiveAt < 2 years ago → set status = "inactive"
 * - Sends email to hospital admin notifying them
 *
 * @module lib/inngest/jobs/hospitalAutoInactivation
 */

import { inngest } from "../client";
import prisma from "@/lib/prisma";
import { sendEmail } from "@/lib/mailer";
import { subYears, formatDate as fnsFormat } from "date-fns";

/**
 * Hospital Auto-Inactivation Inngest Function.
 * Scheduled: Every day at midnight UTC (6:30 AM IST ≈ midnight UTC + 5:30).
 * Uses cron: "0 18 * * *" (6 PM UTC = midnight IST next day approx.)
 * For exact midnight IST: "30 18 * * *" (18:30 UTC = 00:00 IST)
 */
export const hospitalAutoInactivation = inngest.createFunction(
  {
    id: "hospital-auto-inactivation",
    name: "Hospital Auto-Inactivation",
    retries: 3,
  },
  {
    // Runs daily at midnight IST (18:30 UTC)
    cron: "30 18 * * *",
  },
  async ({ step, logger }) => {
    logger.info("[StatBook] Starting hospital auto-inactivation job...");

    // ── Step 1: Find hospitals inactive for 2+ years ──────────────────────

    const twoYearsAgo = await step.run(
      "calculate-cutoff-date",
      async () => {
        const cutoff = subYears(new Date(), 2);
        logger.info(
          `[StatBook] Checking hospitals inactive since: ${cutoff.toISOString()}`
        );
        return cutoff.toISOString();
      }
    );

    const inactiveHospitals = await step.run(
      "find-inactive-hospitals",
      async () => {
        const hospitals = await prisma.hospital.findMany({
          where: {
            status: "active",
            lastActiveAt: {
              lt: new Date(twoYearsAgo),
            },
          },
          select: {
            id: true,
            hospitalId: true,
            name: true,
            email: true,
            lastActiveAt: true,
            city: true,
            state: true,
          },
        });

        logger.info(
          `[StatBook] Found ${hospitals.length} hospitals to auto-inactivate`
        );
        return hospitals;
      }
    );

    if (inactiveHospitals.length === 0) {
      logger.info(
        "[StatBook] No hospitals need auto-inactivation. Job complete."
      );
      return {
        success: true,
        inactivated: 0,
        message: "No hospitals needed inactivation.",
      };
    }

    // ── Step 2: Inactivate each hospital ──────────────────────────────────

    const results = await step.run(
      "inactivate-hospitals",
      async () => {
        const batchResults = [];

        for (const hospital of inactiveHospitals) {
          try {
            // Update status to inactive
            await prisma.hospital.update({
              where: { id: hospital.id },
              data: { status: "inactive" },
            });

            logger.info(
              `[StatBook] Auto-inactivated hospital: ${hospital.name} (${hospital.hospitalId})`
            );

            batchResults.push({
              id: hospital.id,
              name: hospital.name,
              success: true,
            });
          } catch (err) {
            logger.error(
              `[StatBook] Failed to inactivate ${hospital.name}: ${err.message}`
            );
            batchResults.push({
              id: hospital.id,
              name: hospital.name,
              success: false,
              error: err.message,
            });
          }
        }

        return batchResults;
      }
    );

    // ── Step 3: Send notification emails ──────────────────────────────────

    await step.run("send-inactivation-emails", async () => {
      for (const hospital of inactiveHospitals) {
        const result = results.find((r) => r.id === hospital.id);
        if (!result?.success) continue;

        const lastActiveFormatted = hospital.lastActiveAt
          ? fnsFormat(new Date(hospital.lastActiveAt), "dd MMMM yyyy")
          : "Unknown";

        const html = `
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
    .alert { background: #FEF3C7; border-left: 4px solid #F59E0B; border-radius: 8px; padding: 16px; margin: 16px 0; }
    .info-box { background: #F8FAFC; border-radius: 12px; padding: 16px; margin: 16px 0; }
    p { font-size: 14px; color: #475569; line-height: 1.6; margin-bottom: 12px; }
    .footer { background: #F8FAFC; padding: 20px 32px; text-align: center; border-top: 1px solid #E2E8F0; }
    .footer p { font-size: 11px; color: #94A3B8; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <span class="logo-stat">Stat</span><span class="logo-book">Book</span>
    </div>
    <div class="body">
      <h2 style="color:#0F172A;font-size:20px;margin-bottom:8px;">
        ⚠️ Your Hospital Has Been Auto-Inactivated
      </h2>
      <p>Dear <strong>${hospital.name}</strong> Team,</p>
      <p>
        Your hospital account on StatBook has been automatically set to
        <strong>Inactive</strong> because it has not been active for more than
        <strong>2 years</strong>.
      </p>

      <div class="alert">
        <strong style="color:#D97706;">Last Active:</strong>
        <span style="color:#92400E;"> ${lastActiveFormatted}</span>
      </div>

      <div class="info-box">
        <p style="margin:0;"><strong>Hospital:</strong> ${hospital.name}</p>
        <p style="margin:4px 0 0;"><strong>ID:</strong> ${hospital.hospitalId}</p>
        <p style="margin:4px 0 0;">
          <strong>Location:</strong> ${hospital.city}, ${hospital.state}
        </p>
      </div>

      <p>
        <strong>What does this mean?</strong><br/>
        Your hospital is no longer visible to patients on StatBook.
        No new appointments can be booked.
      </p>

      <p>
        <strong>How to reactivate?</strong><br/>
        Please contact StatBook support at
        <a href="mailto:support@statbook.in" style="color:#0EA5E9;">
          support@statbook.in
        </a>
        to reactivate your account.
        Simply log in to your StatBook Hospital Admin dashboard
        to restore your account status.
      </p>

      <p>Regards,<br/><strong>Team StatBook</strong></p>
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} StatBook — Your Health, Instantly Booked</p>
      <p>support@statbook.in • statbook.in</p>
    </div>
  </div>
</body>
</html>
        `.trim();

        try {
          await sendEmail({
            to: hospital.email,
            subject:
              "⚠️ Your StatBook Hospital Account Has Been Auto-Inactivated",
            html,
            text:
              `StatBook: Your hospital ${hospital.name} has been auto-inactivated ` +
              `due to 2+ years of inactivity (last active: ${lastActiveFormatted}). ` +
              `Contact support@statbook.in to reactivate. - Team StatBook`,
          });

          logger.info(
            `[StatBook] Inactivation email sent to ${hospital.email}`
          );
        } catch (err) {
          logger.error(
            `[StatBook] Failed to send email to ${hospital.email}: ${err.message}`
          );
        }
      }
    });

    // ── Step 4: Notify Super Admin ────────────────────────────────────────

    await step.run("notify-super-admin", async () => {
      const successCount = results.filter((r) => r.success).length;

      const superAdmin = await prisma.superAdmin.findFirst({
        select: { email: true, name: true },
      });

      if (!superAdmin) return;

      const hospitalList = results
        .filter((r) => r.success)
        .map(
          (r, i) =>
            `${i + 1}. ${inactiveHospitals.find((h) => h.id === r.id)?.name ?? r.id}`
        )
        .join("\n");

      await sendEmail({
        to: superAdmin.email,
        subject: `[StatBook] Auto-Inactivation Report — ${successCount} Hospitals`,
        html: `
<p style="font-family:Arial;font-size:14px;color:#475569;">
  <strong>StatBook Auto-Inactivation Report</strong><br/><br/>
  ${successCount} hospital(s) have been auto-inactivated due to 2+ years of inactivity:<br/><br/>
  <pre style="background:#F8FAFC;padding:12px;border-radius:8px;">${hospitalList}</pre>
  <br/>View in <a href="${process.env.NEXT_PUBLIC_APP_URL}/super-admin/hospitals">
    StatBook Super Admin → Hospitals
  </a><br/><br/>
  - StatBook Automated System
</p>
        `.trim(),
        text: `StatBook: ${successCount} hospitals auto-inactivated:\n${hospitalList}`,
      });

      logger.info(
        `[StatBook] Super admin notified: ${successCount} hospitals inactivated`
      );
    });

    const successCount = results.filter((r) => r.success).length;
    const failCount = results.filter((r) => !r.success).length;

    logger.info(
      `[StatBook] Auto-inactivation complete: ${successCount} inactivated, ${failCount} failed`
    );

    return {
      success: true,
      inactivated: successCount,
      failed: failCount,
      period: new Date().toISOString(),
    };
  }
);