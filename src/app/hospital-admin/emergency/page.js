/**
 * @fileoverview Hospital Admin Emergency — Coming Soon
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { motion } from "framer-motion";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import StatBookLogo from "@/components/shared/StatBookLogo";

export default function EmergencyComingSoonPage() {
  const router = useRouter();

  return (
    <motion.div
      className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden"
      style={{ background: "linear-gradient(135deg, #FFF7ED 0%, #FEF2F2 100%)" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div
        className="absolute top-[-10%] right-[-5%] w-72 h-72 rounded-full opacity-15 blur-3xl pointer-events-none"
        style={{ backgroundColor: "#EF4444" }}
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-md">
        <motion.div
          animate={{ y: [0, -12, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
          className="mb-8"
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

        <StatBookLogo size="md" href={null} animate />

        <motion.h1
          className="text-3xl font-bold text-slate-900 mt-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          Emergency Module
        </motion.h1>
        <motion.p
          className="text-slate-500 mt-2 text-lg font-medium"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          Launching Soon
        </motion.p>
        <motion.p
          className="text-slate-400 mt-3 text-sm leading-relaxed"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          Real-time emergency bed management, triage coordination, and critical
          patient alerts are coming to StatBook Hospital Admin.
        </motion.p>

        <motion.button
          onClick={() => router.back()}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="mt-8 flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          <ArrowLeft size={16} />
          Go Back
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
    </motion.div>
  );
}