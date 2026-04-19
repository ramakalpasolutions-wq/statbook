/**
 * @fileoverview Settlement Notification Trigger
 * POST /api/notifications/settlement
 * Sends settlement confirmation email to hospital/lab admin.
 * Sends summary email to super admin.
 *
 * @module api/notifications/settlement
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import {
  sendSettlementEmail,
  sendSettlementSummaryToSuperAdmin,
} from "@/lib/mailer";
import { verifyToken, extractToken } from "@/lib/auth";

const singleSettlementSchema = z.object({
  type: z.enum(["hospital", "lab"]),
  entityId: z.string().min(1),
  revenueId: z.string().min(1),
  periodLabel: z.string().min(1),
  totalAmount: z.number().min(0),
  count: z.number().min(0),
  invoiceId: z.string().min(1),
  invoiceUrl: z.string().optional().nullable(),
});

const summarySchema = z.object({
  type: z.literal("summary"),
  periodLabel: z.string().min(1),
  totalHospitalAmt: z.number(),
  totalLabAmt: z.number(),
  platformFeeTotal: z.number(),
  hospitalCount: z.number(),
  labCount: z.number(),
});

const schema = z.union([singleSettlementSchema, summarySchema]);

export async function POST(request) {
  try {
    // Only accessible by super admin or internal system
    const token = extractToken(request);
    const payload = token ? verifyToken(token) : null;
    const isSystemCall = request.headers.get("x-system-key") ===
      process.env.JWT_SECRET;

    if (!isSystemCall && (!payload || payload.role !== "super_admin")) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = schema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const data = validation.data;

    // ── Summary notification (to Super Admin) ───────────────────────────────

    if (data.type === "summary") {
      const superAdmin = await prisma.superAdmin.findFirst({
        select: { email: true },
      });

      if (!superAdmin) {
        return NextResponse.json(
          { success: false, error: "Super admin not found" },
          { status: 404 }
        );
      }

      await sendSettlementSummaryToSuperAdmin({
        to: superAdmin.email,
        periodLabel: data.periodLabel,
        totalHospitalAmt: data.totalHospitalAmt,
        totalLabAmt: data.totalLabAmt,
        platformFeeTotal: data.platformFeeTotal,
        hospitalCount: data.hospitalCount,
        labCount: data.labCount,
      });

      return NextResponse.json({
        success: true,
        message: "Settlement summary sent to super admin",
      });
    }

    // ── Single entity settlement notification ───────────────────────────────

    let entityName = "";
    let entityEmail = "";

    if (data.type === "hospital") {
      const hospital = await prisma.hospital.findUnique({
        where: { id: data.entityId },
        select: { name: true, email: true },
      });
      if (!hospital) {
        return NextResponse.json(
          { success: false, error: "Hospital not found" },
          { status: 404 }
        );
      }
      entityName = hospital.name;
      entityEmail = hospital.email;
    } else {
      const lab = await prisma.lab.findUnique({
        where: { id: data.entityId },
        select: { name: true, email: true },
      });
      if (!lab) {
        return NextResponse.json(
          { success: false, error: "Lab not found" },
          { status: 404 }
        );
      }
      entityName = lab.name;
      entityEmail = lab.email;
    }

    await sendSettlementEmail({
      to: entityEmail,
      adminName: entityName,
      entityType: data.type,
      periodLabel: data.periodLabel,
      totalAmount: data.totalAmount,
      count: data.count,
      invoiceId: data.invoiceId,
      invoiceUrl: data.invoiceUrl ?? null,
    });

    return NextResponse.json({
      success: true,
      message: `Settlement email sent to ${entityName}`,
    });
  } catch (error) {
    console.error("[StatBook] Settlement notification error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to send settlement notification" },
      { status: 500 }
    );
  }
}