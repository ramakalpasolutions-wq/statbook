/**
 * @fileoverview Hospital Admin Revenue API
 * GET /api/hospital-admin/revenue
 * Returns this hospital's revenue records + stats.
 * @module api/hospital-admin/revenue
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { startOfWeek, endOfWeek } from "date-fns";

function verifyHospitalAdmin(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "hospital_admin") return null;
  return payload;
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

    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get("status") ?? "";

    const where = { hospitalId: payload.id };
    if (statusFilter) where.status = statusFilter;

    const now = new Date();
    const weekStart = startOfWeek(now, { weekStartsOn: 0 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 0 });

    const [revenues, totalAgg, weekAgg, unsettledAgg] = await Promise.all([
      prisma.revenue.findMany({
        where,
        orderBy: { weekStart: "desc" },
      }),
      prisma.revenue.aggregate({
        where: { hospitalId: payload.id },
        _sum: { amount: true },
      }),
      prisma.revenue.aggregate({
        where: {
          hospitalId: payload.id,
          weekStart: { gte: weekStart },
          weekEnd: { lte: weekEnd },
        },
        _sum: { amount: true },
        _count: true,
      }),
      prisma.revenue.aggregate({
        where: { hospitalId: payload.id, status: "unsettled" },
        _sum: { amount: true },
        _count: true,
      }),
    ]);

    const totalConsultations = await prisma.consultation.count({
      where: { hospitalId: payload.id, paymentStatus: "paid" },
    });

    const thisWeekConsultations = await prisma.consultation.count({
      where: {
        hospitalId: payload.id,
        paymentStatus: "paid",
        createdAt: { gte: weekStart, lte: weekEnd },
      },
    });

    // Enrich with consultation count and platform fee per period
    const enriched = await Promise.all(
      revenues.map(async (rev) => {
        const periodData = await prisma.consultation.aggregate({
          where: {
            hospitalId: payload.id,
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
          consultationCount: periodData._count,
          platformFeeCollected: periodData._sum.platformFee ?? 0,
        };
      })
    );

    return NextResponse.json({
      success: true,
      revenues: enriched,
      stats: {
        totalRevenue: totalAgg._sum.amount ?? 0,
        totalConsultations,
        thisWeekRevenue: weekAgg._sum.amount ?? 0,
        thisWeekConsultations,
        unsettledAmount: unsettledAgg._sum.amount ?? 0,
        unsettledCount: unsettledAgg._count,
      },
    });
  } catch (error) {
    console.error("[StatBook] Hospital admin revenue error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load revenue" },
      { status: 500 }
    );
  }
}