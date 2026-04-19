/**
 * @fileoverview Doctor Admin Dashboard API — Complete Fixed
 * GET /api/doctor-admin/dashboard
 * StatBook — Your Health, Instantly Booked
 *
 * @module api/doctor-admin/dashboard
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { startOfDay, endOfDay, startOfMonth } from "date-fns";

async function safeQuery(fn, defaultVal, label = "query") {
  try {
    const result = await fn();
    return result ?? defaultVal;
  } catch (err) {
    console.error(
      `[StatBook DoctorDashboard] ${label} failed:`,
      err.message
    );
    return defaultVal;
  }
}

export async function GET(request) {
  const token = extractToken(request);

  if (!token) {
    return NextResponse.json(
      { success: false, error: "Authentication required" },
      { status: 401 }
    );
  }

  const payload = verifyToken(token);

  if (!payload || payload.role !== "doctor_admin") {
    return NextResponse.json(
      {
        success: false,
        error: `Unauthorized. Expected doctor_admin, got: ${payload?.role ?? "none"}`,
      },
      { status: 401 }
    );
  }

  const doctorId = payload.id;

  console.log(
    `[StatBook DoctorDashboard] Request from doctor: ${payload.email}`
  );

  try {
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const monthStart = startOfMonth(now);

    const [
      totalConsultations,
      thisMonthConsultations,
      todayConsultations,
      onlineConsultations,
      offlineConsultations,
      completedConsultations,
      cancelledConsultations,
      rescheduledConsultations,
      todayOnlineRaw,
    ] = await Promise.all([
      safeQuery(
        () => prisma.consultation.count({ where: { doctorId } }),
        0,
        "totalConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: { doctorId, createdAt: { gte: monthStart } },
          }),
        0,
        "thisMonthConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: {
              doctorId,
              date: { gte: todayStart, lte: todayEnd },
            },
          }),
        0,
        "todayConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: { doctorId, type: "online" },
          }),
        0,
        "onlineConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: { doctorId, type: "offline" },
          }),
        0,
        "offlineConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: { doctorId, status: "completed" },
          }),
        0,
        "completedConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: { doctorId, status: "cancelled" },
          }),
        0,
        "cancelledConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: { doctorId, status: "rescheduled" },
          }),
        0,
        "rescheduledConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.findMany({
            where: {
              doctorId,
              type: "online",
              date: { gte: todayStart, lte: todayEnd },
              status: { in: ["pending", "confirmed"] },
            },
            orderBy: { date: "asc" },
            take: 10,
            include: {
              user: { select: { phone: true, userId: true } },
            },
          }),
        [],
        "todayOnline"
      ),
    ]);

    const todayOnline = Array.isArray(todayOnlineRaw)
      ? todayOnlineRaw.map((c) => ({
          id: c.id,
          consultationId: c.consultationId,
          patientName: c.patientName ?? "—",
          date: c.date,
          timeSlot: c.timeSlot,
          status: c.status,
          meetLink: c.meetLink,
          userPhone: c.user?.phone ?? "—",
        }))
      : [];

    return NextResponse.json({
      success: true,
      stats: {
        totalConsultations,
        thisMonthConsultations,
        todayConsultations,
        onlineConsultations,
        offlineConsultations,
        completedConsultations,
        cancelledConsultations,
        rescheduledConsultations,
      },
      todayOnline,
    });
  } catch (err) {
    console.error(
      "[StatBook DoctorDashboard] Outer error:",
      err.message
    );
    return NextResponse.json(
      { success: false, error: `Dashboard error: ${err.message}` },
      { status: 500 }
    );
  }
}