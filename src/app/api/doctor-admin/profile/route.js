/**
 * @fileoverview Doctor Admin Profile API — Complete Fixed
 * GET /api/doctor-admin/profile
 * PUT /api/doctor-admin/profile
 * StatBook — Your Health, Instantly Booked
 *
 * @module api/doctor-admin/profile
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

    if (!payload || payload.role !== "doctor_admin") {
      return NextResponse.json(
        {
          success: false,
          error: `Unauthorized. Got role: ${payload?.role ?? "none"}`,
        },
        { status: 401 }
      );
    }

    // Try by ID first, then by email
    let doctor = await prisma.doctor.findUnique({
      where: { id: payload.id },
      include: {
        hospital: {
          select: {
            id: true,
            hospitalId: true,
            name: true,
            city: true,
            state: true,
          },
        },
      },
    });

    if (!doctor) {
      doctor = await prisma.doctor.findUnique({
        where: { email: payload.email },
        include: {
          hospital: {
            select: {
              id: true,
              hospitalId: true,
              name: true,
              city: true,
              state: true,
            },
          },
        },
      });
    }

    if (!doctor) {
      return NextResponse.json(
        { success: false, error: "Doctor not found" },
        { status: 404 }
      );
    }

    // Remove password from response
    const { password: _password, ...doctorData } = doctor;

    return NextResponse.json({ success: true, doctor: doctorData });
  } catch (err) {
    console.error(
      "[StatBook] /api/doctor-admin/profile GET error:",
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

    if (!payload || payload.role !== "doctor_admin") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();

    const allowedFields = [
      "specializations",
      "experience",
      "phone",
      "address",
      "qualification",
      "dutyType",
      "dutyStart",
      "dutyEnd",
      "consultationFee",
      "bloodGroup",
      "photo",
    ];

    const updateData = {};
    allowedFields.forEach((field) => {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    });

    // Find doctor by id or email
    let existingDoctor = await prisma.doctor.findUnique({
      where: { id: payload.id },
      select: { id: true },
    });

    if (!existingDoctor) {
      existingDoctor = await prisma.doctor.findUnique({
        where: { email: payload.email },
        select: { id: true },
      });
    }

    if (!existingDoctor) {
      return NextResponse.json(
        { success: false, error: "Doctor not found" },
        { status: 404 }
      );
    }

    const updated = await prisma.doctor.update({
      where: { id: existingDoctor.id },
      data: updateData,
      select: {
        id: true,
        doctorId: true,
        name: true,
        email: true,
        status: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ success: true, doctor: updated });
  } catch (err) {
    console.error(
      "[StatBook] /api/doctor-admin/profile PUT error:",
      err.message
    );
    return NextResponse.json(
      { success: false, error: `Update error: ${err.message}` },
      { status: 500 }
    );
  }
}