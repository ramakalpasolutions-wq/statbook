/**
 * @fileoverview Mark Hospital Revenue as Settled — Fixed for Next.js 15
 * PATCH /api/super-admin/revenue/hospital/[id]/settle
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { generateInvoiceId } from "@/lib/generateId";

export async function PATCH(request, { params }) {
  try {
    // ── Next.js 15: await params ──────────────────────────────────────────
    const { id } = await params;

    const token = extractToken(request);
    const payload = verifyToken(token);

    if (!payload || payload.role !== "super_admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Revenue ID required" },
        { status: 400 }
      );
    }

    const revenue = await prisma.revenue.findUnique({
      where: { id },
    });

    if (!revenue) {
      return NextResponse.json(
        { success: false, error: "Revenue record not found" },
        { status: 404 }
      );
    }

    if (revenue.status === "settled") {
      return NextResponse.json(
        { success: false, error: "Already settled" },
        { status: 400 }
      );
    }

    const invoiceId = generateInvoiceId();

    const updated = await prisma.revenue.update({
      where: { id },
      data: {
        status: "settled",
        settledAt: new Date(),
        invoiceId,
      },
    });

    return NextResponse.json({ success: true, revenue: updated });
  } catch (error) {
    console.error("[StatBook] Settle hospital revenue error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to settle: ${error.message}` },
      { status: 500 }
    );
  }
}