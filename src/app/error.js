/**
 * @fileoverview Global Error Boundary Page
 * Catches and displays unhandled errors gracefully.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, RefreshCw, Home, Mail } from "lucide-react";
import StatBookLogo from "@/components/shared/StatBookLogo";
import Link from "next/link";

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    // Log error to monitoring service
    console.error("[StatBook] Unhandled error:", error);
  }, [error]);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden"
      style={{ background: "linear-gradient(135deg, #FFF7ED, #FEF2F2)" }}
    >
      {/* Background */}
      <div
        className="absolute top-0 right-0 w-72 h-72 rounded-full opacity-15 blur-3xl pointer-events-none"
        style={{ backgroundColor: "#EF4444" }}
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-md">
        {/* Logo */}
        <div className="mb-8">
          <StatBookLogo size="lg" href="/" animate />
        </div>

        {/* Error icon */}
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="mb-6"
        >
          <div
            className="w-24 h-24 rounded-3xl flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, #EF4444, #DC2626)",
              boxShadow: "0 20px 40px rgba(239,68,68,0.3)",
            }}
          >
            <AlertTriangle size={44} color="white" />
          </div>
        </motion.div>

        <motion.h1
          className="text-2xl md:text-3xl font-bold text-slate-900 mb-3"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          Something went wrong
        </motion.h1>

        <motion.p
          className="text-slate-500 text-sm leading-relaxed mb-2 max-w-xs"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          An unexpected error occurred on StatBook. Our team has been
          notified and is working to fix this.
        </motion.p>

        {/* Error details (dev only) */}
        {process.env.NODE_ENV === "development" && error?.message && (
          <motion.div
            className="mb-6 w-full p-3 rounded-xl bg-red-50 border border-red-200 text-left"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            <p className="text-xs font-bold text-red-600 mb-1">
              Dev Error Details:
            </p>
            <p className="text-xs text-red-500 font-mono break-all">
              {error.message}
            </p>
          </motion.div>
        )}

        {/* Actions */}
        <motion.div
          className="flex flex-col gap-3 w-full mt-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={reset}
            className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl text-sm font-bold text-white"
            style={{
              background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
              boxShadow: "0 4px 16px rgba(14,165,233,0.35)",
            }}
          >
            <RefreshCw size={16} />
            Try Again
          </motion.button>

          <Link href="/home">
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl text-sm font-bold text-slate-700 border border-slate-200 bg-white"
            >
              <Home size={16} color="#0EA5E9" />
              Go to Home
            </motion.div>
          </Link>

          <a
            href="mailto:support@statbook.in"
            className="flex items-center justify-center gap-2 text-sm text-slate-500 hover:text-sky-600 font-semibold py-2"
          >
            <Mail size={14} />
            Contact StatBook Support
          </a>
        </motion.div>

        <motion.p
          className="mt-8 text-xs text-slate-400"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
        >
          © {new Date().getFullYear()} StatBook — Your Health, Instantly Booked
        </motion.p>
      </div>
    </div>
  );
}