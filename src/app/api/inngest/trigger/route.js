/**
 * @fileoverview Inngest Manual Event Trigger API
 * POST /api/inngest/trigger
 * Allows Super Admin to manually trigger Inngest events.
 * Used for testing or on-demand settlement/cleanup.
 *
 * @module api/inngest/trigger
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { inngest } from "@/lib/inngest/client";
import { verifyToken, extractToken } from "@/lib/auth";

const triggerSchema = z.object({
  event: z.enum([
    "settlement/manual.trigger",
    "slots/manual.cleanup",
    "hospital/inactivation.check",
  ]),
  data: z.record(z.unknown()).optional().default({}),
});

export async function POST(request) {
  try {
    const token = extractToken(request);
    const payload = verifyToken(token);
    if (!payload || payload.role !== "super_admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Super Admin only." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = triggerSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const { event, data } = validation.data;

    // Send event to Inngest
    const result = await inngest.send({
      name: event,
      data: {
        ...data,
        triggeredBy: "super_admin",
        adminId: payload.id,
        triggeredAt: new Date().toISOString(),
      },
    });

    console.log(
      `[StatBook] Inngest event sent: ${event} by super_admin (${payload.id})`
    );

    return NextResponse.json({
      success: true,
      event,
      eventId: result.ids?.[0] ?? null,
      message: `Event '${event}' has been queued successfully.`,
    });
  } catch (error) {
    console.error("[StatBook] Inngest trigger error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to trigger event" },
      { status: 500 }
    );
  }
}