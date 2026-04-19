/**
 * @fileoverview Lab Admin Dashboard API — Complete Fixed
 * GET /api/lab-admin/dashboard
 * StatBook — Your Health, Instantly Booked
 *
 * @module api/lab-admin/dashboard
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
      `[StatBook LabDashboard] ${label} failed:`,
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

  if (!payload || payload.role !== "lab_admin") {
    return NextResponse.json(
      {
        success: false,
        error: `Unauthorized. Expected lab_admin, got: ${payload?.role ?? "none"}`,
      },
      { status: 401 }
    );
  }

  const labId = payload.id;

  console.log(
    `[StatBook LabDashboard] Request from lab: ${payload.email}`
  );

  try {
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const monthStart = startOfMonth(now);

    const [
      totalTests,
      ordersToday,
      pendingOrders,
      confirmedOrders,
      completedOrders,
      cancelledOrders,
      homeVisitOrders,
      labVisitOrders,
      thisMonthRevenueAgg,
      totalRevenueAgg,
      recentOrdersRaw,
    ] = await Promise.all([
      safeQuery(
        () => prisma.labTest.count({ where: { labId } }),
        0,
        "totalTests"
      ),
      safeQuery(
        () =>
          prisma.labOrder.count({
            where: {
              labId,
              createdAt: { gte: todayStart, lte: todayEnd },
            },
          }),
        0,
        "ordersToday"
      ),
      safeQuery(
        () =>
          prisma.labOrder.count({
            where: { labId, status: "pending" },
          }),
        0,
        "pendingOrders"
      ),
      safeQuery(
        () =>
          prisma.labOrder.count({
            where: { labId, status: "confirmed" },
          }),
        0,
        "confirmedOrders"
      ),
      safeQuery(
        () =>
          prisma.labOrder.count({
            where: { labId, status: "completed" },
          }),
        0,
        "completedOrders"
      ),
      safeQuery(
        () =>
          prisma.labOrder.count({
            where: { labId, status: "cancelled" },
          }),
        0,
        "cancelledOrders"
      ),
      safeQuery(
        () =>
          prisma.labOrder.count({
            where: { labId, visitType: "home" },
          }),
        0,
        "homeVisitOrders"
      ),
      safeQuery(
        () =>
          prisma.labOrder.count({
            where: { labId, visitType: "lab" },
          }),
        0,
        "labVisitOrders"
      ),
      safeQuery(
        () =>
          prisma.labOrder.aggregate({
            where: {
              labId,
              paymentStatus: "paid",
              createdAt: { gte: monthStart },
            },
            _sum: { amount: true },
          }),
        { _sum: { amount: 0 } },
        "thisMonthRevenue"
      ),
      safeQuery(
        () =>
          prisma.labOrder.aggregate({
            where: { labId, paymentStatus: "paid" },
            _sum: { amount: true },
          }),
        { _sum: { amount: 0 } },
        "totalRevenue"
      ),
      safeQuery(
        () =>
          prisma.labOrder.findMany({
            where: { labId },
            orderBy: { createdAt: "desc" },
            take: 10,
            include: {
              user: { select: { name: true, phone: true } },
              test: { select: { name: true } },
            },
          }),
        [],
        "recentOrders"
      ),
    ]);

    // Format recent orders
    const recentOrders = Array.isArray(recentOrdersRaw)
      ? recentOrdersRaw.map((o) => ({
          id: o.id,
          orderId: o.orderId,
          userName: o.user?.name ?? "—",
          userPhone: o.user?.phone ?? "—",
          testName: o.test?.name ?? "—",
          visitType: o.visitType,
          date: o.date,
          status: o.status,
          amount: o.amount ?? 0,
          platformFee: o.platformFee ?? 0,
          totalAmount: o.totalAmount ?? 0,
          paymentStatus: o.paymentStatus,
        }))
      : [];

    return NextResponse.json({
      success: true,
      stats: {
        totalTests,
        ordersToday,
        pendingOrders,
        confirmedOrders,
        completedOrders,
        cancelledOrders,
        homeVisitOrders,
        labVisitOrders,
        thisMonthRevenue: thisMonthRevenueAgg?._sum?.amount ?? 0,
        totalRevenue: totalRevenueAgg?._sum?.amount ?? 0,
      },
      recentOrders,
    });
  } catch (err) {
    console.error("[StatBook LabDashboard] Outer error:", err.message);
    return NextResponse.json(
      { success: false, error: `Dashboard error: ${err.message}` },
      { status: 500 }
    );
  }
}