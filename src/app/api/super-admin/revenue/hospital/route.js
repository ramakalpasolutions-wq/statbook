/**
 * @fileoverview Super Admin Hospital Revenue API
 * GET /api/super-admin/revenue/hospital
 * @module api/super-admin/revenue/hospital
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { startOfWeek, endOfWeek } from "date-fns";

function verifySuperAdmin(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "super_admin") return null;
  return payload;
}

export async function GET(request) {
  try {
    const payload = verifySuperAdmin(request);
    if (!payload) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get("status") ?? "";

    const where = {};
    if (statusFilter) where.status = statusFilter;

    const now = new Date();
    const weekStart = startOfWeek(now, { weekStartsOn: 0 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 0 });

    const [revenues, totalAgg, weekAgg, unsettledAgg, lastSettlement] =
      await Promise.all([
        prisma.revenue.findMany({
          where,
          orderBy: { createdAt: "desc" },
          include: {
            hospital: {
              select: { id: true, hospitalId: true, name: true, city: true },
            },
          },
        }),
        prisma.revenue.aggregate({ _sum: { amount: true } }),
        prisma.revenue.aggregate({
          where: { weekStart: { gte: weekStart }, weekEnd: { lte: weekEnd } },
          _sum: { amount: true },
          _count: true,
        }),
        prisma.revenue.aggregate({
          where: { status: "unsettled" },
          _sum: { amount: true },
          _count: true,
        }),
        prisma.revenue.findFirst({
          where: { status: "settled" },
          orderBy: { settledAt: "desc" },
          select: { settledAt: true, amount: true },
        }),
      ]);

    // Get total consultation count
    const totalConsultations = await prisma.consultation.count({
      where: { paymentStatus: "paid" },
    });

    const weekConsultations = await prisma.consultation.count({
      where: {
        paymentStatus: "paid",
        createdAt: { gte: weekStart, lte: weekEnd },
      },
    });

    // Enrich revenues with platform fee info
    const enriched = await Promise.all(
      revenues.map(async (rev) => {
        const platformFeeAgg = await prisma.consultation.aggregate({
          where: {
            hospitalId: rev.hospitalId,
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
          platformFeeCollected: platformFeeAgg._sum.platformFee ?? 0,
          consultationCount: platformFeeAgg._count,
        };
      })
    );

    return NextResponse.json({
      success: true,
      revenues: enriched,
      stats: {
        totalRevenue: totalAgg._sum.amount ?? 0,
        thisWeekRevenue: weekAgg._sum.amount ?? 0,
        thisWeekConsultations: weekConsultations,
        totalConsultations,
        totalUnsettled: unsettledAgg._sum.amount ?? 0,
        unsettledCount: unsettledAgg._count,
        lastSettlementDate: lastSettlement?.settledAt ?? null,
        lastSettlementAmount: lastSettlement?.amount ?? null,
      },
    });
  } catch (error) {
    console.error("[StatBook] GET /api/super-admin/revenue/hospital error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load hospital revenue" },
      { status: 500 }
    );
  }
}