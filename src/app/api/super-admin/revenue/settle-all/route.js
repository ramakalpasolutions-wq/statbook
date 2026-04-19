/**
 * @fileoverview Bulk Settlement API
 * POST /api/super-admin/revenue/settle-all
 * Settles all unsettled revenues for the previous week.
 * Generates invoices, updates DB, sends notifications.
 *
 * @module api/super-admin/revenue/settle-all
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { getPreviousSettlementPeriod } from "@/lib/settlement";
import { generateAndUploadInvoice } from "@/lib/invoice";
import { generateInvoiceId } from "@/lib/generateId";

function verifySuperAdmin(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "super_admin") return null;
  return payload;
}

export async function POST(request) {
  try {
    const payload = verifySuperAdmin(request);
    const isInngestCall =
      request.headers.get("x-inngest-signature") !== null;

    if (!payload && !isInngestCall) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const period = getPreviousSettlementPeriod();
    const now = new Date();

    // ── Find all unsettled hospital revenues ────────────────────────────────

    const unsettledHospitalRevenues = await prisma.revenue.findMany({
      where: {
        status: "unsettled",
        weekStart: { gte: period.weekStart },
        weekEnd: { lte: period.weekEnd },
      },
      include: {
        hospital: {
          select: {
            id: true,
            hospitalId: true,
            name: true,
            email: true,
            address: true,
            bankDetails: true,
          },
        },
      },
    });

    // ── Find all unsettled lab revenues ─────────────────────────────────────

    const unsettledLabRevenues = await prisma.labRevenue.findMany({
      where: {
        status: "unsettled",
        weekStart: { gte: period.weekStart },
        weekEnd: { lte: period.weekEnd },
      },
      include: {
        lab: {
          select: {
            id: true,
            labId: true,
            name: true,
            email: true,
            address: true,
            bankDetails: true,
          },
        },
      },
    });

    const settledHospitals = [];
    const settledLabs = [];
    const errors = [];

    // ── Settle hospital revenues ────────────────────────────────────────────

    for (const revenue of unsettledHospitalRevenues) {
      try {
        // Get consultation count for this period
        const consultationCount = await prisma.consultation.count({
          where: {
            hospitalId: revenue.hospitalId,
            paymentStatus: "paid",
            createdAt: {
              gte: period.weekStart,
              lte: period.weekEnd,
            },
          },
        });

        const platformFeeAgg = await prisma.consultation.aggregate({
          where: {
            hospitalId: revenue.hospitalId,
            paymentStatus: "paid",
            createdAt: {
              gte: period.weekStart,
              lte: period.weekEnd,
            },
          },
          _sum: { platformFee: true },
        });

        const platformFee = platformFeeAgg._sum.platformFee ?? 0;

        // Generate invoice
        const { invoiceId, invoiceUrl } = await generateAndUploadInvoice({
          entityName: revenue.hospital.name,
          entityType: "hospital",
          entityId: revenue.hospital.hospitalId,
          entityEmail: revenue.hospital.email,
          entityAddress: revenue.hospital.address,
          periodLabel: period.periodLabel,
          weekStart: period.weekStart,
          weekEnd: period.weekEnd,
          consultationCount,
          totalAmount: revenue.amount,
          platformFee,
          bankDetails: revenue.hospital.bankDetails,
          settledAt: now,
        });

        // Update revenue record
        await prisma.revenue.update({
          where: { id: revenue.id },
          data: {
            status: "settled",
            settledAt: now,
            invoiceId,
            invoiceUrl,
          },
        });

        // Send settlement notification email
        const appUrl =
          process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

        fetch(`${appUrl}/api/notifications/settlement`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-system-key": process.env.JWT_SECRET,
          },
          body: JSON.stringify({
            type: "hospital",
            entityId: revenue.hospital.id,
            revenueId: revenue.id,
            periodLabel: period.periodLabel,
            totalAmount: revenue.amount,
            count: consultationCount,
            invoiceId,
            invoiceUrl,
          }),
        }).catch(console.error);

        settledHospitals.push({
          hospitalId: revenue.hospital.hospitalId,
          name: revenue.hospital.name,
          amount: revenue.amount,
          invoiceId,
        });
      } catch (err) {
        console.error(
          `[StatBook Settlement] Failed for hospital ${revenue.hospital.name}:`,
          err.message
        );
        errors.push({ entity: revenue.hospital.name, error: err.message });
      }
    }

    // ── Settle lab revenues ─────────────────────────────────────────────────

    for (const revenue of unsettledLabRevenues) {
      try {
        const orderCount = await prisma.labOrder.count({
          where: {
            labId: revenue.labId,
            paymentStatus: "paid",
            createdAt: {
              gte: period.weekStart,
              lte: period.weekEnd,
            },
          },
        });

        const platformFeeAgg = await prisma.labOrder.aggregate({
          where: {
            labId: revenue.labId,
            paymentStatus: "paid",
            createdAt: {
              gte: period.weekStart,
              lte: period.weekEnd,
            },
          },
          _sum: { platformFee: true },
        });

        const platformFee = platformFeeAgg._sum.platformFee ?? 0;

        // Generate invoice
        const { invoiceId, invoiceUrl } = await generateAndUploadInvoice({
          entityName: revenue.lab.name,
          entityType: "lab",
          entityId: revenue.lab.labId,
          entityEmail: revenue.lab.email,
          entityAddress: revenue.lab.address,
          periodLabel: period.periodLabel,
          weekStart: period.weekStart,
          weekEnd: period.weekEnd,
          consultationCount: orderCount,
          totalAmount: revenue.amount,
          platformFee,
          bankDetails: revenue.lab.bankDetails,
          settledAt: now,
        });

        // Update revenue record
        await prisma.labRevenue.update({
          where: { id: revenue.id },
          data: {
            status: "settled",
            settledAt: now,
            invoiceId,
            invoiceUrl,
          },
        });

        // Notify lab admin
        const appUrl =
          process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

        fetch(`${appUrl}/api/notifications/settlement`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-system-key": process.env.JWT_SECRET,
          },
          body: JSON.stringify({
            type: "lab",
            entityId: revenue.lab.id,
            revenueId: revenue.id,
            periodLabel: period.periodLabel,
            totalAmount: revenue.amount,
            count: orderCount,
            invoiceId,
            invoiceUrl,
          }),
        }).catch(console.error);

        settledLabs.push({
          labId: revenue.lab.labId,
          name: revenue.lab.name,
          amount: revenue.amount,
          invoiceId,
        });
      } catch (err) {
        console.error(
          `[StatBook Settlement] Failed for lab ${revenue.lab.name}:`,
          err.message
        );
        errors.push({ entity: revenue.lab.name, error: err.message });
      }
    }

    // ── Send summary to Super Admin ─────────────────────────────────────────

    const totalHospitalAmt = settledHospitals.reduce(
      (sum, h) => sum + h.amount,
      0
    );
    const totalLabAmt = settledLabs.reduce((sum, l) => sum + l.amount, 0);

    // Calculate total platform fees for this period
    const [hospitalPlatformFees, labPlatformFees] = await Promise.all([
      prisma.consultation.aggregate({
        where: {
          paymentStatus: "paid",
          createdAt: {
            gte: period.weekStart,
            lte: period.weekEnd,
          },
        },
        _sum: { platformFee: true },
      }),
      prisma.labOrder.aggregate({
        where: {
          paymentStatus: "paid",
          createdAt: {
            gte: period.weekStart,
            lte: period.weekEnd,
          },
        },
        _sum: { platformFee: true },
      }),
    ]);

    const totalPlatformFee =
      (hospitalPlatformFees._sum.platformFee ?? 0) +
      (labPlatformFees._sum.platformFee ?? 0);

    if (settledHospitals.length > 0 || settledLabs.length > 0) {
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

      fetch(`${appUrl}/api/notifications/settlement`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-system-key": process.env.JWT_SECRET,
        },
        body: JSON.stringify({
          type: "summary",
          periodLabel: period.periodLabel,
          totalHospitalAmt,
          totalLabAmt,
          platformFeeTotal: totalPlatformFee,
          hospitalCount: settledHospitals.length,
          labCount: settledLabs.length,
        }),
      }).catch(console.error);
    }

    return NextResponse.json({
      success: true,
      period: period.periodLabel,
      settled: {
        hospitals: settledHospitals.length,
        labs: settledLabs.length,
        totalAmount: totalHospitalAmt + totalLabAmt,
      },
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("[StatBook] Settle-all error:", error);
    return NextResponse.json(
      { success: false, error: "Settlement process failed" },
      { status: 500 }
    );
  }
}