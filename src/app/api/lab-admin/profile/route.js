/**
 * @fileoverview Lab Admin Profile API — Complete Fixed
 * GET /api/lab-admin/profile
 * PUT /api/lab-admin/profile
 * StatBook — Your Health, Instantly Booked
 *
 * @module api/lab-admin/profile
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

    if (!payload || payload.role !== "lab_admin") {
      return NextResponse.json(
        {
          success: false,
          error: `Unauthorized. Got role: ${payload?.role ?? "none"}`,
        },
        { status: 401 }
      );
    }

    // Try by ID first, then email
    let lab = await prisma.lab.findUnique({
      where: { id: payload.id },
      select: {
        id: true,
        labId: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        city: true,
        district: true,
        state: true,
        status: true,
        logo: true,
        bankDetails: true,
        latitude: true,
        longitude: true,
        lastActiveAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!lab) {
      lab = await prisma.lab.findUnique({
        where: { email: payload.email },
        select: {
          id: true,
          labId: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          city: true,
          district: true,
          state: true,
          status: true,
          logo: true,
          bankDetails: true,
          latitude: true,
          longitude: true,
          lastActiveAt: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    }

    if (!lab) {
      return NextResponse.json(
        { success: false, error: "Lab not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, lab });
  } catch (err) {
    console.error(
      "[StatBook] /api/lab-admin/profile GET error:",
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

    if (!payload || payload.role !== "lab_admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();

    const allowedFields = [
      "name",
      "phone",
      "address",
      "city",
      "district",
      "state",
      "logo",
      "bankDetails",
      "latitude",
      "longitude",
    ];

    const updateData = {};
    allowedFields.forEach((field) => {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    });

    // Find lab by id or email
    let existingLab = await prisma.lab.findUnique({
      where: { id: payload.id },
      select: { id: true },
    });

    if (!existingLab) {
      existingLab = await prisma.lab.findUnique({
        where: { email: payload.email },
        select: { id: true },
      });
    }

    if (!existingLab) {
      return NextResponse.json(
        { success: false, error: "Lab not found" },
        { status: 404 }
      );
    }

    const updated = await prisma.lab.update({
      where: { id: existingLab.id },
      data: {
        ...updateData,
        lastActiveAt: new Date(),
      },
      select: {
        id: true,
        labId: true,
        name: true,
        email: true,
        status: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ success: true, lab: updated });
  } catch (err) {
    console.error(
      "[StatBook] /api/lab-admin/profile PUT error:",
      err.message
    );
    return NextResponse.json(
      { success: false, error: `Update error: ${err.message}` },
      { status: 500 }
    );
  }
}