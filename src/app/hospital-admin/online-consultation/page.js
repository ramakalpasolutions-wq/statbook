/**
 * @fileoverview Hospital Admin Online Consultation Page
 * Today's online appointments with Google Meet links.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Laptop, RefreshCw, Search, Filter, CheckCircle2,
  CalendarDays, AlertCircle, X, Clock, ExternalLink,
  User, Stethoscope, Video, Link2,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const cardVariants = {
  initial: { opacity: 0, y: 20 },
  animate: (i) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.07, duration: 0.4 },
  }),
};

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
      className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold"
      style={{ backgroundColor: c.bg, color: c.text }}
    >
      {c.label}
    </span>
  );
}

// ── Consultation Card ─────────────────────────────────────────────────────────

function OnlineConsultCard({ consultation, index, onComplete, onReschedule, isActionLoading }) {
  const isActive = consultation.status !== "completed" && consultation.status !== "cancelled";

  return (
    <motion.div
      custom={index}
      variants={cardVariants}
      initial="initial"
      animate="animate"
      whileHover={{ y: -2, boxShadow: "0 12px 28px rgba(0,0,0,0.09)" }}
      className="bg-white rounded-2xl p-5 transition-all"
      style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
    >
      {/* Top row */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div
            className="w-11 h-11 rounded-xl flex-shrink-0 flex items-center justify-center text-white font-bold text-sm"
            style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
          >
            {consultation.patientName?.[0]?.toUpperCase() ?? "P"}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">
              {consultation.patientName}
            </p>
            <p className="text-xs text-slate-400 font-mono">
              {consultation.consultationId}
            </p>
          </div>
        </div>
        <StatusBadge status={consultation.status} />
      </div>

      {/* Info grid */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Stethoscope size={13} color="#0EA5E9" />
          <span className="text-xs text-slate-600">
            Dr. {consultation.doctorName ?? "—"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Clock size={13} color="#94A3B8" />
          <span className="text-xs text-slate-600">
            {consultation.timeSlot}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <CalendarDays size={13} color="#94A3B8" />
          <span className="text-xs text-slate-600">
            {consultation.date
              ? formatDate(new Date(consultation.date), "short")
              : "—"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <User size={13} color="#94A3B8" />
          <span className="text-xs text-slate-600">
            {consultation.userPhone ?? "—"}
          </span>
        </div>
      </div>

      {/* Description */}
      {consultation.description && (
        <div
          className="mb-4 p-3 rounded-xl text-xs text-slate-600"
          style={{ backgroundColor: "#F8FAFC" }}
        >
          <p className="font-semibold text-slate-500 mb-0.5">Description</p>
          <p>{consultation.description}</p>
        </div>
      )}

      {/* Meet link */}
      {consultation.meetLink && (
        <div
          className="mb-4 p-3 rounded-xl flex items-center justify-between"
          style={{
            background: "linear-gradient(135deg, rgba(14,165,233,0.06), rgba(16,185,129,0.06))",
            border: "1px solid rgba(14,165,233,0.2)",
          }}
        >
          <div className="flex items-center gap-2">
            <Video size={14} color="#0EA5E9" />
            <span className="text-xs font-semibold text-sky-700">
              Google Meet Link
            </span>
          </div>
          <a
            href={consultation.meetLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:text-sky-700 transition-colors"
          >
            Join Meeting
            <ExternalLink size={11} />
          </a>
        </div>
      )}

      {/* No meet link warning */}
      {!consultation.meetLink && isActive && (
        <div
          className="mb-4 p-3 rounded-xl flex items-center gap-2"
          style={{ backgroundColor: "#FEF3C7", border: "1px solid #FCD34D" }}
        >
          <Link2 size={13} color="#D97706" />
          <span className="text-xs text-amber-700 font-medium">
            No Meet link set. Please add one in consultation settings.
          </span>
        </div>
      )}

      {/* Actions */}
      {isActive && (
        <div className="flex gap-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onComplete(consultation.id)}
            disabled={isActionLoading === consultation.id}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold text-white disabled:opacity-60"
            style={{ background: "linear-gradient(135deg, #10B981, #059669)" }}
          >
            {isActionLoading === consultation.id ? (
              <RefreshCw size={12} className="animate-spin" />
            ) : (
              <CheckCircle2 size={12} />
            )}
            Mark Complete
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onReschedule(consultation)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold text-sky-700 border border-sky-200 hover:bg-sky-50"
          >
            <CalendarDays size={12} />
            Reschedule
          </motion.button>
        </div>
      )}
    </motion.div>
  );
}

// ── Reschedule Modal ──────────────────────────────────────────────────────────

function RescheduleModal({ isOpen, consultation, onClose, onSuccess }) {
  const [newDate, setNewDate] = useState("");
  const [newSlot, setNewSlot] = useState("");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const TIME_SLOTS = [
    "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
    "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM",
  ];

  const handleSubmit = async () => {
    if (!newDate || !newSlot) {
      setError("Please select both date and time slot");
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      const res = await fetch(
        `/api/hospital-admin/consultations/${consultation.id}/reschedule`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ newDate, newTimeSlot: newSlot, reason }),
        }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.message ?? "Reschedule failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md"
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="flex items-center justify-between px-5 py-4 border-b border-slate-100"
                style={{ background: "linear-gradient(135deg, #0F172A, #1E293B)" }}
              >
                <div className="flex items-center gap-2">
                  <CalendarDays size={16} color="#0EA5E9" />
                  <h2 className="text-white font-bold text-sm">
                    Reschedule Online Consultation
                  </h2>
                </div>
                <button onClick={onClose} className="text-slate-400 hover:text-white">
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 space-y-4">
                {consultation && (
                  <div className="p-3 rounded-xl bg-slate-50 text-sm">
                    <p className="font-semibold text-slate-800">
                      {consultation.patientName}
                    </p>
                    <p className="text-slate-400 text-xs mt-0.5">
                      Dr. {consultation.doctorName} •{" "}
                      {consultation.date
                        ? formatDate(new Date(consultation.date), "short")
                        : "—"}
                    </p>
                  </div>
                )}

                {error && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200">
                    <AlertCircle size={14} color="#DC2626" />
                    <p className="text-red-700 text-sm">{error}</p>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    New Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={newDate}
                    min={new Date().toISOString().split("T")[0]}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    New Time Slot <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {TIME_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setNewSlot(slot)}
                        className={`py-2 rounded-lg text-xs font-semibold border transition-all ${
                          newSlot === slot
                            ? "border-sky-400 bg-sky-50 text-sky-700"
                            : "border-slate-200 text-slate-600 hover:border-sky-300"
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Reason (optional)
                  </label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={2}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-300 resize-none"
                    placeholder="Reason for rescheduling..."
                  />
                </div>
              </div>

              <div className="flex gap-3 px-5 py-4 border-t border-slate-100">
                <button
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-slate-600"
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-60"
                  style={{
                    background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
                  }}
                >
                  {isSubmitting ? "Rescheduling..." : "Confirm"}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function OnlineConsultationPage() {
  const [consultations, setConsultations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [isToday, setIsToday] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [rescheduleConsultation, setRescheduleConsultation] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      params.set("type", "online");
      if (isToday) params.set("today", "true");
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);

      const res = await fetch(
        `/api/hospital-admin/consultations?${params}`,
        { credentials: "include", cache: "no-store" }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setConsultations(data.consultations ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [isToday, dateFrom, dateTo]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleComplete = useCallback(async (id) => {
    setActionLoadingId(id);
    try {
      const res = await fetch(
        `/api/hospital-admin/consultations/${id}/complete`,
        { method: "PATCH", credentials: "include" }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setConsultations((prev) =>
        prev.map((c) => c.id === id ? { ...c, status: "completed" } : c)
      );
      showToast("Consultation marked as completed!");
    } catch (err) {
      showToast(err.message ?? "Failed", "error");
    } finally {
      setActionLoadingId(null);
    }
  }, [showToast]);

  const filtered = consultations.filter((c) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.patientName?.toLowerCase().includes(q) ||
      c.consultationId?.toLowerCase().includes(q) ||
      c.doctorName?.toLowerCase().includes(q)
    );
  });

  return (
    <motion.div
      className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto"
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Laptop size={22} color="#0EA5E9" />
            Online Consultations
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {isToday ? "Today's" : "Filtered"} online appointments —{" "}
            {filtered.length} results
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={fetchData}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold"
          style={{ background: "linear-gradient(135deg, #0EA5E9, #0284C7)" }}
        >
          <RefreshCw size={15} className={isLoading ? "animate-spin" : ""} />
          Refresh
        </motion.button>
      </div>

      {/* Toolbar */}
      <div
        className="bg-white rounded-2xl p-4 mb-6"
        style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search patient or consultation ID..."
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-300"
            />
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              onClick={() => {
                setIsToday(true);
                setDateFrom("");
                setDateTo("");
              }}
              className={`px-3 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                isToday
                  ? "border-sky-400 bg-sky-50 text-sky-700"
                  : "border-slate-200 text-slate-600"
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setShowFilters((p) => !p)}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                showFilters
                  ? "border-sky-400 bg-sky-50 text-sky-700"
                  : "border-slate-200 text-slate-600"
              }`}
            >
              <Filter size={14} />
              Date Range
            </button>
          </div>
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              className="flex flex-wrap gap-3 mt-3"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setIsToday(false);
                }}
                className="px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-300"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setIsToday(false);
                }}
                className="px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-300"
              />
              <button
                onClick={() => {
                  setDateFrom("");
                  setDateTo("");
                  setIsToday(true);
                }}
                className="flex items-center gap-1.5 px-3 py-2 text-sm border border-slate-200 rounded-xl text-slate-500"
              >
                <X size={13} /> Reset
              </button>
            </motion.div>
          )}
        </AnimatePresence>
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
        </motion.div>
      )}

      {/* Cards grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }, (_, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-5 animate-pulse"
              style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-xl bg-slate-100" />
                <div className="flex-1">
                  <div className="h-4 w-32 bg-slate-100 rounded mb-1.5" />
                  <div className="h-3 w-24 bg-slate-100 rounded" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-3 bg-slate-100 rounded" />
                <div className="h-3 bg-slate-100 rounded w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <Laptop size={48} className="opacity-30 mb-4" />
          <p className="text-lg font-semibold text-slate-500">
            No online consultations found
          </p>
          <p className="text-sm mt-1">
            {isToday
              ? "No online appointments scheduled for today"
              : "Try adjusting your search or date range"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((c, i) => (
            <OnlineConsultCard
              key={c.id}
              consultation={c}
              index={i}
              onComplete={handleComplete}
              onReschedule={(c) => setRescheduleConsultation(c)}
              isActionLoading={actionLoadingId}
            />
          ))}
        </div>
      )}

      {/* Reschedule Modal */}
      <RescheduleModal
        isOpen={!!rescheduleConsultation}
        consultation={rescheduleConsultation}
        onClose={() => setRescheduleConsultation(null)}
        onSuccess={() => {
          fetchData();
          showToast("Consultation rescheduled successfully!");
        }}
      />

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border"
            style={{
              backgroundColor: toast.type === "error" ? "#FEF2F2" : "#F0FDF4",
              borderColor: toast.type === "error" ? "#FECACA" : "#86EFAC",
            }}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
          >
            {toast.type === "error"
              ? <AlertCircle size={16} color="#DC2626" />
              : <CheckCircle2 size={16} color="#16A34A" />}
            <p
              className="text-sm font-semibold"
              style={{ color: toast.type === "error" ? "#991B1B" : "#15803D" }}
            >
              {toast.msg}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}