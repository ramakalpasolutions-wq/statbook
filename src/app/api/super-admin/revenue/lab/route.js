/**
 * @fileoverview Super Admin Lab Revenue API
 * GET /api/super-admin/revenue/lab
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
        prisma.labRevenue.findMany({
          where,
          orderBy: { createdAt: "desc" },
          include: {
            lab: { select: { id: true, labId: true, name: true, city: true } },
          },
        }),
        prisma.labRevenue.aggregate({ _sum: { amount: true } }),
        prisma.labRevenue.aggregate({
          where: { weekStart: { gte: weekStart }, weekEnd: { lte: weekEnd } },
          _sum: { amount: true },
        }),
        prisma.labRevenue.aggregate({
          where: { status: "unsettled" },
          _sum: { amount: true },
          _count: true,
        }),
        prisma.labRevenue.findFirst({
          where: { status: "settled" },
          orderBy: { settledAt: "desc" },
          select: { settledAt: true, amount: true },
        }),
      ]);

    const enriched = await Promise.all(
      revenues.map(async (rev) => {
        const platformFeeAgg = await prisma.labOrder.aggregate({
          where: {
            labId: rev.labId,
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
          orderCount: platformFeeAgg._count,
        };
      })
    );

    return NextResponse.json({
      success: true,
      revenues: enriched,
      stats: {
        totalRevenue: totalAgg._sum.amount ?? 0,
        thisWeekRevenue: weekAgg._sum.amount ?? 0,
        totalUnsettled: unsettledAgg._sum.amount ?? 0,
        unsettledCount: unsettledAgg._count,
        lastSettlementDate: lastSettlement?.settledAt ?? null,
        lastSettlementAmount: lastSettlement?.amount ?? null,
      },
    });
  } catch (error) {
    console.error("[StatBook] GET /api/super-admin/revenue/lab error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load lab revenue" },
      { status: 500 }
    );
  }
}