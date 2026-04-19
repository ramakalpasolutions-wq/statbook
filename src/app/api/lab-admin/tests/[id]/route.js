/**
 * @fileoverview Lab Admin Test by ID — Fixed for Next.js 15
 * PUT /api/lab-admin/tests/[id]
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

function verifyLabAdmin(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "lab_admin") return null;
  return payload;
}

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  category: z.string().optional(),
  description: z.string().optional().nullable(),
  price: z.number().min(1).optional(),
  homeVisit: z.boolean().optional(),
  turnaroundHours: z.number().min(1).optional(),
});

export async function PUT(request, { params }) {
  try {
    // ── Next.js 15: await params ──────────────────────────────────────────
    const { id } = await params;

    const payload = verifyLabAdmin(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = updateSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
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
      data: validation.data,
    });

    return NextResponse.json({ success: true, test: updated });
  } catch (error) {
    console.error("[StatBook] Lab test PUT error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to update test: ${error.message}` },
      { status: 500 }
    );
  }
}