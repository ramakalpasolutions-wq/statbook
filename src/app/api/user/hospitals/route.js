/**
 * @fileoverview User Hospitals API
 * GET /api/user/hospitals
 * Returns active hospitals with doctor counts for user browsing.
 * PUBLIC — No login required. Guests can browse hospitals.
 * StatBook — Your Health, Instantly Booked
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const search         = searchParams.get("search")         ?? "";
    const city           = searchParams.get("city")           ?? "";
    const state          = searchParams.get("state")          ?? "";
    const type           = searchParams.get("type")           ?? "";
    const onlineOnly     = searchParams.get("onlineOnly")     === "true";
    const specialization = searchParams.get("specialization") ?? "";
    const limit          = parseInt(searchParams.get("limit") ?? "20");
    const page           = parseInt(searchParams.get("page")  ?? "1");
    const status         = searchParams.get("status")         ?? "active";

    // ── Build filter ──────────────────────────────────────────────────────
    const where = { status };

    if (search) {
      where.OR = [
        { name:  { contains: search, mode: "insensitive" } },
        { city:  { contains: search, mode: "insensitive" } },
        { state: { contains: search, mode: "insensitive" } },
        { type:  { contains: search, mode: "insensitive" } },
      ];
    }

    if (city)       where.city         = { contains: city, mode: "insensitive" };
    if (state)      where.state        = state;
    if (type)       where.type         = type;
    if (onlineOnly) where.onlineConsult = true;

    // Filter by specialization (via doctors relation)
    if (specialization) {
      where.doctors = {
        some: {
          specializations: { has: specialization },
          status:          "active",
        },
      };
    }

    const skip = (page - 1) * limit;

    // ── Fetch hospitals ───────────────────────────────────────────────────
    const [hospitals, total] = await Promise.all([
      prisma.hospital.findMany({
        where,
        orderBy: { lastActiveAt: "desc" },
        take:    limit,
        skip,
        include: {
          _count: {
            select: {
              doctors: { where: { status: "active" } },
            },
          },
          doctors: {
            where:  { status: "active" },
            select: {
              id:              true,
              name:            true,
              specializations: true,
              consultationFee: true,
              experience:      true,
              photo:           true,
              dutyType:        true,
              dutyStart:       true,
              dutyEnd:         true,
            },
            take: 10,
          },
        },
      }),
      prisma.hospital.count({ where }),
    ]);

    // ── Sanitize — remove sensitive fields ────────────────────────────────
    const sanitized = hospitals.map((h) => ({
      id:            h.id,
      hospitalId:    h.hospitalId,
      name:          h.name,
      address:       h.address,
      city:          h.city,
      district:      h.district,
      state:         h.state,
      type:          h.type,
      logo:          h.logo,
      onlineConsult: h.onlineConsult,
      timings:       h.timings,
      locationLink:  h.locationLink,
      description:   h.description,
      facilities:    h.facilities,
      website:       h.website,
      _count:        h._count,
      doctors:       h.doctors,
    }));

    return NextResponse.json({
      success:    true,
      hospitals:  sanitized,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("[StatBook] User hospitals error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load hospitals" },
      { status: 500 }
    );
  }
}