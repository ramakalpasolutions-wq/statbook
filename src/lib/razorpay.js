/**
 * @fileoverview Razorpay Client Singleton for StatBook
 * @module lib/razorpay
 */

import Razorpay from "razorpay";

/**
 * Singleton Razorpay instance.
 * Reads credentials from environment variables.
 *
 * @type {Razorpay}
 */
let razorpayInstance = null;

/**
 * Returns the singleton Razorpay instance.
 * Creates one if it doesn't exist.
 *
 * @returns {Razorpay} Razorpay client instance
 * @throws {Error} If RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET are not set
 *
 * @example
 * const razorpay = getRazorpayInstance();
 * const order = await razorpay.orders.create({ amount: 50000, currency: "INR" });
 */
export function getRazorpayInstance() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error(
      "[StatBook] RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be set in .env"
    );
  }

  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }

  return razorpayInstance;
}

/**
 * Verifies a Razorpay payment signature.
 * Uses HMAC SHA256 as required by Razorpay.
 *
 * @param {string} orderId   - Razorpay order ID
 * @param {string} paymentId - Razorpay payment ID
 * @param {string} signature - Razorpay signature from payment response
 * @returns {boolean} True if signature is valid
 *
 * @example
 * const isValid = verifyRazorpaySignature(orderId, paymentId, signature);
 * if (!isValid) throw new Error("Invalid payment signature");
 */
export function verifyRazorpaySignature(orderId, paymentId, signature) {
  const crypto = require("crypto");
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  return expectedSignature === signature;
}

/**
 * Converts rupees to paise (Razorpay works in smallest currency unit).
 *
 * @param {number} amountInRupees - Amount in Indian Rupees
 * @returns {number} Amount in paise
 *
 * @example
 * rupeesToPaise(512.50); // 51250
 */
export function rupeesToPaise(amountInRupees) {
  return Math.round(amountInRupees * 100);
}

/**
 * Converts paise back to rupees.
 *
 * @param {number} amountInPaise - Amount in paise
 * @returns {number} Amount in rupees
 *
 * @example
 * paiseToRupees(51250); // 512.50
 */
export function paiseToRupees(amountInPaise) {
  return amountInPaise / 100;
}