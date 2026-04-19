/**
 * @fileoverview Super Admin Doctor Detail — Fixed for Next.js 15
 * GET /api/super-admin/doctors/[id]
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

export async function GET(request, { params }) {
  try {
    // ── Next.js 15: await params ──────────────────────────────────────────
    const { id } = await params;

    const token = extractToken(request);
    const payload = verifyToken(token);

    if (!payload || payload.role !== "super_admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Doctor ID required" },
        { status: 400 }
      );
    }

    const doctor = await prisma.doctor.findUnique({
      where: { id },
      include: {
        hospital: {
          select: { id: true, hospitalId: true, name: true, city: true, state: true },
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

    const [onlineCount, offlineCount] = await Promise.all([
      prisma.consultation.count({
        where: { doctorId: id, type: "online" },
      }),
      prisma.consultation.count({
        where: { doctorId: id, type: "offline" },
      }),
    ]);

    return NextResponse.json({
      success: true,
      doctor: {
        ...doctor,
        password: undefined,
        onlineCount,
        offlineCount,
      },
    });
  } catch (error) {
    console.error("[StatBook] GET /api/super-admin/doctors/[id] error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to load doctor: ${error.message}` },
      { status: 500 }
    );
  }
}