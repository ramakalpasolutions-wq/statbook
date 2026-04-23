/**
 * @fileoverview StatBook Middleware
 *
 * PUBLIC (no login needed):
 *   Pages: /home, /hospitals, /online-consultation, /labs, /specialization
 *   APIs:  /api/user/hospitals, /api/user/labs, /api/user/doctor
 *
 * PROTECTED (login needed):
 *   Pages: /booking, /profile, /booking/success
 *   APIs:  /api/user/booking, /api/user/profile, /api/user/labs/order
 *
 * ADMIN (role-based):
 *   /super-admin, /hospital-admin, /doctor-admin, /lab-admin
 *
 * StatBook — Your Health, Instantly Booked
 */

import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE LISTS
// ─────────────────────────────────────────────────────────────────────────────

/** Always allowed — no token ever needed */
const ALWAYS_PUBLIC = [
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

/**
 * Public USER pages — browsing allowed without login.
 * Login only needed when they try to BOOK or view PROFILE.
 */
const PUBLIC_USER_PAGES = [
  "/home",
  "/hospitals",
  "/online-consultation",
  "/labs",
  "/specialization",
  "/emergency",
  "/healthcare-escort",
];

/**
 * Public USER APIs — no login needed to browse data.
 * NOTE: Query strings (?limit=8) are irrelevant — we match by pathname only.
 *
 * ⚠️  /api/user/labs        is PUBLIC  (browse labs list)
 * ⚠️  /api/user/labs/order  is PROTECTED (create/view orders)
 * These are matched in ORDER — labs/order is checked FIRST below.
 */
const PUBLIC_USER_APIS = [
  "/api/user/hospitals",      // browse hospitals + hospital detail
  "/api/user/doctor",         // doctor unavailable dates (slot picker)
  "/api/user/specialization", // specialization filter
];

/**
 * Protected USER pages — login required.
 * "Book Now" click → goes to /booking → redirected to /login if not logged in.
 */
const PROTECTED_USER_PAGES = [
  "/booking",
  "/profile",
];

/**
 * Protected USER APIs — login required.
 * NOTE: /api/user/labs/order MUST be listed before /api/user/labs
 * because we check protected FIRST.
 */
const PROTECTED_USER_APIS = [
  "/api/user/labs/order",     // ← MUST be before /api/user/labs
  "/api/user/booking",
  "/api/user/profile",
  "/api/upload",
  "/api/notifications",
  "/api/payments/razorpay/lab",
];

/** Admin route prefixes */
const ADMIN_ROUTES = [
  "/super-admin",
  "/hospital-admin",
  "/doctor-admin",
  "/lab-admin",
  "/api/super-admin",
  "/api/hospital-admin",
  "/api/doctor-admin",
  "/api/lab-admin",
];

/** Role → allowed route prefixes */
const ROLE_ROUTES = {
  super_admin:    ["/super-admin",    "/api/super-admin"],
  hospital_admin: ["/hospital-admin", "/api/hospital-admin"],
  doctor_admin:   ["/doctor-admin",   "/api/doctor-admin"],
  lab_admin:      ["/lab-admin",      "/api/lab-admin"],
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
    "/api/notifications",
    "/api/payments",
  ],
};

/** Role → dashboard on login */
const ROLE_DASHBOARDS = {
  super_admin:    "/super-admin/dashboard",
  hospital_admin: "/hospital-admin/dashboard",
  doctor_admin:   "/doctor-admin/dashboard",
  lab_admin:      "/lab-admin/dashboard",
  user:           "/home",
};

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Check if pathname starts with any of the given prefixes.
 * Uses pathname only — ignores query strings.
 *
 * @param {string}   pathname
 * @param {string[]} prefixes
 * @returns {boolean}
 */
function matchesAny(pathname, prefixes) {
  return prefixes.some((p) => {
    // Exact match or starts with prefix + "/"
    return pathname === p || pathname.startsWith(p + "/") || pathname.startsWith(p + "?");
  });
}

/**
 * Extract JWT from cookie or Authorization header.
 * @param {import("next/server").NextRequest} request
 * @returns {string | null}
 */
function getToken(request) {
  const cookie = request.cookies.get("statbook_token")?.value;
  if (cookie) return cookie;

  const auth = request.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) return auth.slice(7).trim();

  return null;
}

/**
 * Verify JWT and return payload.
 * @param {string} token
 * @returns {Promise<object | null>}
 */
async function verifyJWT(token) {
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);
    return payload;
  } catch {
    return null;
  }
}

/**
 * Redirect to /login with context (redirect URL + reason).
 * Used when user tries to access protected page without login.
 */
function redirectToLogin(request, pathname, reason = "unauthenticated") {
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("redirect", pathname);
  loginUrl.searchParams.set("reason", reason);
  return NextResponse.redirect(loginUrl);
}

/** 401 JSON for API routes */
function unauthorized(msg = "Authentication required. Please log in to StatBook.") {
  return NextResponse.json({ success: false, error: msg }, { status: 401 });
}

/** 403 JSON for API routes */
function forbidden(msg = "Access denied for your role.") {
  return NextResponse.json({ success: false, error: msg }, { status: 403 });
}

/**
 * Attach user info to request headers for downstream use.
 * API routes can read x-user-id, x-user-role, x-user-email.
 */
function withUserHeaders(request, payload) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-user-id",    String(payload.id    ?? ""));
  requestHeaders.set("x-user-role",  String(payload.role  ?? ""));
  requestHeaders.set("x-user-email", String(payload.email ?? ""));
  return NextResponse.next({ request: { headers: requestHeaders } });
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN MIDDLEWARE
// ─────────────────────────────────────────────────────────────────────────────

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  // ── Step 1: Root → redirect to /home ─────────────────────────────────────
  if (pathname === "/") {
    return NextResponse.redirect(new URL("/home", request.url));
  }

  // ── Step 2: Always public (static files, auth endpoints) ─────────────────
  if (matchesAny(pathname, ALWAYS_PUBLIC)) {
    return NextResponse.next();
  }

  // ── Step 3: Protected USER APIs — check BEFORE public APIs ───────────────
  // IMPORTANT: /api/user/labs/order must be checked before /api/user/labs
  if (matchesAny(pathname, PROTECTED_USER_APIS)) {
    const token = getToken(request);
    if (!token) {
      return unauthorized("Please log in to StatBook to continue.");
    }

    const payload = await verifyJWT(token);
    if (!payload || !payload.id) {
      return unauthorized("Session expired. Please log in again.");
    }

    return withUserHeaders(request, payload);
  }

  // ── Step 4: Public USER APIs — /api/user/hospitals, /api/user/labs etc ───
  // These are accessible WITHOUT login (guest browsing)
  if (matchesAny(pathname, PUBLIC_USER_APIS)) {
    // Optionally attach user info if they ARE logged in
    const token = getToken(request);
    if (token) {
      const payload = await verifyJWT(token);
      if (payload) return withUserHeaders(request, payload);
    }
    // No token → still allow (guest browsing)
    return NextResponse.next();
  }

  // ── Step 5: Special case — /api/user/labs (list) is PUBLIC ───────────────
  // But /api/user/labs/order (create order) is PROTECTED (caught in Step 3)
  if (pathname.startsWith("/api/user/labs")) {
    // Only reaches here if NOT /api/user/labs/order (already handled above)
    const token = getToken(request);
    if (token) {
      const payload = await verifyJWT(token);
      if (payload) return withUserHeaders(request, payload);
    }
    return NextResponse.next();
  }

  // ── Step 6: Protected USER pages — /booking, /profile ────────────────────
  // "Book Now" button → /booking → if not logged in → /login?redirect=/booking
  if (matchesAny(pathname, PROTECTED_USER_PAGES)) {
    const token = getToken(request);
    if (!token) {
      // ← THIS is the "Book Now → login" redirect
      return redirectToLogin(request, pathname, "unauthenticated");
    }

    const payload = await verifyJWT(token);
    if (!payload) {
      const response = redirectToLogin(request, pathname, "session_expired");
      response.cookies.delete("statbook_token");
      return response;
    }

    // Admin accidentally on user page → send to their dashboard
    if (payload.role !== "user") {
      return NextResponse.redirect(
        new URL(ROLE_DASHBOARDS[payload.role] ?? "/login", request.url)
      );
    }

    return withUserHeaders(request, payload);
  }

  // ── Step 7: Public USER pages — /home, /hospitals etc ────────────────────
  // Accessible without login. If logged in, attach user info.
  if (matchesAny(pathname, PUBLIC_USER_PAGES)) {
    const token = getToken(request);
    if (token) {
      const payload = await verifyJWT(token);
      if (payload) return withUserHeaders(request, payload);
    }
    return NextResponse.next();
  }

  // ── Step 8: Admin routes — strict role-based auth ─────────────────────────
  if (matchesAny(pathname, ADMIN_ROUTES)) {
    const token = getToken(request);

    if (!token) {
      if (pathname.startsWith("/api/")) return unauthorized();
      return redirectToLogin(request, pathname, "unauthenticated");
    }

    const payload = await verifyJWT(token);
    if (!payload || !payload.id || !payload.role) {
      if (pathname.startsWith("/api/")) return unauthorized("Session expired.");
      const response = redirectToLogin(request, pathname, "session_expired");
      response.cookies.delete("statbook_token");
      return response;
    }

    // Check this role is allowed on this route
    const allowed      = ROLE_ROUTES[payload.role] ?? [];
    const isAuthorized = allowed.some((p) => pathname.startsWith(p));

    if (!isAuthorized) {
      const dashboard = ROLE_DASHBOARDS[payload.role] ?? "/login";
      if (pathname.startsWith("/api/")) return forbidden();
      return NextResponse.redirect(new URL(dashboard, request.url));
    }

    return withUserHeaders(request, payload);
  }

  // ── Step 9: Everything else — allow through ───────────────────────────────
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|ttf|eot)$).*)",
  ],
};