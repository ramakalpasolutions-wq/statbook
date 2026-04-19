/**
 * @fileoverview Reusable Coming Soon Page Component
 * Used for unbuilt features with animated floating icon.
 * StatBook — Your Health, Instantly Booked
 *
 * @module components/shared/ComingSoon
 */

"use client";

import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import StatBookLogo from "@/components/shared/StatBookLogo";

/**
 * ComingSoon Component
 *
 * @param {Object}   props
 * @param {string}   props.title          - Feature name e.g. "Lab Management"
 * @param {string}   [props.description]  - Description of upcoming feature
 * @param {React.ComponentType} props.icon - Lucide icon component
 * @param {string}   [props.iconColor]    - Icon and gradient color
 * @param {string[]} [props.features]     - List of upcoming feature bullets
 * @param {string}   [props.bgFrom]       - Gradient start color for background
 * @param {string}   [props.bgTo]         - Gradient end color for background
 *
 * @returns {JSX.Element}
 *
 * @example
 * <ComingSoon
 *   title="Healthcare Escort"
 *   icon={Ambulance}
 *   iconColor="#F59E0B"
 *   features={["On-demand booking", "Live tracking"]}
 * />
 */
export default function ComingSoon({
  title,
  description,
  icon: Icon,
  iconColor = "#0EA5E9",
  features = [],
  bgFrom = "#F0F9FF",
  bgTo = "#ECFDF5",
}) {
  const router = useRouter();

  return (
    <motion.div
      className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden"
      style={{ background: `linear-gradient(135deg, ${bgFrom} 0%, ${bgTo} 100%)` }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* Background blob */}
      <div
        className="absolute top-[-10%] right-[-5%] w-80 h-80 rounded-full opacity-15 blur-3xl pointer-events-none"
        style={{ backgroundColor: iconColor }}
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-md">
        {/* Floating icon */}
        <motion.div
          animate={{ y: [0, -14, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
          className="mb-8"
        >
          <div
            className="w-24 h-24 rounded-3xl flex items-center justify-center"
            style={{
              background: `linear-gradient(135deg, ${iconColor}, ${iconColor}CC)`,
              boxShadow: `0 20px 40px ${iconColor}40`,
            }}
          >
            {Icon && <Icon size={44} color="white" />}
          </div>
        </motion.div>

        {/* Logo */}
        <StatBookLogo size="md" href={null} animate />

        <motion.h1
          className="text-3xl md:text-4xl font-bold text-slate-900 mt-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          {title}
        </motion.h1>

        <motion.p
          className="font-bold text-lg mt-2"
          style={{ color: iconColor }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          Launching Soon
        </motion.p>

        {description && (
          <motion.p
            className="text-slate-500 text-sm mt-3 leading-relaxed max-w-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            {description}
          </motion.p>
        )}

        {/* Feature bullets */}
        {features.length > 0 && (
          <motion.div
            className="mt-6 w-full space-y-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            {features.map((feature, i) => (
              <motion.div
                key={feature}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + i * 0.07 }}
                className="flex items-center gap-3 p-3 rounded-xl bg-white/70 backdrop-blur-sm border border-white/80 text-left"
                style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}
              >
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0"
                  style={{ backgroundColor: iconColor }}
                >
                  ✓
                </span>
                <p className="text-sm font-medium text-slate-700">
                  {feature}
                </p>
              </motion.div>
            ))}
          </motion.div>
        )}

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
          className="mt-6 text-xs text-slate-400"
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