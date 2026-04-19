/**
 * @fileoverview Doctor Unavailability API — Complete Fixed
 * GET  /api/hospital-admin/doctors/[id]/unavailable
 * POST /api/hospital-admin/doctors/[id]/unavailable
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { parseISO } from "date-fns";

function verifyHospitalAdmin(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "hospital_admin") return null;
  return payload;
}

const schema = z.object({
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  reason: z.string().optional(),
});

export async function GET(request, context) {
  try {
    // ── Next.js 15: await context.params ─────────────────────────────────
    const params = await context?.params;
    const id = params?.id;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Doctor ID is required" },
        { status: 400 }
      );
    }

    const payload = verifyHospitalAdmin(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const unavailableDates = await prisma.unavailableDate.findMany({
      where: { doctorId: id },
      orderBy: { startDate: "asc" },
    });

    return NextResponse.json({ success: true, unavailableDates });
  } catch (error) {
    console.error("[StatBook] GET unavailable dates error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to load: ${error.message}` },
      { status: 500 }
    );
  }
}

export async function POST(request, context) {
  try {
    // ── Next.js 15: await context.params ─────────────────────────────────
    const params = await context?.params;
    const id = params?.id;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Doctor ID is required" },
        { status: 400 }
      );
    }

    const payload = verifyHospitalAdmin(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = schema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const { startDate, endDate, reason } = validation.data;

    // Verify doctor exists
    const doctor = await prisma.doctor.findFirst({
      where: { id },
      select: { id: true, name: true },
    });

    if (!doctor) {
      return NextResponse.json(
        { success: false, error: "Doctor not found" },
        { status: 404 }
      );
    }

    const unavailable = await prisma.unavailableDate.create({
      data: {
        doctorId: id,
        startDate: parseISO(startDate),
        endDate: parseISO(endDate),
        reason: reason ?? null,
      },
    });

    // Trigger notification for affected users (fire and forget)
    try {
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
      fetch(`${appUrl}/api/notifications/doctor-unavailable`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId: id,
          startDate,
          endDate,
          reason: reason ?? null,
        }),
      }).catch(() => {});
    } catch {
      // Non-critical — don't fail the main request
    }

    return NextResponse.json(
      { success: true, unavailable },
      { status: 201 }
    );
  } catch (error) {
    console.error("[StatBook] POST unavailable date error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to create: ${error.message}` },
      { status: 500 }
    );
  }
}