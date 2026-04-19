/**
 * @fileoverview Custom 404 Not Found Page
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Home, ArrowLeft, Stethoscope,
  Search, AlertCircle,
} from "lucide-react";
import StatBookLogo from "@/components/shared/StatBookLogo";
import Link from "next/link";

export default function NotFoundPage() {
  const router = useRouter();

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden"
      style={{
        background: "linear-gradient(135deg, #F0F9FF 0%, #ECFDF5 100%)",
      }}
    >
      {/* Background blobs */}
      <div
        className="absolute top-[-10%] right-[-5%] w-80 h-80 rounded-full opacity-15 blur-3xl pointer-events-none"
        style={{ backgroundColor: "#0EA5E9" }}
      />
      <div
        className="absolute bottom-[-10%] left-[-5%] w-64 h-64 rounded-full opacity-10 blur-3xl pointer-events-none"
        style={{ backgroundColor: "#10B981" }}
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-md">
        {/* Logo */}
        <div className="mb-8">
          <StatBookLogo size="lg" href="/" showTagline animate />
        </div>

        {/* Floating 404 illustration */}
        <motion.div
          animate={{ y: [0, -12, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="mb-8"
        >
          <div
            className="w-28 h-28 rounded-3xl flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, #0F172A, #1E293B)",
              boxShadow: "0 20px 40px rgba(15,23,42,0.3)",
            }}
          >
            <div className="text-center">
              <p
                className="font-black leading-none"
                style={{ fontSize: 36, color: "#0EA5E9" }}
              >
                404
              </p>
              <p style={{ fontSize: 10, color: "#64748B", marginTop: 2 }}>
                PAGE NOT FOUND
              </p>
            </div>
          </div>
        </motion.div>

        {/* Text */}
        <motion.h1
          className="text-2xl md:text-3xl font-bold text-slate-900 mb-3"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          Oops! Page not found
        </motion.h1>

        <motion.p
          className="text-slate-500 text-sm leading-relaxed mb-8 max-w-xs"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          The page you&apos;re looking for doesn&apos;t exist or has been
          moved. Let&apos;s get you back to your health journey on StatBook.
        </motion.p>

        {/* Quick links */}
        <motion.div
          className="w-full space-y-3 mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          {[
            {
              icon: Home,
              label: "Go to Home",
              href: "/home",
              primary: true,
            },
            {
              icon: Stethoscope,
              label: "Find Hospitals",
              href: "/hospitals",
              primary: false,
            },
            {
              icon: Search,
              label: "Book a Consultation",
              href: "/online-consultation",
              primary: false,
            },
          ].map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 + i * 0.08 }}
            >
              <Link href={item.href}>
                <motion.div
                  whileHover={{ scale: 1.02, x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  className={`flex items-center gap-3 w-full px-5 py-3.5 rounded-2xl text-sm font-bold transition-all ${
                    item.primary
                      ? "text-white"
                      : "text-slate-700 border border-slate-200 bg-white hover:border-sky-300"
                  }`}
                  style={
                    item.primary
                      ? {
                          background:
                            "linear-gradient(135deg, #0EA5E9, #0284C7)",
                          boxShadow:
                            "0 4px 16px rgba(14,165,233,0.35)",
                        }
                      : {
                          boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
                        }
                  }
                >
                  <item.icon
                    size={18}
                    color={item.primary ? "white" : "#0EA5E9"}
                  />
                  {item.label}
                </motion.div>
              </Link>
            </motion.div>
          ))}
        </motion.div>

        {/* Back button */}
        <motion.button
          onClick={() => router.back()}
          whileHover={{ x: -3 }}
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 font-semibold"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
        >
          <ArrowLeft size={15} />
          Go back to previous page
        </motion.button>

        <motion.p
          className="mt-8 text-xs text-slate-400"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          © {new Date().getFullYear()} StatBook — Your Health, Instantly Booked
        </motion.p>
      </div>
    </div>
  );
}