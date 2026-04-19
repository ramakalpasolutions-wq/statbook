/**
 * @fileoverview User Healthcare Escort — Coming Soon Page
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { motion } from "framer-motion";
import { Car, ArrowLeft, MapPin, Clock, Shield } from "lucide-react";
import { useRouter } from "next/navigation";
import StatBookLogo from "@/components/shared/StatBookLogo";

export default function HealthcareEscortPage() {
  const router = useRouter();

  return (
    <motion.div
      className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden"
      style={{ background: "linear-gradient(135deg, #F0FDF4 0%, #ECFDF5 100%)" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* Background */}
      <div
        className="absolute top-[-10%] right-[-5%] w-80 h-80 rounded-full opacity-15 blur-3xl pointer-events-none"
        style={{ backgroundColor: "#10B981" }}
      />
      <div
        className="absolute bottom-[-10%] left-[-5%] w-64 h-64 rounded-full opacity-10 blur-3xl pointer-events-none"
        style={{ backgroundColor: "#0EA5E9" }}
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-md">
        {/* Floating car icon */}
        <motion.div
          animate={{ y: [0, -14, 0], x: [0, 5, 0] }}
          transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
          className="mb-8"
        >
          <div
            className="w-24 h-24 rounded-3xl flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, #10B981, #059669)",
              boxShadow: "0 20px 40px rgba(16,185,129,0.35)",
            }}
          >
            <Car size={44} color="white" />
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
          className="text-emerald-600 font-bold text-lg mt-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          Launching Soon
        </motion.p>

        <motion.p
          className="text-slate-500 text-sm mt-3 leading-relaxed max-w-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          StatBook Healthcare Escort provides trained personnel and vehicles to
          safely transport patients to and from medical appointments — so you
          never have to worry about logistics.
        </motion.p>

        {/* What to expect */}
        <motion.div
          className="mt-6 grid grid-cols-3 gap-3 w-full"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          {[
            { icon: MapPin, label: "Door-to-Door", color: "#10B981" },
            { icon: Shield, label: "Safe & Insured", color: "#0EA5E9" },
            { icon: Clock, label: "On-Time", color: "#F59E0B" },
          ].map((f) => (
            <div
              key={f.label}
              className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-white/70 backdrop-blur-sm"
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: f.color + "15" }}
              >
                <f.icon size={20} color={f.color} />
              </div>
              <p className="text-xs font-semibold text-slate-700">{f.label}</p>
            </div>
          ))}
        </motion.div>

        {/* Features */}
        <motion.div
          className="mt-5 w-full space-y-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          {[
            "Trained healthcare escort personnel",
            "Wheelchair-accessible vehicles",
            "Scheduled & on-demand rides",
            "Insurance-compatible billing",
            "Real-time tracking for family",
            "Available 24/7 across major cities",
          ].map((f, i) => (
            <motion.div
              key={f}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6 + i * 0.07 }}
              className="flex items-center gap-3 p-3 rounded-xl bg-white/80 backdrop-blur-sm border border-white/80 text-left"
            >
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0"
                style={{ backgroundColor: "#10B981" }}
              >
                ✓
              </span>
              <p className="text-sm font-medium text-slate-700">{f}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Notify button */}
        <motion.div
          className="mt-8 w-full flex flex-col sm:flex-row gap-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
        >
          <motion.button
            onClick={() => router.back()}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold"
          >
            <ArrowLeft size={16} />
            Go Back
          </motion.button>
        </motion.div>

        <motion.p
          className="mt-6 text-xs text-slate-400"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.1 }}
        >
          © {new Date().getFullYear()} StatBook — Your Health, Instantly Booked
        </motion.p>
      </div>
    </motion.div>
  );
}