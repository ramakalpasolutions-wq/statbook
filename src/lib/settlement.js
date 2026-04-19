/**
 * @fileoverview Settlement Calculation Logic for StatBook
 *
 * Settlement Rules:
 * - Settlement Period : Sunday to Saturday (inclusive)
 * - Payment Date      : Following Sunday
 * - Status Flow       : "unsettled" → "settled" (with settledAt timestamp)
 * - Auto-triggered    : Every Sunday at 6:00 AM via Inngest background job
 * - Invoice           : Auto-generated PDF per hospital/lab per week
 *
 * @module lib/settlement
 */

import {
  startOfWeek,
  endOfWeek,
  subWeeks,
  format,
  isWithinInterval,
  parseISO,
  addDays,
  nextSunday,
} from "date-fns";

/**
 * @typedef {Object} SettlementPeriod
 * @property {Date}   weekStart     - Sunday 00:00:00 of the settlement week
 * @property {Date}   weekEnd       - Saturday 23:59:59 of the settlement week
 * @property {Date}   paymentDate   - Following Sunday when payment is made
 * @property {string} periodLabel   - Human-readable label e.g. "Sep 8 – Sep 14, 2024"
 * @property {string} weekStartISO  - ISO string of week start
 * @property {string} weekEndISO    - ISO string of week end
 */

/**
 * Returns the settlement period for the PREVIOUS week (Sun–Sat).
 * This is called every Sunday to settle last week's revenue.
 *
 * @param {Date} [referenceDate=new Date()] - Date to calculate from (defaults to today)
 * @returns {SettlementPeriod} The previous week's settlement period
 *
 * @example
 * // If today is Sunday Sept 15, 2024
 * const period = getPreviousSettlementPeriod();
 * // { weekStart: Sept 8 (Sun), weekEnd: Sept 14 (Sat), paymentDate: Sept 15 (Sun) }
 */
export function getPreviousSettlementPeriod(referenceDate = new Date()) {
  // Get start of the previous week (Sunday)
  const previousWeekDate = subWeeks(referenceDate, 1);

  const weekStart = startOfWeek(previousWeekDate, { weekStartsOn: 0 }); // 0 = Sunday
  weekStart.setHours(0, 0, 0, 0);

  const weekEnd = endOfWeek(previousWeekDate, { weekStartsOn: 0 }); // Saturday
  weekEnd.setHours(23, 59, 59, 999);

  // Payment date is the current Sunday (the day this job runs)
  const paymentDate = startOfWeek(referenceDate, { weekStartsOn: 0 });
  paymentDate.setHours(6, 0, 0, 0);

  const periodLabel = `${format(weekStart, "MMM d")} – ${format(weekEnd, "MMM d, yyyy")}`;

  return {
    weekStart,
    weekEnd,
    paymentDate,
    periodLabel,
    weekStartISO: weekStart.toISOString(),
    weekEndISO: weekEnd.toISOString(),
  };
}

/**
 * Returns the current active settlement period (ongoing week).
 * Used for displaying "current week's revenue" in dashboards.
 *
 * @param {Date} [referenceDate=new Date()] - Date to calculate from
 * @returns {SettlementPeriod} Current week's settlement period
 *
 * @example
 * const current = getCurrentSettlementPeriod();
 * // { weekStart: last Sunday, weekEnd: upcoming Saturday, ... }
 */
export function getCurrentSettlementPeriod(referenceDate = new Date()) {
  const weekStart = startOfWeek(referenceDate, { weekStartsOn: 0 });
  weekStart.setHours(0, 0, 0, 0);

  const weekEnd = endOfWeek(referenceDate, { weekStartsOn: 0 });
  weekEnd.setHours(23, 59, 59, 999);

  const paymentDate = nextSunday(weekEnd);
  paymentDate.setHours(6, 0, 0, 0);

  const periodLabel = `${format(weekStart, "MMM d")} – ${format(weekEnd, "MMM d, yyyy")}`;

  return {
    weekStart,
    weekEnd,
    paymentDate,
    periodLabel,
    weekStartISO: weekStart.toISOString(),
    weekEndISO: weekEnd.toISOString(),
  };
}

/**
 * Checks if a given date falls within a settlement period.
 *
 * @param {Date | string}  date   - Date to check
 * @param {SettlementPeriod} period - Settlement period to check against
 * @returns {boolean} True if date is within the period
 *
 * @example
 * const inPeriod = isInSettlementPeriod(new Date("2024-09-10"), period);
 */
export function isInSettlementPeriod(date, period) {
  const checkDate = date instanceof Date ? date : parseISO(date);
  return isWithinInterval(checkDate, {
    start: period.weekStart,
    end: period.weekEnd,
  });
}

/**
 * Generates all settlement periods between two dates.
 * Useful for displaying revenue history with week-by-week breakdown.
 *
 * @param {Date} fromDate - Start date
 * @param {Date} toDate   - End date
 * @returns {SettlementPeriod[]} Array of settlement periods
 *
 * @example
 * const periods = getSettlementPeriodsBetween(
 *   new Date("2024-08-01"),
 *   new Date("2024-09-15")
 * );
 */
export function getSettlementPeriodsBetween(fromDate, toDate) {
  const periods = [];

  let currentWeekStart = startOfWeek(fromDate, { weekStartsOn: 0 });
  currentWeekStart.setHours(0, 0, 0, 0);

  while (currentWeekStart <= toDate) {
    const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 0 });
    weekEnd.setHours(23, 59, 59, 999);

    const paymentDate = addDays(weekEnd, 1);
    paymentDate.setHours(6, 0, 0, 0);

    const periodLabel = `${format(currentWeekStart, "MMM d")} – ${format(weekEnd, "MMM d, yyyy")}`;

    periods.push({
      weekStart: new Date(currentWeekStart),
      weekEnd: new Date(weekEnd),
      paymentDate,
      periodLabel,
      weekStartISO: currentWeekStart.toISOString(),
      weekEndISO: weekEnd.toISOString(),
    });

    currentWeekStart = addDays(currentWeekStart, 7);
  }

  return periods;
}

/**
 * Calculates total revenue and platform fees for a set of consultations.
 *
 * @param {Array<{amount: number, platformFee: number, totalAmount: number, paymentStatus: string}>} consultations
 * @returns {{ totalRevenue: number, totalPlatformFees: number, totalNetPayable: number, count: number }}
 *
 * @example
 * const summary = calculateRevenueFromConsultations(consultations);
 * // { totalRevenue: 15000, totalPlatformFees: 375, totalNetPayable: 15000, count: 30 }
 */
export function calculateRevenueFromConsultations(consultations) {
  const paid = consultations.filter((c) => c.paymentStatus === "paid");

  const totalRevenue = paid.reduce((sum, c) => sum + c.amount, 0);
  const totalPlatformFees = paid.reduce((sum, c) => sum + c.platformFee, 0);
  const totalNetPayable = totalRevenue; // Hospitals get their full fee

  return {
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    totalPlatformFees: Math.round(totalPlatformFees * 100) / 100,
    totalNetPayable: Math.round(totalNetPayable * 100) / 100,
    count: paid.length,
  };
}

/**
 * Formats a settlement period for display in invoices and UI.
 *
 * @param {SettlementPeriod} period - Settlement period
 * @returns {string} Formatted string e.g. "Week of Sep 8 – Sep 14, 2024"
 */
export function formatSettlementPeriodLabel(period) {
  return `Week of ${period.periodLabel}`;
}

/**
 * Returns the next upcoming settlement date (next Sunday).
 *
 * @param {Date} [from=new Date()] - Reference date
 * @returns {Date} Next Sunday at 6:00 AM
 */
export function getNextSettlementDate(from = new Date()) {
  const next = nextSunday(from);
  next.setHours(6, 0, 0, 0);
  return next;
}

/**
 * Formats a currency amount as Indian Rupees.
 *
 * @param {number} amount - Amount in rupees
 * @returns {string} Formatted string e.g. "₹1,50,000.00"
 *
 * @example
 * formatINR(150000); // "₹1,50,000.00"
 */
export function formatINR(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(amount);
}