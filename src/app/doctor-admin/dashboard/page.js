/**
 * @fileoverview Doctor Admin Dashboard
 * Stats + today's online consultations preview.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  CalendarCheck, CalendarDays, Activity,
  Laptop, RefreshCw, Clock, ExternalLink,
  AlertCircle, ChevronRight, Building2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/utils";

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const cardVariants = {
  initial: { opacity: 0, y: 30, scale: 0.97 },
  animate: (i) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { delay: i * 0.08, duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  }),
};

function useCounter(target) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (typeof target !== "number") return;
    const steps = 40;
    const increment = target / steps;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      setCount(Math.min(Math.round(increment * step), target));
      if (step >= steps) clearInterval(timer);
    }, 1000 / steps);
    return () => clearInterval(timer);
  }, [target]);
  return count;
}

function StatCard({ label, value, icon: Icon, color, index }) {
  const displayValue = useCounter(typeof value === "number" ? value : 0);

  return (
    <motion.div
      custom={index}
      variants={cardVariants}
      initial="initial"
      animate="animate"
      whileHover={{ y: -4, boxShadow: "0 20px 40px rgba(0,0,0,0.10)" }}
      className="bg-white rounded-2xl p-5 md:p-6 relative overflow-hidden cursor-default"
      style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
    >
      <div
        className="absolute top-0 right-0 w-28 h-28 rounded-full opacity-[0.07] -translate-y-6 translate-x-6"
        style={{ backgroundColor: color }}
      />
      <div
        className="w-11 h-11 rounded-xl flex items-center justify-center mb-4"
        style={{ backgroundColor: color + "15" }}
      >
        <Icon size={22} color={color} />
      </div>
      <p className="text-3xl font-bold text-slate-900 leading-none">
        {displayValue.toLocaleString("en-IN")}
      </p>
      <p className="text-sm text-slate-500 font-medium mt-1.5">{label}</p>
    </motion.div>
  );
}

function UpcomingOnlineCard({ consultation, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -15 }}
      animate={{
        opacity: 1,
        x: 0,
        transition: { delay: 0.4 + index * 0.06 },
      }}
      className="flex items-center justify-between p-4 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center text-white text-xs font-bold"
          style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
        >
          {consultation.patientName?.[0]?.toUpperCase() ?? "P"}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-800 truncate">
            {consultation.patientName}
          </p>
          <p className="text-xs text-slate-400 flex items-center gap-1">
            <Clock size={10} />
            {consultation.timeSlot}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0 ml-3">
        {consultation.meetLink && (
          <a
            href={consultation.meetLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700 px-2.5 py-1.5 rounded-lg border border-sky-200 hover:bg-sky-50 transition-all"
          >
            <ExternalLink size={11} />
            Join
          </a>
        )}
        <span
          className="text-[10px] font-bold px-2 py-1 rounded-full"
          style={{ backgroundColor: "#DBEAFE", color: "#2563EB" }}
        >
          Online
        </span>
      </div>
    </motion.div>
  );
}

export default function DoctorDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [todayOnline, setTodayOnline] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await fetch("/api/doctor-admin/dashboard", {
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error ?? "Failed to load");
      setStats(data.stats);
      setTodayOnline(data.todayOnline ?? []);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const statCards = stats
    ? [
        {
          label: "Total Consultations",
          value: stats.totalConsultations,
          icon: CalendarCheck,
          color: "#0EA5E9",
        },
        {
          label: "This Month",
          value: stats.thisMonthConsultations,
          icon: CalendarDays,
          color: "#10B981",
        },
        {
          label: "Today",
          value: stats.todayConsultations,
          icon: Activity,
          color: "#F59E0B",
        },
      ]
    : [];

  return (
    <motion.div
      className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto"
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <motion.h1
            className="text-2xl md:text-3xl font-bold text-slate-900"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            Dashboard
          </motion.h1>
          <motion.p
            className="text-slate-500 text-sm mt-1 flex items-center gap-1.5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Clock size={13} />
            Updated {formatDate(lastUpdated, "time")}
          </motion.p>
        </div>
        <motion.button
          onClick={fetchData}
          disabled={isLoading}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-60"
          style={{
            background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
            boxShadow: "0 4px 12px rgba(14,165,233,0.3)",
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <motion.div
            animate={isLoading ? { rotate: 360 } : { rotate: 0 }}
            transition={
              isLoading
                ? { duration: 0.8, repeat: Infinity, ease: "linear" }
                : {}
            }
          >
            <RefreshCw size={15} />
          </motion.div>
          Refresh
        </motion.button>
      </div>

      {/* Error */}
      {error && (
        <motion.div
          className="mb-6 flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <AlertCircle size={16} color="#DC2626" />
          <p className="text-red-700 text-sm">{error}</p>
          <button
            onClick={fetchData}
            className="ml-auto text-red-600 text-sm font-semibold"
          >
            Retry
          </button>
        </motion.div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {isLoading
          ? Array.from({ length: 3 }, (_, i) => (
              <motion.div
                key={i}
                custom={i}
                variants={cardVariants}
                initial="initial"
                animate="animate"
                className="bg-white rounded-2xl p-5 animate-pulse"
                style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
              >
                <div className="w-11 h-11 rounded-xl bg-slate-100 mb-4" />
                <div className="h-8 w-20 bg-slate-100 rounded mb-2" />
                <div className="h-4 w-28 bg-slate-100 rounded" />
              </motion.div>
            ))
          : statCards.map((card, i) => (
              <StatCard key={card.label} {...card} index={i} />
            ))}
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Today's Online Consultations */}
        <motion.div
          className="lg:col-span-2 bg-white rounded-2xl overflow-hidden"
          style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: "rgba(14,165,233,0.1)" }}
              >
                <Laptop size={16} color="#0EA5E9" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-800">
                  Today&apos;s Online Consultations
                </h2>
                <p className="text-xs text-slate-400">
                  {todayOnline.length} appointments
                </p>
              </div>
            </div>
            <button
              onClick={() => router.push("/doctor-admin/online-consultation")}
              className="flex items-center gap-1 text-xs text-sky-600 font-semibold hover:underline"
            >
              View All <ChevronRight size={13} />
            </button>
          </div>

          <div className="p-4 space-y-2">
            {isLoading ? (
              Array.from({ length: 4 }, (_, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-4 rounded-xl animate-pulse"
                >
                  <div className="w-9 h-9 rounded-xl bg-slate-100" />
                  <div className="flex-1">
                    <div className="h-4 w-36 bg-slate-100 rounded mb-1.5" />
                    <div className="h-3 w-24 bg-slate-100 rounded" />
                  </div>
                </div>
              ))
            ) : todayOnline.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                <Laptop size={32} className="opacity-30 mb-3" />
                <p className="text-sm font-medium">
                  No online consultations today
                </p>
                <p className="text-xs mt-1">
                  Online appointments will appear here
                </p>
              </div>
            ) : (
              todayOnline.map((c, i) => (
                <UpcomingOnlineCard key={c.id} consultation={c} index={i} />
              ))
            )}
          </div>
        </motion.div>

        {/* Quick stats */}
        <motion.div
          className="space-y-4"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
        >
          {/* Consultation type breakdown */}
          <div
            className="bg-white rounded-2xl p-5"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <h3 className="text-sm font-bold text-slate-800 mb-4">
              Consultation Types
            </h3>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="h-5 bg-slate-100 rounded animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {[
                  {
                    label: "Online",
                    value: stats?.onlineConsultations ?? 0,
                    color: "#0EA5E9",
                    icon: Laptop,
                  },
                  {
                    label: "In-Person",
                    value: stats?.offlineConsultations ?? 0,
                    color: "#10B981",
                    icon: Building2,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between p-3 rounded-xl"
                    style={{ backgroundColor: item.color + "10" }}
                  >
                    <div className="flex items-center gap-2">
                      <item.icon size={14} color={item.color} />
                      <span className="text-sm font-medium text-slate-700">
                        {item.label}
                      </span>
                    </div>
                    <span
                      className="text-sm font-bold"
                      style={{ color: item.color }}
                    >
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Status breakdown */}
          <div
            className="bg-white rounded-2xl p-5"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <h3 className="text-sm font-bold text-slate-800 mb-4">
              Status Breakdown
            </h3>
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-4 bg-slate-100 rounded animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {[
                  {
                    label: "Completed",
                    value: stats?.completedConsultations ?? 0,
                    color: "#10B981",
                  },
                  {
                    label: "Cancelled",
                    value: stats?.cancelledConsultations ?? 0,
                    color: "#EF4444",
                  },
                  {
                    label: "Rescheduled",
                    value: stats?.rescheduledConsultations ?? 0,
                    color: "#8B5CF6",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between px-3 py-2 rounded-lg"
                    style={{ backgroundColor: item.color + "08" }}
                  >
                    <span className="text-xs font-medium text-slate-600">
                      {item.label}
                    </span>
                    <span
                      className="text-sm font-bold"
                      style={{ color: item.color }}
                    >
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}