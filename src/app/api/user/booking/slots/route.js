/**
 * @fileoverview Booking Slots API
 * GET /api/user/booking/slots?doctorId=xxx&date=YYYY-MM-DD
 * Returns booked slots for a doctor on a specific date.
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { startOfDay, endOfDay, parseISO } from "date-fns";

export async function GET(request) {
  try {
    const token = extractToken(request);
    const payload = verifyToken(token);
    if (!payload || payload.role !== "user") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const doctorId = searchParams.get("doctorId");
    const dateStr = searchParams.get("date");

    if (!doctorId || !dateStr) {
      return NextResponse.json(
        { success: false, error: "doctorId and date are required" },
        { status: 400 }
      );
    }

    const date = parseISO(dateStr);

    const bookings = await prisma.consultation.findMany({
      where: {
        doctorId,
        date: {
          gte: startOfDay(date),
          lte: endOfDay(date),
        },
        paymentStatus: { in: ["paid", "pending"] },
        status: { notIn: ["cancelled"] },
      },
      select: { timeSlot: true },
    });

    return NextResponse.json({
      success: true,
      bookedSlots: bookings.map((b) => b.timeSlot),
    });
  } catch (error) {
    console.error("[StatBook] Booking slots error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch slots" },
      { status: 500 }
    );
  }
}