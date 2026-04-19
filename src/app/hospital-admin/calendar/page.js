/**
 * @fileoverview Hospital Admin Calendar Page
 * Mark doctor unavailability, visual calendar, affected bookings.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarDays, ChevronLeft, ChevronRight,
  AlertCircle, CheckCircle2, RefreshCw,
  Stethoscope, X, AlertTriangle,
} from "lucide-react";
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  addMonths, subMonths, eachDayOfInterval, isSameMonth,
  isSameDay, isWithinInterval, isToday, parseISO, addDays,
} from "date-fns";
import { formatDate } from "@/lib/utils";

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

// ── Day Cell ──────────────────────────────────────────────────────────────────

function DayCell({ day, currentMonth, consultations, unavailableDates, selectedRange, onDayClick }) {
  const isCurrentMonth = isSameMonth(day, currentMonth);

  const hasConsultation = consultations.some((c) =>
    c.date && isSameDay(parseISO(c.date.toString().slice(0, 10)), day)
  );

  const isUnavailable = unavailableDates.some((u) => {
    const start = new Date(u.startDate);
    const end = new Date(u.endDate);
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
    return isWithinInterval(day, { start, end });
  });

  const isSelected =
    selectedRange.start &&
    selectedRange.end &&
    isWithinInterval(day, {
      start: selectedRange.start <= selectedRange.end
        ? selectedRange.start
        : selectedRange.end,
      end: selectedRange.start <= selectedRange.end
        ? selectedRange.end
        : selectedRange.start,
    });

  const isRangeStart =
    selectedRange.start && isSameDay(day, selectedRange.start);
  const isRangeEnd = selectedRange.end && isSameDay(day, selectedRange.end);

  const isToday_ = isToday(day);

  return (
    <motion.button
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.95 }}
      onClick={() => onDayClick(day)}
      className={`
        relative w-full aspect-square flex flex-col items-center justify-center
        rounded-xl text-xs font-semibold transition-all duration-150
        ${!isCurrentMonth ? "opacity-30 pointer-events-none" : ""}
        ${isUnavailable && isCurrentMonth ? "bg-red-100 text-red-700" : ""}
        ${hasConsultation && !isUnavailable && isCurrentMonth ? "bg-blue-100 text-blue-700" : ""}
        ${isSelected && isCurrentMonth ? "bg-sky-200 text-sky-800" : ""}
        ${(isRangeStart || isRangeEnd) && isCurrentMonth
          ? "text-white"
          : ""}
        ${!isUnavailable && !hasConsultation && !isSelected && isCurrentMonth
          ? "text-slate-700 hover:bg-slate-100"
          : ""}
      `}
      style={
        (isRangeStart || isRangeEnd) && isCurrentMonth
          ? { background: "linear-gradient(135deg, #0EA5E9, #0284C7)" }
          : {}
      }
    >
      {format(day, "d")}
      {isToday_ && isCurrentMonth && (
        <span
          className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full"
          style={{ backgroundColor: isRangeStart || isRangeEnd ? "white" : "#0EA5E9" }}
        />
      )}
      {hasConsultation && !isUnavailable && isCurrentMonth && (
        <span
          className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: "#3B82F6" }}
        />
      )}
    </motion.button>
  );
}

// ── Main Calendar Page ────────────────────────────────────────────────────────

export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [unavailableDates, setUnavailableDates] = useState([]);
  const [consultations, setConsultations] = useState([]);
  const [selectedRange, setSelectedRange] = useState({ start: null, end: null });
  const [reason, setReason] = useState("");
  const [affectedConsultations, setAffectedConsultations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMarking, setIsMarking] = useState(false);
  const [toast, setToast] = useState(null);
  const [showAffected, setShowAffected] = useState(false);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Fetch doctors
  useEffect(() => {
    fetch("/api/hospital-admin/doctors", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setDoctors(d.doctors ?? []);
          if (d.doctors?.length > 0) setSelectedDoctorId(d.doctors[0].id);
        }
      })
      .catch(console.error);
  }, []);

  // Fetch calendar data when doctor changes
  const fetchCalendarData = useCallback(async () => {
    if (!selectedDoctorId) return;
    setIsLoading(true);
    try {
      const [unavailRes, consultRes] = await Promise.all([
        fetch(`/api/hospital-admin/doctors/${selectedDoctorId}/unavailable`, {
          credentials: "include",
        }),
        fetch(
          `/api/hospital-admin/consultations?doctorId=${selectedDoctorId}`,
          { credentials: "include" }
        ),
      ]);

      const [unavailData, consultData] = await Promise.all([
        unavailRes.json(),
        consultRes.json(),
      ]);

      if (unavailData.success) setUnavailableDates(unavailData.unavailableDates ?? []);
      if (consultData.success) setConsultations(consultData.consultations ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedDoctorId]);

  useEffect(() => {
    fetchCalendarData();
  }, [fetchCalendarData]);

  // Handle day click for range selection
  const handleDayClick = (day) => {
    if (!selectedRange.start || (selectedRange.start && selectedRange.end)) {
      setSelectedRange({ start: day, end: null });
    } else {
      setSelectedRange((prev) => ({ ...prev, end: day }));
    }
  };

  // Check affected consultations when range is selected
  useEffect(() => {
    if (!selectedRange.start || !selectedRange.end) {
      setAffectedConsultations([]);
      setShowAffected(false);
      return;
    }

    const rangeStart = selectedRange.start <= selectedRange.end
      ? selectedRange.start
      : selectedRange.end;
    const rangeEnd = selectedRange.start <= selectedRange.end
      ? selectedRange.end
      : selectedRange.start;

    rangeEnd.setHours(23, 59, 59, 999);

    const affected = consultations.filter((c) => {
      if (!c.date) return false;
      const cDate = new Date(c.date);
      return (
        isWithinInterval(cDate, { start: rangeStart, end: rangeEnd }) &&
        c.status !== "completed" &&
        c.status !== "cancelled"
      );
    });

    setAffectedConsultations(affected);
    if (affected.length > 0) setShowAffected(true);
  }, [selectedRange, consultations]);

  // Mark unavailable
  const handleMarkUnavailable = async () => {
    if (!selectedRange.start || !selectedRange.end || !selectedDoctorId) return;

    setIsMarking(true);
    try {
      const rangeStart = selectedRange.start <= selectedRange.end
        ? selectedRange.start
        : selectedRange.end;
      const rangeEnd = selectedRange.start <= selectedRange.end
        ? selectedRange.end
        : selectedRange.start;

      const res = await fetch(
        `/api/hospital-admin/doctors/${selectedDoctorId}/unavailable`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            startDate: rangeStart.toISOString(),
            endDate: rangeEnd.toISOString(),
            reason,
          }),
        }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      showToast("Unavailability marked successfully!");
      setSelectedRange({ start: null, end: null });
      setReason("");
      setShowAffected(false);
      fetchCalendarData();
    } catch (err) {
      showToast(err.message ?? "Failed to mark unavailability", "error");
    } finally {
      setIsMarking(false);
    }
  };

  // Calendar grid days
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const calDays = eachDayOfInterval({ start: calStart, end: calEnd });

  const selectedDoctor = doctors.find((d) => d.id === selectedDoctorId);

  return (
    <motion.div
      className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto"
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Doctor Calendar</h1>
        <p className="text-slate-500 text-sm mt-0.5">
          Mark unavailability and view scheduled consultations
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Calendar */}
        <div className="lg:col-span-2">
          <div
            className="bg-white rounded-2xl overflow-hidden"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            {/* Doctor selector */}
            <div className="p-4 border-b border-slate-100">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Select Doctor
              </label>
              <select
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-300"
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    Dr. {d.name} — {d.specializations?.join(", ")}
                  </option>
                ))}
              </select>
            </div>

            {/* Month navigation */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <button
                onClick={() => setCurrentMonth((p) => subMonths(p, 1))}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
              <h2 className="text-sm font-bold text-slate-800">
                {format(currentMonth, "MMMM yyyy")}
              </h2>
              <button
                onClick={() => setCurrentMonth((p) => addMonths(p, 1))}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            {/* Day headers */}
            <div className="grid grid-cols-7 px-4 pt-3">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div
                  key={d}
                  className="text-center text-xs font-bold text-slate-400 pb-2"
                >
                  {d}
                </div>
              ))}
            </div>

            {/* Calendar grid */}
            <div className="grid grid-cols-7 gap-1 p-4 pt-1">
              {calDays.map((day) => (
                <DayCell
                  key={day.toISOString()}
                  day={day}
                  currentMonth={currentMonth}
                  consultations={consultations}
                  unavailableDates={unavailableDates}
                  selectedRange={selectedRange}
                  onDayClick={handleDayClick}
                />
              ))}
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-4 px-4 pb-4 pt-0">
              {[
                { color: "#3B82F6", bg: "#DBEAFE", label: "Has Consultation" },
                { color: "#EF4444", bg: "#FEE2E2", label: "Unavailable" },
                { color: "#0EA5E9", bg: "#E0F2FE", label: "Selected Range" },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-1.5">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.bg, border: `1.5px solid ${item.color}` }}
                  />
                  <span className="text-xs text-slate-500">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right panel */}
        <div className="space-y-4">
          {/* Mark unavailable form */}
          <div
            className="bg-white rounded-2xl p-5"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
              <CalendarDays size={16} color="#EF4444" />
              Mark Unavailable
            </h3>

            {selectedRange.start ? (
              <div className="space-y-4">
                <div
                  className="p-3 rounded-xl text-xs"
                  style={{ backgroundColor: "#F0F9FF" }}
                >
                  <p className="text-slate-500 font-medium">Selected Range</p>
                  <p className="font-bold text-sky-700 mt-1">
                    {format(selectedRange.start, "dd MMM yyyy")}
                    {selectedRange.end &&
                      ` — ${format(selectedRange.end, "dd MMM yyyy")}`}
                  </p>
                  {!selectedRange.end && (
                    <p className="text-slate-400 mt-1">
                      Click end date to complete selection
                    </p>
                  )}
                </div>

                {selectedRange.end && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Reason (optional)
                      </label>
                      <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        rows={2}
                        placeholder="e.g. Medical conference, vacation..."
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-300 resize-none"
                      />
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleMarkUnavailable}
                      disabled={isMarking}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-60"
                      style={{
                        background: "linear-gradient(135deg, #EF4444, #DC2626)",
                      }}
                    >
                      {isMarking && (
                        <RefreshCw size={14} className="animate-spin" />
                      )}
                      {isMarking ? "Marking..." : "Mark as Unavailable"}
                    </motion.button>
                  </>
                )}

                <button
                  onClick={() => {
                    setSelectedRange({ start: null, end: null });
                    setShowAffected(false);
                  }}
                  className="w-full py-2 text-sm text-slate-500 hover:text-slate-700 border border-slate-200 rounded-xl"
                >
                  Clear Selection
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center py-4 text-slate-400">
                <CalendarDays size={32} className="opacity-30 mb-2" />
                <p className="text-sm text-center">
                  Click a start date on the calendar to begin selection
                </p>
              </div>
            )}
          </div>

          {/* Affected consultations */}
          <AnimatePresence>
            {showAffected && affectedConsultations.length > 0 && (
              <motion.div
                className="bg-white rounded-2xl p-5"
                style={{
                  boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                  border: "1px solid #FECACA",
                }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
              >
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle size={16} color="#EF4444" />
                  <h3 className="text-sm font-bold text-red-700">
                    {affectedConsultations.length} Affected Consultations
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mb-3">
                  These bookings fall in the selected unavailable range:
                </p>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {affectedConsultations.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-red-50 border border-red-100"
                    >
                      <div>
                        <p className="text-xs font-semibold text-slate-800">
                          {c.patientName}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {c.date
                            ? formatDate(new Date(c.date), "short")
                            : "—"}{" "}
                          • {c.timeSlot}
                        </p>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                        {c.status}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-red-600 mt-3 font-medium">
                  ⚠ Marking unavailable will notify these patients automatically.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Current unavailabilities */}
          <div
            className="bg-white rounded-2xl p-5"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <h3 className="text-sm font-bold text-slate-800 mb-3">
              Unavailable Periods
            </h3>
            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="h-10 bg-slate-100 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : unavailableDates.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">
                No unavailability periods set
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {unavailableDates.map((u) => (
                  <div
                    key={u.id}
                    className="p-3 rounded-xl border border-red-100 bg-red-50"
                  >
                    <p className="text-xs font-semibold text-red-700">
                      {formatDate(new Date(u.startDate), "short")} —{" "}
                      {formatDate(new Date(u.endDate), "short")}
                    </p>
                    {u.reason && (
                      <p className="text-[10px] text-red-400 mt-0.5">{u.reason}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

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