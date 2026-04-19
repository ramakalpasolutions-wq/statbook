/**
 * @fileoverview StatBook Middleware — Fixed for Next.js App Router
 * StatBook — Your Health, Instantly Booked
 */

import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

// ── Public routes ─────────────────────────────────────────────────────────────

const PUBLIC_PATHS = [
  "/login",
  "/api/auth/login",
  "/api/auth/logout",
  "/api/payments/razorpay",
  "/api/debug",
  "/_next",
  "/favicon.ico",
  "/logo.svg",
  "/images",
  "/fonts",
  "/og-image.png",
  "/apple-touch-icon.png",
];

// ── Role → route mapping ──────────────────────────────────────────────────────

const ROLE_ROUTES = {
  super_admin: ["/super-admin", "/api/super-admin"],
  hospital_admin: ["/hospital-admin", "/api/hospital-admin"],
  doctor_admin: ["/doctor-admin", "/api/doctor-admin"],
  lab_admin: ["/lab-admin", "/api/lab-admin"],
  user: [
    "/home",
    "/hospitals",
    "/specialization",
    "/online-consultation",
    "/labs",
    "/booking",
    "/emergency",
    "/healthcare-escort",
    "/profile",
    "/api/user",
    "/api/upload",
  ],
};

const ROLE_DASHBOARDS = {
  super_admin: "/super-admin/dashboard",
  hospital_admin: "/hospital-admin/dashboard",
  doctor_admin: "/doctor-admin/dashboard",
  lab_admin: "/lab-admin/dashboard",
  user: "/home",
};

function isPublic(pathname) {
  return PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(p + "/") || pathname.startsWith(p)
  );
}

function isProtected(pathname) {
  const protectedPrefixes = [
    "/super-admin",
    "/hospital-admin",
    "/doctor-admin",
    "/lab-admin",
    "/home",
    "/hospitals",
    "/specialization",
    "/online-consultation",
    "/labs",
    "/booking",
    "/emergency",
    "/healthcare-escort",
    "/profile",
    "/api/super-admin",
    "/api/hospital-admin",
    "/api/doctor-admin",
    "/api/lab-admin",
    "/api/user",
    "/api/upload",
  ];
  return protectedPrefixes.some((p) => pathname.startsWith(p));
}

function isRoleAuthorized(role, pathname) {
  const allowed = ROLE_ROUTES[role];
  if (!allowed) return false;
  return allowed.some((p) => pathname.startsWith(p));
}

function getTokenFromRequest(request) {
  // Check cookie first
  const cookieValue = request.cookies.get("statbook_token")?.value;
  if (cookieValue) return cookieValue;

  // Check Authorization header
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }

  return null;
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  // Allow root → redirect to login
  if (pathname === "/") {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Allow public routes
  if (isPublic(pathname)) {
    return NextResponse.next();
  }

  // Allow non-protected routes
  if (!isProtected(pathname)) {
    return NextResponse.next();
  }

  // Get token
  const token = getTokenFromRequest(request);

  if (!token) {
    // API routes → 401 JSON
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        {
          success: false,
          error: "Authentication required. Please log in to StatBook.",
        },
        { status: 401 }
      );
    }

    // Page routes → redirect to login
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    loginUrl.searchParams.set("reason", "unauthenticated");
    return NextResponse.redirect(loginUrl);
  }

  // Verify token
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);

    const { role, id, email } = payload;

    if (!role || !id) {
      throw new Error("Token missing role or id");
    }

    // Check role authorization
    if (!isRoleAuthorized(role, pathname)) {
      const dashboard = ROLE_DASHBOARDS[role] ?? "/login";

      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          { success: false, error: "Access denied for your role." },
          { status: 403 }
        );
      }

      return NextResponse.redirect(new URL(dashboard, request.url));
    }

    // Attach user info to request headers
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-user-id", String(id));
    requestHeaders.set("x-user-role", String(role));
    requestHeaders.set("x-user-email", String(email ?? ""));

    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  } catch (error) {
    console.error("[StatBook Middleware] Token error:", error.message);

    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        {
          success: false,
          error: "Session expired. Please log in again.",
        },
        { status: 401 }
      );
    }

    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    loginUrl.searchParams.set("reason", "session_expired");

    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete("statbook_token");
    return response;
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|ttf|eot)$).*)",
  ],
};