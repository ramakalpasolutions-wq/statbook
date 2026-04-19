/**
 * @fileoverview Hospital Admin Profile API — Complete Fixed
 * GET /api/hospital-admin/profile
 * PUT /api/hospital-admin/profile
 * StatBook — Your Health, Instantly Booked
 *
 * @module api/hospital-admin/profile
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

    if (!payload || payload.role !== "hospital_admin") {
      return NextResponse.json(
        {
          success: false,
          error: `Unauthorized. Got role: ${payload?.role ?? "none"}`,
        },
        { status: 401 }
      );
    }

    // Try by ID first, then by email
    let hospital = await prisma.hospital.findUnique({
      where: { id: payload.id },
      select: {
        id: true,
        hospitalId: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        city: true,
        district: true,
        state: true,
        type: true,
        status: true,
        logo: true,
        onlineConsult: true,
        timings: true,
        website: true,
        description: true,
        facilities: true,
        bankDetails: true,
        locationLink: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!hospital) {
      // Fallback: find by email
      hospital = await prisma.hospital.findUnique({
        where: { email: payload.email },
        select: {
          id: true,
          hospitalId: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          city: true,
          district: true,
          state: true,
          type: true,
          status: true,
          logo: true,
          onlineConsult: true,
          timings: true,
          website: true,
          description: true,
          facilities: true,
          bankDetails: true,
          locationLink: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    }

    if (!hospital) {
      return NextResponse.json(
        { success: false, error: "Hospital not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, hospital });
  } catch (err) {
    console.error(
      "[StatBook] /api/hospital-admin/profile GET error:",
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

    if (!payload || payload.role !== "hospital_admin") {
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
      "type",
      "website",
      "description",
      "facilities",
      "timings",
      "onlineConsult",
      "bankDetails",
      "locationLink",
      "logo",
    ];

    const updateData = {};
    allowedFields.forEach((field) => {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    });

    // Find hospital by id or email
    let existingHospital = await prisma.hospital.findUnique({
      where: { id: payload.id },
      select: { id: true },
    });

    if (!existingHospital) {
      existingHospital = await prisma.hospital.findUnique({
        where: { email: payload.email },
        select: { id: true },
      });
    }

    if (!existingHospital) {
      return NextResponse.json(
        { success: false, error: "Hospital not found" },
        { status: 404 }
      );
    }

    const updated = await prisma.hospital.update({
      where: { id: existingHospital.id },
      data: updateData,
      select: {
        id: true,
        hospitalId: true,
        name: true,
        email: true,
        status: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ success: true, hospital: updated });
  } catch (err) {
    console.error(
      "[StatBook] /api/hospital-admin/profile PUT error:",
      err.message
    );
    return NextResponse.json(
      { success: false, error: `Update error: ${err.message}` },
      { status: 500 }
    );
  }
}