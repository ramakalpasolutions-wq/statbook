/**
 * @fileoverview Utility functions for StatBook
 * Contains the cn() helper used by shadcn/ui components.
 * DO NOT remove or rename cn — shadcn components depend on it.
 *
 * @module lib/utils
 */

import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges Tailwind CSS class names intelligently.
 * Combines clsx (conditional classes) with tailwind-merge (conflict resolution).
 * Used by all shadcn/ui components throughout StatBook.
 *
 * @param {...import('clsx').ClassValue} inputs - Class names, arrays, or objects
 * @returns {string} Merged class string
 *
 * @example
 * cn("px-4 py-2", "bg-sky-500", isActive && "ring-2 ring-sky-300")
 * // → "px-4 py-2 bg-sky-500 ring-2 ring-sky-300" (when isActive=true)
 *
 * @example
 * // Conflict resolution — tailwind-merge picks the last one
 * cn("px-2", "px-4")
 * // → "px-4"  (not "px-2 px-4")
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Formats a number as Indian Rupees currency string.
 *
 * @param {number} amount - Amount in rupees
 * @param {boolean} [showSymbol=true] - Whether to show ₹ symbol
 * @returns {string} Formatted currency string
 *
 * @example
 * formatCurrency(1500);    // "₹1,500.00"
 * formatCurrency(150000);  // "₹1,50,000.00"
 * formatCurrency(500, false); // "500.00"
 */
export function formatCurrency(amount, showSymbol = true) {
  const formatted = new Intl.NumberFormat("en-IN", {
    style: showSymbol ? "currency" : "decimal",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return formatted;
}

/**
 * Formats a date to a readable string for StatBook UI.
 *
 * @param {Date | string} date - Date to format
 * @param {"short"|"long"|"datetime"|"time"} [format="short"] - Output format
 * @returns {string} Formatted date string
 *
 * @example
 * formatDate(new Date(), "short");    // "15 Sep 2024"
 * formatDate(new Date(), "long");     // "Sunday, 15 September 2024"
 * formatDate(new Date(), "datetime"); // "15 Sep 2024, 10:30 AM"
 * formatDate(new Date(), "time");     // "10:30 AM"
 */
export function formatDate(date, format = "short") {
  const d = date instanceof Date ? date : new Date(date);

  if (isNaN(d.getTime())) return "Invalid Date";

  const options = {
    short: { day: "numeric", month: "short", year: "numeric" },
    long: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
    datetime: {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    },
    time: { hour: "numeric", minute: "2-digit", hour12: true },
  };

  return new Intl.DateTimeFormat("en-IN", options[format] ?? options.short).format(d);
}

/**
 * Truncates a string to a maximum length and adds ellipsis.
 *
 * @param {string} str - String to truncate
 * @param {number} [maxLength=50] - Maximum character count
 * @returns {string} Truncated string
 *
 * @example
 * truncate("Hello World this is a long text", 15); // "Hello World thi..."
 */
export function truncate(str, maxLength = 50) {
  if (!str) return "";
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength) + "...";
}

/**
 * Converts a string to a URL-friendly slug.
 *
 * @param {string} str - String to slugify
 * @returns {string} Slug string
 *
 * @example
 * slugify("General Medicine"); // "general-medicine"
 * slugify("Ear, Nose & Throat"); // "ear-nose-throat"
 */
export function slugify(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Converts a slug back to a readable title.
 *
 * @param {string} slug - Slug to convert
 * @returns {string} Title case string
 *
 * @example
 * deslugify("general-medicine"); // "General Medicine"
 * deslugify("ear-nose-throat");  // "Ear Nose Throat"
 */
export function deslugify(slug) {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Returns initials from a full name (max 2 characters).
 * Used for avatar fallbacks throughout StatBook.
 *
 * @param {string} name - Full name
 * @returns {string} Initials (uppercase)
 *
 * @example
 * getInitials("Dr. Arjun Sharma"); // "DA"
 * getInitials("StatBook");          // "ST"
 * getInitials("John");              // "JO"
 */
export function getInitials(name) {
  if (!name) return "SB";
  const words = name.trim().split(/\s+/);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return (words[0][0] + words[1][0]).toUpperCase();
}

/**
 * Capitalizes the first letter of every word in a string.
 *
 * @param {string} str - String to capitalize
 * @returns {string} Title-cased string
 *
 * @example
 * titleCase("cardiology department"); // "Cardiology Department"
 */
export function titleCase(str) {
  if (!str) return "";
  return str
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Generates a random hex color — used for dynamic avatar backgrounds.
 *
 * @returns {string} Hex color string e.g. "#4A9FF3"
 */
export function randomColor() {
  const colors = [
    "#0EA5E9", // sky blue — StatBook primary
    "#10B981", // emerald — StatBook secondary
    "#F59E0B", // amber — StatBook accent
    "#8B5CF6", // violet
    "#EC4899", // pink
    "#06B6D4", // cyan
    "#84CC16", // lime
    "#F97316", // orange
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

/**
 * Checks if a value is a valid MongoDB ObjectId string.
 *
 * @param {string} id - ID string to validate
 * @returns {boolean} True if valid ObjectId
 *
 * @example
 * isValidObjectId("507f1f77bcf86cd799439011"); // true
 * isValidObjectId("not-an-id");                 // false
 */
export function isValidObjectId(id) {
  return /^[a-f\d]{24}$/i.test(id);
}

/**
 * Safely parses JSON — returns null instead of throwing on error.
 *
 * @param {string} jsonString - JSON string to parse
 * @returns {any | null} Parsed value or null
 *
 * @example
 * safeJsonParse('{"key": "value"}'); // { key: "value" }
 * safeJsonParse("invalid json");      // null
 */
export function safeJsonParse(jsonString) {
  try {
    return JSON.parse(jsonString);
  } catch {
    return null;
  }
}

/**
 * Debounces a function — delays execution until after wait milliseconds.
 * Used for search inputs in StatBook to reduce API calls.
 *
 * @param {Function} fn       - Function to debounce
 * @param {number}   wait     - Milliseconds to wait
 * @returns {Function} Debounced function
 *
 * @example
 * const debouncedSearch = debounce(handleSearch, 300);
 */
export function debounce(fn, wait = 300) {
  let timeoutId;
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn.apply(this, args), wait);
  };
}

/**
 * Maps a booking/order status to a display color for badges.
 *
 * @param {string} status - Status string
 * @returns {{ bg: string, text: string, dot: string }} Tailwind color classes
 *
 * @example
 * getStatusColor("confirmed"); // { bg: "bg-green-100", text: "text-green-700", dot: "bg-green-500" }
 */
export function getStatusColor(status) {
  const map = {
    pending:     { bg: "bg-amber-100",  text: "text-amber-700",  dot: "bg-amber-500"  },
    confirmed:   { bg: "bg-green-100",  text: "text-green-700",  dot: "bg-green-500"  },
    completed:   { bg: "bg-blue-100",   text: "text-blue-700",   dot: "bg-blue-500"   },
    cancelled:   { bg: "bg-red-100",    text: "text-red-700",    dot: "bg-red-500"    },
    rescheduled: { bg: "bg-purple-100", text: "text-purple-700", dot: "bg-purple-500" },
    active:      { bg: "bg-green-100",  text: "text-green-700",  dot: "bg-green-500"  },
    inactive:    { bg: "bg-gray-100",   text: "text-gray-700",   dot: "bg-gray-400"   },
    paid:        { bg: "bg-green-100",  text: "text-green-700",  dot: "bg-green-500"  },
    unpaid:      { bg: "bg-red-100",    text: "text-red-700",    dot: "bg-red-500"    },
    unsettled:   { bg: "bg-amber-100",  text: "text-amber-700",  dot: "bg-amber-500"  },
    settled:     { bg: "bg-green-100",  text: "text-green-700",  dot: "bg-green-500"  },
  };
  return map[status?.toLowerCase()] ?? { bg: "bg-gray-100", text: "text-gray-700", dot: "bg-gray-400" };
}