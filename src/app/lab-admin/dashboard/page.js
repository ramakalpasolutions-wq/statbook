/**
 * @fileoverview Lab Admin Dashboard
 * Stats + recent orders list.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  FlaskConical, PackageOpen, DollarSign,
  TrendingUp, RefreshCw, Clock, AlertCircle,
  ChevronRight, Home, Building2, CheckCircle2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { formatDate, formatCurrency } from "@/lib/utils";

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

function StatCard({ label, value, icon: Icon, color, index, isCurrency }) {
  const numVal = typeof value === "number" ? value : 0;
  const displayValue = useCounter(isCurrency ? 0 : numVal);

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
      <p className="text-2xl md:text-3xl font-bold text-slate-900 leading-none">
        {isCurrency ? formatCurrency(numVal) : displayValue.toLocaleString("en-IN")}
      </p>
      <p className="text-sm text-slate-500 font-medium mt-1.5">{label}</p>
    </motion.div>
  );
}

function OrderStatusBadge({ status }) {
  const config = {
    pending:   { bg: "#FEF3C7", text: "#D97706", label: "Pending" },
    confirmed: { bg: "#D1FAE5", text: "#059669", label: "Confirmed" },
    completed: { bg: "#DBEAFE", text: "#2563EB", label: "Completed" },
    cancelled: { bg: "#FEE2E2", text: "#DC2626", label: "Cancelled" },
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

export default function LabAdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await fetch("/api/lab-admin/dashboard", {
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error ?? "Failed");
      setStats(data.stats);
      setRecentOrders(data.recentOrders ?? []);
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
          label: "Total Tests",
          value: stats.totalTests,
          icon: FlaskConical,
          color: "#10B981",
          isCurrency: false,
        },
        {
          label: "Orders Today",
          value: stats.ordersToday,
          icon: PackageOpen,
          color: "#0EA5E9",
          isCurrency: false,
        },
        {
          label: "This Month Revenue",
          value: stats.thisMonthRevenue,
          icon: DollarSign,
          color: "#F59E0B",
          isCurrency: true,
        },
        {
          label: "Total Revenue",
          value: stats.totalRevenue,
          icon: TrendingUp,
          color: "#8B5CF6",
          isCurrency: true,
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
            background: "linear-gradient(135deg, #10B981, #059669)",
            boxShadow: "0 4px 12px rgba(16,185,129,0.3)",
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {isLoading
          ? Array.from({ length: 4 }, (_, i) => (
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
                <div className="h-7 w-20 bg-slate-100 rounded mb-2" />
                <div className="h-4 w-28 bg-slate-100 rounded" />
              </motion.div>
            ))
          : statCards.map((card, i) => (
              <StatCard key={card.label} {...card} index={i} />
            ))}
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recent orders */}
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
                style={{ backgroundColor: "rgba(16,185,129,0.1)" }}
              >
                <PackageOpen size={16} color="#10B981" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-800">
                  Recent Orders
                </h2>
                <p className="text-xs text-slate-400">Last 10 lab orders</p>
              </div>
            </div>
            <button
              onClick={() => router.push("/lab-admin/orders")}
              className="flex items-center gap-1 text-xs text-emerald-600 font-semibold hover:underline"
            >
              View All <ChevronRight size={13} />
            </button>
          </div>

          <div className="divide-y divide-slate-50">
            {isLoading
              ? Array.from({ length: 5 }, (_, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 px-5 py-3.5 animate-pulse"
                  >
                    <div className="w-9 h-9 rounded-xl bg-slate-100 flex-shrink-0" />
                    <div className="flex-1">
                      <div className="h-4 w-36 bg-slate-100 rounded mb-1.5" />
                      <div className="h-3 w-24 bg-slate-100 rounded" />
                    </div>
                    <div className="w-16 h-5 bg-slate-100 rounded-full" />
                  </div>
                ))
              : recentOrders.length === 0
              ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                  <PackageOpen size={32} className="opacity-30 mb-3" />
                  <p className="text-sm font-medium">No orders yet</p>
                  <p className="text-xs mt-1">
                    Orders will appear here when patients book tests
                  </p>
                </div>
              )
              : recentOrders.map((order, i) => (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, x: -15 }}
                  animate={{
                    opacity: 1,
                    x: 0,
                    transition: { delay: 0.4 + i * 0.05 },
                  }}
                  className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center"
                      style={{
                        backgroundColor:
                          order.visitType === "home"
                            ? "rgba(14,165,233,0.1)"
                            : "rgba(16,185,129,0.1)",
                      }}
                    >
                      {order.visitType === "home" ? (
                        <Home
                          size={15}
                          color="#0EA5E9"
                        />
                      ) : (
                        <Building2
                          size={15}
                          color="#10B981"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">
                        {order.userName}
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        {order.testName} •{" "}
                        {order.date
                          ? formatDate(new Date(order.date), "short")
                          : "—"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                    <OrderStatusBadge status={order.status} />
                    <span className="text-xs font-bold text-slate-700">
                      {formatCurrency(order.totalAmount)}
                    </span>
                  </div>
                </motion.div>
              ))}
          </div>
        </motion.div>

        {/* Quick stats */}
        <motion.div
          className="space-y-4"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
        >
          {/* Order status breakdown */}
          <div
            className="bg-white rounded-2xl p-5"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <h3 className="text-sm font-bold text-slate-800 mb-4">
              Order Status
            </h3>
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-4 bg-slate-100 rounded animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {[
                  {
                    label: "Pending",
                    value: stats?.pendingOrders ?? 0,
                    color: "#F59E0B",
                  },
                  {
                    label: "Confirmed",
                    value: stats?.confirmedOrders ?? 0,
                    color: "#10B981",
                  },
                  {
                    label: "Completed",
                    value: stats?.completedOrders ?? 0,
                    color: "#3B82F6",
                  },
                  {
                    label: "Cancelled",
                    value: stats?.cancelledOrders ?? 0,
                    color: "#EF4444",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between px-3 py-2 rounded-lg"
                    style={{ backgroundColor: item.color + "0D" }}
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

          {/* Visit type breakdown */}
          <div
            className="bg-white rounded-2xl p-5"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <h3 className="text-sm font-bold text-slate-800 mb-4">
              Visit Types
            </h3>
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2].map((i) => (
                  <div key={i} className="h-5 bg-slate-100 rounded animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {[
                  {
                    label: "Home Visit",
                    value: stats?.homeVisitOrders ?? 0,
                    color: "#0EA5E9",
                    icon: Home,
                  },
                  {
                    label: "Lab Visit",
                    value: stats?.labVisitOrders ?? 0,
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
        </motion.div>
      </div>
    </motion.div>
  );
}