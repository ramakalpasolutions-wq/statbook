/**
 * @fileoverview Bulk Hospital Upload API
 * POST /api/super-admin/hospitals/bulk
 * Accepts array of hospital objects, validates each, creates in DB.
 *
 * @module api/super-admin/hospitals/bulk
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken, hashPassword } from "@/lib/auth";
import { generateHospitalId } from "@/lib/generateId";

function verifySuperAdmin(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "super_admin") return null;
  return payload;
}

const bulkHospitalSchema = z.object({
  name: z.string().min(2),
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
  phone: z.string().regex(/^[6-9]\d{9}$/),
  city: z.string().min(1),
  district: z.string().min(1),
  state: z.string().min(1),
  type: z.string().min(1),
  password: z.string().min(6),
  address: z.string().optional().default(""),
  locationLink: z.string().optional().default(""),
  openingTime: z.string().optional().default("09:00"),
  closingTime: z.string().optional().default("18:00"),
  website: z.string().optional().nullable(),
  onlineConsult: z
    .union([z.boolean(), z.string()])
    .transform((v) => {
      if (typeof v === "boolean") return v;
      return v.toLowerCase() === "true" || v === "1" || v === "yes";
    })
    .default(false),
  description: z.string().optional().nullable(),
});

export async function POST(request) {
  try {
    const payload = verifySuperAdmin(request);
    if (!payload) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { hospitals } = body;

    if (!Array.isArray(hospitals) || hospitals.length === 0) {
      return NextResponse.json(
        { success: false, error: "No hospital data provided" },
        { status: 400 }
      );
    }

    if (hospitals.length > 500) {
      return NextResponse.json(
        { success: false, error: "Maximum 500 hospitals per bulk upload" },
        { status: 400 }
      );
    }

    let created = 0;
    let skipped = 0;
    const errors = [];

    for (let i = 0; i < hospitals.length; i++) {
      const row = hospitals[i];

      const validation = bulkHospitalSchema.safeParse(row);
      if (!validation.success) {
        errors.push({ row: i + 1, error: validation.error.errors[0].message });
        continue;
      }

      const data = validation.data;

      // Check duplicate
      const existing = await prisma.hospital.findUnique({
        where: { email: data.email },
      });

      if (existing) {
        skipped++;
        continue;
      }

      const hashedPassword = await hashPassword(data.password);
      const hospitalId = generateHospitalId();

      await prisma.hospital.create({
        data: {
          hospitalId,
          name: data.name,
          locationLink: data.locationLink || "",
          address: data.address || "",
          city: data.city,
          district: data.district,
          state: data.state,
          email: data.email,
          phone: data.phone,
          timings: {
            opening: data.openingTime,
            closing: data.closingTime,
          },
          type: data.type,
          password: hashedPassword,
          website: data.website ?? null,
          onlineConsult: data.onlineConsult,
          description: data.description ?? null,
          status: "active",
          facilities: [],
        },
      });

      created++;
    }

    return NextResponse.json({
      success: true,
      created,
      skipped,
      errors,
      total: hospitals.length,
    });

  } catch (error) {
    console.error("[StatBook] Bulk hospital upload error:", error);
    return NextResponse.json(
      { success: false, error: "Bulk upload failed. Please try again." },
      { status: 500 }
    );
  }
}