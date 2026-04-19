/**
 * @fileoverview Lab Test Status Toggle — Fixed for Next.js 15
 * PATCH /api/lab-admin/tests/[id]/status
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

const schema = z.object({ status: z.enum(["active", "inactive"]) });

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

    const body = await request.json();
    const validation = schema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: "Invalid status" },
        { status: 400 }
      );
    }

    const existing = await prisma.labTest.findFirst({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Test not found" },
        { status: 404 }
      );
    }

    const updated = await prisma.labTest.update({
      where: { id },
      data: { status: validation.data.status },
    });

    return NextResponse.json({ success: true, test: updated });
  } catch (error) {
    console.error("[StatBook] Lab test status error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to update status: ${error.message}` },
      { status: 500 }
    );
  }
}