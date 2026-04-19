/**
 * @fileoverview Platform Fee Calculator for StatBook
 *
 * StatBook charges a platform fee ON TOP of the service fee.
 * Hospitals and Labs keep 100% of their fee.
 * Fee type and value are read ONLY from environment variables.
 * NEVER hardcode fee values in any other file.
 *
 * @module lib/platformFee
 */

/**
 * @typedef {Object} FeeBreakdown
 * @property {number} baseAmount    - The doctor/lab fee (in ₹)
 * @property {number} platformFee   - The StatBook platform fee (in ₹)
 * @property {number} totalAmount   - Total amount user must pay (in ₹)
 * @property {string} feeType       - "percentage" or "fixed"
 * @property {number} feeValue      - The configured fee value
 * @property {string} feeLabel      - Human-readable fee label e.g. "2.5%" or "₹25"
 */

/**
 * Reads platform fee config from environment variables.
 *
 * @returns {{ type: string, value: number }} Fee configuration
 * @throws {Error} If env vars are missing or invalid
 *
 * @example
 * const config = getPlatformFeeConfig();
 * // { type: "percentage", value: 2.5 }
 */
export function getPlatformFeeConfig() {
  const type = process.env.PLATFORM_FEE_TYPE;
  const rawValue = process.env.PLATFORM_FEE_VALUE;

  if (!type || !rawValue) {
    throw new Error(
      "[StatBook] PLATFORM_FEE_TYPE and PLATFORM_FEE_VALUE must be set in .env"
    );
  }

  if (type !== "percentage" && type !== "fixed") {
    throw new Error(
      "[StatBook] PLATFORM_FEE_TYPE must be either 'percentage' or 'fixed'"
    );
  }

  const value = parseFloat(rawValue);
  if (isNaN(value) || value < 0) {
    throw new Error(
      "[StatBook] PLATFORM_FEE_VALUE must be a valid non-negative number"
    );
  }

  return { type, value };
}

/**
 * Calculates the complete fee breakdown for a booking.
 * Rounds all amounts to 2 decimal places.
 *
 * @param {number} baseAmount - The base service fee in ₹ (doctor fee or lab test price)
 * @returns {FeeBreakdown} Complete fee breakdown object
 *
 * @example
 * // With PLATFORM_FEE_TYPE=percentage and PLATFORM_FEE_VALUE=2.5
 * const breakdown = calculateFee(500);
 * // {
 * //   baseAmount: 500,
 * //   platformFee: 12.50,
 * //   totalAmount: 512.50,
 * //   feeType: "percentage",
 * //   feeValue: 2.5,
 * //   feeLabel: "2.5%"
 * // }
 *
 * @example
 * // With PLATFORM_FEE_TYPE=fixed and PLATFORM_FEE_VALUE=25
 * const breakdown = calculateFee(500);
 * // {
 * //   baseAmount: 500,
 * //   platformFee: 25,
 * //   totalAmount: 525,
 * //   feeType: "fixed",
 * //   feeValue: 25,
 * //   feeLabel: "₹25"
 * // }
 */
export function calculateFee(baseAmount) {
  if (typeof baseAmount !== "number" || isNaN(baseAmount) || baseAmount < 0) {
    throw new Error(
      "[StatBook] calculateFee requires a valid non-negative number as baseAmount"
    );
  }

  const { type, value } = getPlatformFeeConfig();

  let platformFee = 0;

  if (type === "percentage") {
    platformFee = (baseAmount * value) / 100;
  } else if (type === "fixed") {
    platformFee = value;
  }

  // Round to 2 decimal places
  platformFee = Math.round(platformFee * 100) / 100;
  const totalAmount = Math.round((baseAmount + platformFee) * 100) / 100;

  return {
    baseAmount,
    platformFee,
    totalAmount,
    feeType: type,
    feeValue: value,
    feeLabel: type === "percentage" ? `${value}%` : `₹${value}`,
  };
}

/**
 * Returns a user-friendly string explaining the platform fee.
 * Used in booking confirmations and UI tooltips.
 *
 * @param {number} baseAmount - Base service fee in ₹
 * @returns {string} Human-readable fee description
 *
 * @example
 * const desc = getFeeDescription(500);
 * // "StatBook platform fee: ₹12.50 (2.5% of ₹500)"
 */
export function getFeeDescription(baseAmount) {
  const { baseAmount: base, platformFee, feeLabel } = calculateFee(baseAmount);
  const { type } = getPlatformFeeConfig();

  if (type === "percentage") {
    return `StatBook platform fee: ₹${platformFee} (${feeLabel} of ₹${base})`;
  }
  return `StatBook platform fee: ₹${platformFee} (flat fee)`;
}

/**
 * Calculates only the platform fee amount without full breakdown.
 * Convenience function for simple use cases.
 *
 * @param {number} baseAmount - Base service fee in ₹
 * @returns {number} Platform fee amount in ₹
 *
 * @example
 * const fee = getPlatformFeeAmount(500); // 12.50
 */
export function getPlatformFeeAmount(baseAmount) {
  return calculateFee(baseAmount).platformFee;
}