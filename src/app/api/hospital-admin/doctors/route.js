/**
 * @fileoverview Hospital Admin Doctors API — Complete Fixed
 * GET  /api/hospital-admin/doctors
 * POST /api/hospital-admin/doctors
 *
 * Fix: find hospital by both id AND email (payload.id might be user id not hospital id)
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken, hashPassword } from "@/lib/auth";
import { generateDoctorId } from "@/lib/generateId";

function verifyHospitalAdmin(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "hospital_admin") return null;
  return payload;
}

/**
 * Resolves the actual hospital MongoDB ID from the JWT payload.
 * The payload.id might be the MongoDB _id OR we need to look up by email.
 *
 * @param {Object} payload - JWT payload
 * @returns {Promise<string|null>} Hospital MongoDB _id or null
 */
async function resolveHospitalId(payload) {
  // Try direct ID lookup first
  try {
    const hospital = await prisma.hospital.findUnique({
      where: { id: payload.id },
      select: { id: true },
    });
    if (hospital) return hospital.id;
  } catch {
    // ID might not be valid ObjectId format — try email
  }

  // Fallback: find by email
  try {
    const hospital = await prisma.hospital.findUnique({
      where: { email: payload.email },
      select: { id: true },
    });
    if (hospital) return hospital.id;
  } catch {
    // Not found
  }

  return null;
}

const createDoctorSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  specializations: z.array(z.string()).min(1, "Select at least one specialization"),
  experience: z.number().min(0, "Experience cannot be negative"),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter valid 10-digit number"),
  email: z.string().email("Enter valid email").transform((v) => v.toLowerCase().trim()),
  address: z.string().min(5, "Address is required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  dutyType: z.enum(["full_day", "interval"]),
  dutyStart: z.string().optional().nullable(),
  dutyEnd: z.string().optional().nullable(),
  bloodGroup: z.string().min(1, "Blood group is required"),
  qualification: z.string().min(2, "Qualification is required"),
  consultationFee: z.number().min(1, "Fee must be at least ₹1"),
  photo: z.string().optional().nullable(),
});

export async function GET(request) {
  try {
    const payload = verifyHospitalAdmin(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Resolve actual hospital ID
    const hospitalId = await resolveHospitalId(payload);

    if (!hospitalId) {
      console.error(
        "[StatBook] Could not resolve hospital for payload:",
        { id: payload.id, email: payload.email }
      );
      return NextResponse.json(
        { success: false, error: "Hospital not found for this account" },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(request.url);
    const specialization = searchParams.get("specialization") ?? "";
    const doctorId = searchParams.get("doctorId") ?? "";

    const where = { hospitalId };

    if (specialization) {
      where.specializations = { has: specialization };
    }
    if (doctorId) {
      where.id = doctorId;
    }

    const doctors = await prisma.doctor.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        doctorId: true,
        name: true,
        specializations: true,
        experience: true,
        phone: true,
        email: true,
        address: true,
        dutyType: true,
        dutyStart: true,
        dutyEnd: true,
        bloodGroup: true,
        qualification: true,
        consultationFee: true,
        photo: true,
        status: true,
        hospitalId: true,
        createdAt: true,
        _count: { select: { consultations: true } },
      },
    });

    return NextResponse.json({
      success: true,
      doctors,
      hospitalId,
    });
  } catch (error) {
    console.error(
      "[StatBook] GET /api/hospital-admin/doctors error:",
      error.message
    );
    return NextResponse.json(
      { success: false, error: `Failed to load doctors: ${error.message}` },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const payload = verifyHospitalAdmin(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Resolve actual hospital ID
    const hospitalId = await resolveHospitalId(payload);

    if (!hospitalId) {
      return NextResponse.json(
        { success: false, error: "Hospital not found for this account" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const validation = createDoctorSchema.safeParse(body);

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
    const existing = await prisma.doctor.findUnique({
      where: { email: data.email },
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          error: "A doctor with this email already exists on StatBook.",
        },
        { status: 409 }
      );
    }

    const hashedPassword = await hashPassword(data.password);
    const doctorId = generateDoctorId();

    const doctor = await prisma.doctor.create({
      data: {
        doctorId,
        name: data.name,
        specializations: data.specializations,
        experience: data.experience,
        phone: data.phone,
        email: data.email,
        address: data.address,
        password: hashedPassword,
        dutyType: data.dutyType,
        dutyStart: data.dutyStart ?? null,
        dutyEnd: data.dutyEnd ?? null,
        bloodGroup: data.bloodGroup,
        qualification: data.qualification,
        consultationFee: data.consultationFee,
        photo: data.photo ?? null,
        status: "active",
        hospitalId,
      },
      select: {
        id: true,
        doctorId: true,
        name: true,
        email: true,
        status: true,
        hospitalId: true,
      },
    });

    return NextResponse.json(
      { success: true, doctor },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "[StatBook] POST /api/hospital-admin/doctors error:",
      error.message
    );
    return NextResponse.json(
      { success: false, error: `Failed to create doctor: ${error.message}` },
      { status: 500 }
    );
  }
}