/**
 * @fileoverview Prisma Client Singleton for StatBook
 * Prevents multiple Prisma Client instances in development (hot reload safe)
 * @module lib/prisma
 */

import { PrismaClient } from "@prisma/client";

/**
 * @type {PrismaClient}
 */
const globalForPrisma = globalThis;

/**
 * Singleton Prisma client instance.
 * Re-uses existing client in development to avoid connection pool exhaustion.
 *
 * @type {PrismaClient}
 */
const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === "development"
    ? ["query", "error", "warn"]
    : ["error"],
});

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;