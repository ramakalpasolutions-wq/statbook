/**
 * @fileoverview User Profile API — Complete Fixed
 * GET /api/user/profile
 * PUT /api/user/profile
 * StatBook — Your Health, Instantly Booked
 *
 * @module api/user/profile
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

export async function GET(request) {
  try {
    const token = extractToken(request);

    if (!token) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);

    if (!payload || payload.role !== "user") {
      return NextResponse.json(
        {
          success: false,
          error: `Unauthorized. Got role: ${payload?.role ?? "none"}`,
        },
        { status: 401 }
      );
    }

    // Try by ID first, then email
    let user = await prisma.user.findUnique({
      where: { id: payload.id },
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
        _count: {
          select: {
            consultations: true,
            labOrders: true,
          },
        },
      },
    });

    if (!user) {
      user = await prisma.user.findUnique({
        where: { email: payload.email },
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
          _count: {
            select: {
              consultations: true,
              labOrders: true,
            },
          },
        },
      });
    }

    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, user });
  } catch (err) {
    console.error(
      "[StatBook] /api/user/profile GET error:",
      err.message
    );
    return NextResponse.json(
      { success: false, error: `Profile error: ${err.message}` },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const token = extractToken(request);
    const payload = verifyToken(token);

    if (!payload || payload.role !== "user") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();

    const allowedFields = ["name", "phone", "avatar", "familyMembers"];
    const updateData = {};
    allowedFields.forEach((field) => {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    });

    // Find user by id or email
    let existingUser = await prisma.user.findUnique({
      where: { id: payload.id },
      select: { id: true },
    });

    if (!existingUser) {
      existingUser = await prisma.user.findUnique({
        where: { email: payload.email },
        select: { id: true },
      });
    }

    if (!existingUser) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: existingUser.id },
      data: updateData,
      select: {
        id: true,
        userId: true,
        name: true,
        email: true,
        phone: true,
        avatar: true,
        familyMembers: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (err) {
    console.error(
      "[StatBook] /api/user/profile PUT error:",
      err.message
    );
    return NextResponse.json(
      { success: false, error: `Update error: ${err.message}` },
      { status: 500 }
    );
  }
}