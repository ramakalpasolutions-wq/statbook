/**
 * @fileoverview Doctor Admin Unavailability — No [id] dynamic segment
 * GET /api/doctor-admin/unavailable
 * POST /api/doctor-admin/unavailable
 * Uses payload.id from JWT — no params needed.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { parseISO } from "date-fns";

function verifyDoctorAdmin(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "doctor_admin") return null;
  return payload;
}

const schema = z.object({
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  reason: z.string().optional(),
});

export async function GET(request) {
  try {
    const payload = verifyDoctorAdmin(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Find doctor by id or email
    let doctor = await prisma.doctor.findUnique({
      where: { id: payload.id },
      select: { id: true },
    });

    if (!doctor) {
      doctor = await prisma.doctor.findUnique({
        where: { email: payload.email },
        select: { id: true },
      });
    }

    if (!doctor) {
      return NextResponse.json(
        { success: false, error: "Doctor not found" },
        { status: 404 }
      );
    }

    const unavailableDates = await prisma.unavailableDate.findMany({
      where: { doctorId: doctor.id },
      orderBy: { startDate: "asc" },
    });

    return NextResponse.json({ success: true, unavailableDates });
  } catch (error) {
    console.error("[StatBook] Doctor unavailable GET error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to load: ${error.message}` },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const payload = verifyDoctorAdmin(request);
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

    // Find doctor by id or email
    let doctor = await prisma.doctor.findUnique({
      where: { id: payload.id },
      select: { id: true },
    });

    if (!doctor) {
      doctor = await prisma.doctor.findUnique({
        where: { email: payload.email },
        select: { id: true },
      });
    }

    if (!doctor) {
      return NextResponse.json(
        { success: false, error: "Doctor not found" },
        { status: 404 }
      );
    }

    const record = await prisma.unavailableDate.create({
      data: {
        doctorId: doctor.id,
        startDate: parseISO(startDate),
        endDate: parseISO(endDate),
        reason: reason ?? null,
      },
    });

    return NextResponse.json({ success: true, record }, { status: 201 });
  } catch (error) {
    console.error("[StatBook] Doctor unavailable POST error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to create: ${error.message}` },
      { status: 500 }
    );
  }
}