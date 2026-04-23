/**
 * @fileoverview User Lab Tests Page
 * Browse labs, add tests to cart, checkout.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  FlaskConical, Search, MapPin, Plus, Minus,
  ShoppingCart, X, Home, Building2, AlertCircle,
  RefreshCw, Clock, ChevronRight, ArrowRight,
  CheckCircle2, CreditCard, Trash2,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { calculateFee } from "@/lib/platformFee";

// ── Timezone Helper ───────────────────────────────────────────────────────────

/**
 * Converts JS Date to "YYYY-MM-DD" using LOCAL date parts.
 * Avoids UTC shift bug (toISOString gives previous day in IST).
 * @param {Date} date
 * @returns {string}
 */
function toLocalDateString(date) {
  if (!date) return "";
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

const cardVariants = {
  initial: { opacity: 0, y: 20 },
  animate: (i) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, duration: 0.4 },
  }),
};

// ── Test Card ─────────────────────────────────────────────────────────────────

function TestCard({ test, lab, isInCart, onAdd, onRemove, index }) {
  return (
    <motion.div
      custom={index}
      variants={cardVariants}
      initial="initial"
      animate="animate"
      className="bg-white rounded-2xl p-4 border border-slate-100"
      style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-slate-800 text-sm line-clamp-1">
            {test.name}
          </h4>
          <span
            className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
            style={{
              backgroundColor: "rgba(16,185,129,0.1)",
              color: "#059669",
            }}
          >
            {test.category}
          </span>
        </div>
        <p className="text-base font-bold text-slate-900 flex-shrink-0">
          {formatCurrency(test.price)}
        </p>
      </div>

      {test.description && (
        <p className="text-xs text-slate-400 mb-3 line-clamp-2">
          {test.description}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 mb-3">
        <div className="flex items-center gap-1 text-xs text-slate-500">
          <Clock size={10} color="#94A3B8" />
          {test.turnaroundHours}h result
        </div>
        {test.homeVisit && (
          <span
            className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
            style={{
              backgroundColor: "rgba(14,165,233,0.08)",
              color: "#0369A1",
            }}
          >
            <Home size={9} />
            Home Visit
          </span>
        )}
      </div>

      {isInCart ? (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onRemove(test.id)}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold border-2 border-red-200 text-red-600 hover:bg-red-50 transition-all"
        >
          <Minus size={14} />
          Remove from Cart
        </motion.button>
      ) : (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onAdd({ test, lab })}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white"
          style={{ background: "linear-gradient(135deg, #10B981, #059669)" }}
        >
          <Plus size={14} />
          Add to Cart
        </motion.button>
      )}
    </motion.div>
  );
}

// ── Cart Sidebar ──────────────────────────────────────────────────────────────

function CartSidebar({ isOpen, items, onClose, onRemove, onCheckout }) {
  const totalBase    = items.reduce((sum, item) => sum + item.test.price, 0);
  const feeBreakdown = items.length > 0 ? calculateFee(totalBase) : null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed top-0 right-0 h-full w-full max-w-sm bg-white z-50 shadow-2xl flex flex-col"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-5 py-4 border-b border-slate-100 flex-shrink-0"
              style={{ background: "linear-gradient(135deg, #0F172A, #1E293B)" }}
            >
              <div className="flex items-center gap-2">
                <ShoppingCart size={18} color="#10B981" />
                <h2 className="text-white font-bold">
                  Cart ({items.length} test{items.length !== 1 ? "s" : ""})
                </h2>
              </div>
              <button onClick={onClose} className="text-slate-400 hover:text-white">
                <X size={20} />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-400">
                  <ShoppingCart size={48} className="opacity-20 mb-4" />
                  <p className="font-semibold">Your cart is empty</p>
                  <p className="text-sm mt-1">Add lab tests to proceed</p>
                </div>
              ) : (
                items.map((item, i) => (
                  <motion.div
                    key={`${item.test.id}-${item.lab.id}`}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-start gap-3 p-3 rounded-xl border border-slate-100"
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: "rgba(16,185,129,0.1)" }}
                    >
                      <FlaskConical size={16} color="#10B981" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-800 line-clamp-1">
                        {item.test.name}
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        {item.lab.name}
                      </p>
                      <p className="text-sm font-bold text-emerald-600 mt-1">
                        {formatCurrency(item.test.price)}
                      </p>
                    </div>
                    <button
                      onClick={() => onRemove(item.test.id)}
                      className="text-slate-300 hover:text-red-500 transition-colors p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </motion.div>
                ))
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && feeBreakdown && (
              <div className="flex-shrink-0 border-t border-slate-100 p-4">
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Subtotal</span>
                    {/* ✅ FIX: baseFee not baseAmount */}
                    <span className="font-semibold text-slate-800">
                      {formatCurrency(feeBreakdown.baseFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">
                      {/* ✅ FIX: build label from feeType + feeValue */}
                      Platform Fee (
                      {feeBreakdown.feeType === "percentage"
                        ? `${feeBreakdown.feeValue}%`
                        : `₹${feeBreakdown.feeValue} flat`}
                      )
                    </span>
                    <span className="font-semibold text-sky-600">
                      {formatCurrency(feeBreakdown.platformFee)}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold pt-2 border-t border-slate-100">
                    <span className="text-slate-800">Total</span>
                    <span className="text-emerald-600 text-lg">
                      {formatCurrency(feeBreakdown.totalAmount)}
                    </span>
                  </div>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onCheckout}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-bold text-white"
                  style={{
                    background: "linear-gradient(135deg, #10B981, #059669)",
                    boxShadow: "0 4px 16px rgba(16,185,129,0.4)",
                  }}
                >
                  <CreditCard size={16} />
                  Proceed to Checkout
                  <ArrowRight size={14} />
                </motion.button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ── Lab Checkout Modal ────────────────────────────────────────────────────────

function LabCheckoutModal({ isOpen, items, onClose }) {
  const router = useRouter();

  const [visitType,     setVisitType]     = useState("lab");
  const [selectedDate,  setSelectedDate]  = useState("");
  const [selectedTime,  setSelectedTime]  = useState("");
  const [isSubmitting,  setIsSubmitting]  = useState(false);
  const [error,         setError]         = useState("");

  const totalBase    = items.reduce((s, i) => s + i.test.price, 0);
  const feeBreakdown = calculateFee(totalBase);

  const supportsHomeVisit = items.every((item) => item.test.homeVisit);

  const TIME_OPTIONS = [
    "7:00 AM", "8:00 AM", "9:00 AM", "10:00 AM",
    "11:00 AM", "12:00 PM", "1:00 PM", "2:00 PM",
    "3:00 PM", "4:00 PM", "5:00 PM", "6:00 PM",
  ];

  /**
   * Converts "1:00 PM" → "13:00:00"
   * Fixed for edge cases: 12:00 PM = 12, 12:00 AM = 00
   */
  function convertTo24h(time12h) {
    const [timePart, modifier] = time12h.trim().split(" ");
    let [hours, minutes]       = timePart.split(":");
    hours = parseInt(hours, 10);

    if (modifier === "AM") {
      hours = hours === 12 ? 0 : hours;
    } else {
      hours = hours === 12 ? 12 : hours + 12;
    }

    return `${String(hours).padStart(2, "0")}:${minutes}:00`;
  }

  const handleConfirm = async () => {
    if (!selectedDate || !selectedTime) {
      setError("Please select date and time");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const firstItem = items[0];

      const res = await fetch("/api/user/labs/order", {
        method:      "POST",
        headers:     { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          labId:     firstItem.lab.id,
          testId:    firstItem.test.id,
          visitType,
          // ✅ FIX: Send "YYYY-MM-DD" not ISO string — timezone safe
          date: selectedDate,
          time: selectedTime,
        }),
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      // ── Open Razorpay ──────────────────────────────────────────────────
      const options = {
        key:         process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount:      Math.round(data.totalAmount * 100),
        currency:    "INR",
        name:        "StatBook",
        description: `Lab Test: ${firstItem.test.name}`,
        order_id:    data.razorpayOrderId,
        theme:       { color: "#10B981" },
        handler: async function (response) {
          const verifyRes = await fetch("/api/payments/razorpay/lab", {
            method:      "POST",
            headers:     { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
              razorpay_order_id:   response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature:  response.razorpay_signature,
              orderId:             data.orderId,
            }),
          });
          const verifyData = await verifyRes.json();
          if (verifyData.success) {
            onClose();
            router.push("/home?labBooked=true");
          } else {
            setError("Payment verification failed. Please contact support.");
            setIsSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => setIsSubmitting(false),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", () => {
        setError("Payment failed. Please try again.");
        setIsSubmitting(false);
      });
      rzp.open();
    } catch (err) {
      setError(err.message ?? "Failed to book. Please try again.");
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
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col"
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div
                className="flex items-center justify-between px-5 py-4 border-b border-slate-100 flex-shrink-0"
                style={{ background: "linear-gradient(135deg, #0F172A, #1E293B)" }}
              >
                <div className="flex items-center gap-2">
                  <FlaskConical size={18} color="#10B981" />
                  <h2 className="text-white font-bold">Checkout</h2>
                </div>
                <button onClick={onClose} className="text-slate-400 hover:text-white">
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {/* Error */}
                {error && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200">
                    <AlertCircle size={14} color="#DC2626" />
                    <p className="text-red-700 text-sm">{error}</p>
                  </div>
                )}

                {/* Visit type */}
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                    Visit Type
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setVisitType("lab")}
                      className={`
                        flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all
                        ${visitType === "lab"
                          ? "border-emerald-500 bg-emerald-50"
                          : "border-slate-200 hover:border-emerald-300"}
                      `}
                    >
                      <Building2
                        size={24}
                        color={visitType === "lab" ? "#10B981" : "#94A3B8"}
                      />
                      <p className={`text-sm font-bold ${
                        visitType === "lab" ? "text-emerald-700" : "text-slate-600"
                      }`}>
                        Visit Lab
                      </p>
                    </button>

                    <button
                      onClick={() => supportsHomeVisit && setVisitType("home")}
                      disabled={!supportsHomeVisit}
                      className={`
                        flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all
                        ${!supportsHomeVisit
                          ? "border-slate-100 bg-slate-50 opacity-50 cursor-not-allowed"
                          : visitType === "home"
                          ? "border-sky-500 bg-sky-50"
                          : "border-slate-200 hover:border-sky-300"}
                      `}
                    >
                      <Home
                        size={24}
                        color={
                          !supportsHomeVisit
                            ? "#CBD5E1"
                            : visitType === "home"
                            ? "#0EA5E9"
                            : "#94A3B8"
                        }
                      />
                      <div className="text-center">
                        <p className={`text-sm font-bold ${
                          !supportsHomeVisit
                            ? "text-slate-300"
                            : visitType === "home"
                            ? "text-sky-700"
                            : "text-slate-600"
                        }`}>
                          Home Visit
                        </p>
                        {!supportsHomeVisit && (
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Not available
                          </p>
                        )}
                      </div>
                    </button>
                  </div>
                </div>

                {/* Date */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Preferred Date
                  </label>
                  <input
                    type="date"
                    value={selectedDate}
                    min={toLocalDateString(new Date())}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-300"
                  />
                </div>

                {/* Time */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Preferred Time
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {TIME_OPTIONS.map((time) => (
                      <button
                        key={time}
                        onClick={() => setSelectedTime(time)}
                        className={`
                          py-2 rounded-xl text-xs font-semibold border transition-all
                          ${selectedTime === time
                            ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 text-slate-600 hover:border-emerald-300"}
                        `}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Order Summary */}
                <div
                  className="p-4 rounded-2xl"
                  style={{ background: "linear-gradient(135deg, #0F172A, #1E293B)" }}
                >
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-3">
                    Order Summary
                  </p>
                  <div className="space-y-2 mb-3">
                    {items.map((item) => (
                      <div key={item.test.id} className="flex justify-between text-sm">
                        <span className="text-slate-400 truncate max-w-[180px]">
                          {item.test.name}
                        </span>
                        <span className="text-white font-semibold">
                          {formatCurrency(item.test.price)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-slate-700 pt-2 space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">
                        {/* ✅ FIX: build label from feeType + feeValue */}
                        Platform Fee (
                        {feeBreakdown.feeType === "percentage"
                          ? `${feeBreakdown.feeValue}%`
                          : `₹${feeBreakdown.feeValue} flat`}
                        )
                      </span>
                      <span className="text-sky-400">
                        {formatCurrency(feeBreakdown.platformFee)}
                      </span>
                    </div>
                    <div className="flex justify-between font-bold">
                      <span className="text-white">Total</span>
                      <span className="text-emerald-400 text-base">
                        {formatCurrency(feeBreakdown.totalAmount)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex gap-3 px-5 py-4 border-t border-slate-100 flex-shrink-0">
                <button
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-slate-600"
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleConfirm}
                  disabled={isSubmitting}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-60"
                  style={{ background: "linear-gradient(135deg, #10B981, #059669)" }}
                >
                  {isSubmitting ? (
                    <RefreshCw size={14} className="animate-spin" />
                  ) : (
                    <CreditCard size={14} />
                  )}
                  {isSubmitting
                    ? "Processing..."
                    : `Pay ${formatCurrency(feeBreakdown.totalAmount)}`}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ── Lab Card ──────────────────────────────────────────────────────────────────

function LabCard({ lab, cartItems, onAdd, onRemove, index }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const labCartItems = cartItems.filter((c) => c.lab.id === lab.id);

  return (
    <motion.div
      custom={index}
      variants={cardVariants}
      initial="initial"
      animate="animate"
      className="bg-white rounded-2xl overflow-hidden border border-slate-100"
      style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
    >
      <div
        className="p-5 cursor-pointer hover:bg-slate-50 transition-colors"
        onClick={() => setIsExpanded((p) => !p)}
      >
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-2xl flex-shrink-0 overflow-hidden flex items-center justify-center text-white font-bold text-lg"
            style={{ background: "linear-gradient(135deg, #10B981, #059669)" }}
          >
            {lab.logo ? (
              <img src={lab.logo} alt={lab.name} className="w-full h-full object-cover" />
            ) : (
              lab.name?.slice(0, 2).toUpperCase()
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-slate-800">{lab.name}</h3>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
              <MapPin size={11} color="#94A3B8" />
              {lab.city}, {lab.state}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {lab.tests?.length ?? 0} tests available
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            {labCartItems.length > 0 && (
              <span
                className="text-xs font-bold px-2 py-0.5 rounded-full text-white"
                style={{ backgroundColor: "#10B981" }}
              >
                {labCartItems.length} in cart
              </span>
            )}
            <ChevronRight
              size={16}
              color="#94A3B8"
              className={`transition-transform ${isExpanded ? "rotate-90" : ""}`}
            />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="border-t border-slate-100 p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {(lab.tests ?? []).length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-4 col-span-2">
                  No active tests at this lab
                </p>
              ) : (
                (lab.tests ?? []).map((test, i) => {
                  const inCart = cartItems.some(
                    (c) => c.test.id === test.id && c.lab.id === lab.id
                  );
                  return (
                    <TestCard
                      key={test.id}
                      test={test}
                      lab={lab}
                      isInCart={inCart}
                      onAdd={onAdd}
                      onRemove={onRemove}
                      index={i}
                    />
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function LabsPage() {
  const [labs,            setLabs]            = useState([]);
  const [isLoading,       setIsLoading]       = useState(true);
  const [error,           setError]           = useState("");
  const [searchQuery,     setSearchQuery]     = useState("");
  const [cartItems,       setCartItems]       = useState([]);
  const [isCartOpen,      setIsCartOpen]      = useState(false);
  const [isCheckoutOpen,  setIsCheckoutOpen]  = useState(false);

  const fetchLabs = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const res  = await fetch("/api/user/labs", {
        credentials: "include",
        cache:       "no-store",
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setLabs(data.labs ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchLabs(); }, [fetchLabs]);

  const handleAddToCart = useCallback(({ test, lab }) => {
    setCartItems((prev) => {
      const exists = prev.some(
        (c) => c.test.id === test.id && c.lab.id === lab.id
      );
      if (exists) return prev;
      return [...prev, { test, lab }];
    });
    setIsCartOpen(true);
  }, []);

  const handleRemoveFromCart = useCallback((testId) => {
    setCartItems((prev) => prev.filter((c) => c.test.id !== testId));
  }, []);

  const filteredLabs = labs.filter((lab) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      lab.name?.toLowerCase().includes(q) ||
      lab.city?.toLowerCase().includes(q) ||
      lab.tests?.some((t) => t.name?.toLowerCase().includes(q))
    );
  });

  return (
    <motion.div
      className="max-w-5xl mx-auto px-4 md:px-6 py-8"
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <motion.h1
            className="text-2xl md:text-3xl font-bold text-slate-900 flex items-center gap-2"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <FlaskConical size={28} color="#10B981" />
            Lab Tests
          </motion.h1>
          <motion.p
            className="text-slate-500 text-sm mt-1"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
          >
            Book diagnostic tests from verified labs near you
          </motion.p>
        </div>

        {/* Cart button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsCartOpen(true)}
          className="relative flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-bold text-white"
          style={{
            background: "linear-gradient(135deg, #10B981, #059669)",
            boxShadow: "0 4px 12px rgba(16,185,129,0.3)",
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <ShoppingCart size={16} />
          Cart
          {cartItems.length > 0 && (
            <motion.span
              className="absolute -top-2 -right-2 w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center text-white"
              style={{ backgroundColor: "#EF4444" }}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 500 }}
            >
              {cartItems.length}
            </motion.span>
          )}
        </motion.button>
      </div>

      {/* Search */}
      <div
        className="bg-white rounded-2xl p-4 mb-6 flex items-center gap-3"
        style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
      >
        <div className="relative flex-1">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search labs or test names..."
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-300"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <button
          onClick={fetchLabs}
          className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50"
        >
          <RefreshCw
            size={15}
            className={isLoading ? "animate-spin" : ""}
          />
        </button>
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

      {/* Labs list */}
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-5 animate-pulse"
              style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
            >
              <div className="flex gap-4">
                <div className="w-14 h-14 rounded-2xl bg-slate-200 flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-1/3" />
                  <div className="h-3 bg-slate-200 rounded w-1/4" />
                  <div className="h-3 bg-slate-200 rounded w-1/5" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredLabs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-100">
          <FlaskConical size={48} className="opacity-20 mb-4" color="#94A3B8" />
          <p className="text-lg font-semibold text-slate-500">No labs found</p>
          <p className="text-sm text-slate-400 mt-1">
            {searchQuery
              ? "Try adjusting your search"
              : "No labs registered yet on StatBook"}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredLabs.map((lab, i) => (
            <LabCard
              key={lab.id}
              lab={lab}
              cartItems={cartItems}
              onAdd={handleAddToCart}
              onRemove={handleRemoveFromCart}
              index={i}
            />
          ))}
        </div>
      )}

      {/* Cart Sidebar */}
      <CartSidebar
        isOpen={isCartOpen}
        items={cartItems}
        onClose={() => setIsCartOpen(false)}
        onRemove={handleRemoveFromCart}
        onCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
      />

      {/* Checkout Modal */}
      <LabCheckoutModal
        isOpen={isCheckoutOpen}
        items={cartItems}
        onClose={() => setIsCheckoutOpen(false)}
      />
    </motion.div>
  );
}