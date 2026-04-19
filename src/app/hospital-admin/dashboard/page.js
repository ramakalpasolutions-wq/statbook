/**
 * @fileoverview Hospital Admin Dashboard
 * Stats + upcoming consultations list.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Stethoscope,
  CalendarCheck,
  CalendarDays,
  Activity,
  RefreshCw,
  Clock,
  User,
  Laptop,
  Building2,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/utils";

// ── Animation Variants ────────────────────────────────────────────────────────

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

// ── Animated Counter ──────────────────────────────────────────────────────────

function useCounter(target, duration = 1000) {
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
    }, duration / steps);
    return () => clearInterval(timer);
  }, [target, duration]);

  return count;
}

// ── Stat Card ─────────────────────────────────────────────────────────────────

function StatCard({ label, value, icon: Icon, color, index }) {
  const displayValue = useCounter(typeof value === "number" ? value : 0);

  return (
    <motion.div
      custom={index}
      variants={cardVariants}
      initial="initial"
      animate="animate"
      whileHover={{
        y: -4,
        boxShadow: "0 20px 40px rgba(0,0,0,0.10)",
        transition: { duration: 0.2 },
      }}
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

// ── Consultation Type Badge ───────────────────────────────────────────────────

function TypeBadge({ type }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
        type === "online"
          ? "bg-sky-100 text-sky-700"
          : "bg-amber-100 text-amber-700"
      }`}
    >
      {type === "online" ? <Laptop size={9} /> : <Building2 size={9} />}
      {type === "online" ? "Online" : "In-Person"}
    </span>
  );
}

// ── Status Badge ──────────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  const config = {
    pending:     { bg: "#FEF3C7", text: "#D97706", label: "Pending" },
    confirmed:   { bg: "#D1FAE5", text: "#059669", label: "Confirmed" },
    completed:   { bg: "#DBEAFE", text: "#2563EB", label: "Completed" },
    cancelled:   { bg: "#FEE2E2", text: "#DC2626", label: "Cancelled" },
    rescheduled: { bg: "#EDE9FE", text: "#7C3AED", label: "Rescheduled" },
  };
  const c = config[status] ?? config.pending;
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold"
      style={{ backgroundColor: c.bg, color: c.text }}
    >
      {c.label}
    </span>
  );
}

// ── Upcoming Consultation Row ─────────────────────────────────────────────────

function UpcomingRow({ consultation, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -15 }}
      animate={{
        opacity: 1,
        x: 0,
        transition: { delay: 0.4 + index * 0.06, duration: 0.3 },
      }}
      className="flex items-center justify-between p-4 rounded-xl hover:bg-slate-50 transition-colors group"
      style={{ border: "1px solid #F1F5F9" }}
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Avatar */}
        <div
          className="w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center text-white text-xs font-bold"
          style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
        >
          {consultation.patientName?.[0]?.toUpperCase() ?? "P"}
        </div>

        {/* Info */}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-800 truncate">
            {consultation.patientName}
          </p>
          <p className="text-xs text-slate-400 truncate">
            Dr. {consultation.doctorName} •{" "}
            {consultation.timeSlot}
          </p>
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2 flex-shrink-0 ml-3">
        <TypeBadge type={consultation.type} />
        <StatusBadge status={consultation.status} />
      </div>
    </motion.div>
  );
}

// ── Loading Skeleton ──────────────────────────────────────────────────────────

function CardSkeleton({ index }) {
  return (
    <motion.div
      custom={index}
      variants={cardVariants}
      initial="initial"
      animate="animate"
      className="bg-white rounded-2xl p-5 md:p-6"
      style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
    >
      <div className="w-11 h-11 rounded-xl bg-slate-100 animate-pulse mb-4" />
      <div className="h-8 w-20 bg-slate-100 rounded-lg animate-pulse mb-2" />
      <div className="h-4 w-32 bg-slate-100 rounded animate-pulse" />
    </motion.div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────

export default function HospitalAdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [upcoming, setUpcoming] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await fetch("/api/hospital-admin/dashboard", {
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error ?? "Failed to load");
      setStats(data.stats);
      setUpcoming(data.upcomingConsultations ?? []);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const statCards = stats
    ? [
        {
          label: "Total Doctors",
          value: stats.totalDoctors,
          icon: Stethoscope,
          color: "#0EA5E9",
        },
        {
          label: "Total Consultations",
          value: stats.totalConsultations,
          icon: CalendarCheck,
          color: "#10B981",
        },
        {
          label: "This Month",
          value: stats.thisMonthConsultations,
          icon: CalendarDays,
          color: "#F59E0B",
        },
        {
          label: "Today",
          value: stats.todayConsultations,
          icon: Activity,
          color: "#8B5CF6",
        },
      ]
    : [];

  return (
    <motion.div
      className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto"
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
            Last updated: {formatDate(lastUpdated, "time")}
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
              isLoading ? { duration: 0.8, repeat: Infinity, ease: "linear" } : {}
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
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <AlertCircle size={16} color="#DC2626" />
          <p className="text-red-700 text-sm">{error}</p>
          <button
            onClick={fetchData}
            className="ml-auto text-red-600 text-sm font-semibold hover:underline"
          >
            Retry
          </button>
        </motion.div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {isLoading
          ? Array.from({ length: 4 }, (_, i) => (
              <CardSkeleton key={i} index={i} />
            ))
          : statCards.map((card, i) => (
              <StatCard key={card.label} {...card} index={i} />
            ))}
      </div>

      {/* Bottom grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Upcoming consultations */}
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
                <CalendarCheck size={16} color="#0EA5E9" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-800">
                  Upcoming Consultations
                </h2>
                <p className="text-xs text-slate-400">Next 10 appointments</p>
              </div>
            </div>
            <button
              onClick={() => router.push("/hospital-admin/consultation")}
              className="flex items-center gap-1 text-xs text-sky-600 font-semibold hover:underline"
            >
              View All <ChevronRight size={13} />
            </button>
          </div>

          <div className="p-4 space-y-2">
            {isLoading ? (
              Array.from({ length: 5 }, (_, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-4 rounded-xl animate-pulse"
                >
                  <div className="w-9 h-9 rounded-xl bg-slate-100" />
                  <div className="flex-1">
                    <div className="h-4 w-40 bg-slate-100 rounded mb-1.5" />
                    <div className="h-3 w-28 bg-slate-100 rounded" />
                  </div>
                </div>
              ))
            ) : upcoming.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                <CalendarCheck size={32} className="opacity-30 mb-3" />
                <p className="text-sm font-medium">No upcoming consultations</p>
                <p className="text-xs mt-1">
                  Appointments will appear here once booked
                </p>
              </div>
            ) : (
              upcoming.map((c, i) => (
                <UpcomingRow key={c.id} consultation={c} index={i} />
              ))
            )}
          </div>
        </motion.div>

        {/* Quick stats sidebar */}
        <motion.div
          className="space-y-4"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
        >
          {/* Status breakdown */}
          <div
            className="bg-white rounded-2xl p-5"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <h3 className="text-sm font-bold text-slate-800 mb-4">
              Status Breakdown
            </h3>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="h-5 bg-slate-100 rounded animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {[
                  {
                    label: "Completed",
                    value: stats?.completedConsultations ?? 0,
                    color: "#10B981",
                    bg: "#D1FAE5",
                  },
                  {
                    label: "Pending",
                    value: stats?.pendingConsultations ?? 0,
                    color: "#F59E0B",
                    bg: "#FEF3C7",
                  },
                  {
                    label: "Cancelled",
                    value: stats?.cancelledConsultations ?? 0,
                    color: "#EF4444",
                    bg: "#FEE2E2",
                  },
                  {
                    label: "Rescheduled",
                    value: stats?.rescheduledConsultations ?? 0,
                    color: "#8B5CF6",
                    bg: "#EDE9FE",
                  },
                ].map((item) => {
                  const total = stats?.totalConsultations || 1;
                  const pct = Math.round((item.value / total) * 100);
                  return (
                    <div key={item.label}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-slate-600">
                          {item.label}
                        </span>
                        <span
                          className="text-xs font-bold"
                          style={{ color: item.color }}
                        >
                          {item.value}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <motion.div
                          className="h-full rounded-full"
                          style={{ backgroundColor: item.color }}
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.8, delay: 0.6 }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Online vs In-person */}
          <div
            className="bg-white rounded-2xl p-5"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <h3 className="text-sm font-bold text-slate-800 mb-4">
              Consultation Type
            </h3>
            {isLoading ? (
              <div className="space-y-3">
                <div className="h-5 bg-slate-100 rounded animate-pulse" />
                <div className="h-5 bg-slate-100 rounded animate-pulse" />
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
                    value: stats?.inPersonConsultations ?? 0,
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
                      <item.icon size={15} color={item.color} />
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
        </motion.div>
      </div>
    </motion.div>
  );
}