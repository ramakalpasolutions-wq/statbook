/**
 * @fileoverview Toggle Doctor Status — Complete Fixed
 * PATCH /api/hospital-admin/doctors/[id]/status
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

const statusSchema = z.object({
  status: z.enum(["active", "inactive"]),
});

export async function PATCH(request, context) {
  try {
    // ── Next.js 15: await context.params ─────────────────────────────────
    const params = await context?.params;
    const id = params?.id;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Doctor ID is required" },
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

    const body = await request.json();
    const validation = statusSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: "Invalid status. Must be 'active' or 'inactive'" },
        { status: 400 }
      );
    }

    const doctor = await prisma.doctor.findFirst({
      where: { id },
      select: { id: true, name: true },
    });

    if (!doctor) {
      return NextResponse.json(
        { success: false, error: "Doctor not found" },
        { status: 404 }
      );
    }

    const updated = await prisma.doctor.update({
      where: { id },
      data: { status: validation.data.status },
      select: { id: true, name: true, status: true },
    });

    return NextResponse.json({ success: true, doctor: updated });
  } catch (error) {
    console.error("[StatBook] PATCH doctor status error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to update status: ${error.message}` },
      { status: 500 }
    );
  }
}