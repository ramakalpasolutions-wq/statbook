/**
 * @fileoverview Lab Admin Revenue API
 * GET /api/lab-admin/revenue
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { startOfWeek, endOfWeek } from "date-fns";

function verifyLabAdmin(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "lab_admin") return null;
  return payload;
}

export async function GET(request) {
  try {
    const payload = verifyLabAdmin(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get("status") ?? "";

    const where = { labId: payload.id };
    if (statusFilter) where.status = statusFilter;

    const now = new Date();
    const weekStart = startOfWeek(now, { weekStartsOn: 0 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 0 });

    const [revenues, totalAgg, weekAgg, unsettledAgg] = await Promise.all([
      prisma.labRevenue.findMany({
        where,
        orderBy: { weekStart: "desc" },
      }),
      prisma.labRevenue.aggregate({
        where: { labId: payload.id },
        _sum: { amount: true },
      }),
      prisma.labRevenue.aggregate({
        where: {
          labId: payload.id,
          weekStart: { gte: weekStart },
          weekEnd: { lte: weekEnd },
        },
        _sum: { amount: true },
      }),
      prisma.labRevenue.aggregate({
        where: { labId: payload.id, status: "unsettled" },
        _sum: { amount: true },
        _count: true,
      }),
    ]);

    // Enrich with order counts and platform fees
    const enriched = await Promise.all(
      revenues.map(async (rev) => {
        const periodData = await prisma.labOrder.aggregate({
          where: {
            labId: payload.id,
            paymentStatus: "paid",
            createdAt: {
              gte: new Date(rev.weekStart),
              lte: new Date(rev.weekEnd),
            },
          },
          _sum: { platformFee: true },
          _count: true,
        });

        return {
          ...rev,
          orderCount: periodData._count,
          platformFeeCollected: periodData._sum.platformFee ?? 0,
        };
      })
    );

    return NextResponse.json({
      success: true,
      revenues: enriched,
      stats: {
        totalRevenue: totalAgg._sum.amount ?? 0,
        thisWeekRevenue: weekAgg._sum.amount ?? 0,
        unsettledAmount: unsettledAgg._sum.amount ?? 0,
        unsettledCount: unsettledAgg._count,
      },
    });
  } catch (error) {
    console.error("[StatBook] Lab revenue error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load revenue" },
      { status: 500 }
    );
  }
}