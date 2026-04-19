/**
 * @fileoverview Hospital Admin History Stats API
 * GET /api/hospital-admin/history/stats
 * Returns total, this month, today consultation counts.
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { startOfDay, endOfDay, startOfMonth } from "date-fns";

export async function GET(request) {
  try {
    const token = extractToken(request);
    const payload = verifyToken(token);
    if (!payload || payload.role !== "hospital_admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const monthStart = startOfMonth(now);

    const [total, thisMonth, today] = await Promise.all([
      prisma.consultation.count({ where: { hospitalId: payload.id } }),
      prisma.consultation.count({
        where: { hospitalId: payload.id, createdAt: { gte: monthStart } },
      }),
      prisma.consultation.count({
        where: {
          hospitalId: payload.id,
          date: { gte: todayStart, lte: todayEnd },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      stats: { total, thisMonth, today },
    });
  } catch (error) {
    console.error("[StatBook] History stats error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load stats" },
      { status: 500 }
    );
  }
}