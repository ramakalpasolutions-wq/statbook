/**
 * @fileoverview Mark Lab Revenue as Settled — Fixed for Next.js 15
 * PATCH /api/super-admin/revenue/lab/[id]/settle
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

    const revenue = await prisma.labRevenue.findUnique({ where: { id } });

    if (!revenue) {
      return NextResponse.json(
        { success: false, error: "Lab revenue record not found" },
        { status: 404 }
      );
    }

    if (revenue.status === "settled") {
      return NextResponse.json(
        { success: false, error: "Already settled" },
        { status: 400 }
      );
    }

    const updated = await prisma.labRevenue.update({
      where: { id },
      data: {
        status: "settled",
        settledAt: new Date(),
        invoiceId: generateInvoiceId(),
      },
    });

    return NextResponse.json({ success: true, revenue: updated });
  } catch (error) {
    console.error("[StatBook] Settle lab revenue error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to settle: ${error.message}` },
      { status: 500 }
    );
  }
}