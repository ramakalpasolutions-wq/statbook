/**
 * @fileoverview StatBook Logout API Route
 * POST /api/auth/logout
 * Clears the statbook_token cookie and redirects to /login
 *
 * @module api/auth/logout
 */

import { NextResponse } from "next/server";

/**
 * POST /api/auth/logout
 * Clears auth cookie and returns success.
 *
 * @returns {Promise<NextResponse>}
 */
export async function POST() {
  try {
    const response = NextResponse.json(
      {
        success: true,
        message: "Logged out from StatBook successfully.",
        redirectTo: "/login",
      },
      { status: 200 }
    );

    // Clear the auth cookie
    response.cookies.set("statbook_token", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0, // Expire immediately
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("[StatBook] /api/auth/logout error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Logout failed. Please try again.",
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/auth/logout
 * Alternative logout via direct URL navigation.
 * Clears cookie and redirects to /login page.
 *
 * @returns {Promise<NextResponse>}
 */
export async function GET() {
  const response = NextResponse.redirect(
    new URL("/login", process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000")
  );

  response.cookies.set("statbook_token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });

  return response;
}