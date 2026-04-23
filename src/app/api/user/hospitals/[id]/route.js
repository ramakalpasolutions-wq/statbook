/**
 * @fileoverview User Hospital Detail API
 * GET /api/user/hospitals/[id]
 * Returns a single hospital with its doctors.
 * PUBLIC — No login required. Guests can view hospital details.
 * StatBook — Your Health, Instantly Booked
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(request, { params }) {
  try {
    // ── Next.js 15: await params ──────────────────────────────────────────
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Hospital ID required" },
        { status: 400 }
      );
    }

    // ── Fetch hospital with doctors ───────────────────────────────────────
    const hospital = await prisma.hospital.findFirst({
      where: { id, status: "active" },
      include: {
        doctors: {
          where:   { status: "active" },
          select: {
            id:              true,
            doctorId:        true,
            name:            true,
            specializations: true,
            experience:      true,
            consultationFee: true,
            photo:           true,
            dutyType:        true,
            dutyStart:       true,
            dutyEnd:         true,
            qualification:   true,
            bloodGroup:      true,
            status:          true,
          },
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: {
            doctors:       { where: { status: "active" } },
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

    // ── Sanitize — remove sensitive fields ────────────────────────────────
    return NextResponse.json({
      success: true,
      hospital: {
        id:            hospital.id,
        hospitalId:    hospital.hospitalId,
        name:          hospital.name,
        address:       hospital.address,
        city:          hospital.city,
        district:      hospital.district,
        state:         hospital.state,
        email:         hospital.email,
        phone:         hospital.phone,
        timings:       hospital.timings,
        type:          hospital.type,
        logo:          hospital.logo,
        website:       hospital.website,
        status:        hospital.status,
        description:   hospital.description,
        facilities:    hospital.facilities,
        onlineConsult: hospital.onlineConsult,
        locationLink:  hospital.locationLink,
        doctors:       hospital.doctors,
        _count:        hospital._count,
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