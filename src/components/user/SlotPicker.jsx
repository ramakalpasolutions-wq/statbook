"use client";

/**
 * @fileoverview SlotPicker Component
 * Shows hourly slots with live remaining counts.
 * 
 * After 1 booking at "12:00 PM":
 *   → Shows "5 slots" (was 6)
 * After 6 bookings:
 *   → Shows "Full" + disabled
 * Doctor unavailable:
 *   → Shows "Unavailable" + all disabled
 */

import { motion, AnimatePresence } from "framer-motion";
import { Clock, Users, AlertCircle, Ban, CheckCircle } from "lucide-react";
import { MAX_BOOKINGS_PER_HOUR } from "@/lib/slots";

// ─────────────────────────────────────────────────────────────────────────────
// SUB COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Single slot button
 * @param {{ slot: import('@/lib/slots').TimeSlot, isSelected: boolean, onSelect: Function }} props
 */
function SlotButton({ slot, isSelected, onSelect }) {
  const isDisabled = !slot.available;
  const remaining = MAX_BOOKINGS_PER_HOUR - slot.booked;

  // ── Color logic based on remaining count ──────────────────────
  const remainingColor =
    slot.isFull || slot.isPast
      ? "text-red-400"
      : remaining <= 2
      ? "text-amber-500"
      : "text-emerald-500";

  // ── Label shown below the time ────────────────────────────────
  const remainingLabel = slot.isPast
    ? "Past"
    : slot.isFull
    ? "Full"
    : remaining === 1
    ? "1 left"
    : `${remaining} left`;

  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={!isDisabled ? { y: -3, scale: 1.02 } : {}}
      whileTap={!isDisabled ? { scale: 0.97 } : {}}
      onClick={() => !isDisabled && onSelect(slot.slot)}
      disabled={isDisabled}
      aria-label={`${slot.slot} - ${remainingLabel}`}
      aria-pressed={isSelected}
      className={`
        relative flex flex-col items-center justify-center
        rounded-xl p-2 sm:p-3 border-2 transition-all duration-200
        min-h-[68px] sm:min-h-[76px] text-center select-none
        ${
          isSelected
            ? "border-sky-500 bg-sky-50 shadow-lg shadow-sky-100"
            : isDisabled
            ? "border-gray-200 bg-gray-50 cursor-not-allowed opacity-55"
            : "border-gray-200 bg-white hover:border-sky-300 hover:bg-sky-50 cursor-pointer"
        }
      `}
    >
      {/* ── Time label ─────────────────────────────────────────── */}
      <div
        className={`
          flex items-center gap-1 mb-1
          ${isSelected ? "text-sky-700" : isDisabled ? "text-gray-400" : "text-gray-700"}
        `}
      >
        <Clock className="w-3 h-3 flex-shrink-0" />
        <span className="text-xs font-bold leading-none">{slot.slot}</span>
      </div>

      {/* ── Remaining count ─────────────────────────────────────── */}
      <div className={`flex items-center gap-1 ${remainingColor}`}>
        {slot.isFull ? (
          <Ban className="w-3 h-3" />
        ) : slot.isPast ? (
          <AlertCircle className="w-3 h-3" />
        ) : (
          <Users className="w-3 h-3" />
        )}
        <span className="text-xs font-medium">{remainingLabel}</span>
      </div>

      {/* ── Selected ring animation ─────────────────────────────── */}
      {isSelected && (
        <motion.div
          layoutId="slotSelectedRing"
          className="absolute inset-0 rounded-xl border-2 border-sky-500"
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
        />
      )}

      {/* ── Selected checkmark ──────────────────────────────────── */}
      {isSelected && (
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="absolute -top-1.5 -right-1.5 bg-sky-500 rounded-full p-0.5"
        >
          <CheckCircle className="w-3 h-3 text-white" />
        </motion.div>
      )}
    </motion.button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SKELETON LOADER
// ─────────────────────────────────────────────────────────────────────────────

function SlotSkeleton() {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="h-[68px] sm:h-[76px] rounded-xl bg-gray-100 animate-pulse"
        />
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SLOTPICKER
// ─────────────────────────────────────────────────────────────────────────────

/**
 * SlotPicker — Displays hourly booking slots with live availability counts.
 *
 * @param {Object}   props
 * @param {import('@/lib/slots').TimeSlot[]} props.slots        - Generated slots from generateSlots()
 * @param {string}   props.selectedSlot  - Currently selected slot value
 * @param {Function} props.onSlotSelect  - Called with slot string when user clicks
 * @param {boolean}  props.loading       - Show skeleton while fetching
 * @param {boolean}  props.isDayUnavailable - If true, show full unavailable banner
 * @param {string}   [props.className]   - Optional extra class
 */
export default function SlotPicker({
  slots = [],
  selectedSlot,
  onSlotSelect,
  loading = false,
  isDayUnavailable = false,
  className = "",
}) {
  // ── Loading state ──────────────────────────────────────────────
  if (loading) {
    return <SlotSkeleton />;
  }

  // ── Doctor unavailable for the whole day ───────────────────────
  if (isDayUnavailable) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-8 px-4
                   bg-red-50 border border-red-200 rounded-xl text-center"
      >
        <Ban className="w-10 h-10 text-red-400 mb-3" />
        <p className="text-sm font-semibold text-red-600">
          Doctor Unavailable
        </p>
        <p className="text-xs text-red-400 mt-1">
          This doctor is not available on the selected date.
          Please choose a different date.
        </p>
      </motion.div>
    );
  }

  // ── No slots generated (outside duty hours / no duty set) ──────
  if (!slots || slots.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-8 px-4
                   bg-gray-50 border border-gray-200 rounded-xl text-center"
      >
        <AlertCircle className="w-10 h-10 text-gray-400 mb-3" />
        <p className="text-sm font-semibold text-gray-600">
          No Slots Available
        </p>
        <p className="text-xs text-gray-400 mt-1">
          No consultation slots found for this date.
          Try selecting a different date.
        </p>
      </motion.div>
    );
  }

  // ── Legend ─────────────────────────────────────────────────────
  const Legend = () => (
    <div className="flex flex-wrap items-center gap-3 mb-3 text-xs text-gray-500">
      <span className="flex items-center gap-1">
        <span className="w-3 h-3 rounded border-2 border-gray-200 bg-white inline-block" />
        Available
      </span>
      <span className="flex items-center gap-1">
        <span className="w-3 h-3 rounded border-2 border-sky-500 bg-sky-50 inline-block" />
        Selected
      </span>
      <span className="flex items-center gap-1">
        <span className="w-3 h-3 rounded border-2 border-gray-200 bg-gray-50 inline-block opacity-55" />
        Full / Past
      </span>
    </div>
  );

  // ── Summary bar ────────────────────────────────────────────────
  const availableCount = slots.filter((s) => s.available).length;
  const totalCount = slots.length;

  return (
    <div className={className}>
      {/* ── Summary ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-3">
        <Legend />
        <span className="text-xs text-gray-400">
          {availableCount}/{totalCount} slots open
        </span>
      </div>

      {/* ── Slot grid ───────────────────────────────────────────── */}
      <motion.div
        className="grid grid-cols-3 gap-2 sm:grid-cols-4"
        initial="hidden"
        animate="visible"
        variants={{
          hidden: {},
          visible: {
            transition: {
              staggerChildren: 0.04,
            },
          },
        }}
      >
        <AnimatePresence>
          {slots.map((slot) => (
            <SlotButton
              key={slot.slot}
              slot={slot}
              isSelected={selectedSlot === slot.slot}
              onSelect={onSlotSelect}
            />
          ))}
        </AnimatePresence>
      </motion.div>

      {/* ── Selected slot confirmation strip ────────────────────── */}
      <AnimatePresence>
        {selectedSlot && (
          <motion.div
            initial={{ opacity: 0, y: 6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -6, height: 0 }}
            className="mt-3 flex items-center gap-2 px-3 py-2
                       bg-sky-50 border border-sky-200 rounded-lg"
          >
            <CheckCircle className="w-4 h-4 text-sky-500 flex-shrink-0" />
            <p className="text-xs text-sky-700 font-medium">
              Selected:{" "}
              <span className="font-bold">{selectedSlot}</span>
              {" — "}
              {(() => {
                const s = slots.find((sl) => sl.slot === selectedSlot);
                if (!s) return "";
                const rem = MAX_BOOKINGS_PER_HOUR - s.booked;
                return rem === 1
                  ? "Only 1 slot left!"
                  : `${rem} slots remaining in this hour`;
              })()}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}