/**
 * @fileoverview Slot Management System for StatBook
 *
 * Business Rules:
 * - Maximum 6 bookings per hour per doctor
 * - Slots are shown in hourly blocks (10:00 AM, 11:00 AM, etc.)
 * - If 6 bookings exist in that hour → slot is "full" (disabled)
 * - If doctor marked unavailable → all slots for those dates are blocked
 * - Slot is released if payment fails after all retries
 *
 * @module lib/slots
 */

import {
  format,
  parse,
  isWithinInterval,
  startOfHour,
  addHours,
  isBefore,
  isAfter,
  parseISO,
  isSameDay,
} from "date-fns";

/** @constant {number} Maximum bookings allowed per hour per doctor */
export const MAX_BOOKINGS_PER_HOUR = 6;

/**
 * @typedef {Object} TimeSlot
 * @property {string}  slot       - Slot label e.g. "10:00 AM"
 * @property {string}  hour24     - 24-hour format e.g. "10:00"
 * @property {number}  booked     - Number of existing bookings in this slot
 * @property {boolean} available  - Whether the slot can be booked
 * @property {boolean} isFull     - Whether slot has reached max capacity
 * @property {boolean} isPast     - Whether this slot is in the past
 */

/**
 * @typedef {Object} UnavailableRange
 * @property {Date | string} startDate - Start of unavailable range
 * @property {Date | string} endDate   - End of unavailable range
 */

/**
 * Generates all hourly time slots for a doctor on a given date,
 * considering their duty hours, existing bookings, and unavailable dates.
 *
 * @param {Object}              params
 * @param {string}              params.dutyStart         - Doctor duty start time e.g. "09:00"
 * @param {string}              params.dutyEnd           - Doctor duty end time e.g. "18:00"
 * @param {string}              params.dutyType          - "full_day" or "interval"
 * @param {Date}                params.selectedDate      - The date to generate slots for
 * @param {string[]}            params.existingBookings  - Array of booked timeSlot strings for this date
 * @param {UnavailableRange[]}  params.unavailableDates  - Doctor's unavailable date ranges
 * @returns {{ slots: TimeSlot[], isDayUnavailable: boolean }} Slot list and availability flag
 *
 * @example
 * const { slots, isDayUnavailable } = generateSlots({
 *   dutyStart: "09:00",
 *   dutyEnd: "17:00",
 *   dutyType: "interval",
 *   selectedDate: new Date("2024-09-15"),
 *   existingBookings: ["10:00 AM", "10:00 AM", "10:00 AM", "10:00 AM", "10:00 AM", "10:00 AM"],
 *   unavailableDates: [],
 * });
 * // 10:00 AM slot will have isFull: true
 */
export function generateSlots({
  dutyStart,
  dutyEnd,
  dutyType,
  selectedDate,
  existingBookings = [],
  unavailableDates = [],
}) {
  // Check if selected date falls in any unavailable range
  const isDayUnavailable = isDateUnavailable(selectedDate, unavailableDates);

  if (isDayUnavailable) {
    return { slots: [], isDayUnavailable: true };
  }

  // Determine working hours
  let startHour = 9;  // default 9 AM
  let endHour = 17;   // default 5 PM

  if (dutyType === "interval" && dutyStart && dutyEnd) {
    const parsedStart = parse(dutyStart, "HH:mm", new Date());
    const parsedEnd = parse(dutyEnd, "HH:mm", new Date());
    startHour = parsedStart.getHours();
    endHour = parsedEnd.getHours();
  } else if (dutyType === "full_day") {
    startHour = 9;
    endHour = 18;
  }

  const now = new Date();
  const isToday = isSameDay(selectedDate, now);

  /** @type {TimeSlot[]} */
  const slots = [];

  for (let hour = startHour; hour < endHour; hour++) {
    const slotDate = new Date(selectedDate);
    slotDate.setHours(hour, 0, 0, 0);

    const slot24 = `${String(hour).padStart(2, "0")}:00`;
    const slotLabel = formatTo12Hour(hour);

    // Count existing bookings for this specific slot
    const bookedCount = existingBookings.filter(
      (b) => b === slotLabel
    ).length;

    const isFull = bookedCount >= MAX_BOOKINGS_PER_HOUR;
    const isPast = isToday && isBefore(slotDate, now);
    const available = !isFull && !isPast;

    slots.push({
      slot: slotLabel,
      hour24: slot24,
      booked: bookedCount,
      available,
      isFull,
      isPast,
    });
  }

  return { slots, isDayUnavailable: false };
}

/**
 * Checks if a specific date falls within any of the doctor's unavailable date ranges.
 *
 * @param {Date}                 date             - Date to check
 * @param {UnavailableRange[]}   unavailableDates - Array of unavailable date ranges
 * @returns {boolean} True if date is unavailable
 *
 * @example
 * const blocked = isDateUnavailable(new Date("2024-09-15"), [
 *   { startDate: "2024-09-14", endDate: "2024-09-17" }
 * ]); // true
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

    // Set to start of day for accurate comparison
    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);

    const rangeStart = new Date(start);
    rangeStart.setHours(0, 0, 0, 0);

    const rangeEnd = new Date(end);
    rangeEnd.setHours(23, 59, 59, 999);

    return isWithinInterval(checkDate, { start: rangeStart, end: rangeEnd });
  });
}

/**
 * Checks if a specific time slot on a specific date is available for booking.
 * Used at booking time to do final availability check before creating booking.
 *
 * @param {Object}              params
 * @param {string}              params.slot              - Slot label e.g. "10:00 AM"
 * @param {Date}                params.date              - Booking date
 * @param {string}              params.doctorId          - Doctor MongoDB ObjectId
 * @param {string[]}            params.existingBookings  - Current bookings for this slot
 * @param {UnavailableRange[]}  params.unavailableDates  - Doctor's unavailable ranges
 * @returns {{ available: boolean, reason: string | null }} Availability result
 *
 * @example
 * const result = checkSlotAvailability({
 *   slot: "10:00 AM",
 *   date: new Date("2024-09-15"),
 *   doctorId: "abc123",
 *   existingBookings: ["10:00 AM", "10:00 AM"],
 *   unavailableDates: [],
 * });
 * // { available: true, reason: null }
 */
export function checkSlotAvailability({
  slot,
  date,
  existingBookings = [],
  unavailableDates = [],
}) {
  // Check if day is unavailable
  if (isDateUnavailable(date, unavailableDates)) {
    return {
      available: false,
      reason: "Doctor is not available on this date.",
    };
  }

  // Check if slot is in the past
  const now = new Date();
  const isToday = isSameDay(date, now);
  if (isToday) {
    const slotHour = parse12HourToHour(slot);
    const slotDate = new Date(date);
    slotDate.setHours(slotHour, 0, 0, 0);
    if (isBefore(slotDate, now)) {
      return {
        available: false,
        reason: "This time slot has already passed.",
      };
    }
  }

  // Count bookings for this slot
  const bookedCount = existingBookings.filter((b) => b === slot).length;
  if (bookedCount >= MAX_BOOKINGS_PER_HOUR) {
    return {
      available: false,
      reason: `This slot is fully booked (${MAX_BOOKINGS_PER_HOUR}/${MAX_BOOKINGS_PER_HOUR} bookings).`,
    };
  }

  return { available: true, reason: null };
}

/**
 * Returns all dates in an unavailable range as an array.
 * Useful for calendar highlighting.
 *
 * @param {UnavailableRange} range - Unavailable date range
 * @returns {Date[]} Array of all dates in the range
 *
 * @example
 * const dates = getUnavailableDatesList({
 *   startDate: "2024-09-14",
 *   endDate: "2024-09-16"
 * });
 * // [Date(2024-09-14), Date(2024-09-15), Date(2024-09-16)]
 */
export function getUnavailableDatesList(range) {
  const start = range.startDate instanceof Date
    ? range.startDate
    : parseISO(range.startDate);
  const end = range.endDate instanceof Date
    ? range.endDate
    : parseISO(range.endDate);

  const dates = [];
  const current = new Date(start);
  current.setHours(0, 0, 0, 0);

  while (!isAfter(current, end)) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }

  return dates;
}

/**
 * Converts a 24-hour format hour number to 12-hour AM/PM slot label.
 *
 * @param {number} hour - Hour in 24h format (0-23)
 * @returns {string} Slot label e.g. "10:00 AM", "2:00 PM"
 *
 * @example
 * formatTo12Hour(10); // "10:00 AM"
 * formatTo12Hour(14); // "2:00 PM"
 * formatTo12Hour(0);  // "12:00 AM"
 */
export function formatTo12Hour(hour) {
  const date = new Date();
  date.setHours(hour, 0, 0, 0);
  return format(date, "h:mm aa").toUpperCase();
}

/**
 * Parses a 12-hour slot label back to a 24-hour hour number.
 *
 * @param {string} slot - Slot label e.g. "10:00 AM", "2:00 PM"
 * @returns {number} Hour in 24h format
 *
 * @example
 * parse12HourToHour("10:00 AM"); // 10
 * parse12HourToHour("2:00 PM");  // 14
 */
export function parse12HourToHour(slot) {
  try {
    const parsed = parse(slot, "h:mm aa", new Date());
    return parsed.getHours();
  } catch {
    return 0;
  }
}

/**
 * Groups an array of slot labels by their booked count.
 * Useful for analytics and dashboard display.
 *
 * @param {string[]} bookings - Array of booked slot labels
 * @returns {Object.<string, number>} Map of slot → count
 *
 * @example
 * const summary = summarizeBookingsBySlot(["10:00 AM", "10:00 AM", "2:00 PM"]);
 * // { "10:00 AM": 2, "2:00 PM": 1 }
 */
export function summarizeBookingsBySlot(bookings) {
  return bookings.reduce((acc, slot) => {
    acc[slot] = (acc[slot] || 0) + 1;
    return acc;
  }, {});
}