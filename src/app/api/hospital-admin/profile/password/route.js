/**
 * @fileoverview Hospital Admin Change Password API
 * PUT /api/hospital-admin/profile/password
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken, comparePassword, hashPassword } from "@/lib/auth";

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
});

export async function PUT(request) {
  try {
    const token = extractToken(request);
    const payload = verifyToken(token);
    if (!payload || payload.role !== "hospital_admin") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = passwordSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const { currentPassword, newPassword } = validation.data;

    const hospital = await prisma.hospital.findUnique({
      where: { id: payload.id },
      select: { password: true },
    });

    if (!hospital) {
      return NextResponse.json(
        { success: false, error: "Hospital not found" },
        { status: 404 }
      );
    }

    const isValid = await comparePassword(currentPassword, hospital.password);
    if (!isValid) {
      return NextResponse.json(
        { success: false, error: "Current password is incorrect" },
        { status: 401 }
      );
    }

    const hashedNew = await hashPassword(newPassword);

    await prisma.hospital.update({
      where: { id: payload.id },
      data: { password: hashedNew },
    });

    return NextResponse.json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("[StatBook] Change password error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to change password" },
      { status: 500 }
    );
  }
}