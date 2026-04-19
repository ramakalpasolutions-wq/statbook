/**
 * @fileoverview Booking Success Page
 * Animated celebration with booking confirmation details.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, Suspense } from "react";
import { motion } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2, Calendar, Clock, User,
  Stethoscope, Building2, Laptop, Home,
  Download, Share2, RefreshCw, ExternalLink,
} from "lucide-react";
import StatBookLogo from "@/components/shared/StatBookLogo";
import { formatDate, formatCurrency } from "@/lib/utils";
import Link from "next/link";

function SuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const consultationId = searchParams.get("consultationId");
  const paymentId = searchParams.get("paymentId");

  const [consultation, setConsultation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!consultationId) return;
    setIsLoading(true);
    fetch(`/api/user/booking/${consultationId}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setConsultation(d.consultation);
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, [consultationId]);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden"
      style={{
        background: "linear-gradient(135deg, #F0F9FF 0%, #ECFDF5 100%)",
      }}
    >
      {/* Background blobs */}
      <div
        className="absolute top-[-10%] right-[-5%] w-80 h-80 rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{ backgroundColor: "#10B981" }}
      />
      <div
        className="absolute bottom-[-10%] left-[-5%] w-80 h-80 rounded-full opacity-15 blur-3xl pointer-events-none"
        style={{ backgroundColor: "#0EA5E9" }}
      />

      <div className="relative z-10 w-full max-w-md">
        {/* Logo */}
        <div className="flex justify-center mb-6">
          <StatBookLogo size="md" href="/home" animate />
        </div>

        {/* Success animation */}
        <div className="flex flex-col items-center mb-8">
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 20,
              delay: 0.1,
            }}
          >
            <div
              className="w-24 h-24 rounded-full flex items-center justify-center mb-5"
              style={{
                background: "linear-gradient(135deg, #10B981, #059669)",
                boxShadow: "0 0 0 16px rgba(16,185,129,0.12), 0 0 0 32px rgba(16,185,129,0.06)",
              }}
            >
              <CheckCircle2 size={48} color="white" />
            </div>
          </motion.div>

          <motion.h1
            className="text-2xl md:text-3xl font-bold text-slate-900 text-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            Booking Confirmed! 🎉
          </motion.h1>
          <motion.p
            className="text-slate-500 text-sm mt-2 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            Your appointment has been successfully booked on StatBook.
            A confirmation has been sent to your email and phone.
          </motion.p>
        </div>

        {/* Booking details card */}
        <motion.div
          className="bg-white rounded-3xl overflow-hidden mb-5"
          style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.10)" }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.5 }}
        >
          {/* Card header */}
          <div
            className="p-5 border-b border-slate-100"
            style={{
              background: "linear-gradient(135deg, #0F172A, #1E293B)",
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-xs font-medium">
                  Booking ID
                </p>
                <p className="text-white font-bold font-mono text-sm mt-0.5">
                  {consultation?.consultationId ?? consultationId ?? "—"}
                </p>
              </div>
              <div className="text-right">
                <p className="text-slate-400 text-xs font-medium">
                  Payment ID
                </p>
                <p className="text-emerald-400 font-bold font-mono text-xs mt-0.5 max-w-[130px] truncate">
                  {paymentId ?? "—"}
                </p>
              </div>
            </div>
          </div>

          {/* Card body */}
          {isLoading ? (
            <div className="p-5 space-y-3 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-5 bg-slate-100 rounded" />
              ))}
            </div>
          ) : (
            <div className="p-5 space-y-4">
              {/* Doctor info */}
              <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                <div
                  className="w-12 h-12 rounded-xl overflow-hidden flex items-center justify-center text-white font-bold flex-shrink-0"
                  style={{
                    background: "linear-gradient(135deg, #0EA5E9, #10B981)",
                  }}
                >
                  {consultation?.doctor?.name?.slice(0, 2).toUpperCase() ?? "DR"}
                </div>
                <div>
                  <p className="font-bold text-slate-800">
                    Dr. {consultation?.doctor?.name ?? "—"}
                  </p>
                  <p className="text-xs text-sky-600 font-semibold">
                    {consultation?.doctor?.specializations?.join(", ")}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {consultation?.hospital?.name}
                  </p>
                </div>
              </div>

              {/* Details */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    icon: Calendar,
                    label: "Date",
                    value: consultation?.date
                      ? formatDate(new Date(consultation.date), "short")
                      : "—",
                  },
                  {
                    icon: Clock,
                    label: "Time",
                    value: consultation?.timeSlot ?? "—",
                  },
                  {
                    icon: User,
                    label: "Patient",
                    value: consultation?.patientName ?? "—",
                  },
                  {
                    icon:
                      consultation?.type === "online"
                        ? Laptop
                        : Building2,
                    label: "Type",
                    value:
                      consultation?.type === "online"
                        ? "Online"
                        : "In-Person",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="p-3 rounded-xl"
                    style={{ backgroundColor: "#F8FAFC" }}
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <item.icon size={12} color="#94A3B8" />
                      <p className="text-xs text-slate-400">{item.label}</p>
                    </div>
                    <p className="text-sm font-bold text-slate-800">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Meet link for online */}
              {consultation?.type === "online" && consultation?.meetLink && (
                <a
                  href={consultation.meetLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3 rounded-xl transition-all hover:opacity-90"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(14,165,233,0.08), rgba(16,185,129,0.08))",
                    border: "1px solid rgba(14,165,233,0.25)",
                  }}
                >
                  <div className="flex items-center gap-2">
                    <Laptop size={15} color="#0EA5E9" />
                    <span className="text-sm font-bold text-sky-700">
                      Join Google Meet
                    </span>
                  </div>
                  <ExternalLink size={13} color="#0EA5E9" />
                </a>
              )}

              {/* Amount */}
              <div
                className="flex items-center justify-between p-3 rounded-xl"
                style={{ backgroundColor: "#ECFDF5" }}
              >
                <span className="text-sm text-emerald-700 font-medium">
                  Amount Paid
                </span>
                <span className="text-sm font-bold text-emerald-700">
                  {consultation?.totalAmount
                    ? formatCurrency(consultation.totalAmount)
                    : "—"}
                </span>
              </div>
            </div>
          )}
        </motion.div>

        {/* Action buttons */}
        <motion.div
          className="space-y-3"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Link href="/home">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-bold text-white"
              style={{
                background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
                boxShadow: "0 4px 16px rgba(14,165,233,0.35)",
              }}
            >
              <Home size={16} />
              Go to Home
            </motion.button>
          </Link>

          <Link href="/profile">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-bold text-slate-700 border border-slate-200 hover:bg-slate-50"
            >
              <Calendar size={16} />
              View My Consultations
            </motion.button>
          </Link>
        </motion.div>

        {/* Footer note */}
        <motion.p
          className="text-center text-xs text-slate-400 mt-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          Having trouble?{" "}
          <a
            href="mailto:support@statbook.in"
            className="text-sky-600 hover:underline font-semibold"
          >
            Contact StatBook Support
          </a>
        </motion.p>
      </div>
    </div>
  );
}

export default function BookingSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <RefreshCw size={28} color="#10B981" className="animate-spin" />
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}