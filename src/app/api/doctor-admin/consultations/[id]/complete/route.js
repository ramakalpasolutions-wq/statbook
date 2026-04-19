/**
 * @fileoverview Doctor Admin Mark Complete — Fixed for Next.js 15
 * PATCH /api/doctor-admin/consultations/[id]/complete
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

    if (!payload || payload.role !== "doctor_admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const consultation = await prisma.consultation.findUnique({
      where: { id },
      select: { id: true, doctorId: true, status: true, statusHistory: true },
    });

    if (!consultation) {
      return NextResponse.json(
        { success: false, error: "Consultation not found" },
        { status: 404 }
      );
    }

    if (consultation.status === "completed") {
      return NextResponse.json(
        { success: false, error: "Already completed" },
        { status: 400 }
      );
    }

    const statusHistory = [
      ...(consultation.statusHistory ?? []),
      {
        from: consultation.status,
        to: "completed",
        changedBy: "doctor_admin",
        changedById: payload.id,
        changedAt: new Date().toISOString(),
      },
    ];

    const updated = await prisma.consultation.update({
      where: { id },
      data: {
        status: "completed",
        statusChangedBy: "doctor_admin",
        statusHistory,
      },
    });

    return NextResponse.json({ success: true, consultation: updated });
  } catch (error) {
    console.error("[StatBook] Doctor complete consultation error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to complete: ${error.message}` },
      { status: 500 }
    );
  }
}