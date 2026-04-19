/**
 * @fileoverview Hospital Admin Doctor by ID — Complete Fixed
 * GET /api/hospital-admin/doctors/[id]
 * PUT /api/hospital-admin/doctors/[id]
 *
 * Fix: await params before destructuring (Next.js 15)
 * Fix: handle undefined params gracefully
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

function verifyHospitalAdmin(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "hospital_admin") return null;
  return payload;
}

const updateDoctorSchema = z.object({
  specializations: z.array(z.string()).min(1).optional(),
  experience: z.number().min(0).optional(),
  phone: z.string().regex(/^[6-9]\d{9}$/).optional(),
  email: z.string().email().optional(),
  address: z.string().min(5).optional(),
  dutyType: z.enum(["full_day", "interval"]).optional(),
  dutyStart: z.string().optional().nullable(),
  dutyEnd: z.string().optional().nullable(),
  bloodGroup: z.string().optional(),
  qualification: z.string().optional(),
  consultationFee: z.number().min(1).optional(),
  photo: z.string().optional().nullable(),
});

export async function GET(request, context) {
  try {
    // ── Next.js 15: await the entire context.params ───────────────────────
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

    const doctor = await prisma.doctor.findFirst({
      where: { id },
      include: {
        unavailableDates: {
          orderBy: { startDate: "asc" },
        },
        _count: { select: { consultations: true } },
      },
    });

    if (!doctor) {
      return NextResponse.json(
        { success: false, error: "Doctor not found" },
        { status: 404 }
      );
    }

    const [completedCount, cancelledCount, rescheduledCount] =
      await Promise.all([
        prisma.consultation.count({
          where: { doctorId: id, status: "completed" },
        }),
        prisma.consultation.count({
          where: { doctorId: id, status: "cancelled" },
        }),
        prisma.consultation.count({
          where: { doctorId: id, status: "rescheduled" },
        }),
      ]);

    const { password: _pw, ...doctorData } = doctor;

    return NextResponse.json({
      success: true,
      doctor: {
        ...doctorData,
        completedCount,
        cancelledCount,
        rescheduledCount,
      },
    });
  } catch (error) {
    console.error(
      "[StatBook] GET /api/hospital-admin/doctors/[id] error:",
      error.message
    );
    return NextResponse.json(
      { success: false, error: `Failed to load doctor: ${error.message}` },
      { status: 500 }
    );
  }
}

export async function PUT(request, context) {
  try {
    // ── Next.js 15: await the entire context.params ───────────────────────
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
    const validation = updateDoctorSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: validation.error.errors[0].message,
        },
        { status: 400 }
      );
    }

    // Verify doctor exists
    const existing = await prisma.doctor.findFirst({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Doctor not found" },
        { status: 404 }
      );
    }

    const updated = await prisma.doctor.update({
      where: { id },
      data: validation.data,
      select: {
        id: true,
        doctorId: true,
        name: true,
        email: true,
        status: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ success: true, doctor: updated });
  } catch (error) {
    console.error(
      "[StatBook] PUT /api/hospital-admin/doctors/[id] error:",
      error.message
    );
    return NextResponse.json(
      { success: false, error: `Failed to update doctor: ${error.message}` },
      { status: 500 }
    );
  }
}