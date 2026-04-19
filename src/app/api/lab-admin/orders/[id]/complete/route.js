/**
 * @fileoverview Mark Lab Order Complete — Fixed for Next.js 15
 * PATCH /api/lab-admin/orders/[id]/complete
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

export async function PATCH(request, { params }) {
  try {
    // ── Next.js 15: await params ──────────────────────────────────────────
    const { id } = await params;

    const token = extractToken(request);
    const payload = verifyToken(token);

    if (!payload || payload.role !== "lab_admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const order = await prisma.labOrder.findFirst({
      where: { id },
      select: { id: true, status: true },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: "Order not found" },
        { status: 404 }
      );
    }

    if (order.status === "completed") {
      return NextResponse.json(
        { success: false, error: "Already completed" },
        { status: 400 }
      );
    }

    const updated = await prisma.labOrder.update({
      where: { id },
      data: { status: "completed" },
    });

    return NextResponse.json({ success: true, order: updated });
  } catch (error) {
    console.error("[StatBook] Lab order complete error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to complete order: ${error.message}` },
      { status: 500 }
    );
  }
}