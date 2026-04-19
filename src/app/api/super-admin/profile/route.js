/**
 * @fileoverview Super Admin Profile API — Complete Fixed
 * GET /api/super-admin/profile
 * StatBook — Your Health, Instantly Booked
 *
 * @module api/super-admin/profile
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

export async function GET(request) {
  try {
    const token = extractToken(request);

    if (!token) {
      return NextResponse.json(
        { success: false, error: "No token found" },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);

    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Invalid token" },
        { status: 401 }
      );
    }

    if (payload.role !== "super_admin") {
      return NextResponse.json(
        { success: false, error: "Forbidden — super_admin only" },
        { status: 403 }
      );
    }

    const admin = await prisma.superAdmin.findUnique({
      where: { id: payload.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!admin) {
      // Try finding by email as fallback
      const adminByEmail = await prisma.superAdmin.findUnique({
        where: { email: payload.email },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          avatar: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!adminByEmail) {
        return NextResponse.json(
          { success: false, error: "Admin not found in database" },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, admin: adminByEmail });
    }

    return NextResponse.json({ success: true, admin });
  } catch (err) {
    console.error("[StatBook] /api/super-admin/profile error:", err.message);
    return NextResponse.json(
      {
        success: false,
        error: `Profile error: ${err.message}`,
      },
      { status: 500 }
    );
  }
}