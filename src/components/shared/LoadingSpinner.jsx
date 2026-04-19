/**
 * @fileoverview Reusable Loading Spinner Component
 * Used across all pages for loading states.
 * StatBook — Your Health, Instantly Booked
 *
 * @module components/shared/LoadingSpinner
 */

"use client";

import { motion } from "framer-motion";

/**
 * LoadingSpinner variants.
 *
 * @param {Object}  props
 * @param {"sm"|"md"|"lg"|"xl"} [props.size="md"] - Spinner size
 * @param {string}  [props.color="#0EA5E9"]        - Spinner color
 * @param {string}  [props.label]                  - Optional label below spinner
 * @param {boolean} [props.fullPage=false]          - Center in full page
 * @param {string}  [props.className]              - Additional classes
 *
 * @returns {JSX.Element}
 *
 * @example
 * <LoadingSpinner size="lg" label="Loading hospitals..." fullPage />
 */
export default function LoadingSpinner({
  size = "md",
  color = "#0EA5E9",
  label,
  fullPage = false,
  className = "",
}) {
  const sizeMap = {
    sm: { spinner: 16, border: 2, text: "text-xs" },
    md: { spinner: 28, border: 3, text: "text-sm" },
    lg: { spinner: 40, border: 3, text: "text-sm" },
    xl: { spinner: 56, border: 4, text: "text-base" },
  };

  const { spinner, border, text } = sizeMap[size] ?? sizeMap.md;

  const content = (
    <div
      className={`flex flex-col items-center gap-3 ${
        fullPage ? "" : className
      }`}
    >
      <motion.div
        className="rounded-full"
        style={{
          width: spinner,
          height: spinner,
          border: `${border}px solid ${color}20`,
          borderTopColor: color,
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
      />
      {label && (
        <p
          className={`font-semibold text-slate-500 ${text}`}
          style={{ color: color + "CC" }}
        >
          {label}
        </p>
      )}
    </div>
  );

  if (fullPage) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center ${className}`}
        style={{ background: "linear-gradient(135deg, #F0F9FF, #ECFDF5)" }}
      >
        {content}
      </div>
    );
  }

  return content;
}

/**
 * Inline spinner — for use inside buttons and small areas.
 *
 * @param {Object}  props
 * @param {number}  [props.size=16]         - Size in pixels
 * @param {string}  [props.color="white"]   - Spinner color
 *
 * @returns {JSX.Element}
 *
 * @example
 * <button disabled={loading}>
 *   {loading && <InlineSpinner />}
 *   Submit
 * </button>
 */
export function InlineSpinner({ size = 16, color = "white" }) {
  return (
    <motion.div
      className="rounded-full flex-shrink-0"
      style={{
        width: size,
        height: size,
        border: `2px solid ${color}30`,
        borderTopColor: color,
      }}
      animate={{ rotate: 360 }}
      transition={{ duration: 0.7, repeat: Infinity, ease: "linear" }}
    />
  );
}

/**
 * Page skeleton loader — animated placeholder for page content.
 * Used while data is fetching.
 *
 * @param {Object}  props
 * @param {number}  [props.rows=5]          - Number of skeleton rows
 * @param {boolean} [props.hasHeader=true]  - Show a header skeleton
 * @param {string}  [props.className]       - Additional classes
 *
 * @returns {JSX.Element}
 */
export function PageSkeleton({
  rows = 5,
  hasHeader = true,
  className = "",
}) {
  return (
    <div className={`p-6 space-y-4 ${className}`}>
      {hasHeader && (
        <div className="flex items-center justify-between mb-6">
          <div className="space-y-2">
            <div className="h-6 w-48 bg-slate-200 rounded-lg animate-pulse" />
            <div className="h-4 w-32 bg-slate-100 rounded animate-pulse" />
          </div>
          <div className="h-10 w-28 bg-slate-200 rounded-xl animate-pulse" />
        </div>
      )}

      <div className="bg-white rounded-2xl p-5 space-y-4">
        {Array.from({ length: rows }, (_, i) => (
          <div
            key={i}
            className="flex items-center gap-4"
            style={{ opacity: 1 - i * 0.12 }}
          >
            <div className="w-10 h-10 rounded-xl bg-slate-100 animate-pulse flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div
                className="h-4 bg-slate-200 rounded animate-pulse"
                style={{ width: `${60 + (i % 3) * 15}%` }}
              />
              <div
                className="h-3 bg-slate-100 rounded animate-pulse"
                style={{ width: `${40 + (i % 2) * 20}%` }}
              />
            </div>
            <div className="w-20 h-7 bg-slate-100 rounded-full animate-pulse flex-shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}