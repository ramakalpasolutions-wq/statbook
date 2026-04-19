/**
 * @fileoverview Global Loading Page
 * Shown during page navigation transitions.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { motion } from "framer-motion";
import StatBookLogo from "@/components/shared/StatBookLogo";

export default function GlobalLoading() {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center gap-6"
      style={{ background: "linear-gradient(135deg, #F0F9FF, #ECFDF5)" }}
    >
      {/* Logo */}
      <StatBookLogo size="lg" href={null} animate showTagline />

      {/* Spinner */}
      <div className="flex items-center gap-3">
        <motion.div
          className="w-5 h-5 rounded-full border-[3px] border-t-transparent"
          style={{ borderColor: "#0EA5E9", borderTopColor: "transparent" }}
          animate={{ rotate: 360 }}
          transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
        />
        <p className="text-sm font-semibold text-slate-500">
          Loading StatBook...
        </p>
      </div>

      {/* Animated dots */}
      <div className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: "#0EA5E9" }}
            animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
            transition={{
              duration: 1.2,
              repeat: Infinity,
              delay: i * 0.2,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>
    </div>
  );
}