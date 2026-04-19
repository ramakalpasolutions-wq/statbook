/**
 * @fileoverview User Emergency — Coming Soon Page
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { motion } from "framer-motion";
import { Ambulance, ArrowLeft, Phone } from "lucide-react";
import { useRouter } from "next/navigation";
import StatBookLogo from "@/components/shared/StatBookLogo";

export default function EmergencyPage() {
  const router = useRouter();

  return (
    <motion.div
      className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden"
      style={{ background: "linear-gradient(135deg, #FFF7ED 0%, #FEF2F2 100%)" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* Background */}
      <div
        className="absolute top-[-10%] right-[-5%] w-80 h-80 rounded-full opacity-15 blur-3xl pointer-events-none"
        style={{ backgroundColor: "#EF4444" }}
      />
      <div
        className="absolute bottom-[-10%] left-[-5%] w-64 h-64 rounded-full opacity-10 blur-3xl pointer-events-none"
        style={{ backgroundColor: "#F59E0B" }}
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-md">
        {/* Floating ambulance icon */}
        <motion.div
          animate={{ y: [0, -14, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="mb-8"
        >
          <div
            className="w-24 h-24 rounded-3xl flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, #EF4444, #DC2626)",
              boxShadow: "0 20px 40px rgba(239,68,68,0.35)",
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
          Emergency Services
        </motion.h1>

        <motion.p
          className="text-red-600 font-bold text-lg mt-2"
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
          StatBook Emergency will provide instant emergency bed availability,
          real-time hospital capacity, and rapid medical response — all in one tap.
        </motion.p>

        {/* Emergency notice */}
        <motion.div
          className="mt-6 w-full p-4 rounded-2xl border-2 border-red-200"
          style={{ backgroundColor: "rgba(239,68,68,0.06)" }}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
        >
          <p className="text-red-700 font-bold text-sm mb-1">
            🚨 Medical Emergency?
          </p>
          <p className="text-red-600 text-xs mb-3">
            For life-threatening emergencies, please call immediately:
          </p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Ambulance", number: "108" },
              { label: "Police", number: "100" },
              { label: "Fire", number: "101" },
              { label: "Women Helpline", number: "1091" },
            ].map((service) => (
              <a
                key={service.label}
                href={`tel:${service.number}`}
                className="flex items-center justify-between p-2.5 rounded-xl border border-red-200 hover:bg-red-100 transition-colors"
              >
                <span className="text-xs font-semibold text-red-700">
                  {service.label}
                </span>
                <span className="text-sm font-bold text-red-600 flex items-center gap-1">
                  <Phone size={12} />
                  {service.number}
                </span>
              </a>
            ))}
          </div>
        </motion.div>

        {/* Features coming soon */}
        <motion.div
          className="mt-6 w-full space-y-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          {[
            "Real-time emergency bed availability",
            "Nearest hospital routing",
            "One-tap ambulance booking",
            "Emergency contact alerts",
            "Live tracking & status updates",
          ].map((f, i) => (
            <motion.div
              key={f}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6 + i * 0.08 }}
              className="flex items-center gap-3 p-3 rounded-xl bg-white/70 backdrop-blur-sm border border-white text-left"
            >
              <span
                className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                style={{ backgroundColor: "#EF4444" }}
              >
                ✓
              </span>
              <p className="text-sm font-medium text-slate-700">{f}</p>
            </motion.div>
          ))}
        </motion.div>

        <motion.button
          onClick={() => router.back()}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="mt-8 flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
        >
          <ArrowLeft size={16} />
          Go Back
        </motion.button>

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