/**
 * @fileoverview Lab Admin Tests API
 * GET  /api/lab-admin/tests — list tests
 * POST /api/lab-admin/tests — create test
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { generateTestId } from "@/lib/generateId";

function verifyLabAdmin(request) {
  const token = extractToken(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || payload.role !== "lab_admin") return null;
  return payload;
}

const createTestSchema = z.object({
  name: z.string().min(2),
  category: z.string().min(1),
  description: z.string().optional().nullable(),
  price: z.number().min(1),
  homeVisit: z.boolean().default(false),
  turnaroundHours: z.number().min(1),
});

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
    const category = searchParams.get("category") ?? "";

    const where = { labId: payload.id };
    if (category) where.category = category;

    const tests = await prisma.labTest.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, tests });
  } catch (error) {
    console.error("[StatBook] Lab tests GET error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load tests" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const payload = verifyLabAdmin(request);
    if (!payload) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = createTestSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const data = validation.data;
    const testId = generateTestId();

    const test = await prisma.labTest.create({
      data: {
        testId,
        labId: payload.id,
        name: data.name,
        category: data.category,
        description: data.description ?? null,
        price: data.price,
        homeVisit: data.homeVisit,
        turnaroundHours: data.turnaroundHours,
        status: "active",
      },
    });

    return NextResponse.json({ success: true, test }, { status: 201 });
  } catch (error) {
    console.error("[StatBook] Lab tests POST error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create test" },
      { status: 500 }
    );
  }
}