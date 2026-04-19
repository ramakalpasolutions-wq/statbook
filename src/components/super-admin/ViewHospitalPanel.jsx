/**
 * @fileoverview View Hospital Side Panel
 * Shows full hospital profile with doctors list and consultation stats.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, MapPin, Phone, Mail, Globe, Clock, Building2,
  Stethoscope, CalendarCheck, TrendingUp, ExternalLink,
  Wifi, WifiOff,
} from "lucide-react";
import { formatDate, formatCurrency } from "@/lib/utils";

export default function ViewHospitalPanel({ isOpen, hospital, onClose }) {
  const [details, setDetails] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && hospital?.id) {
      setIsLoading(true);
      fetch(`/api/super-admin/hospitals/${hospital.id}`, {
        credentials: "include",
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.success) setDetails(d.hospital);
        })
        .catch(console.error)
        .finally(() => setIsLoading(false));
    }
    if (!isOpen) setDetails(null);
  }, [isOpen, hospital?.id]);

  const data = details ?? hospital;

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
            className="fixed top-0 right-0 h-full w-full max-w-lg bg-white shadow-2xl z-50 flex flex-col"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-5 py-4 flex-shrink-0 border-b border-slate-100"
              style={{ background: "linear-gradient(135deg, #0F172A, #1E293B)" }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm"
                  style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
                >
                  {data?.name?.slice(0, 2).toUpperCase() ?? "HO"}
                </div>
                <div>
                  <h2 className="text-white font-bold text-sm line-clamp-1">
                    {data?.name ?? "Hospital Details"}
                  </h2>
                  <p className="text-slate-400 text-xs font-mono">
                    {data?.hospitalId ?? "—"}
                  </p>
                </div>
              </div>
              <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
                <X size={20} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto">
              {isLoading ? (
                <div className="p-5 space-y-4">
                  {Array.from({ length: 8 }, (_, i) => (
                    <div key={i} className="h-5 bg-slate-100 rounded animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="p-5 space-y-5">
                  {/* Status badge */}
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                        data?.status === "active"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          data?.status === "active" ? "bg-emerald-500" : "bg-red-500"
                        }`}
                      />
                      {data?.status === "active" ? "Active" : "Inactive"}
                    </span>
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                      style={{
                        backgroundColor: data?.onlineConsult
                          ? "rgba(14,165,233,0.1)"
                          : "rgba(148,163,184,0.1)",
                        color: data?.onlineConsult ? "#0EA5E9" : "#94A3B8",
                      }}
                    >
                      {data?.onlineConsult ? (
                        <Wifi size={11} />
                      ) : (
                        <WifiOff size={11} />
                      )}
                      {data?.onlineConsult
                        ? "Online Consult: ON"
                        : "Online Consult: OFF"}
                    </span>
                    <span className="ml-auto text-xs font-semibold text-slate-500 px-2 py-1 bg-slate-100 rounded-lg">
                      {data?.type}
                    </span>
                  </div>

                  {/* Contact info */}
                  <InfoSection title="Contact Information">
                    <InfoRow icon={Mail} label="Email" value={data?.email} />
                    <InfoRow icon={Phone} label="Phone" value={data?.phone} />
                    {data?.website && (
                      <InfoRow
                        icon={Globe}
                        label="Website"
                        value={
                          <a
                            href={data.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sky-600 hover:underline flex items-center gap-1"
                          >
                            {data.website}
                            <ExternalLink size={11} />
                          </a>
                        }
                      />
                    )}
                  </InfoSection>

                  {/* Location */}
                  <InfoSection title="Location">
                    <InfoRow icon={MapPin} label="Address" value={data?.address} />
                    <InfoRow
                      icon={MapPin}
                      label="City / District"
                      value={`${data?.city ?? "—"}, ${data?.district ?? "—"}`}
                    />
                    <InfoRow icon={MapPin} label="State" value={data?.state} />
                    {data?.locationLink && (
                      <a
                        href={data.locationLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-xs text-sky-600 font-semibold hover:underline mt-1"
                      >
                        <MapPin size={12} />
                        View on Google Maps
                        <ExternalLink size={11} />
                      </a>
                    )}
                  </InfoSection>

                  {/* Timings */}
                  {data?.timings && (
                    <InfoSection title="Working Hours">
                      <InfoRow
                        icon={Clock}
                        label="Timing"
                        value={`${data.timings.opening ?? "—"} – ${data.timings.closing ?? "—"}`}
                      />
                    </InfoSection>
                  )}

                  {/* Stats */}
                  <InfoSection title="Consultation Statistics">
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        {
                          label: "Total Consultations",
                          value: data?._count?.consultations ?? 0,
                          color: "#0EA5E9",
                        },
                        {
                          label: "Total Doctors",
                          value: data?._count?.doctors ?? 0,
                          color: "#10B981",
                        },
                        {
                          label: "Completed",
                          value: data?.acceptedConsultations ?? 0,
                          color: "#10B981",
                        },
                        {
                          label: "Cancelled",
                          value: data?.declinedConsultations ?? 0,
                          color: "#EF4444",
                        },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="p-3 rounded-xl text-center"
                          style={{ backgroundColor: stat.color + "10" }}
                        >
                          <p
                            className="text-xl font-bold"
                            style={{ color: stat.color }}
                          >
                            {stat.value.toLocaleString("en-IN")}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {stat.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  </InfoSection>

                  {/* Doctors list */}
                  {details?.doctors && details.doctors.length > 0 && (
                    <InfoSection title={`Doctors (${details.doctors.length})`}>
                      <div className="space-y-2.5 max-h-60 overflow-y-auto">
                        {details.doctors.map((doc) => (
                          <div
                            key={doc.id}
                            className="flex items-center gap-3 p-3 rounded-xl border border-slate-100"
                          >
                            <div
                              className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center text-white text-xs font-bold"
                              style={{
                                background: "linear-gradient(135deg, #0EA5E9, #10B981)",
                              }}
                            >
                              {doc.name?.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-slate-800 truncate">
                                {doc.name}
                              </p>
                              <p className="text-xs text-slate-400 truncate">
                                {doc.specializations?.join(", ")} •{" "}
                                {doc.experience} yrs
                              </p>
                            </div>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                                doc.status === "active"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-red-100 text-red-700"
                              }`}
                            >
                              {doc.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </InfoSection>
                  )}

                  {/* Description */}
                  {data?.description && (
                    <InfoSection title="About">
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {data.description}
                      </p>
                    </InfoSection>
                  )}

                  {/* Facilities */}
                  {data?.facilities && data.facilities.length > 0 && (
                    <InfoSection title="Facilities">
                      <div className="flex flex-wrap gap-2">
                        {data.facilities.map((f) => (
                          <span
                            key={f}
                            className="text-xs px-2.5 py-1 rounded-lg font-medium"
                            style={{
                              backgroundColor: "rgba(14,165,233,0.08)",
                              color: "#0369A1",
                            }}
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </InfoSection>
                  )}

                  {/* Meta */}
                  <div className="flex items-center gap-2 text-xs text-slate-400 pt-2 border-t border-slate-100">
                    <Building2 size={12} />
                    <span>
                      Registered on StatBook:{" "}
                      {data?.createdAt
                        ? formatDate(new Date(data.createdAt), "long")
                        : "—"}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function InfoSection({ title, children }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2.5">
        <div className="h-3.5 w-0.5 rounded-full bg-sky-400" />
        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          {title}
        </p>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2.5 text-sm">
      <Icon size={14} color="#94A3B8" className="flex-shrink-0 mt-0.5" />
      <span className="text-slate-400 font-medium min-w-[90px] flex-shrink-0">
        {label}:
      </span>
      <span className="text-slate-700 font-medium break-all">{value ?? "—"}</span>
    </div>
  );
}