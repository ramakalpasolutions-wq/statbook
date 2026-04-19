/**
 * @fileoverview User Hospital Detail — Fixed for Next.js 15
 * GET /api/user/hospitals/[id]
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

    if (!payload || payload.role !== "user") {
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

    const hospital = await prisma.hospital.findFirst({
      where: { id, status: "active" },
      include: {
        doctors: {
          where: { status: "active" },
          select: {
            id: true,
            doctorId: true,
            name: true,
            specializations: true,
            experience: true,
            consultationFee: true,
            photo: true,
            dutyType: true,
            dutyStart: true,
            dutyEnd: true,
            qualification: true,
            bloodGroup: true,
            status: true,
          },
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: {
            doctors: { where: { status: "active" } },
            consultations: true,
          },
        },
      },
    });

    if (!hospital) {
      return NextResponse.json(
        { success: false, error: "Hospital not found or inactive" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      hospital: {
        id: hospital.id,
        hospitalId: hospital.hospitalId,
        name: hospital.name,
        address: hospital.address,
        city: hospital.city,
        district: hospital.district,
        state: hospital.state,
        email: hospital.email,
        phone: hospital.phone,
        timings: hospital.timings,
        type: hospital.type,
        logo: hospital.logo,
        website: hospital.website,
        status: hospital.status,
        description: hospital.description,
        facilities: hospital.facilities,
        onlineConsult: hospital.onlineConsult,
        locationLink: hospital.locationLink,
        doctors: hospital.doctors,
        _count: hospital._count,
      },
    });
  } catch (error) {
    console.error("[StatBook] User hospital detail error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to load hospital: ${error.message}` },
      { status: 500 }
    );
  }
}