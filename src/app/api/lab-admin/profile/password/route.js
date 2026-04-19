/**
 * @fileoverview Lab Admin Change Password
 * PUT /api/lab-admin/profile/password
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken, comparePassword, hashPassword } from "@/lib/auth";

const schema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
});

export async function PUT(request) {
  try {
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
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const { currentPassword, newPassword } = validation.data;

    const lab = await prisma.lab.findUnique({
      where: { id: payload.id },
      select: { password: true },
    });

    if (!lab) {
      return NextResponse.json(
        { success: false, error: "Lab not found" },
        { status: 404 }
      );
    }

    const isValid = await comparePassword(currentPassword, lab.password);
    if (!isValid) {
      return NextResponse.json(
        { success: false, error: "Current password is incorrect" },
        { status: 401 }
      );
    }

    const hashed = await hashPassword(newPassword);
    await prisma.lab.update({
      where: { id: payload.id },
      data: { password: hashed },
    });

    return NextResponse.json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("[StatBook] Lab change password error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to change password" },
      { status: 500 }
    );
  }
}