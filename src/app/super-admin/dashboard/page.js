/**
 * @fileoverview Super Admin Dashboard Page
 * Shows 6 animated stat cards + recent activity.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Hospital,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  XCircle,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Activity,
  Clock,
  Users,
  ArrowUpRight,
} from "lucide-react";
import { formatDate, formatCurrency } from "@/lib/utils";

// ── Animation Variants ────────────────────────────────────────────────────────

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

const cardVariants = {
  initial: { opacity: 0, y: 30, scale: 0.97 },
  animate: (i) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      delay: i * 0.08,
      duration: 0.5,
      ease: [0.22, 1, 0.36, 1],
    },
  }),
};

const tableRowVariants = {
  initial: { opacity: 0, x: -15 },
  animate: (i) => ({
    opacity: 1,
    x: 0,
    transition: { delay: 0.4 + i * 0.06, duration: 0.3 },
  }),
};

// ── Stat Card Component ───────────────────────────────────────────────────────

function StatCard({ card, index }) {
  const [displayValue, setDisplayValue] = useState(0);

  // Animated counter
  useEffect(() => {
    const target = card.value;
    if (typeof target !== "number") return;

    const duration = 1200;
    const steps = 50;
    const increment = target / steps;
    let current = 0;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      current = Math.min(Math.round(increment * step), target);
      setDisplayValue(current);
      if (step >= steps) clearInterval(timer);
    }, duration / steps);

    return () => clearInterval(timer);
  }, [card.value]);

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
      {/* Background gradient accent */}
      <div
        className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-[0.06] -translate-y-8 translate-x-8"
        style={{ backgroundColor: card.color }}
      />

      {/* Icon */}
      <div
        className="inline-flex items-center justify-center w-11 h-11 rounded-xl mb-4"
        style={{ backgroundColor: card.color + "15" }}
      >
        <card.icon size={22} color={card.color} />
      </div>

      {/* Value */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-3xl font-bold text-slate-900 leading-none">
            {typeof card.value === "number" ? displayValue.toLocaleString("en-IN") : card.value}
          </p>
          <p className="text-sm text-slate-500 font-medium mt-1.5">{card.label}</p>
        </div>

        {/* Trend badge */}
        {card.trend !== undefined && (
          <div
            className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-lg ${
              card.trend >= 0
                ? "text-emerald-600 bg-emerald-50"
                : "text-red-600 bg-red-50"
            }`}
          >
            {card.trend >= 0 ? (
              <TrendingUp size={12} />
            ) : (
              <TrendingDown size={12} />
            )}
            {Math.abs(card.trend)}%
          </div>
        )}
      </div>

      {/* Sub-stats */}
      {card.subStats && (
        <div className="mt-4 pt-4 border-t border-slate-100 flex gap-4">
          {card.subStats.map((sub) => (
            <div key={sub.label}>
              <p className="text-xs text-slate-400 font-medium">{sub.label}</p>
              <p
                className="text-sm font-bold mt-0.5"
                style={{ color: sub.color }}
              >
                {sub.value.toLocaleString("en-IN")}
              </p>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

// ── Recent Consultation Row ───────────────────────────────────────────────────

function ConsultationRow({ consultation, index }) {
  const statusConfig = {
    pending:     { bg: "#FEF3C7", text: "#D97706", label: "Pending" },
    confirmed:   { bg: "#D1FAE5", text: "#059669", label: "Confirmed" },
    completed:   { bg: "#DBEAFE", text: "#2563EB", label: "Completed" },
    cancelled:   { bg: "#FEE2E2", text: "#DC2626", label: "Cancelled" },
    rescheduled: { bg: "#EDE9FE", text: "#7C3AED", label: "Rescheduled" },
  };

  const status = statusConfig[consultation.status] ?? statusConfig.pending;

  return (
    <motion.tr
      custom={index}
      variants={tableRowVariants}
      initial="initial"
      animate="animate"
      className="hover:bg-slate-50 transition-colors"
    >
      <td className="px-4 py-3 text-sm text-slate-600 font-medium">
        {consultation.patientName}
      </td>
      <td className="px-4 py-3 text-sm text-slate-500 hidden md:table-cell">
        {consultation.doctorName}
      </td>
      <td className="px-4 py-3 text-sm text-slate-500 hidden lg:table-cell">
        {consultation.hospitalName}
      </td>
      <td className="px-4 py-3 text-sm text-slate-500 hidden sm:table-cell">
        {consultation.date
          ? formatDate(new Date(consultation.date), "short")
          : "—"}
      </td>
      <td className="px-4 py-3">
        <span
          className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold"
          style={{ backgroundColor: status.bg, color: status.text }}
        >
          {status.label}
        </span>
      </td>
      <td className="px-4 py-3 text-sm font-semibold text-slate-800 text-right">
        {formatCurrency(consultation.totalAmount ?? 0)}
      </td>
    </motion.tr>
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
      <div className="h-8 w-24 bg-slate-100 rounded-lg animate-pulse mb-2" />
      <div className="h-4 w-32 bg-slate-100 rounded animate-pulse" />
    </motion.div>
  );
}

// ── Main Dashboard Page ───────────────────────────────────────────────────────

export default function SuperAdminDashboard() {
  const [stats, setStats] = useState(null);
  const [recentConsultations, setRecentConsultations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastRefreshed, setLastRefreshed] = useState(new Date());

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await fetch("/api/super-admin/dashboard", {
        credentials: "include",
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error("Failed to load dashboard data");
      }

      const data = await res.json();

      if (!data.success) {
        throw new Error(data.error ?? "Unknown error");
      }

      setStats(data.stats);
      setRecentConsultations(data.recentConsultations ?? []);
      setLastRefreshed(new Date());
    } catch (err) {
      console.error("[StatBook] Dashboard fetch error:", err);
      setError("Failed to load dashboard data. Please refresh.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Build stat cards from API data
  const statCards = stats
    ? [
        {
          label: "Total Hospitals",
          value: stats.totalHospitals,
          icon: Hospital,
          color: "#0EA5E9",
          trend: stats.hospitalGrowth,
          subStats: [
            { label: "Active", value: stats.activeHospitals, color: "#10B981" },
            { label: "Inactive", value: stats.inactiveHospitals, color: "#EF4444" },
          ],
        },
        {
          label: "Consultations This Month",
          value: stats.consultationsThisMonth,
          icon: CalendarDays,
          color: "#10B981",
          trend: stats.consultationMonthGrowth,
        },
        {
          label: "Consultations Today",
          value: stats.consultationsToday,
          icon: Activity,
          color: "#F59E0B",
        },
        {
          label: "Total Accepted",
          value: stats.totalAccepted,
          icon: CheckCircle2,
          color: "#10B981",
        },
        {
          label: "Total Declined",
          value: stats.totalDeclined,
          icon: XCircle,
          color: "#EF4444",
        },
        {
          label: "Total Rescheduled",
          value: stats.totalRescheduled,
          icon: RefreshCw,
          color: "#8B5CF6",
        },
      ]
    : [];

  return (
    <motion.div
      className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto"
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <motion.h1
            className="text-2xl md:text-3xl font-bold text-slate-900"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            Dashboard Overview
          </motion.h1>
          <motion.p
            className="text-slate-500 text-sm mt-1"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            Welcome to StatBook Super Admin Panel
          </motion.p>
        </div>

        <div className="flex items-center gap-3">
          {/* Last refreshed */}
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Clock size={13} />
            <span>
              Updated {formatDate(lastRefreshed, "time")}
            </span>
          </div>

          {/* Refresh button */}
          <motion.button
            onClick={fetchDashboardData}
            disabled={isLoading}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-60"
            style={{
              background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
              boxShadow: "0 4px 12px rgba(14,165,233,0.3)",
            }}
          >
            <motion.div
              animate={isLoading ? { rotate: 360 } : { rotate: 0 }}
              transition={
                isLoading
                  ? { duration: 0.8, repeat: Infinity, ease: "linear" }
                  : {}
              }
            >
              <RefreshCw size={14} />
            </motion.div>
            <span className="hidden sm:inline">Refresh</span>
          </motion.button>
        </div>
      </div>

      {/* ── Error State ───────────────────────────────────────────────────── */}
      {error && (
        <motion.div
          className="mb-6 flex items-center gap-3 p-4 rounded-xl border border-red-200 bg-red-50"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <XCircle size={18} color="#DC2626" />
          <p className="text-red-700 text-sm font-medium">{error}</p>
          <button
            onClick={fetchDashboardData}
            className="ml-auto text-red-600 text-sm font-semibold hover:underline"
          >
            Retry
          </button>
        </motion.div>
      )}

      {/* ── Stat Cards Grid ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5 mb-8">
        {isLoading
          ? Array.from({ length: 6 }, (_, i) => (
              <CardSkeleton key={i} index={i} />
            ))
          : statCards.map((card, i) => (
              <StatCard key={card.label} card={card} index={i} />
            ))}
      </div>

      {/* ── Bottom Section: Recent Consultations + Quick Stats ─────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

        {/* Recent consultations table */}
        <motion.div
          className="xl:col-span-2 bg-white rounded-2xl overflow-hidden"
          style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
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
                  Recent Consultations
                </h2>
                <p className="text-xs text-slate-400">Latest 10 bookings</p>
              </div>
            </div>
            <button
              onClick={() => {}}
              className="flex items-center gap-1.5 text-xs font-semibold text-sky-600 hover:text-sky-700 transition-colors"
            >
              View All
              <ArrowUpRight size={13} />
            </button>
          </div>

          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="flex gap-3">
                  <div className="flex-1 h-4 bg-slate-100 rounded animate-pulse" />
                  <div className="w-20 h-4 bg-slate-100 rounded animate-pulse" />
                  <div className="w-16 h-4 bg-slate-100 rounded animate-pulse" />
                </div>
              ))}
            </div>
          ) : recentConsultations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-slate-400">
              <CalendarCheck size={36} className="mb-3 opacity-30" />
              <p className="text-sm font-medium">No consultations yet</p>
              <p className="text-xs mt-1">
                Bookings will appear here once created
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100">
                    {[
                      "Patient",
                      "Doctor",
                      "Hospital",
                      "Date",
                      "Status",
                      "Amount",
                    ].map((h) => (
                      <th
                        key={h}
                        className={`px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider
                          ${h === "Doctor" ? "hidden md:table-cell" : ""}
                          ${h === "Hospital" ? "hidden lg:table-cell" : ""}
                          ${h === "Date" ? "hidden sm:table-cell" : ""}
                          ${h === "Amount" ? "text-right" : ""}
                        `}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {recentConsultations.map((c, i) => (
                    <ConsultationRow key={c.id} consultation={c} index={i} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>

        {/* Quick stats sidebar */}
        <motion.div
          className="space-y-4"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6 }}
        >
          {/* Revenue snapshot */}
          <div
            className="bg-white rounded-2xl p-5"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <div className="flex items-center gap-2 mb-4">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: "rgba(16,185,129,0.1)" }}
              >
                <TrendingUp size={16} color="#10B981" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">
                Revenue Snapshot
              </h3>
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="h-5 bg-slate-100 rounded animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {[
                  {
                    label: "Platform Fee This Week",
                    value: formatCurrency(stats?.platformFeeThisWeek ?? 0),
                    color: "#0EA5E9",
                  },
                  {
                    label: "Platform Fee This Month",
                    value: formatCurrency(stats?.platformFeeThisMonth ?? 0),
                    color: "#10B981",
                  },
                  {
                    label: "Total Platform Fee",
                    value: formatCurrency(stats?.totalPlatformFee ?? 0),
                    color: "#F59E0B",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between p-3 rounded-xl"
                    style={{ backgroundColor: "#F8FAFC" }}
                  >
                    <p className="text-xs text-slate-500 font-medium">
                      {item.label}
                    </p>
                    <p
                      className="text-sm font-bold"
                      style={{ color: item.color }}
                    >
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Users snapshot */}
          <div
            className="bg-white rounded-2xl p-5"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <div className="flex items-center gap-2 mb-4">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: "rgba(139,92,246,0.1)" }}
              >
                <Users size={16} color="#8B5CF6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">
                Users Overview
              </h3>
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="h-5 bg-slate-100 rounded animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {[
                  {
                    label: "Total Users",
                    value: (stats?.totalUsers ?? 0).toLocaleString("en-IN"),
                    color: "#8B5CF6",
                  },
                  {
                    label: "Active Users",
                    value: (stats?.activeUsers ?? 0).toLocaleString("en-IN"),
                    color: "#10B981",
                  },
                  {
                    label: "Total Doctors",
                    value: (stats?.totalDoctors ?? 0).toLocaleString("en-IN"),
                    color: "#0EA5E9",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between p-3 rounded-xl"
                    style={{ backgroundColor: "#F8FAFC" }}
                  >
                    <p className="text-xs text-slate-500 font-medium">
                      {item.label}
                    </p>
                    <p
                      className="text-sm font-bold"
                      style={{ color: item.color }}
                    >
                      {item.value}
                    </p>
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