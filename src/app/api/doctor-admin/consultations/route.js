/**
 * @fileoverview Doctor Admin Consultations API
 * GET /api/doctor-admin/consultations
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { startOfDay, endOfDay, parseISO } from "date-fns";

function verifyDoctorAdmin(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "doctor_admin") return null;
  return payload;
}

export async function GET(request) {
  try {
    const payload = verifyDoctorAdmin(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") ?? "";
    const today = searchParams.get("today") === "true";
    const dateFrom = searchParams.get("dateFrom") ?? "";
    const dateTo = searchParams.get("dateTo") ?? "";
    const status = searchParams.get("status") ?? "";

    const where = { doctorId: payload.id };

    if (type) where.type = type;
    if (status) where.status = status;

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
        user: { select: { userId: true, phone: true, email: true } },
        hospital: { select: { name: true } },
      },
    });

    return NextResponse.json({
      success: true,
      consultations,
      total: consultations.length,
    });
  } catch (error) {
    console.error("[StatBook] Doctor consultations error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load consultations" },
      { status: 500 }
    );
  }
}