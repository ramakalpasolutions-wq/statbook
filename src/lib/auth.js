/**
 * @fileoverview Authentication utilities for StatBook
 * Handles JWT token signing, verification, and role-based auth helpers.
 * @module lib/auth
 */

import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

/** @constant {string} JWT secret from environment */
const JWT_SECRET = process.env.JWT_SECRET;

/** @constant {number} bcrypt salt rounds */
const SALT_ROUNDS = 12;

/**
 * @typedef {Object} TokenPayload
 * @property {string} id        - MongoDB ObjectId of the user
 * @property {string} email     - User email address
 * @property {string} role      - One of: super_admin | hospital_admin | doctor_admin | lab_admin | user
 * @property {string} [name]    - Display name
 * @property {string} [hospitalId] - Hospital ObjectId (for hospital_admin)
 * @property {string} [doctorId]   - Doctor ObjectId (for doctor_admin)
 * @property {string} [labId]      - Lab ObjectId (for lab_admin)
 */

/**
 * Signs a JWT token with the given payload.
 * Token expires in 7 days.
 *
 * @param {TokenPayload} payload - Data to encode in the token
 * @returns {string} Signed JWT token string
 *
 * @example
 * const token = signToken({ id: "abc123", email: "admin@statbook.in", role: "super_admin" });
 */
export function signToken(payload) {
  if (!JWT_SECRET) {
    throw new Error("[StatBook Auth] JWT_SECRET is not defined in environment variables.");
  }
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

/**
 * Verifies and decodes a JWT token.
 * Returns null if token is invalid or expired.
 *
 * @param {string} token - JWT token string to verify
 * @returns {TokenPayload | null} Decoded payload or null if invalid
 *
 * @example
 * const payload = verifyToken(token);
 * if (!payload) return Response.json({ error: "Unauthorized" }, { status: 401 });
 */
export function verifyToken(token) {
  if (!JWT_SECRET) {
    throw new Error("[StatBook Auth] JWT_SECRET is not defined in environment variables.");
  }
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

/**
 * Hashes a plain text password using bcrypt.
 *
 * @param {string} password - Plain text password to hash
 * @returns {Promise<string>} Hashed password string
 *
 * @example
 * const hashed = await hashPassword("mySecurePassword123");
 */
export async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Compares a plain text password against a bcrypt hash.
 *
 * @param {string} password       - Plain text password
 * @param {string} hashedPassword - Stored bcrypt hash
 * @returns {Promise<boolean>} True if password matches
 *
 * @example
 * const isValid = await comparePassword("myPassword", storedHash);
 */
export async function comparePassword(password, hashedPassword) {
  return bcrypt.compare(password, hashedPassword);
}

/**
 * Maps a user role string to its dashboard redirect path.
 *
 * @param {string} role - User role string
 * @returns {string} Redirect path for that role
 *
 * @example
 * const path = getRoleRedirect("hospital_admin"); // "/hospital-admin/dashboard"
 */
export function getRoleRedirect(role) {
  const redirectMap = {
    super_admin:    "/super-admin/dashboard",
    hospital_admin: "/hospital-admin/dashboard",
    doctor_admin:   "/doctor-admin/dashboard",
    lab_admin:      "/lab-admin/dashboard",
    user:           "/home",
  };
  return redirectMap[role] ?? "/login";
}

/**
 * Extracts the JWT token from a request object.
 * Checks Authorization header first, then cookies.
 *
 * @param {Request} request - Next.js Request object
 * @returns {string | null} Token string or null
 *
 * @example
 * const token = extractToken(request);
 */
export function extractToken(request) {
  // Check Authorization header: "Bearer <token>"
  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }

  // Check cookies
  const cookieHeader = request.headers.get("cookie");
  if (cookieHeader) {
    const cookies = Object.fromEntries(
      cookieHeader.split(";").map((c) => {
        const [key, ...val] = c.trim().split("=");
        return [key, val.join("=")];
      })
    );
    return cookies["statbook_token"] ?? null;
  }

  return null;
}

/**
 * Checks if a role is authorized to access a given route prefix.
 *
 * @param {string} role        - User role from JWT payload
 * @param {string} pathname    - Request pathname e.g. "/super-admin/dashboard"
 * @returns {boolean} True if access is allowed
 *
 * @example
 * const allowed = isAuthorized("hospital_admin", "/hospital-admin/dashboard"); // true
 * const blocked = isAuthorized("user", "/super-admin/dashboard");              // false
 */
export function isAuthorized(role, pathname) {
  const roleRouteMap = {
    super_admin:    "/super-admin",
    hospital_admin: "/hospital-admin",
    doctor_admin:   "/doctor-admin",
    lab_admin:      "/lab-admin",
    user:           ["/home", "/hospitals", "/specialization", "/online-consultation", "/labs", "/booking", "/emergency", "/healthcare-escort", "/profile"],
  };

  const allowedPaths = roleRouteMap[role];
  if (!allowedPaths) return false;

  if (Array.isArray(allowedPaths)) {
    return allowedPaths.some((path) => pathname.startsWith(path));
  }

  return pathname.startsWith(allowedPaths);
}

/**
 * Generates a 6-digit numeric OTP.
 *
 * @returns {string} 6-digit OTP string
 *
 * @example
 * const otp = generateOTP(); // "482916"
 */
export function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Returns the OTP expiry date (10 minutes from now).
 *
 * @returns {Date} Expiry date object
 */
export function getOTPExpiry() {
  return new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
}