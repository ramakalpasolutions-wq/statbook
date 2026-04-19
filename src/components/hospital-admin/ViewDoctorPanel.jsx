/**
 * @fileoverview View Doctor Side Panel
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Mail, Phone, MapPin, Droplets,
  GraduationCap, Clock, DollarSign,
  CalendarCheck, Stethoscope,
} from "lucide-react";
import { formatDate, formatCurrency, getInitials } from "@/lib/utils";

export default function ViewDoctorPanel({ isOpen, doctor, onClose }) {
  const [details, setDetails] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && doctor?.id) {
      setIsLoading(true);
      fetch(`/api/hospital-admin/doctors/${doctor.id}`, { credentials: "include" })
        .then((r) => r.json())
        .then((d) => { if (d.success) setDetails(d.doctor); })
        .catch(console.error)
        .finally(() => setIsLoading(false));
    }
    if (!isOpen) setDetails(null);
  }, [isOpen, doctor?.id]);

  const data = details ?? doctor;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-50 flex flex-col"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-5 py-4 flex-shrink-0"
              style={{ background: "linear-gradient(135deg, #0F172A, #1E293B)" }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                  style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
                >
                  {data?.photo ? (
                    <img
                      src={data.photo}
                      alt={data.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    getInitials(data?.name ?? "DR")
                  )}
                </div>
                <div>
                  <h2 className="text-white font-bold text-sm">
                    Dr. {data?.name ?? "Doctor"}
                  </h2>
                  <p className="text-slate-400 text-xs font-mono">
                    {data?.doctorId ?? "—"}
                  </p>
                </div>
              </div>
              <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
                <X size={20} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 8 }, (_, i) => (
                    <div key={i} className="h-5 bg-slate-100 rounded animate-pulse" />
                  ))}
                </div>
              ) : (
                <>
                  {/* Status */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                        data?.status === "active"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${data?.status === "active" ? "bg-emerald-500" : "bg-red-500"}`} />
                      {data?.status === "active" ? "Active" : "Inactive"}
                    </span>
                    <span
                      className="text-xs font-semibold px-3 py-1 rounded-full"
                      style={{
                        backgroundColor: "rgba(14,165,233,0.1)",
                        color: "#0EA5E9",
                      }}
                    >
                      {data?.dutyType === "full_day" ? "Full Day" : "Custom Hours"}
                    </span>
                  </div>

                  {/* Specializations */}
                  {data?.specializations && (
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                        Specializations
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {data.specializations.map((s) => (
                          <span
                            key={s}
                            className="text-xs px-2.5 py-1 rounded-lg font-medium"
                            style={{
                              backgroundColor: "rgba(14,165,233,0.08)",
                              color: "#0369A1",
                            }}
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Details grid */}
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                      Professional Details
                    </p>
                    <div className="space-y-2.5">
                      {[
                        {
                          icon: GraduationCap,
                          label: "Qualification",
                          value: data?.qualification,
                        },
                        {
                          icon: Stethoscope,
                          label: "Experience",
                          value: data?.experience ? `${data.experience} years` : "—",
                        },
                        {
                          icon: DollarSign,
                          label: "Consultation Fee",
                          value: data?.consultationFee
                            ? formatCurrency(data.consultationFee)
                            : "—",
                        },
                        {
                          icon: Droplets,
                          label: "Blood Group",
                          value: data?.bloodGroup,
                        },
                        {
                          icon: Clock,
                          label: "Duty Hours",
                          value:
                            data?.dutyType === "full_day"
                              ? "9:00 AM – 6:00 PM"
                              : data?.dutyStart && data?.dutyEnd
                              ? `${data.dutyStart} – ${data.dutyEnd}`
                              : "—",
                        },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="flex items-start gap-2.5 text-sm"
                        >
                          <item.icon
                            size={14}
                            color="#94A3B8"
                            className="flex-shrink-0 mt-0.5"
                          />
                          <span className="text-slate-400 font-medium min-w-[110px]">
                            {item.label}:
                          </span>
                          <span className="text-slate-700 font-semibold">
                            {item.value ?? "—"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Contact */}
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                      Contact
                    </p>
                    <div className="space-y-2.5">
                      {[
                        { icon: Mail, label: "Email", value: data?.email },
                        { icon: Phone, label: "Phone", value: data?.phone },
                        { icon: MapPin, label: "Address", value: data?.address },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="flex items-start gap-2.5 text-sm"
                        >
                          <item.icon
                            size={14}
                            color="#94A3B8"
                            className="flex-shrink-0 mt-0.5"
                          />
                          <span className="text-slate-400 font-medium min-w-[60px]">
                            {item.label}:
                          </span>
                          <span className="text-slate-700 font-semibold break-all">
                            {item.value ?? "—"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Consultation stats */}
                  {details && (
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                        Consultation Statistics
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          {
                            label: "Total",
                            value: details._count?.consultations ?? 0,
                            color: "#0EA5E9",
                          },
                          {
                            label: "Completed",
                            value: details.completedCount ?? 0,
                            color: "#10B981",
                          },
                          {
                            label: "Cancelled",
                            value: details.cancelledCount ?? 0,
                            color: "#EF4444",
                          },
                          {
                            label: "Rescheduled",
                            value: details.rescheduledCount ?? 0,
                            color: "#8B5CF6",
                          },
                        ].map((s) => (
                          <div
                            key={s.label}
                            className="p-3 rounded-xl text-center"
                            style={{ backgroundColor: s.color + "10" }}
                          >
                            <p
                              className="text-xl font-bold"
                              style={{ color: s.color }}
                            >
                              {s.value}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {s.label}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Unavailable dates */}
                  {details?.unavailableDates &&
                    details.unavailableDates.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                          Unavailable Dates
                        </p>
                        <div className="space-y-2">
                          {details.unavailableDates.map((u) => (
                            <div
                              key={u.id}
                              className="p-3 rounded-xl border border-red-100 bg-red-50"
                            >
                              <p className="text-xs font-semibold text-red-700">
                                {formatDate(new Date(u.startDate), "short")} —{" "}
                                {formatDate(new Date(u.endDate), "short")}
                              </p>
                              {u.reason && (
                                <p className="text-xs text-red-500 mt-0.5">
                                  {u.reason}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                </>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}