/**
 * @fileoverview Debug API — checks DB connection and auth
 * GET /api/debug
 * DELETE THIS FILE IN PRODUCTION
 */

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";

export async function GET(request) {
  const results = {};

  // 1. Check DB connection
  try {
    const count = await prisma.superAdmin.count();
    results.db = { connected: true, superAdminCount: count };
  } catch (err) {
    results.db = { connected: false, error: err.message };
  }

  // 2. Check token
  try {
    const token = extractToken(request);
    results.token = {
      present: !!token,
      preview: token ? token.slice(0, 30) + "..." : null,
    };

    if (token) {
      const payload = verifyToken(token);
      results.tokenPayload = payload
        ? { id: payload.id, role: payload.role, email: payload.email }
        : { error: "Invalid token" };
    }
  } catch (err) {
    results.token = { error: err.message };
  }

  // 3. Check cookie header
  const cookieHeader = request.headers.get("cookie");
  results.cookies = {
    present: !!cookieHeader,
    hasStatbookToken: cookieHeader?.includes("statbook_token"),
  };

  return NextResponse.json(results, { status: 200 });
}