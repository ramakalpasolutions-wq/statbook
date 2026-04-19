/**
 * @fileoverview Inngest API Route Handler — Complete
 * Serves all Inngest functions via the serve() handler.
 * StatBook — Your Health, Instantly Booked
 *
 * @module api/inngest
 */

import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest/client";
import { hospitalAutoInactivation } from "@/lib/inngest/jobs/hospitalAutoInactivation";
import {
  weeklySettlementTrigger,
  manualSettlementTrigger,
} from "@/lib/inngest/jobs/weeklySettlement";
import {
  slotCleanupJob,
  manualSlotCleanup,
} from "@/lib/inngest/jobs/slotCleanup";
import { doctorUnavailabilityNotifier } from "@/lib/inngest/jobs/doctorUnavailabilityNotifier";

/**
 * Inngest serve handler — registers ALL background jobs.
 */
export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    // Scheduled jobs
    hospitalAutoInactivation,
    weeklySettlementTrigger,
    slotCleanupJob,

    // Event-triggered jobs
    manualSettlementTrigger,
    manualSlotCleanup,
    doctorUnavailabilityNotifier,
  ],
});