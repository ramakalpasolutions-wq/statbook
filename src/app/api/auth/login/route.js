/**
 * @fileoverview StatBook Login API Route
 *
 * POST /api/auth/login
 *
 * Flow:
 * 1. Validate input with Zod
 * 2. Search across ALL role tables (SuperAdmin, Hospital, Doctor, Lab, User)
 * 3. Verify password with bcrypt
 * 4. Sign JWT with role in payload
 * 5. Set httpOnly cookie
 * 6. Return role + redirect path
 *
 * RULE: User NEVER selects their role. System detects it from DB.
 *
 * @module api/auth/login
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { comparePassword, signToken, getRoleRedirect } from "@/lib/auth";

// ── Zod Schema ────────────────────────────────────────────────────────────────

const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Invalid email format")
    .transform((v) => v.trim().toLowerCase()),
  password: z
    .string()
    .min(1, "Password is required")
    .min(6, "Password must be at least 6 characters"),
});

// ── Cookie Config ─────────────────────────────────────────────────────────────

const COOKIE_NAME = "statbook_token";
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 60 * 60 * 24 * 7, // 7 days in seconds
  path: "/",
};

/**
 * Searches all role tables for a matching email.
 * Returns user data and their role if found.
 *
 * @param {string} email - Normalized email address
 * @returns {Promise<{user: Object, role: string} | null>}
 */
async function findUserByEmail(email) {
  // ── 1. Check SuperAdmin ────────────────────────────────────────────────────
  const superAdmin = await prisma.superAdmin.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      name: true,
      password: true,
      phone: true,
      avatar: true,
    },
  });

  if (superAdmin) {
    return { user: superAdmin, role: "super_admin" };
  }

  // ── 2. Check Hospital (Hospital Admin) ────────────────────────────────────
  const hospital = await prisma.hospital.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      name: true,
      password: true,
      hospitalId: true,
      status: true,
      logo: true,
    },
  });

  if (hospital) {
    if (hospital.status === "inactive") {
      return { user: null, role: "hospital_admin", inactive: true };
    }
    return {
      user: {
        ...hospital,
        // hospitalId is the entity ref for middleware to use
        entityId: hospital.hospitalId,
        dbId: hospital.id,
      },
      role: "hospital_admin",
    };
  }

  // ── 3. Check Doctor (Doctor Admin) ────────────────────────────────────────
  const doctor = await prisma.doctor.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      name: true,
      password: true,
      doctorId: true,
      hospitalId: true,
      status: true,
      photo: true,
      specializations: true,
    },
  });

  if (doctor) {
    if (doctor.status === "inactive") {
      return { user: null, role: "doctor_admin", inactive: true };
    }
    return {
      user: {
        ...doctor,
        entityId: doctor.doctorId,
        dbId: doctor.id,
      },
      role: "doctor_admin",
    };
  }

  // ── 4. Check Lab (Lab Admin) ──────────────────────────────────────────────
  const lab = await prisma.lab.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      name: true,
      password: true,
      labId: true,
      status: true,
      logo: true,
    },
  });

  if (lab) {
    if (lab.status === "inactive") {
      return { user: null, role: "lab_admin", inactive: true };
    }
    return {
      user: {
        ...lab,
        entityId: lab.labId,
        dbId: lab.id,
      },
      role: "lab_admin",
    };
  }

  // ── 5. Check User/Patient ─────────────────────────────────────────────────
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      name: true,
      password: true,
      userId: true,
      status: true,
      avatar: true,
      phone: true,
    },
  });

  if (user) {
    if (user.status === "inactive") {
      return { user: null, role: "user", inactive: true };
    }
    return {
      user: {
        ...user,
        entityId: user.userId,
        dbId: user.id,
      },
      role: "user",
    };
  }

  // Not found in any table
  return null;
}

/**
 * POST /api/auth/login
 * Handles StatBook login for all 5 roles.
 *
 * @param {Request} request
 * @returns {Promise<NextResponse>}
 */
export async function POST(request) {
  try {
    // ── Parse and validate request body ──────────────────────────────────────
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request body. Please send valid JSON.",
        },
        { status: 400 }
      );
    }

    const validation = loginSchema.safeParse(body);
    if (!validation.success) {
      const firstError = validation.error.errors[0];
      return NextResponse.json(
        {
          success: false,
          error: firstError.message,
          fields: validation.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { email, password } = validation.data;

    // ── Find user across all role tables ──────────────────────────────────────
    const result = await findUserByEmail(email);

    // Not found in any table
    if (!result) {
      return NextResponse.json(
        {
          success: false,
          error: "No StatBook account found with this email address.",
        },
        { status: 401 }
      );
    }

    // Account is inactive
    if (result.inactive) {
      const roleNames = {
        hospital_admin: "Hospital",
        doctor_admin: "Doctor",
        lab_admin: "Lab",
        user: "Patient",
      };
      const entityName = roleNames[result.role] ?? "Account";
      return NextResponse.json(
        {
          success: false,
          error: `This ${entityName} account has been deactivated. Please contact StatBook support.`,
        },
        { status: 403 }
      );
    }

    const { user, role } = result;

    // ── Verify password ───────────────────────────────────────────────────────
    const isPasswordValid = await comparePassword(password, user.password);

    if (!isPasswordValid) {
      return NextResponse.json(
        {
          success: false,
          error: "Incorrect password. Please try again.",
        },
        { status: 401 }
      );
    }

    // ── Build JWT payload ─────────────────────────────────────────────────────
    const tokenPayload = {
      id: user.dbId ?? user.id,
      email: user.email,
      name: user.name,
      role,
      entityId: user.entityId ?? null,
      // Include hospitalId for doctor_admin (needed for scoped queries)
      ...(role === "doctor_admin" && { hospitalId: user.hospitalId }),
    };

    // ── Sign JWT ──────────────────────────────────────────────────────────────
    const token = signToken(tokenPayload);

    // ── Get redirect path for this role ───────────────────────────────────────
    const redirectTo = getRoleRedirect(role);

    // ── Update lastActiveAt for hospital and lab ──────────────────────────────
    if (role === "hospital_admin") {
      await prisma.hospital.update({
        where: { id: user.dbId ?? user.id },
        data: { lastActiveAt: new Date() },
      });
    }
    if (role === "lab_admin") {
      await prisma.lab.update({
        where: { id: user.dbId ?? user.id },
        data: { lastActiveAt: new Date() },
      });
    }

    // ── Build response ────────────────────────────────────────────────────────
    const responseData = {
      success: true,
      role,
      redirectTo,
      user: {
        id: user.dbId ?? user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar ?? user.logo ?? user.photo ?? null,
      },
    };

    const response = NextResponse.json(responseData, { status: 200 });

    // ── Set httpOnly cookie ───────────────────────────────────────────────────
    response.cookies.set(COOKIE_NAME, token, COOKIE_OPTIONS);

    return response;

  } catch (error) {
    console.error("[StatBook] /api/auth/login error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "An internal server error occurred. Please try again later.",
      },
      { status: 500 }
    );
  }
}

/**
 * OPTIONS /api/auth/login
 * Handle CORS preflight requests.
 */
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin":
        process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Credentials": "true",
    },
  });
}