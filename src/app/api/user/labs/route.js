/**
 * @fileoverview User Labs API
 * GET /api/user/labs — Returns all active labs with their active tests.
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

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
    const search = searchParams.get("search") ?? "";
    const city = searchParams.get("city") ?? "";
    const category = searchParams.get("category") ?? "";

    const where = { status: "active" };
    if (city) where.city = { contains: city, mode: "insensitive" };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { city: { contains: search, mode: "insensitive" } },
        { state: { contains: search, mode: "insensitive" } },
      ];
    }

    const labs = await prisma.lab.findMany({
      where,
      orderBy: { lastActiveAt: "desc" },
      include: {
        tests: {
          where: {
            status: "active",
            ...(category ? { category } : {}),
          },
          orderBy: { price: "asc" },
          select: {
            id: true,
            testId: true,
            name: true,
            category: true,
            description: true,
            price: true,
            homeVisit: true,
            turnaroundHours: true,
            status: true,
          },
        },
        _count: {
          select: { tests: { where: { status: "active" } } },
        },
      },
    });

    const sanitized = labs.map((lab) => ({
      id: lab.id,
      labId: lab.labId,
      name: lab.name,
      address: lab.address,
      city: lab.city,
      district: lab.district,
      state: lab.state,
      phone: lab.phone,
      logo: lab.logo,
      latitude: lab.latitude,
      longitude: lab.longitude,
      tests: lab.tests,
      _count: lab._count,
    }));

    return NextResponse.json({ success: true, labs: sanitized });
  } catch (error) {
    console.error("[StatBook] User labs error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load labs" },
      { status: 500 }
    );
  }
}