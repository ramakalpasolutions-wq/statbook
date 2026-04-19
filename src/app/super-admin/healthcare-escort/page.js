/**
 * @fileoverview Super Admin Healthcare Escort — Coming Soon Page
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { motion } from "framer-motion";
import { Ambulance, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import StatBookLogo from "@/components/shared/StatBookLogo";

export default function HealthcareEscortComingSoonPage() {
  const router = useRouter();

  return (
    <motion.div
      className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden"
      style={{ background: "linear-gradient(135deg, #FFF7ED 0%, #FEF2F2 100%)" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* Background blobs */}
      <div
        className="absolute top-[-10%] right-[-5%] w-80 h-80 rounded-full opacity-15 blur-3xl pointer-events-none"
        style={{ backgroundColor: "#F59E0B" }}
      />
      <div
        className="absolute bottom-[-10%] left-[-5%] w-80 h-80 rounded-full opacity-10 blur-3xl pointer-events-none"
        style={{ backgroundColor: "#EF4444" }}
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-md">
        {/* Floating icon */}
        <motion.div
          animate={{ y: [0, -12, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
          className="mb-8"
        >
          <div
            className="w-24 h-24 rounded-3xl flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, #F59E0B, #EF4444)",
              boxShadow: "0 20px 40px rgba(245,158,11,0.3)",
            }}
          >
            <Ambulance size={44} color="white" />
          </div>
        </motion.div>

        <StatBookLogo size="md" href={null} animate />

        <motion.h1
          className="text-3xl md:text-4xl font-bold text-slate-900 mt-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          Healthcare Escort
        </motion.h1>
        <motion.p
          className="text-slate-500 mt-3 text-lg font-medium"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          Launching Soon
        </motion.p>
        <motion.p
          className="text-slate-400 mt-3 text-sm leading-relaxed max-w-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          StatBook Healthcare Escort will provide dedicated medical transport and
          patient assistance services — from home to hospital and back.
        </motion.p>

        {/* Features */}
        <motion.div
          className="mt-8 w-full space-y-3"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          {[
            "On-demand medical transport booking",
            "Trained healthcare escort personnel",
            "Real-time tracking",
            "Emergency & scheduled rides",
            "Insurance-compatible billing",
          ].map((feature, i) => (
            <motion.div
              key={feature}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 + i * 0.08 }}
              className="flex items-center gap-3 p-3 rounded-xl bg-white/70 backdrop-blur-sm border border-white/80 text-left"
              style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}
            >
              <div
                className="w-6 h-6 rounded-lg flex-shrink-0 flex items-center justify-center"
                style={{ backgroundColor: "rgba(245,158,11,0.15)" }}
              >
                <span className="text-amber-600 text-xs font-bold">✓</span>
              </div>
              <p className="text-sm font-medium text-slate-700">{feature}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Back button */}
        <motion.button
          onClick={() => router.back()}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="mt-8 flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
        >
          <ArrowLeft size={16} />
          Go Back
        </motion.button>

        <motion.p
          className="mt-8 text-xs text-slate-400"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
        >
          © {new Date().getFullYear()} StatBook — Your Health, Instantly Booked
        </motion.p>
      </div>
    </motion.div>
  );
}