/**
 * @fileoverview User Doctor Unavailable Dates — Fixed for Next.js 15
 * GET /api/user/doctor/[id]/unavailable
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

export async function GET(request, { params }) {
  try {
    // ── Next.js 15: await params ──────────────────────────────────────────
    const { id } = await params;

    const token = extractToken(request);
    const payload = verifyToken(token);

    if (!payload || payload.role !== "user") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Doctor ID required" },
        { status: 400 }
      );
    }

    const unavailableDates = await prisma.unavailableDate.findMany({
      where: { doctorId: id },
      orderBy: { startDate: "asc" },
    });

    return NextResponse.json({ success: true, unavailableDates });
  } catch (error) {
    console.error("[StatBook] Doctor unavailable dates error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to load: ${error.message}` },
      { status: 500 }
    );
  }
}