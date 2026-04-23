/**
 * @fileoverview Slot Management System for StatBook
 * @module lib/slots
 */

import {
  isWithinInterval,
  isBefore,
  isAfter,
  parseISO,
  isSameDay,
} from "date-fns";

export const MAX_BOOKINGS_PER_HOUR = 6;

// ── Normalize helper — trim + uppercase for safe comparison ───────────────────
const normalize = (str) => (str ?? "").trim().toUpperCase();

// ─────────────────────────────────────────────────────────────────────────────
// FORMAT HELPERS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Converts 24h hour to 12h slot label.
 * Manual — no date-fns locale issues.
 * @param {number} hour
 * @returns {string} e.g. "9:00 AM", "12:00 PM", "1:00 PM"
 */
export function formatTo12Hour(hour) {
  const period = hour < 12 ? "AM" : "PM";
  let h = hour % 12;
  if (h === 0) h = 12;
  return `${h}:00 ${period}`;
}

/**
 * Parses "9:00 AM" / "1:00 PM" → 24h hour number
 * @param {string} slot
 * @returns {number}
 */
export function parse12HourToHour(slot) {
  try {
    const parts  = normalize(slot).split(" ");
    const period = parts[1]; // "AM" or "PM"
    const hour   = parseInt(parts[0].split(":")[0], 10);
    if (period === "AM") return hour === 12 ? 0 : hour;
    return hour === 12 ? 12 : hour + 12;
  } catch {
    return 0;
  }
}

/**
 * Parses duty time string to hour.
 * Handles "09:00" (24h) and "9:00 AM" (12h).
 * @param {string} timeStr
 * @returns {number}
 */
function parseDutyHour(timeStr) {
  if (!timeStr) return 9;
  const str = normalize(timeStr);
  if (str.includes("AM") || str.includes("PM")) return parse12HourToHour(str);
  return parseInt(str.split(":")[0], 10);
}

// ─────────────────────────────────────────────────────────────────────────────
// UNAVAILABILITY CHECK
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @param {Date} date
 * @param {Array} unavailableDates
 * @returns {boolean}
 */
export function isDateUnavailable(date, unavailableDates) {
  if (!unavailableDates || unavailableDates.length === 0) return false;

  return unavailableDates.some((range) => {
    const start = range.startDate instanceof Date
      ? range.startDate
      : parseISO(range.startDate);
    const end = range.endDate instanceof Date
      ? range.endDate
      : parseISO(range.endDate);

    const checkDate  = new Date(date);
    checkDate.setHours(0, 0, 0, 0);

    const rangeStart = new Date(start);
    rangeStart.setHours(0, 0, 0, 0);

    const rangeEnd   = new Date(end);
    rangeEnd.setHours(23, 59, 59, 999);

    return isWithinInterval(checkDate, { start: rangeStart, end: rangeEnd });
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// GENERATE SLOTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Generates hourly slots for a doctor on a given date.
 * Each slot includes live booked + remaining count.
 *
 * @param {Object}   params
 * @param {string}   params.dutyStart
 * @param {string}   params.dutyEnd
 * @param {string}   params.dutyType        - "full_day" | "interval"
 * @param {Date}     params.selectedDate
 * @param {string[]} params.existingBookings - e.g. ["12:00 PM", "12:00 PM"]
 * @param {Array}    params.unavailableDates
 * @returns {{ slots: Array, isDayUnavailable: boolean }}
 */
export function generateSlots({
  dutyStart,
  dutyEnd,
  dutyType,
  selectedDate,
  existingBookings = [],
  unavailableDates = [],
}) {
  // ── Debug log — remove after fix confirmed ──────────────────────────────
  console.log("[generateSlots] called with:", {
    dutyStart,
    dutyEnd,
    dutyType,
    selectedDate,
    existingBookings,
    existingBookingsCount: existingBookings.length,
  });

  // ── Unavailability check ────────────────────────────────────────────────
  const isDayUnavailable = isDateUnavailable(selectedDate, unavailableDates);
  if (isDayUnavailable) {
    console.log("[generateSlots] Day is unavailable");
    return { slots: [], isDayUnavailable: true };
  }

  // ── Determine hours ─────────────────────────────────────────────────────
  let startHour = 9;
  let endHour   = 18;

  if (dutyType === "full_day") {
    startHour = 9;
    endHour   = 18;
  } else if (dutyStart && dutyEnd) {
    startHour = parseDutyHour(dutyStart);
    endHour   = parseDutyHour(dutyEnd);
  }

  console.log("[generateSlots] Hours:", { startHour, endHour });

  // ── Normalize ALL existing bookings once ────────────────────────────────
  // This ensures "12:00 pm", "12:00 PM", " 12:00 PM " all match
  const normalizedBookings = existingBookings.map((b) => normalize(b));
  console.log("[generateSlots] normalizedBookings:", normalizedBookings);

  const now     = new Date();
  const isToday = isSameDay(selectedDate, now);
  const slots   = [];

  for (let hour = startHour; hour < endHour; hour++) {
    const slotDate  = new Date(selectedDate);
    slotDate.setHours(hour, 0, 0, 0);

    // Generate label — manual, no locale issues
    const slotLabel     = formatTo12Hour(hour);
    const normalizedLabel = normalize(slotLabel);

    // Count how many DB bookings match this slot
    const bookedCount = normalizedBookings.filter(
      (b) => b === normalizedLabel
    ).length;

    const remaining = Math.max(0, MAX_BOOKINGS_PER_HOUR - bookedCount);
    const isFull    = bookedCount >= MAX_BOOKINGS_PER_HOUR;
    const isPast    = isToday && isBefore(slotDate, now);
    const available = !isFull && !isPast;

    // Debug each slot
    if (bookedCount > 0) {
      console.log(`[generateSlots] Slot "${slotLabel}" → booked: ${bookedCount}, remaining: ${remaining}`);
    }

    slots.push({
      slot:      slotLabel,
      hour24:    `${String(hour).padStart(2, "0")}:00`,
      booked:    bookedCount,
      remaining,
      available,
      isFull,
      isPast,
    });
  }

  console.log("[generateSlots] Total slots:", slots.length);
  return { slots, isDayUnavailable: false };
}

// ─────────────────────────────────────────────────────────────────────────────
// SLOT AVAILABILITY CHECK — used in booking API route
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @param {Object}   params
 * @param {string}   params.slot
 * @param {Date}     params.date
 * @param {string[]} params.existingBookings
 * @param {Array}    params.unavailableDates
 * @returns {{ available: boolean, reason: string | null }}
 */
export function checkSlotAvailability({
  slot,
  date,
  existingBookings = [],
  unavailableDates = [],
}) {
  if (isDateUnavailable(date, unavailableDates)) {
    return { available: false, reason: "Doctor is not available on this date." };
  }

  const now     = new Date();
  const isToday = isSameDay(date, now);
  if (isToday) {
    const slotHour = parse12HourToHour(slot);
    const slotDate = new Date(date);
    slotDate.setHours(slotHour, 0, 0, 0);
    if (isBefore(slotDate, now)) {
      return { available: false, reason: "This time slot has already passed." };
    }
  }

  const normalizedSlot  = normalize(slot);
  const normalizedBookings = existingBookings.map((b) => normalize(b));
  const bookedCount = normalizedBookings.filter((b) => b === normalizedSlot).length;

  if (bookedCount >= MAX_BOOKINGS_PER_HOUR) {
    return {
      available: false,
      reason: `This slot is fully booked (${MAX_BOOKINGS_PER_HOUR}/${MAX_BOOKINGS_PER_HOUR} bookings).`,
    };
  }

  return { available: true, reason: null };
}

// ─────────────────────────────────────────────────────────────────────────────
// UTILITIES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Returns all dates in an unavailable range.
 * @param {{ startDate: Date|string, endDate: Date|string }} range
 * @returns {Date[]}
 */
export function getUnavailableDatesList(range) {
  const start = range.startDate instanceof Date
    ? range.startDate : parseISO(range.startDate);
  const end = range.endDate instanceof Date
    ? range.endDate : parseISO(range.endDate);

  const dates   = [];
  const current = new Date(start);
  current.setHours(0, 0, 0, 0);

  while (!isAfter(current, end)) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }
  return dates;
}

/**
 * Groups bookings by slot label.
 * @param {string[]} bookings
 * @returns {Object.<string, number>}
 */
export function summarizeBookingsBySlot(bookings) {
  return bookings.reduce((acc, slot) => {
    const key = normalize(slot);
    acc[key]  = (acc[key] || 0) + 1;
    return acc;
  }, {});
}