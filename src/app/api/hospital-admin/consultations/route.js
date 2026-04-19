/**
 * @fileoverview Hospital Admin Consultations API — Complete Fixed
 * GET /api/hospital-admin/consultations
 *
 * Fix: resolve hospital ID from payload correctly
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { startOfDay, endOfDay, parseISO } from "date-fns";

function verifyHospitalAdmin(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "hospital_admin") return null;
  return payload;
}

/**
 * Resolves the actual hospital MongoDB ID from the JWT payload.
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
    // continue to email fallback
  }

  // Fallback: find by email
  try {
    const hospital = await prisma.hospital.findUnique({
      where: { email: payload.email },
      select: { id: true },
    });
    if (hospital) return hospital.id;
  } catch {
    // not found
  }

  return null;
}

export async function GET(request) {
  try {
    const payload = verifyHospitalAdmin(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const hospitalId = await resolveHospitalId(payload);

    if (!hospitalId) {
      return NextResponse.json(
        { success: false, error: "Hospital not found for this account" },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") ?? "";
    const dateFrom = searchParams.get("dateFrom") ?? "";
    const dateTo = searchParams.get("dateTo") ?? "";
    const today = searchParams.get("today") === "true";
    const type = searchParams.get("type") ?? "";
    const doctorId = searchParams.get("doctorId") ?? "";

    const where = { hospitalId };

    if (status) where.status = status;
    if (type) where.type = type;
    if (doctorId) where.doctorId = doctorId;

    if (today) {
      const now = new Date();
      where.date = {
        gte: startOfDay(now),
        lte: endOfDay(now),
      };
    } else if (dateFrom || dateTo) {
      where.date = {};
      if (dateFrom) where.date.gte = startOfDay(parseISO(dateFrom));
      if (dateTo) where.date.lte = endOfDay(parseISO(dateTo));
    }

    const consultations = await prisma.consultation.findMany({
      where,
      orderBy: { date: "desc" },
      include: {
        doctor: {
          select: { id: true, name: true, specializations: true },
        },
        user: {
          select: { id: true, userId: true, phone: true, email: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      consultations,
      total: consultations.length,
    });
  } catch (error) {
    console.error(
      "[StatBook] Hospital consultations GET error:",
      error.message
    );
    return NextResponse.json(
      { success: false, error: `Failed to load consultations: ${error.message}` },
      { status: 500 }
    );
  }
}