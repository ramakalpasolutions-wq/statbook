/**
 * @fileoverview User Booking API
 * POST /api/user/booking — Create booking + Razorpay order
 * GET  /api/user/booking — List user's bookings
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import Razorpay from "razorpay";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { generateConsultationId } from "@/lib/generateId";
import { calculateFee } from "@/lib/platformFee";
import { checkSlotAvailability } from "@/lib/slots";
import { parseISO, startOfDay, endOfDay } from "date-fns";

const MAX_PAYMENT_RETRIES = 2;

const bookingSchema = z.object({
  hospitalId: z.string().min(1, "Hospital ID required"),
  doctorId: z.string().min(1, "Doctor ID required"),
  patientName: z.string().min(1, "Patient name required"),
  date: z.string().min(1, "Date required"),
  timeSlot: z.string().min(1, "Time slot required"),
  type: z.enum(["online", "offline"]),
  description: z.string().optional().nullable(),
  newFamilyMember: z.object({
    name: z.string().min(1),
    relation: z.string().min(1),
    age: z.number().optional().nullable(),
    bloodGroup: z.string().optional(),
  }).optional().nullable(),
});

function verifyUser(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "user") return null;
  return payload;
}

/**
 * POST /api/user/booking
 * Creates a pending consultation and Razorpay order.
 */
export async function POST(request) {
  try {
    const payload = verifyUser(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Please log in to book a consultation" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = bookingSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const data = validation.data;
    const bookingDate = parseISO(data.date);

    // ── Validate hospital + doctor exist ───────────────────────────────────

    const [hospital, doctor, user] = await Promise.all([
      prisma.hospital.findUnique({
        where: { id: data.hospitalId, status: "active" },
      }),
      prisma.doctor.findFirst({
        where: {
          id: data.doctorId,
          hospitalId: data.hospitalId,
          status: "active",
        },
        include: {
          unavailableDates: true,
        },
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

    // ── Check online consult availability ──────────────────────────────────

    if (data.type === "online" && !hospital.onlineConsult) {
      return NextResponse.json(
        {
          success: false,
          error: "This hospital does not offer online consultations",
        },
        { status: 400 }
      );
    }

    // ── Get existing bookings for slot validation ───────────────────────────

    const dayStart = startOfDay(bookingDate);
    const dayEnd = endOfDay(bookingDate);

    const existingConsultations = await prisma.consultation.findMany({
      where: {
        doctorId: data.doctorId,
        date: { gte: dayStart, lte: dayEnd },
        paymentStatus: { in: ["paid", "pending"] },
        status: { notIn: ["cancelled"] },
      },
      select: { timeSlot: true },
    });

    const existingSlots = existingConsultations.map((c) => c.timeSlot);

    // ── Validate slot availability ─────────────────────────────────────────

    const slotCheck = checkSlotAvailability({
      slot: data.timeSlot,
      date: bookingDate,
      existingBookings: existingSlots,
      unavailableDates: doctor.unavailableDates ?? [],
    });

    if (!slotCheck.available) {
      return NextResponse.json(
        { success: false, error: slotCheck.reason },
        { status: 409 }
      );
    }

    // ── Calculate fee ──────────────────────────────────────────────────────

    const feeBreakdown = calculateFee(doctor.consultationFee);

    // ── Create Razorpay order ──────────────────────────────────────────────

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    const amountInPaise = Math.round(feeBreakdown.totalAmount * 100);

    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `SB_${Date.now()}`,
      notes: {
        hospitalId: data.hospitalId,
        doctorId: data.doctorId,
        userId: payload.id,
        patientName: data.patientName,
      },
    });

    // ── Create pending consultation ────────────────────────────────────────

    const consultationId = generateConsultationId();

    // Generate Google Meet link for online consultations
    let meetLink = null;
    if (data.type === "online") {
      // In production, integrate with Google Calendar API
      // For now, generate a placeholder Meet link
      const meetCode = Math.random().toString(36).substring(2, 12);
      meetLink = `https://meet.google.com/${meetCode}`;
    }

    const consultation = await prisma.consultation.create({
      data: {
        consultationId,
        userId: payload.id,
        hospitalId: data.hospitalId,
        doctorId: data.doctorId,
        patientName: data.patientName,
        type: data.type,
        date: bookingDate,
        timeSlot: data.timeSlot,
        description: data.description ?? null,
        status: "pending",
        paymentStatus: "pending",
        paymentId: razorpayOrder.id,
        meetLink,
        amount: feeBreakdown.baseAmount,
        platformFee: feeBreakdown.platformFee,
        totalAmount: feeBreakdown.totalAmount,
        statusHistory: [
          {
            from: null,
            to: "pending",
            changedBy: "user",
            changedById: payload.id,
            changedAt: new Date().toISOString(),
          },
        ],
      },
    });

    // ── Save new family member if provided ─────────────────────────────────

    if (data.newFamilyMember) {
      await prisma.user.update({
        where: { id: payload.id },
        data: {
          familyMembers: {
            push: data.newFamilyMember,
          },
        },
      });
    }

    return NextResponse.json({
      success: true,
      consultationId: consultation.id,
      razorpayOrderId: razorpayOrder.id,
      totalAmount: feeBreakdown.totalAmount,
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

/**
 * GET /api/user/booking
 * Returns the user's consultation history.
 */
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
      where: { userId: payload.id },
      orderBy: { date: "desc" },
      include: {
        doctor: { select: { name: true, specializations: true, photo: true } },
        hospital: { select: { name: true, city: true } },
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