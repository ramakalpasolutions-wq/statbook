/**
 * @fileoverview Super Admin User Detail — Fixed for Next.js 15
 * GET /api/super-admin/users/[id]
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

    if (!payload || payload.role !== "super_admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: "User ID required" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        consultations: {
          orderBy: { date: "desc" },
          take: 20,
          include: {
            doctor: { select: { name: true } },
            hospital: { select: { name: true } },
          },
        },
        _count: { select: { consultations: true } },
      },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    const [completedCount, cancelledCount] = await Promise.all([
      prisma.consultation.count({
        where: { userId: id, status: "completed" },
      }),
      prisma.consultation.count({
        where: { userId: id, status: "cancelled" },
      }),
    ]);

    return NextResponse.json({
      success: true,
      user: {
        ...user,
        password: undefined,
        completedCount,
        cancelledCount,
      },
    });
  } catch (error) {
    console.error("[StatBook] GET /api/super-admin/users/[id] error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to load user: ${error.message}` },
      { status: 500 }
    );
  }
}