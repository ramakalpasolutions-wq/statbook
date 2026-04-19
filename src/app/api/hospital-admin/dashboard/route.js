/**
 * @fileoverview Hospital Admin Dashboard API — Complete Fixed
 * GET /api/hospital-admin/dashboard
 * StatBook — Your Health, Instantly Booked
 *
 * @module api/hospital-admin/dashboard
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { startOfDay, endOfDay, startOfMonth } from "date-fns";

/**
 * Safe query helper.
 * @param {Function} fn - Async query function
 * @param {*} defaultVal - Default on error
 * @param {string} label - Log label
 */
async function safeQuery(fn, defaultVal, label = "query") {
  try {
    const result = await fn();
    return result ?? defaultVal;
  } catch (err) {
    console.error(`[StatBook HospitalDashboard] ${label} failed:`, err.message);
    return defaultVal;
  }
}

export async function GET(request) {
  // ── Auth ────────────────────────────────────────────────────────────────
  const token = extractToken(request);

  if (!token) {
    return NextResponse.json(
      { success: false, error: "Authentication required" },
      { status: 401 }
    );
  }

  const payload = verifyToken(token);

  if (!payload || payload.role !== "hospital_admin") {
    return NextResponse.json(
      {
        success: false,
        error: `Unauthorized. Expected hospital_admin, got: ${payload?.role ?? "none"}`,
      },
      { status: 401 }
    );
  }

  const hospitalId = payload.id;

  console.log(
    `[StatBook HospitalDashboard] Request from hospital: ${payload.email}`
  );

  try {
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const monthStart = startOfMonth(now);

    const [
      totalDoctors,
      totalConsultations,
      thisMonthConsultations,
      todayConsultations,
      completedConsultations,
      pendingConsultations,
      cancelledConsultations,
      rescheduledConsultations,
      onlineConsultations,
      inPersonConsultations,
      upcomingRaw,
    ] = await Promise.all([
      safeQuery(
        () => prisma.doctor.count({ where: { hospitalId } }),
        0,
        "totalDoctors"
      ),
      safeQuery(
        () => prisma.consultation.count({ where: { hospitalId } }),
        0,
        "totalConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: { hospitalId, createdAt: { gte: monthStart } },
          }),
        0,
        "thisMonthConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: {
              hospitalId,
              date: { gte: todayStart, lte: todayEnd },
            },
          }),
        0,
        "todayConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: { hospitalId, status: "completed" },
          }),
        0,
        "completedConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: { hospitalId, status: "pending" },
          }),
        0,
        "pendingConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: { hospitalId, status: "cancelled" },
          }),
        0,
        "cancelledConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: { hospitalId, status: "rescheduled" },
          }),
        0,
        "rescheduledConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: { hospitalId, type: "online" },
          }),
        0,
        "onlineConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: { hospitalId, type: "offline" },
          }),
        0,
        "inPersonConsultations"
      ),
      safeQuery(
        () =>
          prisma.consultation.findMany({
            where: {
              hospitalId,
              date: { gte: now },
              status: { in: ["pending", "confirmed"] },
            },
            orderBy: { date: "asc" },
            take: 10,
            include: {
              doctor: { select: { name: true } },
              user: { select: { userId: true, phone: true } },
            },
          }),
        [],
        "upcomingConsultations"
      ),
    ]);

    // Format upcoming consultations
    const upcomingConsultations = Array.isArray(upcomingRaw)
      ? upcomingRaw.map((c) => ({
          id: c.id,
          consultationId: c.consultationId,
          patientName: c.patientName ?? "—",
          doctorName: c.doctor?.name ?? "—",
          date: c.date,
          timeSlot: c.timeSlot,
          type: c.type,
          status: c.status,
          userPhone: c.user?.phone ?? "—",
        }))
      : [];

    return NextResponse.json({
      success: true,
      stats: {
        totalDoctors,
        totalConsultations,
        thisMonthConsultations,
        todayConsultations,
        completedConsultations,
        pendingConsultations,
        cancelledConsultations,
        rescheduledConsultations,
        onlineConsultations,
        inPersonConsultations,
      },
      upcomingConsultations,
    });
  } catch (err) {
    console.error(
      "[StatBook HospitalDashboard] Outer error:",
      err.message
    );
    return NextResponse.json(
      {
        success: false,
        error: `Dashboard error: ${err.message}`,
      },
      { status: 500 }
    );
  }
}