/**
 * @fileoverview Super Admin Dashboard API — Complete Fixed Version
 * GET /api/super-admin/dashboard
 * StatBook — Your Health, Instantly Booked
 *
 * @module api/super-admin/dashboard
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import {
  startOfMonth,
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  subMonths,
} from "date-fns";

// ── Auth Helper ───────────────────────────────────────────────────────────────

/**
 * Verifies the request is from a super_admin.
 * @param {Request} request
 * @returns {{ valid: boolean, payload?: Object, error?: string }}
 */
function verifySuperAdmin(request) {
  const token = extractToken(request);

  if (!token) {
    return {
      valid: false,
      error: "No authentication token found. Please log in.",
    };
  }

  const payload = verifyToken(token);

  if (!payload) {
    return {
      valid: false,
      error: "Invalid or expired token. Please log in again.",
    };
  }

  if (payload.role !== "super_admin") {
    return {
      valid: false,
      error: `Access denied. Expected super_admin, got: ${payload.role}`,
    };
  }

  return { valid: true, payload };
}

// ── Safe DB Query Wrapper ─────────────────────────────────────────────────────

/**
 * Runs a Prisma query safely — returns defaultValue on error instead of throwing.
 *
 * @param {Function} queryFn      - Async Prisma query function
 * @param {*}        defaultValue - Value to return on failure
 * @param {string}   label        - Label for error logging
 * @returns {Promise<*>}
 */
async function safeQuery(queryFn, defaultValue, label = "query") {
  try {
    const result = await queryFn();
    return result ?? defaultValue;
  } catch (err) {
    console.error(`[StatBook Dashboard] ${label} failed:`, err.message);
    return defaultValue;
  }
}

// ── Main Handler ──────────────────────────────────────────────────────────────

/**
 * GET /api/super-admin/dashboard
 * Returns all stats + recent consultations for the Super Admin dashboard.
 *
 * @param {Request} request
 * @returns {Promise<NextResponse>}
 */
export async function GET(request) {
  // ── Auth check ──────────────────────────────────────────────────────────
  const auth = verifySuperAdmin(request);

  if (!auth.valid) {
    console.error("[StatBook Dashboard] Auth failed:", auth.error);
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: 401 }
    );
  }

  console.log(
    `[StatBook Dashboard] Request from: ${auth.payload.email}`
  );

  try {
    // ── Date ranges ─────────────────────────────────────────────────────────
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const monthStart = startOfMonth(now);
    const lastMonthStart = startOfMonth(subMonths(now, 1));
    const weekStart = startOfWeek(now, { weekStartsOn: 0 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 0 });

    // ── Run all queries safely in parallel ──────────────────────────────────
    const [
      totalHospitals,
      activeHospitals,
      inactiveHospitals,
      totalDoctors,
      totalUsers,
      activeUsers,
      consultationsThisMonth,
      consultationsLastMonth,
      consultationsToday,
      totalAccepted,
      totalDeclined,
      totalRescheduled,
      platformFeeWeekAgg,
      platformFeeMonthAgg,
      platformFeeTotalAgg,
      recentRaw,
    ] = await Promise.all([
      // ── Hospital counts ───────────────────────────────────────────────────
      safeQuery(
        () => prisma.hospital.count(),
        0,
        "totalHospitals"
      ),
      safeQuery(
        () => prisma.hospital.count({ where: { status: "active" } }),
        0,
        "activeHospitals"
      ),
      safeQuery(
        () => prisma.hospital.count({ where: { status: "inactive" } }),
        0,
        "inactiveHospitals"
      ),

      // ── Doctor count ──────────────────────────────────────────────────────
      safeQuery(
        () => prisma.doctor.count(),
        0,
        "totalDoctors"
      ),

      // ── User counts ───────────────────────────────────────────────────────
      safeQuery(
        () => prisma.user.count(),
        0,
        "totalUsers"
      ),
      safeQuery(
        () => prisma.user.count({ where: { status: "active" } }),
        0,
        "activeUsers"
      ),

      // ── Consultation counts ───────────────────────────────────────────────
      safeQuery(
        () =>
          prisma.consultation.count({
            where: { createdAt: { gte: monthStart } },
          }),
        0,
        "consultationsThisMonth"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: {
              createdAt: { gte: lastMonthStart, lt: monthStart },
            },
          }),
        0,
        "consultationsLastMonth"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({
            where: { date: { gte: todayStart, lte: todayEnd } },
          }),
        0,
        "consultationsToday"
      ),

      // ── Status counts ─────────────────────────────────────────────────────
      safeQuery(
        () =>
          prisma.consultation.count({ where: { status: "completed" } }),
        0,
        "totalAccepted"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({ where: { status: "cancelled" } }),
        0,
        "totalDeclined"
      ),
      safeQuery(
        () =>
          prisma.consultation.count({ where: { status: "rescheduled" } }),
        0,
        "totalRescheduled"
      ),

      // ── Platform fee aggregations ─────────────────────────────────────────
      safeQuery(
        () =>
          prisma.consultation.aggregate({
            where: {
              paymentStatus: "paid",
              createdAt: { gte: weekStart, lte: weekEnd },
            },
            _sum: { platformFee: true },
          }),
        { _sum: { platformFee: 0 } },
        "platformFeeThisWeek"
      ),
      safeQuery(
        () =>
          prisma.consultation.aggregate({
            where: {
              paymentStatus: "paid",
              createdAt: { gte: monthStart },
            },
            _sum: { platformFee: true },
          }),
        { _sum: { platformFee: 0 } },
        "platformFeeThisMonth"
      ),
      safeQuery(
        () =>
          prisma.consultation.aggregate({
            where: { paymentStatus: "paid" },
            _sum: { platformFee: true },
          }),
        { _sum: { platformFee: 0 } },
        "platformFeeTotal"
      ),

      // ── Recent consultations ──────────────────────────────────────────────
      safeQuery(
        () =>
          prisma.consultation.findMany({
            take: 10,
            orderBy: { createdAt: "desc" },
            include: {
              user: { select: { name: true } },
              doctor: { select: { name: true } },
              hospital: { select: { name: true } },
            },
          }),
        [],
        "recentConsultations"
      ),
    ]);

    // ── Calculate growth percentages ────────────────────────────────────────
    const consultationMonthGrowth =
      consultationsLastMonth > 0
        ? Math.round(
            ((consultationsThisMonth - consultationsLastMonth) /
              consultationsLastMonth) *
              100
          )
        : consultationsThisMonth > 0
        ? 100
        : 0;

    const hospitalGrowth =
      totalHospitals > 0
        ? Math.round((activeHospitals / totalHospitals) * 100)
        : 0;

    // ── Format recent consultations ─────────────────────────────────────────
    const recentConsultations = Array.isArray(recentRaw)
      ? recentRaw.map((c) => ({
          id: c.id,
          consultationId: c.consultationId,
          patientName: c.patientName ?? "—",
          doctorName: c.doctor?.name ?? "—",
          hospitalName: c.hospital?.name ?? "—",
          date: c.date,
          status: c.status,
          type: c.type,
          totalAmount: c.totalAmount ?? 0,
          paymentStatus: c.paymentStatus,
        }))
      : [];

    // ── Extract platform fee values safely ──────────────────────────────────
    const platformFeeThisWeek =
      platformFeeWeekAgg?._sum?.platformFee ?? 0;
    const platformFeeThisMonth =
      platformFeeMonthAgg?._sum?.platformFee ?? 0;
    const totalPlatformFee =
      platformFeeTotalAgg?._sum?.platformFee ?? 0;

    // ── Build response ──────────────────────────────────────────────────────
    return NextResponse.json({
      success: true,
      stats: {
        // Hospital
        totalHospitals,
        activeHospitals,
        inactiveHospitals,
        hospitalGrowth,

        // Consultations
        consultationsThisMonth,
        consultationsLastMonth,
        consultationMonthGrowth,
        consultationsToday,

        // Status breakdown
        totalAccepted,
        totalDeclined,
        totalRescheduled,

        // Users & Doctors
        totalUsers,
        activeUsers,
        totalDoctors,

        // Revenue (platform fees)
        platformFeeThisWeek,
        platformFeeThisMonth,
        totalPlatformFee,
      },
      recentConsultations,
    });
  } catch (outerError) {
    console.error(
      "[StatBook Dashboard] Unexpected outer error:",
      outerError.message
    );
    console.error("[StatBook Dashboard] Stack:", outerError.stack);

    return NextResponse.json(
      {
        success: false,
        error: `Dashboard error: ${outerError.message}`,
      },
      { status: 500 }
    );
  }
}