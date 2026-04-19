/**
 * @fileoverview Super Admin Users API
 * GET /api/super-admin/users
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

export async function GET(request) {
  try {
    const token = extractToken(request);
    const payload = verifyToken(token);
    if (!payload || payload.role !== "super_admin") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const [users, totalUsers, activeUsers, inactiveUsers] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          userId: true,
          name: true,
          email: true,
          phone: true,
          status: true,
          avatar: true,
          familyMembers: true,
          createdAt: true,
          _count: { select: { consultations: true } },
        },
      }),
      prisma.user.count(),
      prisma.user.count({ where: { status: "active" } }),
      prisma.user.count({ where: { status: "inactive" } }),
    ]);

    // Get last consultation date for each user
    const enriched = await Promise.all(
      users.map(async (user) => {
        const lastConsult = await prisma.consultation.findFirst({
          where: { userId: user.id },
          orderBy: { date: "desc" },
          select: { date: true },
        });
        return {
          ...user,
          password: undefined,
          lastConsultationDate: lastConsult?.date ?? null,
        };
      })
    );

    return NextResponse.json({
      success: true,
      users: enriched,
      stats: { totalUsers, activeUsers, inactiveUsers },
    });
  } catch (error) {
    console.error("[StatBook] GET /api/super-admin/users error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load users" },
      { status: 500 }
    );
  }
}