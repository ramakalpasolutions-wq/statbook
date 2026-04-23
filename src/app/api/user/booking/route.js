/**
 * @fileoverview User Booking API
 * POST /api/user/booking — Create booking + Razorpay order
 * GET  /api/user/booking — List user's bookings
 *
 * TIMEZONE FIX: All date operations use IST (UTC+5:30) aware boundaries
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import Razorpay from "razorpay";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { generateConsultationId } from "@/lib/generateId";
import { calculateFee } from "@/lib/platformFee";
import { checkSlotAvailability } from "@/lib/slots";

const MAX_PAYMENT_RETRIES = 2;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000; // UTC+5:30

// ─────────────────────────────────────────────────────────────────────────────
// TIMEZONE HELPER
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Converts a "YYYY-MM-DD" string to IST-aware UTC Date.
 * April 25 IST 00:00 = April 24 18:30:00 UTC
 *
 * @param {string} dateStr - "YYYY-MM-DD"
 * @returns {{ bookingDate: Date, dayStartUTC: Date, dayEndUTC: Date }}
 */
function buildISTDateBoundaries(dateStr) {
  const [year, month, day] = dateStr.split("-").map(Number);

  // April 25 00:00:00 IST → UTC
  const dayStartIST = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  const dayStartUTC = new Date(dayStartIST.getTime() - IST_OFFSET_MS);

  // April 25 23:59:59.999 IST → UTC
  const dayEndIST = new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));
  const dayEndUTC = new Date(dayEndIST.getTime() - IST_OFFSET_MS);

  // The booking date stored in DB = start of IST day in UTC
  const bookingDate = dayStartUTC;

  return { bookingDate, dayStartUTC, dayEndUTC };
}

// ── Zod Validation Schema ─────────────────────────────────────────────────────
const bookingSchema = z.object({
  hospitalId:  z.string().min(1, "Hospital ID required"),
  doctorId:    z.string().min(1, "Doctor ID required"),
  patientName: z.string().min(1, "Patient name required"),
  // ── FIX: Accept YYYY-MM-DD string only — no ISO with time ──────────────
  date:        z.string().regex(
    /^\d{4}-\d{2}-\d{2}$/,
    "Date must be in YYYY-MM-DD format"
  ),
  timeSlot:    z.string().min(1, "Time slot required"),
  type:        z.enum(["online", "offline"]),
  description: z.string().optional().nullable(),
  newFamilyMember: z
    .object({
      name:       z.string().min(1),
      relation:   z.string().min(1),
      age:        z.number().optional().nullable(),
      bloodGroup: z.string().optional(),
    })
    .optional()
    .nullable(),
});

// ── Auth Helper ───────────────────────────────────────────────────────────────
function verifyUser(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "user") return null;
  return payload;
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/user/booking
// ─────────────────────────────────────────────────────────────────────────────
export async function POST(request) {
  try {
    // ── Auth ────────────────────────────────────────────────────────────────
    const payload = verifyUser(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Please log in to book a consultation" },
        { status: 401 }
      );
    }

    // ── Parse & validate ────────────────────────────────────────────────────
    const body = await request.json();

    // ── Normalize date: strip time if full ISO was sent ─────────────────────
    // Frontend might send "2026-04-25T00:00:00.000Z" or "2026-04-25"
    // We only want "2026-04-25"
    if (body.date && body.date.includes("T")) {
      body.date = body.date.split("T")[0];
    }

    console.log("[booking/POST] Received date:", body.date);

    const validation = bookingSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const data = validation.data;

    // ── TIMEZONE FIX: Build IST-aware date boundaries ───────────────────────
    const { bookingDate, dayStartUTC, dayEndUTC } = buildISTDateBoundaries(data.date);

    console.log("[booking/POST] date string:", data.date);
    console.log("[booking/POST] bookingDate (UTC):", bookingDate.toISOString());
    console.log("[booking/POST] dayStartUTC:", dayStartUTC.toISOString());
    console.log("[booking/POST] dayEndUTC:", dayEndUTC.toISOString());

    // ── Validate hospital + doctor + user ───────────────────────────────────
    const [hospital, doctor, user] = await Promise.all([
      prisma.hospital.findUnique({
        where: { id: data.hospitalId, status: "active" },
      }),
      prisma.doctor.findFirst({
        where: {
          id:         data.doctorId,
          hospitalId: data.hospitalId,
          status:     "active",
        },
        include: { unavailableDates: true },
      }),
      prisma.user.findUnique({
        where: { id: payload.id },
      }),
    ]);

    if (!hospital) {
      return NextResponse.json(
        { success: false, error: "Hospital not found or inactive" },
        { status: 404 }
      );
    }

    if (!doctor) {
      return NextResponse.json(
        { success: false, error: "Doctor not found or inactive" },
        { status: 404 }
      );
    }

    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    // ── Online consult check ────────────────────────────────────────────────
    if (data.type === "online" && !hospital.onlineConsult) {
      return NextResponse.json(
        { success: false, error: "This hospital does not offer online consultations" },
        { status: 400 }
      );
    }

    // ── Get existing bookings using IST-aware boundaries ────────────────────
    const existingConsultations = await prisma.consultation.findMany({
      where: {
        doctorId: data.doctorId,
        date: {
          gte: dayStartUTC,   // ← IST-aware ✅
          lte: dayEndUTC,     // ← IST-aware ✅
        },
        paymentStatus: { in: ["paid", "pending"] },
        status:        { notIn: ["cancelled"] },
      },
      select: { timeSlot: true },
    });

    const existingSlots = existingConsultations.map((c) => c.timeSlot);
    console.log("[booking/POST] existingSlots:", existingSlots);

    // ── Slot availability check ─────────────────────────────────────────────
    const slotCheck = checkSlotAvailability({
      slot:             data.timeSlot,
      date:             bookingDate,
      existingBookings: existingSlots,
      unavailableDates: doctor.unavailableDates ?? [],
    });

    if (!slotCheck.available) {
      return NextResponse.json(
        { success: false, error: slotCheck.reason },
        { status: 409 }
      );
    }

    // ── Calculate fee ───────────────────────────────────────────────────────
    const feeBreakdown = calculateFee(doctor.consultationFee);
    const amount      = feeBreakdown.baseFee;
    const platformFee = feeBreakdown.platformFee;
    const totalAmount = feeBreakdown.totalAmount;

    // ── Create Razorpay order ───────────────────────────────────────────────
    const razorpay = new Razorpay({
      key_id:     process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    const razorpayOrder = await razorpay.orders.create({
      amount:   Math.round(totalAmount * 100),
      currency: "INR",
      receipt:  `SB_${Date.now()}`,
      notes: {
        hospitalId:  data.hospitalId,
        doctorId:    data.doctorId,
        userId:      payload.id,
        patientName: data.patientName,
      },
    });

    // ── Generate IDs + Meet link ────────────────────────────────────────────
    const consultationId = generateConsultationId();

    let meetLink = null;
    if (data.type === "online") {
      const meetCode = Math.random().toString(36).substring(2, 12);
      meetLink = `https://meet.google.com/${meetCode}`;
    }

    // ── Create consultation in DB ───────────────────────────────────────────
    const consultation = await prisma.consultation.create({
      data: {
        consultationId,
        userId:      payload.id,
        hospitalId:  data.hospitalId,
        doctorId:    data.doctorId,
        patientName: data.patientName,
        type:        data.type,
        date:        bookingDate,   // ← IST-aware UTC date ✅
        timeSlot:    data.timeSlot,
        description: data.description ?? null,
        status:       "pending",
        paymentStatus:"pending",
        paymentId:    razorpayOrder.id,
        meetLink,
        amount,
        platformFee,
        totalAmount,
        statusHistory: [
          {
            from:        null,
            to:          "pending",
            changedBy:   "user",
            changedById: payload.id,
            changedAt:   new Date().toISOString(),
          },
        ],
      },
    });

    console.log("[booking/POST] Consultation created:", consultation.id);
    console.log("[booking/POST] Stored date:", consultation.date);

    // ── Save new family member ──────────────────────────────────────────────
    if (data.newFamilyMember) {
      await prisma.user.update({
        where: { id: payload.id },
        data: {
          familyMembers: { push: data.newFamilyMember },
        },
      });
    }

    return NextResponse.json({
      success:         true,
      consultationId:  consultation.id,
      razorpayOrderId: razorpayOrder.id,
      amount,
      platformFee,
      totalAmount,
      feeBreakdown,
    });
  } catch (error) {
    console.error("[StatBook] POST /api/user/booking error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create booking. Please try again." },
      { status: 500 }
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/user/booking
// ─────────────────────────────────────────────────────────────────────────────
export async function GET(request) {
  try {
    const payload = verifyUser(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const consultations = await prisma.consultation.findMany({
      where:   { userId: payload.id },
      orderBy: { date: "desc" },
      include: {
        doctor: {
          select: {
            name:            true,
            specializations: true,
            photo:           true,
          },
        },
        hospital: {
          select: {
            name: true,
            city: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      consultations,
    });
  } catch (error) {
    console.error("[StatBook] GET /api/user/booking error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load bookings" },
      { status: 500 }
    );
  }
}