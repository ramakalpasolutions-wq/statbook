/**
 * @fileoverview Optimized Cloudinary Image Component
 * Wraps Next.js Image with Cloudinary transformations.
 * Provides consistent image rendering across StatBook.
 *
 * @module components/shared/CloudinaryImage
 */

"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { getInitials } from "@/lib/utils";

/**
 * CloudinaryImage Component
 * Shows image with fallback initials avatar if image fails.
 *
 * @param {Object}  props
 * @param {string}  [props.src]         - Cloudinary image URL
 * @param {string}  props.alt           - Alt text
 * @param {string}  [props.fallbackName] - Name used for initials fallback
 * @param {number}  [props.width=80]    - Image width
 * @param {number}  [props.height=80]   - Image height
 * @param {"circle"|"square"|"rounded"} [props.shape="square"] - Image shape
 * @param {string}  [props.className]   - Additional classes
 * @param {string}  [props.gradientFrom] - Gradient start color for fallback
 * @param {string}  [props.gradientTo]   - Gradient end color for fallback
 *
 * @returns {JSX.Element}
 *
 * @example
 * <CloudinaryImage
 *   src={doctor.photo}
 *   alt={`Dr. ${doctor.name}`}
 *   fallbackName={doctor.name}
 *   width={64}
 *   height={64}
 *   shape="circle"
 * />
 */
export default function CloudinaryImage({
  src,
  alt,
  fallbackName,
  width = 80,
  height = 80,
  shape = "square",
  className = "",
  gradientFrom = "#0EA5E9",
  gradientTo = "#10B981",
}) {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const borderRadius =
    shape === "circle"
      ? "9999px"
      : shape === "rounded"
      ? "12px"
      : "8px";

  const initials = fallbackName ? getInitials(fallbackName) : "SB";

  const showFallback = !src || hasError;

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center flex-shrink-0 ${className}`}
      style={{
        width,
        height,
        borderRadius,
        background: showFallback
          ? `linear-gradient(135deg, ${gradientFrom}, ${gradientTo})`
          : "transparent",
      }}
    >
      {showFallback ? (
        /* Initials fallback */
        <span
          className="font-bold text-white select-none"
          style={{ fontSize: Math.max(width * 0.3, 12) }}
        >
          {initials}
        </span>
      ) : (
        <>
          {/* Loading skeleton */}
          {isLoading && (
            <div
              className="absolute inset-0 animate-pulse"
              style={{ backgroundColor: "#E2E8F0", borderRadius }}
            />
          )}

          {/* Actual image */}
          <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            className="object-cover w-full h-full"
            style={{ borderRadius, opacity: isLoading ? 0 : 1 }}
            onLoad={() => setIsLoading(false)}
            onError={() => {
              setHasError(true);
              setIsLoading(false);
            }}
            unoptimized={src?.includes("cloudinary.com") ?? false}
          />
        </>
      )}
    </div>
  );
}

/**
 * Avatar component — circle-shaped CloudinaryImage with fixed sizes.
 *
 * @param {Object} props
 * @param {string} [props.src]          - Image URL
 * @param {string} props.name           - Name for initials fallback
 * @param {"xs"|"sm"|"md"|"lg"|"xl"} [props.size="md"] - Avatar size
 * @param {string} [props.className]    - Additional classes
 *
 * @returns {JSX.Element}
 *
 * @example
 * <Avatar src={user.avatar} name={user.name} size="md" />
 */
export function Avatar({ src, name, size = "md", className = "" }) {
  const sizeMap = {
    xs: 24,
    sm: 32,
    md: 40,
    lg: 56,
    xl: 80,
  };

  const px = sizeMap[size] ?? sizeMap.md;

  return (
    <CloudinaryImage
      src={src}
      alt={name ?? "Avatar"}
      fallbackName={name}
      width={px}
      height={px}
      shape="circle"
      className={className}
    />
  );
}