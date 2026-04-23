/**
 * @fileoverview StatBook Platform Fee Calculator
 * Reads fee config from environment variables.
 * Works on BOTH server and client side.
 *
 * @module platformFee
 */

/**
 * @typedef {Object} PlatformFeeConfig
 * @property {'percentage' | 'fixed'} type - Fee type
 * @property {number} value - Fee value (percent or flat ₹)
 */

/**
 * @typedef {Object} FeeBreakdown
 * @property {number} baseFee - Original doctor/lab fee in ₹
 * @property {number} platformFee - StatBook platform fee in ₹
 * @property {number} totalAmount - Total user pays in ₹
 * @property {'percentage' | 'fixed'} feeType - How fee was calculated
 * @property {number} feeValue - The configured fee value
 */

/**
 * Safely reads platform fee config from environment.
 * Works on both server (process.env) and client (NEXT_PUBLIC_ vars).
 *
 * @returns {PlatformFeeConfig} Fee configuration object
 * @throws {Error} If neither server nor client env vars are set
 */
export function getPlatformFeeConfig() {
  // ── Try client-safe NEXT_PUBLIC_ variables first ──────────────
  // These work in both server AND client components
  const publicType = process.env.NEXT_PUBLIC_PLATFORM_FEE_TYPE;
  const publicValue = process.env.NEXT_PUBLIC_PLATFORM_FEE_VALUE;

  // ── Fall back to server-only variables (API routes, Server Components) ──
  const serverType = process.env.PLATFORM_FEE_TYPE;
  const serverValue = process.env.PLATFORM_FEE_VALUE;

  // ── Pick whichever is available ───────────────────────────────
  const type = publicType || serverType;
  const rawValue = publicValue || serverValue;

  // ── Validate ──────────────────────────────────────────────────
  if (!type || !rawValue) {
    throw new Error(
      "[StatBook] Platform fee env vars missing. " +
        "Add NEXT_PUBLIC_PLATFORM_FEE_TYPE and NEXT_PUBLIC_PLATFORM_FEE_VALUE to .env"
    );
  }

  if (type !== "percentage" && type !== "fixed") {
    throw new Error(
      `[StatBook] PLATFORM_FEE_TYPE must be "percentage" or "fixed". Got: "${type}"`
    );
  }

  const value = parseFloat(rawValue);

  if (isNaN(value) || value < 0) {
    throw new Error(
      `[StatBook] PLATFORM_FEE_VALUE must be a positive number. Got: "${rawValue}"`
    );
  }

  if (type === "percentage" && value > 100) {
    throw new Error(
      `[StatBook] PLATFORM_FEE_VALUE percentage cannot exceed 100. Got: ${value}`
    );
  }

  return { type, value };
}

/**
 * Calculates the platform fee for a given base amount.
 *
 * @param {number} baseAmount - Doctor fee or lab test price in ₹
 * @returns {FeeBreakdown} Complete fee breakdown
 *
 * @example
 * // Percentage mode (2.5%)
 * calculateFee(500)
 * // → { baseFee: 500, platformFee: 12.50, totalAmount: 512.50, ... }
 *
 * @example
 * // Fixed mode (₹25 flat)
 * calculateFee(500)
 * // → { baseFee: 500, platformFee: 25, totalAmount: 525, ... }
 */
export function calculateFee(baseAmount) {
  if (typeof baseAmount !== "number" || isNaN(baseAmount) || baseAmount < 0) {
    throw new Error(
      `[StatBook] calculateFee expects a positive number. Got: ${baseAmount}`
    );
  }

  const { type, value } = getPlatformFeeConfig();

  let platformFee = 0;

  if (type === "percentage") {
    // e.g., 2.5% of ₹500 = ₹12.50
    platformFee = (baseAmount * value) / 100;
  } else {
    // Fixed flat fee e.g., ₹25
    platformFee = value;
  }

  // Round to 2 decimal places (paise precision)
  platformFee = Math.round(platformFee * 100) / 100;
  const totalAmount = Math.round((baseAmount + platformFee) * 100) / 100;

  return {
    baseFee: baseAmount,
    platformFee,
    totalAmount,
    feeType: type,
    feeValue: value,
  };
}

/**
 * Calculates fee for multiple items (e.g., lab cart with multiple tests).
 *
 * @param {number[]} amounts - Array of base amounts in ₹
 * @returns {FeeBreakdown} Combined fee breakdown for all items
 *
 * @example
 * calculateMultipleFees([200, 350, 150])
 * // → { baseFee: 700, platformFee: 17.50, totalAmount: 717.50, ... }
 */
export function calculateMultipleFees(amounts) {
  if (!Array.isArray(amounts) || amounts.length === 0) {
    throw new Error("[StatBook] calculateMultipleFees expects a non-empty array");
  }

  const totalBase = amounts.reduce((sum, amt) => sum + amt, 0);
  return calculateFee(totalBase);
}

/**
 * Returns a human-readable fee label for display in UI.
 *
 * @returns {string} e.g., "2.5% platform fee" or "₹25 flat platform fee"
 *
 * @example
 * getFeeLabel() // → "2.5% platform fee"
 */
export function getFeeLabel() {
  try {
    const { type, value } = getPlatformFeeConfig();
    if (type === "percentage") {
      return `${value}% platform fee`;
    }
    return `₹${value} flat platform fee`;
  } catch {
    return "Platform fee applied";
  }
}

/**
 * Safe version of calculateFee — returns null instead of throwing.
 * Useful in client components where env might not be loaded yet.
 *
 * @param {number} baseAmount - Base fee in ₹
 * @returns {FeeBreakdown | null} Fee breakdown or null on error
 */
export function calculateFeeSafe(baseAmount) {
  try {
    return calculateFee(baseAmount);
  } catch (err) {
    console.warn("[StatBook] calculateFeeSafe failed:", err.message);
    return null;
  }
}