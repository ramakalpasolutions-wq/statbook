/**
 * @fileoverview Lab Order API
 * POST /api/user/labs/order — Create lab order + Razorpay order
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import Razorpay from "razorpay";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { generateOrderId } from "@/lib/generateId";
import { calculateFee } from "@/lib/platformFee";
import { parseISO } from "date-fns";

const orderSchema = z.object({
  labId: z.string().min(1),
  testId: z.string().min(1),
  visitType: z.enum(["home", "lab"]),
  date: z.string().min(1),
});

function verifyUser(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "user") return null;
  return payload;
}

export async function POST(request) {
  try {
    const payload = verifyUser(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = orderSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const data = validation.data;

    // Validate lab + test
    const [lab, test] = await Promise.all([
      prisma.lab.findUnique({
        where: { id: data.labId, status: "active" },
      }),
      prisma.labTest.findFirst({
        where: { id: data.testId, labId: data.labId, status: "active" },
      }),
    ]);

    if (!lab) {
      return NextResponse.json(
        { success: false, error: "Lab not found" },
        { status: 404 }
      );
    }

    if (!test) {
      return NextResponse.json(
        { success: false, error: "Test not found" },
        { status: 404 }
      );
    }

    if (data.visitType === "home" && !test.homeVisit) {
      return NextResponse.json(
        { success: false, error: "This test does not support home visits" },
        { status: 400 }
      );
    }

    // Calculate fee
    const feeBreakdown = calculateFee(test.price);

    // Create Razorpay order
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(feeBreakdown.totalAmount * 100),
      currency: "INR",
      receipt: `LAB_${Date.now()}`,
      notes: {
        labId: data.labId,
        testId: data.testId,
        userId: payload.id,
      },
    });

    // Create pending lab order
    const orderId = generateOrderId();

    const labOrder = await prisma.labOrder.create({
      data: {
        orderId,
        userId: payload.id,
        labId: data.labId,
        testId: data.testId,
        visitType: data.visitType,
        date: parseISO(data.date),
        status: "pending",
        paymentId: razorpayOrder.id,
        paymentStatus: "pending",
        amount: feeBreakdown.baseAmount,
        platformFee: feeBreakdown.platformFee,
        totalAmount: feeBreakdown.totalAmount,
      },
    });

    // Update lab lastActiveAt
    await prisma.lab.update({
      where: { id: data.labId },
      data: { lastActiveAt: new Date() },
    });

    return NextResponse.json({
      success: true,
      orderId: labOrder.id,
      razorpayOrderId: razorpayOrder.id,
      totalAmount: feeBreakdown.totalAmount,
    });
  } catch (error) {
    console.error("[StatBook] Lab order error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create order" },
      { status: 500 }
    );
  }
}