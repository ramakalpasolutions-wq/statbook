/**
 * @fileoverview Super Admin Hospital by ID — Fixed for Next.js 15
 * GET /api/super-admin/hospitals/[id]
 * PUT /api/super-admin/hospitals/[id]
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

function verifySuperAdmin(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "super_admin") return null;
  return payload;
}

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  locationLink: z.string().url().optional(),
  address: z.string().min(5).optional(),
  city: z.string().min(2).optional(),
  district: z.string().min(2).optional(),
  state: z.string().min(2).optional(),
  email: z.string().email().optional(),
  phone: z.string().regex(/^[6-9]\d{9}$/).optional(),
  timings: z.object({ opening: z.string(), closing: z.string() }).optional(),
  type: z.string().optional(),
  website: z.string().url().optional().nullable(),
  onlineConsult: z.boolean().optional(),
  description: z.string().optional().nullable(),
  facilities: z.array(z.string()).optional(),
  logo: z.string().optional().nullable(),
});

export async function GET(request, { params }) {
  try {
    // ── Next.js 15: await params ──────────────────────────────────────────
    const { id } = await params;

    const payload = verifySuperAdmin(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Hospital ID required" },
        { status: 400 }
      );
    }

    const hospital = await prisma.hospital.findUnique({
      where: { id },
      include: {
        doctors: {
          select: {
            id: true,
            doctorId: true,
            name: true,
            specializations: true,
            experience: true,
            status: true,
            photo: true,
            consultationFee: true,
          },
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: { consultations: true, doctors: true },
        },
      },
    });

    if (!hospital) {
      return NextResponse.json(
        { success: false, error: "Hospital not found" },
        { status: 404 }
      );
    }

    const [accepted, declined, rescheduled] = await Promise.all([
      prisma.consultation.count({
        where: { hospitalId: id, status: "completed" },
      }),
      prisma.consultation.count({
        where: { hospitalId: id, status: "cancelled" },
      }),
      prisma.consultation.count({
        where: { hospitalId: id, status: "rescheduled" },
      }),
    ]);

    return NextResponse.json({
      success: true,
      hospital: {
        ...hospital,
        password: undefined,
        acceptedConsultations: accepted,
        declinedConsultations: declined,
        rescheduledConsultations: rescheduled,
      },
    });
  } catch (error) {
    console.error("[StatBook] GET /api/super-admin/hospitals/[id] error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to load hospital: ${error.message}` },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    // ── Next.js 15: await params ──────────────────────────────────────────
    const { id } = await params;

    const payload = verifySuperAdmin(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = updateSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const updated = await prisma.hospital.update({
      where: { id },
      data: validation.data,
      select: {
        id: true,
        hospitalId: true,
        name: true,
        email: true,
        status: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ success: true, hospital: updated });
  } catch (error) {
    console.error("[StatBook] PUT /api/super-admin/hospitals/[id] error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to update hospital: ${error.message}` },
      { status: 500 }
    );
  }
}