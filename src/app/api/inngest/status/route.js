/**
 * @fileoverview Inngest Jobs Status API
 * GET /api/inngest/status
 * Returns the status of all registered Inngest jobs.
 * Super Admin only.
 *
 * @module api/inngest/status
 */

import { NextResponse } from "next/server";
import { verifyToken, extractToken } from "@/lib/auth";

export async function GET(request) {
  try {
    const token = extractToken(request);
    const payload = verifyToken(token);
    if (!payload || payload.role !== "super_admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const jobs = [
      {
        id: "hospital-auto-inactivation",
        name: "Hospital Auto-Inactivation",
        schedule: "Daily at midnight IST",
        cron: "30 18 * * *",
        description:
          "Finds hospitals inactive for 2+ years and sets them to inactive. Notifies hospital admin.",
        lastRun: null,
        status: "active",
      },
      {
        id: "weekly-settlement-trigger",
        name: "Weekly Settlement",
        schedule: "Every Sunday at 6:00 AM IST",
        cron: "30 0 * * 0",
        description:
          "Generates revenue records and settles all hospitals/labs for the previous Sun-Sat period.",
        lastRun: null,
        status: "active",
      },
      {
        id: "slot-cleanup",
        name: "Slot Cleanup",
        schedule: "Every hour",
        cron: "0 * * * *",
        description:
          "Cancels bookings with pending payments older than 30 minutes and releases slots.",
        lastRun: null,
        status: "active",
      },
      {
        id: "doctor-unavailability-notifier",
        name: "Doctor Unavailability Notifier",
        schedule: "Event-triggered",
        trigger: "doctor/unavailability.marked",
        description:
          "Notifies all affected patients when a doctor marks unavailability.",
        lastRun: null,
        status: "active",
      },
      {
        id: "manual-settlement-trigger",
        name: "Manual Settlement",
        schedule: "Event-triggered",
        trigger: "settlement/manual.trigger",
        description: "Manually triggered settlement run by Super Admin.",
        lastRun: null,
        status: "active",
      },
      {
        id: "manual-slot-cleanup",
        name: "Manual Slot Cleanup",
        schedule: "Event-triggered",
        trigger: "slots/manual.cleanup",
        description: "Manually triggered slot cleanup by Super Admin.",
        lastRun: null,
        status: "active",
      },
    ];

    return NextResponse.json({
      success: true,
      jobs,
      environment:
        process.env.NODE_ENV === "production" ? "production" : "development",
      inngestAppId: "statbook",
      dashboardUrl: "https://app.inngest.com",
    });
  } catch (error) {
    console.error("[StatBook] Inngest status error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to get job status" },
      { status: 500 }
    );
  }
}