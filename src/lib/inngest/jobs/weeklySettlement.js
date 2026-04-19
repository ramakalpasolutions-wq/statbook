/**
 * @fileoverview Weekly Settlement Inngest Job
 *
 * Business Rules:
 * - Runs every Sunday at 6:00 AM IST
 * - Calculates Sun-Sat revenue for all hospitals and labs
 * - Creates Revenue/LabRevenue records with status "unsettled"
 * - Generates invoice PDFs
 * - Notifies Super Admin with settlement summary
 * - Marks all as "settled"
 *
 * @module lib/inngest/jobs/weeklySettlement
 */

import { inngest } from "../client";
import prisma from "@/lib/prisma";
import { getPreviousSettlementPeriod } from "@/lib/settlement";

/**
 * Weekly Settlement Trigger Job.
 * Runs every Sunday at 6:00 AM IST (00:30 UTC).
 */
export const weeklySettlementTrigger = inngest.createFunction(
  {
    id: "weekly-settlement-trigger",
    name: "Weekly Settlement Trigger",
    retries: 2,
    // Timeout: 15 minutes for large settlements
    timeouts: {
      finish: "15m",
    },
  },
  {
    // Every Sunday at 6:00 AM IST = 00:30 UTC
    cron: "30 0 * * 0",
  },
  async ({ step, logger }) => {
    const period = getPreviousSettlementPeriod();

    logger.info(
      `[StatBook] Starting weekly settlement for period: ${period.periodLabel}`
    );

    // ── Step 1: Generate Revenue Records ──────────────────────────────────

    const generationResult = await step.run(
      "generate-revenue-records",
      async () => {
        const appUrl =
          process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

        const res = await fetch(
          `${appUrl}/api/super-admin/revenue/generate`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-system-key": process.env.JWT_SECRET,
            },
          }
        );

        const data = await res.json();
        logger.info(
          `[StatBook] Revenue records generated: ` +
            `${data.created?.hospitals ?? 0} hospitals, ` +
            `${data.created?.labs ?? 0} labs`
        );
        return data;
      }
    );

    // ── Step 2: Wait 30 seconds for DB consistency ─────────────────────────

    await step.sleep("wait-for-consistency", "30s");

    // ── Step 3: Run Settlement ─────────────────────────────────────────────

    const settlementResult = await step.run(
      "run-settlement",
      async () => {
        const appUrl =
          process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

        const res = await fetch(
          `${appUrl}/api/super-admin/revenue/settle-all`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-inngest-signature": "internal",
            },
          }
        );

        const data = await res.json();
        logger.info(
          `[StatBook] Settlement complete: ` +
            `${data.settled?.hospitals ?? 0} hospitals, ` +
            `${data.settled?.labs ?? 0} labs, ` +
            `Total: ₹${data.settled?.totalAmount?.toFixed(2) ?? "0"}`
        );
        return data;
      }
    );

    // ── Step 4: Log result ─────────────────────────────────────────────────

    await step.run("log-settlement-result", async () => {
      await prisma.$executeRaw`
        SELECT 1
      `; // Keep connection alive

      logger.info(
        `[StatBook] Weekly settlement job complete for ${period.periodLabel}. ` +
          `Hospitals: ${settlementResult.settled?.hospitals ?? 0}, ` +
          `Labs: ${settlementResult.settled?.labs ?? 0}`
      );
    });

    return {
      success: true,
      period: period.periodLabel,
      generated: generationResult,
      settled: settlementResult,
      completedAt: new Date().toISOString(),
    };
  }
);

/**
 * Manual settlement trigger event.
 * Can be fired from the Super Admin dashboard for immediate settlement.
 *
 * @example
 * // From your code:
 * await inngest.send({
 *   name: "settlement/manual.trigger",
 *   data: { triggeredBy: "super_admin", adminId: "xxx" }
 * });
 */
export const manualSettlementTrigger = inngest.createFunction(
  {
    id: "manual-settlement-trigger",
    name: "Manual Settlement Trigger",
    retries: 1,
  },
  {
    event: "settlement/manual.trigger",
  },
  async ({ event, step, logger }) => {
    logger.info(
      `[StatBook] Manual settlement triggered by: ${event.data.triggeredBy}`
    );

    const period = getPreviousSettlementPeriod();

    // Generate + settle
    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

    const generateRes = await step.run("generate", async () => {
      const res = await fetch(
        `${appUrl}/api/super-admin/revenue/generate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-system-key": process.env.JWT_SECRET,
          },
        }
      );
      return res.json();
    });

    await step.sleep("brief-wait", "5s");

    const settleRes = await step.run("settle", async () => {
      const res = await fetch(
        `${appUrl}/api/super-admin/revenue/settle-all`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-inngest-signature": "internal",
          },
        }
      );
      return res.json();
    });

    return {
      success: true,
      period: period.periodLabel,
      generate: generateRes,
      settle: settleRes,
    };
  }
);