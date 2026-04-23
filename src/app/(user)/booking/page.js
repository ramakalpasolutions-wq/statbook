/**
 * @fileoverview User Booking Page
 * Multi-step booking: Slot → Patient → Review → Payment
 * StatBook — Your Health, Instantly Booked
 *
 * FIXES:
 * 1. Date sent to API as "YYYY-MM-DD" not ISO string (timezone fix)
 * 2. Slots fetch also uses local date string (timezone fix)
 */

"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  User,
  CheckCircle2,
  AlertCircle,
  Building2,
  Laptop,
  Plus,
  RefreshCw,
  Shield,
  Zap,
} from "lucide-react";
import { formatDate, formatCurrency } from "@/lib/utils";
import { generateSlots } from "@/lib/slots";
import { calculateFee } from "@/lib/platformFee";

// ─────────────────────────────────────────────────────────────────────────────
// TIMEZONE HELPER
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Converts a JS Date object to "YYYY-MM-DD" string using LOCAL date parts.
 * This avoids the UTC shift bug where toISOString() returns the previous day.
 *
 * @param {Date} date
 * @returns {string} e.g. "2026-04-25"
 *
 * @example
 * // In India (IST = UTC+5:30):
 * new Date("2026-04-25").toISOString()  → "2026-04-24T18:30:00.000Z" ❌
 * toLocalDateString(new Date("2026-04-25")) → "2026-04-25" ✅
 */
function toLocalDateString(date) {
  if (!date) return null;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// ── Animation Variants ────────────────────────────────────────────────────────

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const stepVariants = {
  enterFromRight: { x: 60, opacity: 0 },
  enterFromLeft:  { x: -60, opacity: 0 },
  center: { x: 0, opacity: 1, transition: { duration: 0.3, ease: "easeOut" } },
  exitToLeft:  { x: -60, opacity: 0, transition: { duration: 0.25 } },
  exitToRight: { x: 60,  opacity: 0, transition: { duration: 0.25 } },
};

const STEPS = [
  { label: "Date & Slot", icon: Calendar },
  { label: "Patient",     icon: User },
  { label: "Review",      icon: CheckCircle2 },
];

// ─────────────────────────────────────────────────────────────────────────────
// STEP INDICATOR
// ─────────────────────────────────────────────────────────────────────────────

function StepIndicator({ currentStep }) {
  return (
    <div className="flex items-center justify-center gap-0 mb-8">
      {STEPS.map((step, i) => {
        const isDone   = i < currentStep;
        const isActive = i === currentStep;
        return (
          <div key={step.label} className="flex items-center">
            <div className="flex flex-col items-center">
              <motion.div
                className={`
                  w-10 h-10 rounded-full flex items-center justify-center
                  text-sm font-bold transition-all duration-300
                  ${isDone || isActive
                    ? "text-white"
                    : "text-slate-400 border-2 border-slate-200"}
                `}
                style={
                  isDone
                    ? { background: "linear-gradient(135deg, #10B981, #059669)" }
                    : isActive
                    ? { background: "linear-gradient(135deg, #0EA5E9, #0284C7)" }
                    : { backgroundColor: "transparent" }
                }
                animate={isActive ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                {isDone ? <CheckCircle2 size={18} /> : <step.icon size={16} />}
              </motion.div>
              <p className={`
                text-[10px] font-semibold mt-1.5 whitespace-nowrap
                ${isActive
                  ? "text-sky-600"
                  : isDone
                  ? "text-emerald-600"
                  : "text-slate-400"}
              `}>
                {step.label}
              </p>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className="w-16 md:w-24 h-0.5 mx-2 mb-5 transition-all duration-500"
                style={{
                  backgroundColor: i < currentStep ? "#10B981" : "#E2E8F0",
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SLOT PICKER
// ─────────────────────────────────────────────────────────────────────────────

function SlotPicker({
  selectedDate,
  selectedSlot,
  slots,
  isDayUnavailable,
  onDateChange,
  onSlotSelect,
}) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dateOptions = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    return d;
  });

  return (
    <div>
      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
        Select Date
      </p>

      {/* ── Date strip ──────────────────────────────────────────────────── */}
      <div
        className="flex gap-2 overflow-x-auto pb-2 mb-5"
        style={{ scrollbarWidth: "none" }}
      >
        {dateOptions.map((date) => {
          const isSelected =
            selectedDate &&
            date.toDateString() === selectedDate.toDateString();
          const isToday =
            date.toDateString() === new Date().toDateString();

          return (
            <motion.button
              key={date.toISOString()}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onDateChange(date)}
              className={`
                flex-shrink-0 flex flex-col items-center px-3.5 py-3
                rounded-2xl border-2 transition-all min-w-[64px]
                ${isSelected
                  ? "border-sky-500 text-white shadow-lg"
                  : "border-slate-200 text-slate-700 hover:border-sky-300"}
              `}
              style={
                isSelected
                  ? { background: "linear-gradient(135deg, #0EA5E9, #0284C7)" }
                  : {}
              }
            >
              <span className={`
                text-[10px] font-bold uppercase
                ${isSelected ? "text-sky-100" : "text-slate-400"}
              `}>
                {isToday
                  ? "Today"
                  : date.toLocaleDateString("en-IN", { weekday: "short" })}
              </span>
              <span className="text-lg font-bold leading-tight">
                {date.getDate()}
              </span>
              <span className={`
                text-[10px] font-semibold
                ${isSelected ? "text-sky-100" : "text-slate-400"}
              `}>
                {date.toLocaleDateString("en-IN", { month: "short" })}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* ── Time slots ───────────────────────────────────────────────────── */}
      {selectedDate && (
        <div>
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
            Select Time Slot
          </p>

          {isDayUnavailable ? (
            <div
              className="flex items-center gap-3 p-4 rounded-xl border border-red-200"
              style={{ backgroundColor: "#FEF2F2" }}
            >
              <AlertCircle size={16} color="#DC2626" />
              <div>
                <p className="text-red-700 font-semibold text-sm">
                  Doctor Unavailable
                </p>
                <p className="text-red-500 text-xs mt-0.5">
                  The doctor has marked this date as unavailable.
                  Please select a different date.
                </p>
              </div>
            </div>
          ) : slots.length === 0 ? (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <Clock size={16} color="#94A3B8" />
              <p className="text-slate-500 text-sm">
                No slots available for this date. Please try another date.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
              {slots.map((slot) => {
                const isSelected = selectedSlot === slot.slot;
                const remaining  = slot.remaining ?? (6 - slot.booked);

                return (
                  <motion.button
                    key={slot.slot}
                    whileHover={slot.available ? { scale: 1.05 } : {}}
                    whileTap={slot.available ? { scale: 0.97 } : {}}
                    onClick={() => slot.available && onSlotSelect(slot.slot)}
                    disabled={!slot.available}
                    className={`
                      relative flex flex-col items-center py-2.5 px-2
                      rounded-xl border-2 text-xs font-semibold transition-all
                      ${isSelected
                        ? "border-sky-500 text-white"
                        : slot.isFull || slot.isPast
                        ? "border-slate-100 bg-slate-50 text-slate-300 cursor-not-allowed"
                        : "border-slate-200 text-slate-700 hover:border-sky-300 hover:bg-sky-50"}
                    `}
                    style={
                      isSelected
                        ? { background: "linear-gradient(135deg, #0EA5E9, #0284C7)" }
                        : {}
                    }
                  >
                    {/* Time label */}
                    {slot.slot}

                    {/* Status badge */}
                    {slot.isFull ? (
                      <span
                        className="text-[8px] font-bold mt-0.5"
                        style={{ color: "#EF4444" }}
                      >
                        FULL
                      </span>
                    ) : slot.isPast ? (
                      <span className="text-[8px] font-bold mt-0.5 text-slate-400">
                        PAST
                      </span>
                    ) : (
                      <span className={`
                        text-[8px] font-bold mt-0.5
                        ${isSelected
                          ? "text-sky-100"
                          : remaining <= 2
                          ? "text-amber-500"
                          : "text-emerald-500"}
                      `}>
                        {remaining} left
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STEP 1 — Date & Slot
// ─────────────────────────────────────────────────────────────────────────────

function Step1DateSlot({
  bookingData,
  doctor,
  onUpdate,
  existingBookings,
  unavailableDates,
}) {
  const [slots,            setSlots]        = useState([]);
  const [isDayUnavailable, setIsDayUnavail] = useState(false);

  useEffect(() => {
    if (!bookingData.date || !doctor) return;

    console.log("[Step1] existingBookings:", existingBookings);
    console.log("[Step1] doctor.dutyStart:", doctor.dutyStart);
    console.log("[Step1] doctor.dutyEnd:",   doctor.dutyEnd);
    console.log("[Step1] doctor.dutyType:",  doctor.dutyType);

    const { slots: generatedSlots, isDayUnavailable: unavail } = generateSlots({
      dutyStart:        doctor.dutyStart  ?? "09:00",
      dutyEnd:          doctor.dutyEnd    ?? "18:00",
      dutyType:         doctor.dutyType   ?? "full_day",
      selectedDate:     bookingData.date,
      existingBookings: existingBookings  ?? [],
      unavailableDates: unavailableDates  ?? [],
    });

    console.log("[Step1] generatedSlots sample:", generatedSlots.slice(0, 3));
    const bookedSlot = generatedSlots.find((s) => s.booked > 0);
    if (bookedSlot) {
      console.log("[Step1] ✅ Booked slot found:", bookedSlot);
    } else {
      console.log("[Step1] ❌ No booked slots in generated output");
    }

    setSlots(generatedSlots);
    setIsDayUnavail(unavail);
    if (unavail) onUpdate({ timeSlot: "" });

  }, [bookingData.date, doctor, existingBookings, unavailableDates, onUpdate]);

  return (
    <div>
      <h2 className="text-lg font-bold text-slate-900 mb-1">
        Choose Date &amp; Time
      </h2>
      <p className="text-slate-500 text-sm mb-6">
        Select a convenient date and available time slot
      </p>
      <SlotPicker
        selectedDate={bookingData.date}
        selectedSlot={bookingData.timeSlot}
        slots={slots}
        isDayUnavailable={isDayUnavailable}
        onDateChange={(date) => onUpdate({ date, timeSlot: "" })}
        onSlotSelect={(slot) => onUpdate({ timeSlot: slot })}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STEP 2 — Patient
// ─────────────────────────────────────────────────────────────────────────────

function Step2Patient({ bookingData, onUpdate, userData }) {
  const [showFamilyForm, setShowFamilyForm] = useState(false);
  const [newMember, setNewMember] = useState({
    name: "", relation: "", age: "", bloodGroup: "",
  });

  const familyMembers = userData?.familyMembers ?? [];

  return (
    <div>
      <h2 className="text-lg font-bold text-slate-900 mb-1">
        Who is this for?
      </h2>
      <p className="text-slate-500 text-sm mb-6">
        Select yourself or a family member
      </p>

      {/* ── Self ────────────────────────────────────────────────────────── */}
      <motion.button
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        onClick={() =>
          onUpdate({ patientName: userData?.name, isForSelf: true })
        }
        className={`
          w-full flex items-center gap-4 p-4 rounded-2xl border-2 mb-3
          transition-all text-left
          ${bookingData.isForSelf
            ? "border-sky-500 bg-sky-50"
            : "border-slate-200 hover:border-sky-300"}
        `}
      >
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center
                     text-white font-bold flex-shrink-0"
          style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
        >
          {userData?.name?.slice(0, 2).toUpperCase() ?? "ME"}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-slate-800">
            {userData?.name ?? "Myself"}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            {userData?.phone ?? ""} • Self
          </p>
        </div>
        <div className={`
          w-5 h-5 rounded-full border-2 flex items-center justify-center
          flex-shrink-0
          ${bookingData.isForSelf
            ? "border-sky-500 bg-sky-500"
            : "border-slate-300"}
        `}>
          {bookingData.isForSelf && <CheckCircle2 size={12} color="white" />}
        </div>
      </motion.button>

      {/* ── Family members ───────────────────────────────────────────────── */}
      {familyMembers.length > 0 && (
        <div className="space-y-2 mb-4">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
            Family Members
          </p>
          {familyMembers.map((member, i) => {
            const isSel =
              !bookingData.isForSelf &&
              bookingData.selectedFamilyIndex === i;
            return (
              <motion.button
                key={i}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() =>
                  onUpdate({
                    patientName:         member.name,
                    isForSelf:           false,
                    selectedFamilyIndex: i,
                  })
                }
                className={`
                  w-full flex items-center gap-4 p-4 rounded-2xl border-2
                  transition-all text-left
                  ${isSel
                    ? "border-sky-500 bg-sky-50"
                    : "border-slate-200 hover:border-sky-300"}
                `}
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center
                             text-white font-bold flex-shrink-0 text-sm"
                  style={{
                    background: "linear-gradient(135deg, #8B5CF6, #7C3AED)",
                  }}
                >
                  {member.name?.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-800">{member.name}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {member.relation}
                    {member.age ? ` • Age ${member.age}` : ""}
                    {member.bloodGroup ? ` • ${member.bloodGroup}` : ""}
                  </p>
                </div>
                <div className={`
                  w-5 h-5 rounded-full border-2 flex items-center justify-center
                  flex-shrink-0
                  ${isSel ? "border-sky-500 bg-sky-500" : "border-slate-300"}
                `}>
                  {isSel && <CheckCircle2 size={12} color="white" />}
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      {/* ── Add family member ────────────────────────────────────────────── */}
      <AnimatePresence>
        {showFamilyForm ? (
          <motion.div
            className="mt-4 p-4 rounded-2xl border border-slate-200 bg-slate-50"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <p className="text-sm font-bold text-slate-700 mb-3">
              Add Family Member
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
              {[
                { key: "name",       label: "Name",        placeholder: "Full name" },
                { key: "relation",   label: "Relation",    placeholder: "e.g. Spouse, Parent" },
                { key: "age",        label: "Age",         placeholder: "Age", type: "number" },
                { key: "bloodGroup", label: "Blood Group", placeholder: "e.g. A+" },
              ].map((f) => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    {f.label}
                  </label>
                  <input
                    type={f.type ?? "text"}
                    value={newMember[f.key]}
                    onChange={(e) =>
                      setNewMember((p) => ({ ...p, [f.key]: e.target.value }))
                    }
                    placeholder={f.placeholder}
                    className="w-full px-3 py-2 text-sm border border-slate-200
                               rounded-xl focus:outline-none focus:ring-2
                               focus:ring-sky-300"
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowFamilyForm(false)}
                className="flex-1 py-2 rounded-xl text-sm font-semibold
                           border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!newMember.name || !newMember.relation) return;
                  onUpdate({
                    patientName: newMember.name,
                    isForSelf:   false,
                    newFamilyMember: {
                      name:       newMember.name,
                      relation:   newMember.relation,
                      age:        newMember.age ? Number(newMember.age) : null,
                      bloodGroup: newMember.bloodGroup || undefined,
                    },
                  });
                  setShowFamilyForm(false);
                  setNewMember({
                    name: "", relation: "", age: "", bloodGroup: "",
                  });
                }}
                className="flex-1 py-2 rounded-xl text-sm font-semibold text-white"
                style={{
                  background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
                }}
              >
                Add &amp; Select
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => setShowFamilyForm(true)}
            className="w-full flex items-center justify-center gap-2 py-3
                       rounded-2xl border-2 border-dashed border-slate-300
                       text-slate-500 hover:border-sky-400 hover:text-sky-600
                       text-sm font-semibold transition-all mt-3"
          >
            <Plus size={16} />
            Add Family Member
          </motion.button>
        )}
      </AnimatePresence>

      {/* ── Description ──────────────────────────────────────────────────── */}
      <div className="mt-5">
        <label className="block text-xs font-bold text-slate-500
                          uppercase tracking-wider mb-2">
          Describe your symptoms (optional)
        </label>
        <textarea
          value={bookingData.description}
          onChange={(e) => onUpdate({ description: e.target.value })}
          rows={3}
          placeholder="Brief description of symptoms or reason for visit..."
          className="w-full px-4 py-3 text-sm border border-slate-200
                     rounded-2xl focus:outline-none focus:ring-2
                     focus:ring-sky-300 resize-none"
        />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STEP 3 — Review
// ─────────────────────────────────────────────────────────────────────────────

function Step3Review({ bookingData, doctor, hospital, feeBreakdown }) {
  return (
    <div>
      <h2 className="text-lg font-bold text-slate-900 mb-1">
        Review Your Booking
      </h2>
      <p className="text-slate-500 text-sm mb-6">
        Please confirm all details before proceeding to payment
      </p>

      <div className="space-y-4">
        {/* Doctor card */}
        <div
          className="p-4 rounded-2xl"
          style={{
            background: "linear-gradient(135deg, #F0F9FF, #ECFDF5)",
            border:     "1px solid rgba(14,165,233,0.2)",
          }}
        >
          <div className="flex items-center gap-3 mb-3">
            <div
              className="w-12 h-12 rounded-xl overflow-hidden flex items-center
                         justify-center text-white font-bold flex-shrink-0"
              style={{
                background: "linear-gradient(135deg, #0EA5E9, #10B981)",
              }}
            >
              {doctor?.photo ? (
                <img
                  src={doctor.photo}
                  alt={doctor.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                doctor?.name?.slice(0, 2).toUpperCase()
              )}
            </div>
            <div>
              <p className="font-bold text-slate-800">Dr. {doctor?.name}</p>
              <p className="text-xs text-sky-600 font-semibold">
                {doctor?.specializations?.join(", ")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Building2 size={12} color="#0EA5E9" />
            <span>{hospital?.name}</span>
          </div>
        </div>

        {/* Detail cards */}
        <div className="grid grid-cols-2 gap-3">
          {[
            {
              icon:  Calendar,
              label: "Date",
              value: bookingData.date
                ? formatDate(bookingData.date, "long")
                : "—",
            },
            {
              icon:  Clock,
              label: "Time Slot",
              value: bookingData.timeSlot || "—",
            },
            {
              icon: bookingData.type === "online" ? Laptop : Building2,
              label: "Type",
              value: bookingData.type === "online"
                ? "Online Consultation"
                : "In-Person Visit",
            },
            {
              icon:  User,
              label: "Patient",
              value: bookingData.patientName || "—",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="p-3 rounded-xl"
              style={{ backgroundColor: "#F8FAFC" }}
            >
              <div className="flex items-center gap-2 mb-1">
                <item.icon size={13} color="#94A3B8" />
                <p className="text-xs text-slate-400 font-medium">
                  {item.label}
                </p>
              </div>
              <p className="text-sm font-semibold text-slate-800">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        {/* Description */}
        {bookingData.description && (
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-400 font-medium mb-1">
              Description
            </p>
            <p className="text-sm text-slate-700">{bookingData.description}</p>
          </div>
        )}

        {/* Fee breakdown */}
        {feeBreakdown && (
          <div
            className="p-4 rounded-2xl"
            style={{
              background: "linear-gradient(135deg, #0F172A, #1E293B)",
            }}
          >
            <p className="text-slate-400 text-xs font-bold uppercase
                          tracking-wider mb-3">
              Payment Breakdown
            </p>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Consultation Fee</span>
                <span className="text-white font-semibold">
                  {formatCurrency(feeBreakdown.baseFee)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">
                  Platform Fee (
                  {feeBreakdown.feeType === "percentage"
                    ? `${feeBreakdown.feeValue}%`
                    : `₹${feeBreakdown.feeValue} flat`}
                  )
                </span>
                <span className="text-sky-400 font-semibold">
                  {formatCurrency(feeBreakdown.platformFee)}
                </span>
              </div>
              <div className="flex justify-between text-sm pt-2
                              border-t border-slate-700">
                <span className="text-white font-bold">Total Amount</span>
                <span className="text-emerald-400 font-bold text-base">
                  {formatCurrency(feeBreakdown.totalAmount)}
                </span>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
              <Shield size={12} color="#94A3B8" />
              Secured by Razorpay • 100% Safe
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN BOOKING PAGE
// ─────────────────────────────────────────────────────────────────────────────

function BookingPageContent() {
  const router       = useRouter();
  const searchParams = useSearchParams();

  const hospitalId  = searchParams.get("hospitalId");
  const doctorId    = searchParams.get("doctorId");
  const defaultType = searchParams.get("type") ?? "offline";

  const [currentStep,  setCurrentStep]  = useState(0);
  const [direction,    setDirection]    = useState("right");
  const [isLoading,    setIsLoading]    = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error,        setError]        = useState("");

  const [hospital,         setHospital]         = useState(null);
  const [doctor,           setDoctor]           = useState(null);
  const [userData,         setUserData]         = useState(null);
  const [existingBookings, setExistingBookings] = useState([]);
  const [unavailableDates, setUnavailableDates] = useState([]);

  const [bookingData, setBookingData] = useState({
    date:                null,
    timeSlot:            "",
    patientName:         "",
    isForSelf:           true,
    selectedFamilyIndex: null,
    newFamilyMember:     null,
    description:         "",
    type:                defaultType,
  });

  // ── Fetch hospital + doctor + user on mount ─────────────────────────────
  useEffect(() => {
    if (!hospitalId || !doctorId) {
      setError("Missing booking parameters. Please go back and try again.");
      setIsLoading(false);
      return;
    }

    async function fetchData() {
      setIsLoading(true);
      setError("");
      try {
        const [userRes, hospitalRes] = await Promise.all([
          fetch("/api/user/profile",
            { credentials: "include" }),
          fetch(`/api/user/hospitals/${hospitalId}`,
            { credentials: "include" }),
        ]);

        const [userData_, hospitalData] = await Promise.all([
          userRes.json(),
          hospitalRes.json(),
        ]);

        if (!userData_.success)    throw new Error("Please log in to book");
        if (!hospitalData.success) throw new Error("Hospital not found");

        setUserData(userData_.user);
        setHospital(hospitalData.hospital);

        const foundDoctor = hospitalData.hospital.doctors?.find(
          (d) => d.id === doctorId
        );
        if (!foundDoctor) throw new Error("Doctor not found");
        setDoctor(foundDoctor);

        setBookingData((prev) => ({
          ...prev,
          patientName: userData_.user.name,
        }));

        const unavailRes  = await fetch(
          `/api/user/doctor/${doctorId}/unavailable`,
          { credentials: "include" }
        );
        const unavailData = await unavailRes.json();
        if (unavailData.success) {
          setUnavailableDates(unavailData.unavailableDates ?? []);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, [hospitalId, doctorId]);

  // ── Fetch booked slots when date changes ────────────────────────────────
  useEffect(() => {
    if (!bookingData.date || !doctorId) return;

    async function fetchBookedSlots() {
      try {
        // ── FIX: Use local date parts — not toISOString() ───────────────
        // toISOString() in IST shifts the date back by 1 day
        const dateStr = toLocalDateString(bookingData.date);

        console.log("[BookingPage] Fetching slots for date:", dateStr);

        const res  = await fetch(
          `/api/user/booking/slots?doctorId=${doctorId}&date=${dateStr}`,
          { credentials: "include" }
        );
        const data = await res.json();

        console.log("[BookingPage] Slots API response:", data);

        if (data.success) {
          console.log("[BookingPage] Setting existingBookings:", data.bookedSlots);
          setExistingBookings(data.bookedSlots ?? []);
        }
      } catch (err) {
        console.error("[BookingPage] fetchBookedSlots error:", err);
      }
    }

    fetchBookedSlots();
  }, [bookingData.date, doctorId]);

  const updateBookingData = useCallback((updates) => {
    setBookingData((prev) => ({ ...prev, ...updates }));
  }, []);

  const feeBreakdown = doctor?.consultationFee
    ? calculateFee(doctor.consultationFee)
    : null;

  const canProceed = () => {
    if (currentStep === 0)
      return !!(bookingData.date && bookingData.timeSlot);
    if (currentStep === 1)
      return bookingData.patientName?.trim().length > 0;
    return true;
  };

  const handleNext = () => {
    if (!canProceed()) return;
    setDirection("right");
    setCurrentStep((p) => p + 1);
  };

  const handleBack = () => {
    setDirection("left");
    setCurrentStep((p) => Math.max(0, p - 1));
  };

  // ── Payment ─────────────────────────────────────────────────────────────
  const handlePayment = async () => {
    setIsSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/user/booking", {
        method:      "POST",
        headers:     { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          hospitalId,
          doctorId,
          patientName: bookingData.patientName,

          // ── FIX: Send "YYYY-MM-DD" not full ISO string ─────────────────
          // bookingData.date.toISOString() in IST returns previous day!
          // e.g. April 25 IST → "2026-04-24T18:30:00.000Z" ❌
          // toLocalDateString() → "2026-04-25" ✅
          date: toLocalDateString(bookingData.date),

          timeSlot:        bookingData.timeSlot,
          type:            bookingData.type,
          description:     bookingData.description || null,
          newFamilyMember: bookingData.newFamilyMember ?? null,
        }),
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error ?? "Booking failed");

      const { razorpayOrderId, consultationId, totalAmount } = data;

      const options = {
        key:         process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount:      Math.round(totalAmount * 100),
        currency:    "INR",
        name:        "StatBook",
        description: `Consultation with Dr. ${doctor?.name}`,
        order_id:    razorpayOrderId,
        prefill: {
          name:    userData?.name  ?? "",
          email:   userData?.email ?? "",
          contact: userData?.phone ?? "",
        },
        theme: { color: "#0EA5E9" },
        handler: async function (response) {
          const verifyRes = await fetch("/api/payments/razorpay", {
            method:      "POST",
            headers:     { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
              razorpay_order_id:   response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature:  response.razorpay_signature,
              consultationId,
            }),
          });
          const verifyData = await verifyRes.json();
          if (verifyData.success) {
            router.push(
              `/booking/success?consultationId=${consultationId}&paymentId=${response.razorpay_payment_id}`
            );
          } else {
            setError(
              "Payment verification failed. Please contact support."
            );
            setIsSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => handlePaymentFailure(consultationId),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", () => handlePaymentFailure(consultationId));
      rzp.open();
    } catch (err) {
      setError(
        err.message ?? "Failed to initiate payment. Please try again."
      );
      setIsSubmitting(false);
    }
  };

  const handlePaymentFailure = async (consultationId) => {
    setIsSubmitting(false);
    try {
      await fetch("/api/user/booking/retry", {
        method:      "POST",
        headers:     { "Content-Type": "application/json" },
        credentials: "include",
        body:        JSON.stringify({ consultationId }),
      });
    } catch { /* silent */ }
    setError(
      "Payment was not completed. You can retry or the slot will be released automatically."
    );
  };

  // ── Loading ─────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 flex flex-col
                      items-center gap-4">
        <RefreshCw size={28} color="#0EA5E9" className="animate-spin" />
        <p className="text-slate-500 text-sm">Loading booking details...</p>
      </div>
    );
  }

  if (error && !hospital) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="flex flex-col items-center gap-4 p-8 bg-white
                        rounded-3xl border border-red-100">
          <AlertCircle size={40} color="#EF4444" className="opacity-70" />
          <p className="text-slate-700 font-semibold text-center">{error}</p>
          <button
            onClick={() => router.back()}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold
                       text-sky-600 border border-sky-200 hover:bg-sky-50"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      className="max-w-2xl mx-auto px-4 md:px-6 py-8"
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      {/* Back */}
      <motion.button
        onClick={() => router.back()}
        whileHover={{ x: -3 }}
        className="flex items-center gap-2 text-sm text-slate-500
                   hover:text-slate-700 mb-6 font-semibold"
      >
        <ChevronLeft size={17} />
        Back
      </motion.button>

      {/* Header card */}
      <motion.div
        className="bg-white rounded-2xl p-4 mb-6 flex items-center gap-4"
        style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div
          className="w-12 h-12 rounded-xl overflow-hidden flex items-center
                     justify-center text-white font-bold flex-shrink-0"
          style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
        >
          {doctor?.photo ? (
            <img
              src={doctor.photo}
              alt={doctor?.name}
              className="w-full h-full object-cover"
            />
          ) : (
            doctor?.name?.slice(0, 2).toUpperCase()
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-slate-800 text-sm">
            Dr. {doctor?.name}
          </p>
          <p className="text-xs text-slate-500 truncate">
            {doctor?.specializations?.join(", ")} • {hospital?.name}
          </p>
        </div>
        <span className={`
          flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-xl
          ${bookingData.type === "online"
            ? "bg-sky-100 text-sky-700"
            : "bg-amber-100 text-amber-700"}
        `}>
          {bookingData.type === "online"
            ? <Laptop size={11} />
            : <Building2 size={11} />}
          {bookingData.type === "online" ? "Online" : "In-Person"}
        </span>
      </motion.div>

      <StepIndicator currentStep={currentStep} />

      {/* Error banner */}
      <AnimatePresence>
        {error && (
          <motion.div
            className="mb-5 flex items-start gap-3 p-4 rounded-xl
                       bg-red-50 border border-red-200"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <AlertCircle
              size={16}
              color="#DC2626"
              className="flex-shrink-0 mt-0.5"
            />
            <p className="text-red-700 text-sm font-semibold flex-1">
              {error}
            </p>
            <button
              onClick={() => setError("")}
              className="ml-auto text-red-400 hover:text-red-600
                         text-lg leading-none"
            >
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Step content */}
      <div
        className="bg-white rounded-3xl p-5 md:p-8 mb-6"
        style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
      >
        <AnimatePresence mode="wait" custom={direction}>
          {currentStep === 0 && (
            <motion.div
              key="step0"
              custom={direction}
              variants={stepVariants}
              initial={
                direction === "right" ? "enterFromRight" : "enterFromLeft"
              }
              animate="center"
              exit={
                direction === "right" ? "exitToLeft" : "exitToRight"
              }
            >
              <Step1DateSlot
                bookingData={bookingData}
                doctor={doctor}
                onUpdate={updateBookingData}
                existingBookings={existingBookings}
                unavailableDates={unavailableDates}
              />
            </motion.div>
          )}

          {currentStep === 1 && (
            <motion.div
              key="step1"
              custom={direction}
              variants={stepVariants}
              initial={
                direction === "right" ? "enterFromRight" : "enterFromLeft"
              }
              animate="center"
              exit={
                direction === "right" ? "exitToLeft" : "exitToRight"
              }
            >
              <Step2Patient
                bookingData={bookingData}
                onUpdate={updateBookingData}
                userData={userData}
              />
            </motion.div>
          )}

          {currentStep === 2 && (
            <motion.div
              key="step2"
              custom={direction}
              variants={stepVariants}
              initial={
                direction === "right" ? "enterFromRight" : "enterFromLeft"
              }
              animate="center"
              exit={
                direction === "right" ? "exitToLeft" : "exitToRight"
              }
            >
              <Step3Review
                bookingData={bookingData}
                doctor={doctor}
                hospital={hospital}
                feeBreakdown={feeBreakdown}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="flex gap-3">
        {currentStep > 0 && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleBack}
            className="flex items-center gap-2 px-5 py-3.5 rounded-2xl
                       text-sm font-bold border border-slate-200
                       text-slate-600 hover:bg-slate-50"
          >
            <ChevronLeft size={16} />
            Back
          </motion.button>
        )}

        {currentStep < STEPS.length - 1 ? (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleNext}
            disabled={!canProceed()}
            className="flex-1 flex items-center justify-center gap-2 py-3.5
                       rounded-2xl text-sm font-bold text-white
                       disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
              boxShadow:  canProceed()
                ? "0 4px 16px rgba(14,165,233,0.4)"
                : "none",
            }}
          >
            Continue
            <ChevronRight size={16} />
          </motion.button>
        ) : (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handlePayment}
            disabled={isSubmitting}
            className="flex-1 flex items-center justify-center gap-2 py-3.5
                       rounded-2xl text-sm font-bold text-white
                       disabled:opacity-70"
            style={{
              background: "linear-gradient(135deg, #10B981, #059669)",
              boxShadow:  "0 4px 16px rgba(16,185,129,0.4)",
            }}
          >
            {isSubmitting ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Zap size={16} />
                Pay {feeBreakdown
                  ? formatCurrency(feeBreakdown.totalAmount)
                  : ""}
              </>
            )}
          </motion.button>
        )}
      </div>

      {/* Trust badges */}
      <motion.div
        className="flex items-center justify-center gap-4 mt-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        {[
          { icon: Shield,       text: "Secure Payment" },
          { icon: RefreshCw,    text: "Easy Reschedule" },
          { icon: CheckCircle2, text: "Instant Confirmation" },
        ].map((badge) => (
          <div
            key={badge.text}
            className="flex items-center gap-1.5 text-xs text-slate-400"
          >
            <badge.icon size={12} color="#94A3B8" />
            {badge.text}
          </div>
        ))}
      </motion.div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT
// ─────────────────────────────────────────────────────────────────────────────

export default function BookingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-64">
          <RefreshCw size={24} color="#0EA5E9" className="animate-spin" />
        </div>
      }
    >
      <BookingPageContent />
    </Suspense>
  );
}