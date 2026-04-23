/**
 * @fileoverview Lab Order API
 * POST /api/user/labs/order — Create lab order + Razorpay order
 * GET  /api/user/labs/order — List user's lab orders
 * StatBook — Your Health, Instantly Booked
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import Razorpay from "razorpay";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { generateOrderId } from "@/lib/generateId";
import { calculateFee } from "@/lib/platformFee";

// ── IST Timezone Helper ───────────────────────────────────────────────────────
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000; // UTC+5:30

/**
 * Converts "YYYY-MM-DD" string to IST-aware UTC Date.
 * April 25 IST 00:00 = April 24 18:30:00 UTC
 * @param {string} dateStr - "YYYY-MM-DD"
 * @returns {Date}
 */
function buildISTDate(dateStr) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const istMidnight = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  return new Date(istMidnight.getTime() - IST_OFFSET_MS);
}

// ── Zod Schema ────────────────────────────────────────────────────────────────
const orderSchema = z.object({
  labId:     z.string().min(1, "Lab ID required"),
  testId:    z.string().min(1, "Test ID required"),
  visitType: z.enum(["lab", "home"]),
  date:      z.string().min(1, "Date required"),
  time:      z.string().min(1, "Time required"),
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
// POST /api/user/labs/order
// ─────────────────────────────────────────────────────────────────────────────
export async function POST(request) {
  try {
    // ── Auth ────────────────────────────────────────────────────────────────
    const payload = verifyUser(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Please log in to book a lab test" },
        { status: 401 }
      );
    }

    // ── Parse body ───────────────────────────────────────────────────────────
    const body = await request.json();

    // Strip time if full ISO was accidentally sent
    if (body.date && body.date.includes("T")) {
      body.date = body.date.split("T")[0];
    }

    // ── Validate ─────────────────────────────────────────────────────────────
    const validation = orderSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const data = validation.data;

    // ── Build IST-aware booking date ─────────────────────────────────────────
    const bookingDate = buildISTDate(data.date);

    console.log("[labs/order] date string:", data.date);
    console.log("[labs/order] bookingDate UTC:", bookingDate.toISOString());

    // ── Verify user ───────────────────────────────────────────────────────────
    const user = await prisma.user.findUnique({
      where: { id: payload.id },
    });
    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    // ── Verify lab ────────────────────────────────────────────────────────────
    const lab = await prisma.lab.findFirst({
      where: { id: data.labId, status: "active" },
    });
    if (!lab) {
      return NextResponse.json(
        { success: false, error: "Lab not found or inactive" },
        { status: 404 }
      );
    }

    // ── Verify test belongs to this lab ───────────────────────────────────────
    const test = await prisma.labTest.findFirst({
      where: {
        id:     data.testId,
        labId:  data.labId,
        status: "active",
      },
    });
    if (!test) {
      return NextResponse.json(
        { success: false, error: "Test not found or inactive" },
        { status: 404 }
      );
    }

    // ── Check home visit eligibility ──────────────────────────────────────────
    if (data.visitType === "home" && !test.homeVisit) {
      return NextResponse.json(
        { success: false, error: "This test does not support home visits" },
        { status: 400 }
      );
    }

    // ── Calculate fee ─────────────────────────────────────────────────────────
    const feeBreakdown = calculateFee(test.price);

    // ✅ All 3 fee fields — amount was missing before, causing the crash
    const amount      = feeBreakdown.baseFee;      // base test price ₹
    const platformFee = feeBreakdown.platformFee;  // StatBook fee ₹
    const totalAmount = feeBreakdown.totalAmount;  // total user pays ₹

    console.log("[labs/order] fee:", { amount, platformFee, totalAmount });

    // ── Create Razorpay order ─────────────────────────────────────────────────
    const razorpay = new Razorpay({
      key_id:     process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    const razorpayOrder = await razorpay.orders.create({
      amount:   Math.round(totalAmount * 100),
      currency: "INR",
      receipt:  `SB_LAB_${Date.now()}`,
      notes: {
        labId:  data.labId,
        testId: data.testId,
        userId: payload.id,
      },
    });

    // ── Generate order ID ─────────────────────────────────────────────────────
    const orderId = generateOrderId();

    // ── Create lab order in DB ────────────────────────────────────────────────
    // ✅ FIX: amount field is now included — this was the crash
    const labOrder = await prisma.labOrder.create({
      data: {
        orderId,
        userId:        payload.id,
        labId:         data.labId,
        testId:        data.testId,
        visitType:     data.visitType,
        date:          bookingDate,
        status:        "pending",
        paymentId:     razorpayOrder.id,
        paymentStatus: "pending",
        amount,        // ✅ base test price — THIS WAS MISSING
        platformFee,   // ✅ StatBook fee
        totalAmount,   // ✅ total user pays
      },
    });

    console.log("[labs/order] Created order:", labOrder.id);

    return NextResponse.json({
      success:         true,
      orderId:         labOrder.id,
      razorpayOrderId: razorpayOrder.id,
      amount,
      platformFee,
      totalAmount,
      feeBreakdown,
    });
  } catch (error) {
    console.error("[StatBook] Lab order error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to create lab order. Please try again.",
      },
      { status: 500 }
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/user/labs/order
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

    const orders = await prisma.labOrder.findMany({
      where:   { userId: payload.id },
      orderBy: { date: "desc" },
      include: {
        lab: {
          select: {
            name:  true,
            city:  true,
            phone: true,
          },
        },
        test: {
          select: {
            name:            true,
            category:        true,
            turnaroundHours: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error("[StatBook] GET lab orders error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load orders" },
      { status: 500 }
    );
  }
}