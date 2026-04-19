/**
 * @fileoverview Revenue Generation API
 * POST /api/super-admin/revenue/generate
 * Creates Revenue and LabRevenue records for the previous week.
 * Called by Inngest every Sunday at 6 AM before settlement.
 *
 * @module api/super-admin/revenue/generate
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { getPreviousSettlementPeriod } from "@/lib/settlement";

export async function POST(request) {
  try {
    const token = extractToken(request);
    const payload = token ? verifyToken(token) : null;
    const isSystemCall =
      request.headers.get("x-inngest-signature") !== null ||
      request.headers.get("x-system-key") === process.env.JWT_SECRET;

    if (!isSystemCall && (!payload || payload.role !== "super_admin")) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const period = getPreviousSettlementPeriod();

    // ── Find all hospitals with paid consultations in this period ───────────

    const hospitalRevenues = await prisma.consultation.groupBy({
      by: ["hospitalId"],
      where: {
        paymentStatus: "paid",
        createdAt: {
          gte: period.weekStart,
          lte: period.weekEnd,
        },
      },
      _sum: { amount: true },
      _count: true,
    });

    let hospitalsCreated = 0;
    let hospitalsSkipped = 0;

    for (const hRev of hospitalRevenues) {
      // Check if revenue record already exists for this period
      const existing = await prisma.revenue.findFirst({
        where: {
          hospitalId: hRev.hospitalId,
          weekStart: period.weekStart,
          weekEnd: period.weekEnd,
        },
      });

      if (existing) {
        hospitalsSkipped++;
        continue;
      }

      await prisma.revenue.create({
        data: {
          hospitalId: hRev.hospitalId,
          weekStart: period.weekStart,
          weekEnd: period.weekEnd,
          amount: hRev._sum.amount ?? 0,
          status: "unsettled",
        },
      });

      hospitalsCreated++;
    }

    // ── Find all labs with paid orders in this period ───────────────────────

    const labRevenues = await prisma.labOrder.groupBy({
      by: ["labId"],
      where: {
        paymentStatus: "paid",
        createdAt: {
          gte: period.weekStart,
          lte: period.weekEnd,
        },
      },
      _sum: { amount: true },
      _count: true,
    });

    let labsCreated = 0;
    let labsSkipped = 0;

    for (const lRev of labRevenues) {
      const existing = await prisma.labRevenue.findFirst({
        where: {
          labId: lRev.labId,
          weekStart: period.weekStart,
          weekEnd: period.weekEnd,
        },
      });

      if (existing) {
        labsSkipped++;
        continue;
      }

      await prisma.labRevenue.create({
        data: {
          labId: lRev.labId,
          weekStart: period.weekStart,
          weekEnd: period.weekEnd,
          amount: lRev._sum.amount ?? 0,
          status: "unsettled",
        },
      });

      labsCreated++;
    }

    console.log(
      `[StatBook Revenue] Generated for ${period.periodLabel}: ` +
        `${hospitalsCreated} hospitals, ${labsCreated} labs`
    );

    return NextResponse.json({
      success: true,
      period: period.periodLabel,
      created: {
        hospitals: hospitalsCreated,
        labs: labsCreated,
      },
      skipped: {
        hospitals: hospitalsSkipped,
        labs: labsSkipped,
      },
    });
  } catch (error) {
    console.error("[StatBook] Revenue generation error:", error);
    return NextResponse.json(
      { success: false, error: "Revenue generation failed" },
      { status: 500 }
    );
  }
}