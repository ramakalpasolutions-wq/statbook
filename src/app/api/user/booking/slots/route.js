/**
 * @fileoverview Booking Slots API
 * GET /api/user/booking/slots?doctorId=xxx&date=YYYY-MM-DD
 * 
 * TIMEZONE FIX: Use IST (UTC+5:30) aware date boundaries
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

export async function GET(request) {
  try {
    // ── Auth ──────────────────────────────────────────────────────────────
    const token   = extractToken(request);
    const payload = verifyToken(token);
    if (!payload || payload.role !== "user") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // ── Params ────────────────────────────────────────────────────────────
    const { searchParams } = new URL(request.url);
    const doctorId = searchParams.get("doctorId");
    const dateStr  = searchParams.get("date"); // e.g. "2026-04-25"

    if (!doctorId || !dateStr) {
      return NextResponse.json(
        { success: false, error: "doctorId and date are required" },
        { status: 400 }
      );
    }

    // ── TIMEZONE FIX ──────────────────────────────────────────────────────
    // dateStr = "2026-04-25" (the date user SEES in IST)
    // IST = UTC+5:30
    // So April 25 IST starts at April 24 18:30:00 UTC
    //    April 25 IST ends  at April 25 18:29:59 UTC
    //
    // We parse the date parts manually and build IST boundaries

    const [year, month, day] = dateStr.split("-").map(Number);

    // April 25 00:00:00 IST = April 24 18:30:00 UTC
    const ISTOffsetMs = 5.5 * 60 * 60 * 1000; // 5h30m in ms

    // Start of day in IST → convert to UTC
    const dayStartIST = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
    const dayStartUTC = new Date(dayStartIST.getTime() - ISTOffsetMs);

    // End of day in IST → convert to UTC
    const dayEndIST = new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));
    const dayEndUTC = new Date(dayEndIST.getTime() - ISTOffsetMs);

    console.log(`[slots/route] doctorId: ${doctorId}`);
    console.log(`[slots/route] dateStr (IST): ${dateStr}`);
    console.log(`[slots/route] dayStartUTC: ${dayStartUTC.toISOString()}`);
    console.log(`[slots/route] dayEndUTC:   ${dayEndUTC.toISOString()}`);

    // ── Query DB ──────────────────────────────────────────────────────────
    const bookings = await prisma.consultation.findMany({
      where: {
        doctorId,
        date: {
          gte: dayStartUTC,
          lte: dayEndUTC,
        },
        paymentStatus: { in: ["paid", "pending"] },
        status:        { notIn: ["cancelled"] },
      },
      select: {
        timeSlot:      true,
        paymentStatus: true,
        status:        true,
        date:          true,
      },
    });

    console.log(`[slots/route] Raw bookings from DB:`, bookings);

    // ── Normalize slot strings ────────────────────────────────────────────
    const bookedSlots = bookings.map((b) => b.timeSlot.trim().toUpperCase());
    console.log(`[slots/route] bookedSlots:`, bookedSlots);

    return NextResponse.json({
      success: true,
      bookedSlots,
      debug: {
        doctorId,
        dateStr,
        dayStartUTC: dayStartUTC.toISOString(),
        dayEndUTC:   dayEndUTC.toISOString(),
        totalFound:  bookings.length,
        bookedSlots,
      },
    });
  } catch (error) {
    console.error("[slots/route] Error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}