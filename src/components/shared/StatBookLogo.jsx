/**
 * @fileoverview StatBookLogo — Brand Logo Component
 *
 * Renders the official StatBook logo:
 * - Stethoscope icon on the left
 * - "Stat" in Primary Blue (#0EA5E9)
 * - "Book" in Emerald Green (#10B981)
 *
 * Supports multiple size variants and optional tagline display.
 *
 * @module components/shared/StatBookLogo
 */

"use client";

import { motion } from "framer-motion";
import Link from "next/link";

/**
 * Stethoscope SVG icon component.
 * Custom SVG to match StatBook brand identity.
 *
 * @param {{ size: number, color: string }} props
 * @returns {JSX.Element}
 */
function StethoscopeIcon({ size = 28, primaryColor = "#0EA5E9", secondaryColor = "#10B981" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Earpieces top */}
      <path
        d="M6 3C6 3 4 3 4 5V8"
        stroke={primaryColor}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M12 3C12 3 14 3 14 5V8"
        stroke={primaryColor}
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Tube connecting earpieces */}
      <path
        d="M4 8C4 8 4 10 6 10H12C14 10 14 8 14 8"
        stroke={primaryColor}
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Main tube going down */}
      <path
        d="M9 10V16C9 18.2091 10.7909 20 13 20C15.2091 20 17 18.2091 17 16V14"
        stroke={primaryColor}
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Chest piece circle */}
      <circle
        cx="17"
        cy="13"
        r="2"
        fill={secondaryColor}
        stroke={secondaryColor}
        strokeWidth="0.5"
      />
      {/* Cross on chest piece */}
      <path
        d="M17 12V14M16 13H18"
        stroke="white"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Size configuration for the logo variants.
 *
 * @type {Object.<string, {iconSize: number, textSize: string, taglineSize: string}>}
 */
const SIZE_CONFIG = {
  xs: {
    iconSize: 18,
    textSize: "text-base",
    taglineSize: "text-[10px]",
    gap: "gap-1",
  },
  sm: {
    iconSize: 22,
    textSize: "text-lg",
    taglineSize: "text-[10px]",
    gap: "gap-1.5",
  },
  md: {
    iconSize: 28,
    textSize: "text-2xl",
    taglineSize: "text-xs",
    gap: "gap-2",
  },
  lg: {
    iconSize: 36,
    textSize: "text-3xl",
    taglineSize: "text-sm",
    gap: "gap-2.5",
  },
  xl: {
    iconSize: 48,
    textSize: "text-4xl",
    taglineSize: "text-base",
    gap: "gap-3",
  },
};

/**
 * StatBook Logo Component.
 *
 * @param {Object}  props
 * @param {"xs"|"sm"|"md"|"lg"|"xl"}  [props.size="md"]       - Logo size variant
 * @param {boolean}                   [props.showTagline=false] - Whether to show "Your Health, Instantly Booked"
 * @param {boolean}                   [props.animate=true]      - Whether to animate on mount
 * @param {string}                    [props.href="/"]          - Link destination (set to null to disable link)
 * @param {string}                    [props.className=""]      - Additional CSS classes
 * @param {"light"|"dark"}            [props.theme="light"]     - Color theme for background contrast
 *
 * @returns {JSX.Element} StatBook logo
 *
 * @example
 * // Default usage in header
 * <StatBookLogo size="md" />
 *
 * @example
 * // Large version on login page with tagline
 * <StatBookLogo size="xl" showTagline animate />
 *
 * @example
 * // Non-clickable version inside a link already
 * <StatBookLogo size="sm" href={null} />
 */
export default function StatBookLogo({
  size = "md",
  showTagline = false,
  animate = true,
  href = "/",
  className = "",
  theme = "light",
}) {
  const config = SIZE_CONFIG[size] ?? SIZE_CONFIG.md;

  const logoContent = (
    <motion.div
      className={`flex flex-col items-start select-none ${className}`}
      initial={animate ? { opacity: 0, x: -10 } : false}
      animate={animate ? { opacity: 1, x: 0 } : false}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      {/* Main logo row: icon + wordmark */}
      <div className={`flex items-center ${config.gap}`}>
        {/* Stethoscope icon with subtle pulse animation */}
        <motion.div
          whileHover={{ rotate: [0, -10, 10, 0] }}
          transition={{ duration: 0.5 }}
          className="flex-shrink-0"
        >
          <StethoscopeIcon
            size={config.iconSize}
            primaryColor="#0EA5E9"
            secondaryColor="#10B981"
          />
        </motion.div>

        {/* Wordmark: Stat + Book */}
        <div className="flex items-baseline leading-none">
          <span
            className={`font-bold tracking-tight ${config.textSize}`}
            style={{ color: "#0EA5E9" }}
          >
            Stat
          </span>
          <span
            className={`font-bold tracking-tight ${config.textSize}`}
            style={{ color: "#10B981" }}
          >
            Book
          </span>
        </div>
      </div>

      {/* Optional tagline */}
      {showTagline && (
        <motion.p
          className={`${config.taglineSize} font-medium tracking-wide mt-0.5`}
          style={{
            color: theme === "dark" ? "rgba(255,255,255,0.7)" : "#64748B",
            paddingLeft: `${config.iconSize + (size === "xs" ? 4 : size === "sm" ? 6 : size === "md" ? 8 : size === "lg" ? 10 : 12)}px`,
          }}
          initial={animate ? { opacity: 0 } : false}
          animate={animate ? { opacity: 1 } : false}
          transition={{ delay: 0.3, duration: 0.4 }}
        >
          Your Health, Instantly Booked
        </motion.p>
      )}
    </motion.div>
  );

  // Wrap in link if href is provided
  if (href) {
    return (
      <Link
        href={href}
        className="inline-flex focus:outline-none focus:ring-2 focus:ring-sky-400 focus:ring-offset-2 rounded-lg"
        aria-label="StatBook — Your Health, Instantly Booked — Go to home"
      >
        {logoContent}
      </Link>
    );
  }

  return logoContent;
}

/**
 * Horizontal logo variant with icon + text in a single row.
 * Identical to default but explicitly exported for clarity.
 *
 * @param {Object} props - Same as StatBookLogo
 * @returns {JSX.Element}
 */
export function StatBookLogoHorizontal(props) {
  return <StatBookLogo {...props} />;
}

/**
 * Compact logo variant — just the "SB" monogram with stethoscope icon.
 * Used in collapsed sidebars and favicon contexts.
 *
 * @param {Object}  props
 * @param {number}  [props.size=36]         - Size in pixels
 * @param {boolean} [props.animate=true]    - Animate on mount
 * @param {string}  [props.className=""]    - Additional classes
 *
 * @returns {JSX.Element}
 */
export function StatBookLogoMark({ size = 36, animate = true, className = "" }) {
  return (
    <motion.div
      className={`inline-flex items-center justify-center rounded-xl ${className}`}
      style={{
        background: "linear-gradient(135deg, #0EA5E9 0%, #10B981 100%)",
        width: size,
        height: size,
        minWidth: size,
      }}
      initial={animate ? { opacity: 0, scale: 0.8 } : false}
      animate={animate ? { opacity: 1, scale: 1 } : false}
      transition={{ duration: 0.4, type: "spring", stiffness: 200 }}
      whileHover={{ scale: 1.05 }}
      aria-label="StatBook"
    >
      <span
        className="font-bold text-white leading-none"
        style={{ fontSize: size * 0.38 }}
      >
        SB
      </span>
    </motion.div>
  );
}