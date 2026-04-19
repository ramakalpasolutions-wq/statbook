/**
 * @fileoverview Mark Consultation Complete — Complete Fixed
 * PATCH /api/hospital-admin/consultations/[id]/complete
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

export async function PATCH(request, context) {
  try {
    // ── Next.js 15: await context.params ─────────────────────────────────
    const params = await context?.params;
    const id = params?.id;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Consultation ID is required" },
        { status: 400 }
      );
    }

    const token = extractToken(request);
    const payload = verifyToken(token);

    if (!payload || payload.role !== "hospital_admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const consultation = await prisma.consultation.findUnique({
      where: { id },
      select: {
        id: true,
        hospitalId: true,
        status: true,
        statusHistory: true,
      },
    });

    if (!consultation) {
      return NextResponse.json(
        { success: false, error: "Consultation not found" },
        { status: 404 }
      );
    }

    if (consultation.status === "completed") {
      return NextResponse.json(
        { success: false, error: "Consultation is already completed" },
        { status: 400 }
      );
    }

    const statusHistory = [
      ...(consultation.statusHistory ?? []),
      {
        from: consultation.status,
        to: "completed",
        changedBy: "hospital_admin",
        changedById: payload.id,
        changedAt: new Date().toISOString(),
      },
    ];

    const updated = await prisma.consultation.update({
      where: { id },
      data: {
        status: "completed",
        statusChangedBy: "hospital_admin",
        statusHistory,
      },
    });

    return NextResponse.json({ success: true, consultation: updated });
  } catch (error) {
    console.error(
      "[StatBook] Mark consultation complete error:",
      error.message
    );
    return NextResponse.json(
      { success: false, error: `Failed to complete: ${error.message}` },
      { status: 500 }
    );
  }
}