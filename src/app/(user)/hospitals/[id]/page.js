/**
 * @fileoverview Hospital Detail Page
 * Full hospital info, doctors list, book now button.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter, useParams } from "next/navigation";
import {
  MapPin, Phone, Globe, Clock, Stethoscope,
  ChevronLeft, ArrowRight, Star, CheckCircle2,
  Laptop, Building2, Wifi, WifiOff, AlertCircle,
  RefreshCw, Heart, ExternalLink, IndianRupee,
  GraduationCap, Calendar,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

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
    transition: { delay: i * 0.08, duration: 0.4 },
  }),
};

// ── Doctor Card ───────────────────────────────────────────────────────────────

function DoctorCard({ doctor, hospital, index, onBook }) {
  return (
    <motion.div
      custom={index}
      variants={cardVariants}
      initial="initial"
      animate="animate"
      whileHover={{
        y: -3,
        boxShadow: "0 16px 32px rgba(0,0,0,0.10)",
        transition: { duration: 0.2 },
      }}
      className="bg-white rounded-2xl p-5 border border-slate-100"
      style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
    >
      <div className="flex items-start gap-4">
        {/* Doctor photo */}
        <div
          className="w-16 h-16 rounded-2xl flex-shrink-0 overflow-hidden flex items-center justify-center text-white text-xl font-bold"
          style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
        >
          {doctor.photo ? (
            <img
              src={doctor.photo}
              alt={doctor.name}
              className="w-full h-full object-cover"
            />
          ) : (
            doctor.name?.slice(0, 2).toUpperCase()
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-slate-800 text-sm">
            Dr. {doctor.name}
          </h3>
          <p className="text-xs text-sky-600 font-semibold mt-0.5 line-clamp-1">
            {doctor.specializations?.join(", ")}
          </p>

          <div className="flex flex-wrap gap-2 mt-2">
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <GraduationCap size={11} color="#94A3B8" />
              {doctor.experience} yrs exp.
            </div>
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <IndianRupee size={11} color="#94A3B8" />
              {formatCurrency(doctor.consultationFee)}
            </div>
          </div>

          {doctor.qualification && (
            <p className="text-xs text-slate-400 mt-1 line-clamp-1">
              {doctor.qualification}
            </p>
          )}
        </div>
      </div>

      {/* Availability */}
      <div
        className="mt-4 p-3 rounded-xl flex items-center justify-between"
        style={{ backgroundColor: "#F0FDF4" }}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full animate-pulse"
            style={{ backgroundColor: "#10B981" }}
          />
          <span className="text-xs text-emerald-700 font-semibold">
            Available Today
          </span>
        </div>
        <span className="text-xs text-slate-500">
          {doctor.dutyType === "full_day"
            ? "9 AM – 6 PM"
            : doctor.dutyStart && doctor.dutyEnd
            ? `${doctor.dutyStart} – ${doctor.dutyEnd}`
            : "On Schedule"}
        </span>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2 mt-4">
        {hospital?.onlineConsult && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() =>
              onBook({
                doctor,
                hospital,
                type: "online",
              })
            }
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold border border-sky-200 text-sky-700 hover:bg-sky-50 transition-all"
          >
            <Laptop size={12} />
            Online
          </motion.button>
        )}

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() =>
            onBook({
              doctor,
              hospital,
              type: "offline",
            })
          }
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-white"
          style={{
            background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
          }}
        >
          <Building2 size={12} />
          Book Visit
        </motion.button>
      </div>
    </motion.div>
  );
}

// ── Info Row ──────────────────────────────────────────────────────────────────

function InfoRow({ icon: Icon, label, value, isLink, href }) {
  return (
    <div className="flex items-start gap-3">
      <div
        className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
        style={{ backgroundColor: "rgba(14,165,233,0.08)" }}
      >
        <Icon size={15} color="#0EA5E9" />
      </div>
      <div>
        <p className="text-xs text-slate-400 font-medium">{label}</p>
        {isLink && href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-sky-600 hover:underline flex items-center gap-1 mt-0.5"
          >
            {value}
            <ExternalLink size={11} />
          </a>
        ) : (
          <p className="text-sm font-semibold text-slate-800 mt-0.5">{value ?? "—"}</p>
        )}
      </div>
    </div>
  );
}

// ── Main Hospital Detail Page ─────────────────────────────────────────────────

export default function HospitalDetailPage() {
  const router = useRouter();
  const params = useParams();
  const hospitalId = params.id;

  const [hospital, setHospital] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("doctors");

  useEffect(() => {
    async function fetchHospital() {
      setIsLoading(true);
      setError("");
      try {
        const res = await fetch(
          `/api/user/hospitals/${hospitalId}`,
          { credentials: "include", cache: "no-store" }
        );
        const data = await res.json();
        if (!data.success) throw new Error(data.error ?? "Hospital not found");
        setHospital(data.hospital);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    }
    if (hospitalId) fetchHospital();
  }, [hospitalId]);

  const handleBookNow = ({ doctor, hospital, type }) => {
    // Navigate to booking page with pre-filled data
    const query = new URLSearchParams({
      hospitalId: hospital.id,
      doctorId: doctor.id,
      type,
    }).toString();
    router.push(`/booking?${query}`);
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 md:px-6 py-8">
        {/* Loading skeleton */}
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-slate-200 rounded-xl" />
          <div className="h-56 bg-slate-200 rounded-3xl" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-slate-200 rounded-2xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !hospital) {
    return (
      <div className="max-w-5xl mx-auto px-4 md:px-6 py-8">
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-red-100">
          <AlertCircle size={48} color="#EF4444" className="opacity-50 mb-4" />
          <p className="text-lg font-semibold text-slate-700">
            {error || "Hospital not found"}
          </p>
          <button
            onClick={() => router.push("/hospitals")}
            className="mt-4 px-5 py-2.5 rounded-xl text-sm font-semibold text-sky-600 border border-sky-200 hover:bg-sky-50"
          >
            Back to Hospitals
          </button>
        </div>
      </div>
    );
  }

  const activeDoctors = hospital.doctors?.filter(
    (d) => d.status === "active"
  ) ?? [];

  return (
    <motion.div
      className="max-w-5xl mx-auto px-4 md:px-6 py-8"
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      {/* Back button */}
      <motion.button
        onClick={() => router.back()}
        whileHover={{ x: -3 }}
        className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-5 font-semibold"
      >
        <ChevronLeft size={17} />
        Back to Hospitals
      </motion.button>

      {/* Hero banner */}
      <motion.div
        className="rounded-3xl overflow-hidden mb-6 relative"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div
          className="h-48 md:h-64 flex items-center justify-center relative"
          style={{
            background: "linear-gradient(135deg, #0F172A 0%, #1E3A5F 60%, #0F172A 100%)",
          }}
        >
          {hospital.logo && (
            <img
              src={hospital.logo}
              alt={hospital.name}
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
          )}

          <div className="relative z-10 flex flex-col items-center text-center px-4">
            {/* Logo circle */}
            <div
              className="w-20 h-20 rounded-2xl overflow-hidden flex items-center justify-center text-white text-3xl font-bold mb-3 shadow-xl"
              style={{
                background: "linear-gradient(135deg, #0EA5E9, #10B981)",
              }}
            >
              {hospital.logo ? (
                <img
                  src={hospital.logo}
                  alt={hospital.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                hospital.name?.slice(0, 2).toUpperCase()
              )}
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white">
              {hospital.name}
            </h1>
            <p className="text-slate-300 text-sm mt-1">
              {hospital.city}, {hospital.state}
            </p>

            {/* Badges row */}
            <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
              <span
                className="text-xs font-bold px-3 py-1 rounded-full text-white"
                style={{ backgroundColor: "rgba(14,165,233,0.8)" }}
              >
                {hospital.type}
              </span>
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 ${
                  hospital.status === "active"
                    ? "bg-emerald-500/80 text-white"
                    : "bg-red-500/80 text-white"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                {hospital.status === "active" ? "Open" : "Closed"}
              </span>
              {hospital.onlineConsult && (
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-sky-500/80 text-white flex items-center gap-1">
                  <Wifi size={10} />
                  Online Consult
                </span>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Info */}
        <div className="lg:col-span-1 space-y-5">
          {/* Contact & Info card */}
          <motion.div
            className="bg-white rounded-2xl p-5"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Building2 size={16} color="#0EA5E9" />
              Hospital Details
            </h2>

            <div className="space-y-4">
              <InfoRow
                icon={MapPin}
                label="Address"
                value={hospital.address}
              />
              <InfoRow
                icon={MapPin}
                label="Location"
                value="View on Google Maps"
                isLink
                href={hospital.locationLink}
              />
              <InfoRow
                icon={Phone}
                label="Phone"
                value={hospital.phone}
                isLink
                href={`tel:${hospital.phone}`}
              />
              {hospital.website && (
                <InfoRow
                  icon={Globe}
                  label="Website"
                  value={hospital.website}
                  isLink
                  href={hospital.website}
                />
              )}
              {hospital.timings && (
                <InfoRow
                  icon={Clock}
                  label="Working Hours"
                  value={`${hospital.timings.opening} – ${hospital.timings.closing}`}
                />
              )}
            </div>
          </motion.div>

          {/* Facilities */}
          {hospital.facilities && hospital.facilities.length > 0 && (
            <motion.div
              className="bg-white rounded-2xl p-5"
              style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <h2 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                <CheckCircle2 size={16} color="#10B981" />
                Facilities
              </h2>
              <div className="flex flex-wrap gap-2">
                {hospital.facilities.map((f) => (
                  <span
                    key={f}
                    className="text-xs font-semibold px-2.5 py-1.5 rounded-xl"
                    style={{
                      backgroundColor: "rgba(16,185,129,0.08)",
                      color: "#059669",
                      border: "1px solid rgba(16,185,129,0.2)",
                    }}
                  >
                    ✓ {f}
                  </span>
                ))}
              </div>
            </motion.div>
          )}

          {/* About */}
          {hospital.description && (
            <motion.div
              className="bg-white rounded-2xl p-5"
              style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              <h2 className="font-bold text-slate-800 mb-3">About</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {hospital.description}
              </p>
            </motion.div>
          )}
        </div>

        {/* Right: Doctors */}
        <div className="lg:col-span-2">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.25 }}
          >
            {/* Tabs */}
            <div className="flex gap-2 mb-5">
              {[
                { key: "doctors", label: `Doctors (${activeDoctors.length})`, icon: Stethoscope },
                { key: "info", label: "Overview", icon: Building2 },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
                    activeTab === tab.key
                      ? "text-white shadow-md"
                      : "text-slate-600 border border-slate-200 hover:border-sky-300"
                  }`}
                  style={
                    activeTab === tab.key
                      ? {
                          background:
                            "linear-gradient(135deg, #0EA5E9, #0284C7)",
                        }
                      : {}
                  }
                >
                  <tab.icon size={14} />
                  {tab.label}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              {activeTab === "doctors" && (
                <motion.div
                  key="doctors"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  {activeDoctors.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-slate-100">
                      <Stethoscope
                        size={36}
                        className="opacity-30 mb-3"
                        color="#94A3B8"
                      />
                      <p className="font-semibold text-slate-500">
                        No active doctors at this hospital
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {activeDoctors.map((doctor, i) => (
                        <DoctorCard
                          key={doctor.id}
                          doctor={doctor}
                          hospital={hospital}
                          index={i}
                          onBook={handleBookNow}
                        />
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === "info" && (
                <motion.div
                  key="info"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="bg-white rounded-2xl p-5 space-y-5"
                  style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
                >
                  {/* Stats */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {[
                      {
                        label: "Total Doctors",
                        value: hospital._count?.doctors ?? 0,
                        color: "#0EA5E9",
                      },
                      {
                        label: "Total Consultations",
                        value: hospital._count?.consultations ?? 0,
                        color: "#10B981",
                      },
                      {
                        label: "Online Consult",
                        value: hospital.onlineConsult ? "Available" : "Not Available",
                        color: hospital.onlineConsult ? "#10B981" : "#94A3B8",
                      },
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="p-4 rounded-xl text-center"
                        style={{ backgroundColor: s.color + "10" }}
                      >
                        <p
                          className="text-xl font-bold"
                          style={{ color: s.color }}
                        >
                          {typeof s.value === "number"
                            ? s.value.toLocaleString("en-IN")
                            : s.value}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">{s.label}</p>
                      </div>
                    ))}
                  </div>

                  {/* Specializations offered */}
                  {activeDoctors.length > 0 && (
                    <div>
                      <h3 className="font-bold text-slate-800 text-sm mb-3">
                        Specializations Available
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {[
                          ...new Set(
                            activeDoctors.flatMap(
                              (d) => d.specializations ?? []
                            )
                          ),
                        ].map((spec) => (
                          <span
                            key={spec}
                            className="text-xs font-semibold px-3 py-1.5 rounded-xl"
                            style={{
                              backgroundColor: "rgba(14,165,233,0.08)",
                              color: "#0369A1",
                              border: "1px solid rgba(14,165,233,0.2)",
                            }}
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}