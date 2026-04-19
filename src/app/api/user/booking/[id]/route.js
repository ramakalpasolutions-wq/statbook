/**
 * @fileoverview User Booking Detail — Fixed for Next.js 15
 * GET /api/user/booking/[id]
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

    if (!payload || payload.role !== "user") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Consultation ID required" },
        { status: 400 }
      );
    }

    const consultation = await prisma.consultation.findFirst({
      where: { id, userId: payload.id },
      include: {
        doctor: {
          select: {
            name: true,
            specializations: true,
            photo: true,
            phone: true,
          },
        },
        hospital: {
          select: {
            name: true,
            city: true,
            state: true,
            phone: true,
            address: true,
          },
        },
      },
    });

    if (!consultation) {
      // Try finding by email-based user lookup
      const user = await prisma.user.findUnique({
        where: { email: payload.email },
        select: { id: true },
      });

      if (user) {
        const consultationByUser = await prisma.consultation.findFirst({
          where: { id, userId: user.id },
          include: {
            doctor: {
              select: {
                name: true,
                specializations: true,
                photo: true,
                phone: true,
              },
            },
            hospital: {
              select: {
                name: true,
                city: true,
                state: true,
                phone: true,
                address: true,
              },
            },
          },
        });

        if (consultationByUser) {
          return NextResponse.json({
            success: true,
            consultation: consultationByUser,
          });
        }
      }

      return NextResponse.json(
        { success: false, error: "Consultation not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, consultation });
  } catch (error) {
    console.error("[StatBook] GET /api/user/booking/[id] error:", error.message);
    return NextResponse.json(
      { success: false, error: `Failed to load consultation: ${error.message}` },
      { status: 500 }
    );
  }
}