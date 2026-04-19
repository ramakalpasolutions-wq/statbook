/**
 * @fileoverview Super Admin Hospitals API
 * GET  /api/super-admin/hospitals  — list with filters + consultation stats
 * POST /api/super-admin/hospitals  — create new hospital
 *
 * @module api/super-admin/hospitals
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken, hashPassword } from "@/lib/auth";
import { generateHospitalId } from "@/lib/generateId";
import { startOfDay, endOfDay } from "date-fns";

// ── Auth helper ───────────────────────────────────────────────────────────────

function verifySuperAdmin(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "super_admin") return null;
  return payload;
}

// ── POST schema ───────────────────────────────────────────────────────────────

const createHospitalSchema = z.object({
  name: z.string().min(2),
  locationLink: z.string().url(),
  address: z.string().min(5),
  city: z.string().min(2),
  district: z.string().min(2),
  state: z.string().min(2),
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
  phone: z.string().regex(/^[6-9]\d{9}$/),
  timings: z.object({
    opening: z.string(),
    closing: z.string(),
  }),
  type: z.string().min(1),
  password: z.string().min(8),
  website: z.string().url().optional().nullable(),
  onlineConsult: z.boolean().default(false),
  description: z.string().optional().nullable(),
  logo: z.string().url().optional().nullable(),
  facilities: z.array(z.string()).optional().default([]),
});

/**
 * GET /api/super-admin/hospitals
 */
export async function GET(request) {
  try {
    const payload = verifySuperAdmin(request);
    if (!payload) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const state = searchParams.get("state") ?? "";
    const type = searchParams.get("type") ?? "";
    const status = searchParams.get("status") ?? "";

    const where = {};
    if (state) where.state = state;
    if (type) where.type = type;
    if (status) where.status = status;

    const todayStart = startOfDay(new Date());
    const todayEnd = endOfDay(new Date());

    const hospitals = await prisma.hospital.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { doctors: true, consultations: true },
        },
      },
    });

    // Get today's consultation counts per hospital
    const todayCounts = await prisma.consultation.groupBy({
      by: ["hospitalId"],
      where: { date: { gte: todayStart, lte: todayEnd } },
      _count: true,
    });

    const todayMap = Object.fromEntries(
      todayCounts.map((t) => [t.hospitalId, t._count])
    );

    // Get accepted/declined/rescheduled per hospital
    const [accepted, declined, rescheduled] = await Promise.all([
      prisma.consultation.groupBy({
        by: ["hospitalId"],
        where: { status: "completed" },
        _count: true,
      }),
      prisma.consultation.groupBy({
        by: ["hospitalId"],
        where: { status: "cancelled" },
        _count: true,
      }),
      prisma.consultation.groupBy({
        by: ["hospitalId"],
        where: { status: "rescheduled" },
        _count: true,
      }),
    ]);

    const acceptedMap = Object.fromEntries(accepted.map((r) => [r.hospitalId, r._count]));
    const declinedMap = Object.fromEntries(declined.map((r) => [r.hospitalId, r._count]));
    const rescheduledMap = Object.fromEntries(rescheduled.map((r) => [r.hospitalId, r._count]));

    const enriched = hospitals.map((h) => ({
      ...h,
      password: undefined, // never expose
      todayConsultations: todayMap[h.id] ?? 0,
      acceptedConsultations: acceptedMap[h.id] ?? 0,
      declinedConsultations: declinedMap[h.id] ?? 0,
      rescheduledConsultations: rescheduledMap[h.id] ?? 0,
    }));

    return NextResponse.json({ success: true, hospitals: enriched });

  } catch (error) {
    console.error("[StatBook] GET /api/super-admin/hospitals error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load hospitals" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/super-admin/hospitals
 */
export async function POST(request) {
  try {
    const payload = verifySuperAdmin(request);
    if (!payload) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = createHospitalSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: validation.error.errors[0].message,
          fields: validation.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = validation.data;

    // Check email uniqueness
    const existing = await prisma.hospital.findUnique({
      where: { email: data.email },
    });
    if (existing) {
      return NextResponse.json(
        { success: false, error: "A hospital with this email already exists on StatBook." },
        { status: 409 }
      );
    }

    const hashedPassword = await hashPassword(data.password);
    const hospitalId = generateHospitalId();

    const hospital = await prisma.hospital.create({
      data: {
        hospitalId,
        name: data.name,
        locationLink: data.locationLink,
        address: data.address,
        city: data.city,
        district: data.district,
        state: data.state,
        email: data.email,
        phone: data.phone,
        timings: data.timings,
        type: data.type,
        password: hashedPassword,
        website: data.website ?? null,
        onlineConsult: data.onlineConsult,
        description: data.description ?? null,
        logo: data.logo ?? null,
        facilities: data.facilities ?? [],
        status: "active",
      },
      select: {
        id: true,
        hospitalId: true,
        name: true,
        email: true,
        status: true,
      },
    });

    return NextResponse.json(
      { success: true, hospital },
      { status: 201 }
    );

  } catch (error) {
    console.error("[StatBook] POST /api/super-admin/hospitals error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create hospital" },
      { status: 500 }
    );
  }
}