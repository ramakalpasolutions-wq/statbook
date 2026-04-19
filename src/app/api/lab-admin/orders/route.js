/**
 * @fileoverview Lab Admin Orders API
 * GET /api/lab-admin/orders
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { startOfDay, endOfDay, parseISO } from "date-fns";

function verifyLabAdmin(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "lab_admin") return null;
  return payload;
}

export async function GET(request) {
  try {
    const payload = verifyLabAdmin(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const visitType = searchParams.get("visitType") ?? "";
    const status = searchParams.get("status") ?? "";
    const dateFrom = searchParams.get("dateFrom") ?? "";
    const dateTo = searchParams.get("dateTo") ?? "";

    const where = { labId: payload.id };
    if (visitType) where.visitType = visitType;
    if (status) where.status = status;
    if (dateFrom || dateTo) {
      where.date = {};
      if (dateFrom) where.date.gte = startOfDay(parseISO(dateFrom));
      if (dateTo) where.date.lte = endOfDay(parseISO(dateTo));
    }

    const orders = await prisma.labOrder.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, phone: true, email: true } },
        test: { select: { name: true, category: true } },
      },
    });

    const formatted = orders.map((o) => ({
      id: o.id,
      orderId: o.orderId,
      userName: o.user?.name ?? "—",
      userPhone: o.user?.phone ?? "—",
      userEmail: o.user?.email ?? "—",
      testName: o.test?.name ?? "—",
      testCategory: o.test?.category ?? "—",
      visitType: o.visitType,
      date: o.date,
      status: o.status,
      paymentStatus: o.paymentStatus,
      amount: o.amount,
      platformFee: o.platformFee,
      totalAmount: o.totalAmount,
    }));

    return NextResponse.json({
      success: true,
      orders: formatted,
      total: formatted.length,
    });
  } catch (error) {
    console.error("[StatBook] Lab orders GET error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load orders" },
      { status: 500 }
    );
  }
}