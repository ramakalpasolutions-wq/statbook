/**
 * @fileoverview Super Admin Doctors API
 * GET /api/super-admin/doctors
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

export async function GET(request) {
  try {
    const token = extractToken(request);
    const payload = verifyToken(token);
    if (!payload || payload.role !== "super_admin") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const [doctors, totalDoctors, totalConsultations, onlineConsultations, inPersonConsultations] =
      await Promise.all([
        prisma.doctor.findMany({
          orderBy: { createdAt: "desc" },
          include: {
            hospital: { select: { id: true, hospitalId: true, name: true } },
            _count: { select: { consultations: true } },
          },
        }),
        prisma.doctor.count(),
        prisma.consultation.count(),
        prisma.consultation.count({ where: { type: "online" } }),
        prisma.consultation.count({ where: { type: "offline" } }),
      ]);

    const enriched = await Promise.all(
      doctors.map(async (doc) => {
        const [cancelledCount, rescheduledCount] = await Promise.all([
          prisma.consultation.count({ where: { doctorId: doc.id, status: "cancelled" } }),
          prisma.consultation.count({ where: { doctorId: doc.id, status: "rescheduled" } }),
        ]);
        return {
          ...doc,
          password: undefined,
          cancelledCount,
          rescheduledCount,
        };
      })
    );

    return NextResponse.json({
      success: true,
      doctors: enriched,
      stats: { totalDoctors, totalConsultations, onlineConsultations, inPersonConsultations },
    });
  } catch (error) {
    console.error("[StatBook] GET /api/super-admin/doctors error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load doctors" },
      { status: 500 }
    );
  }
}