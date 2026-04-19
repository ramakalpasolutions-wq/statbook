/**
 * @fileoverview Hospital Status Toggle API — Fixed for Next.js 15
 * PATCH /api/super-admin/hospitals/[id]/status
 * params is now a Promise in Next.js 15 — must be awaited.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

const statusSchema = z.object({
  status: z.enum(["active", "inactive"]),
});

export async function PATCH(request, { params }) {
  try {
    // ── Next.js 15: await params before accessing ─────────────────────────
    const { id } = await params;

    const token = extractToken(request);
    const payload = verifyToken(token);

    if (!payload || payload.role !== "super_admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = statusSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: "Invalid status value. Must be 'active' or 'inactive'" },
        { status: 400 }
      );
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Hospital ID is required" },
        { status: 400 }
      );
    }

    const hospital = await prisma.hospital.update({
      where: { id },
      data: { status: validation.data.status },
      select: { id: true, name: true, status: true },
    });

    return NextResponse.json({ success: true, hospital });
  } catch (error) {
    console.error("[StatBook] PATCH hospital status error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to update status: ${error.message}` },
      { status: 500 }
    );
  }
}