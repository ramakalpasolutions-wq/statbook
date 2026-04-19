/**
 * @fileoverview User Online Consultation Page
 * Browse hospitals offering online video consultations.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Laptop, Search, Filter, RefreshCw, MapPin,
  Stethoscope, Star, Clock, ArrowRight, X,
  Video, Shield, Zap, CheckCircle2, AlertCircle,
  IndianRupee, ChevronRight,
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
    transition: { delay: i * 0.06, duration: 0.4 },
  }),
};

// ── Doctor Online Card ────────────────────────────────────────────────────────

function OnlineDoctorCard({ doctor, hospital, index }) {
  const router = useRouter();

  const handleBook = () => {
    const query = new URLSearchParams({
      hospitalId: hospital.id,
      doctorId: doctor.id,
      type: "online",
    }).toString();
    router.push(`/booking?${query}`);
  };

  return (
    <motion.div
      custom={index}
      variants={cardVariants}
      initial="initial"
      animate="animate"
      whileHover={{
        y: -4,
        boxShadow: "0 20px 40px rgba(0,0,0,0.12)",
        transition: { duration: 0.2 },
      }}
      className="bg-white rounded-2xl p-5 border border-slate-100"
      style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
    >
      {/* Header */}
      <div className="flex items-start gap-4 mb-4">
        {/* Doctor photo */}
        <div
          className="w-16 h-16 rounded-2xl flex-shrink-0 overflow-hidden flex items-center justify-center text-white text-lg font-bold"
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

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-800">
                Dr. {doctor.name}
              </h3>
              <p className="text-xs text-sky-600 font-semibold mt-0.5 line-clamp-1">
                {doctor.specializations?.join(", ")}
              </p>
            </div>
            {/* Online badge */}
            <span
              className="flex-shrink-0 flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full"
              style={{
                backgroundColor: "rgba(16,185,129,0.12)",
                color: "#059669",
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full animate-pulse"
                style={{ backgroundColor: "#10B981" }}
              />
              Online
            </span>
          </div>

          <div className="flex flex-wrap gap-2 mt-2">
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <Stethoscope size={11} color="#94A3B8" />
              {doctor.experience} yrs
            </div>
            <div className="flex items-center gap-1 text-xs font-bold text-emerald-600">
              <IndianRupee size={11} />
              {formatCurrency(doctor.consultationFee)}
            </div>
          </div>
        </div>
      </div>

      {/* Hospital info */}
      <div
        className="flex items-center gap-2 p-3 rounded-xl mb-4"
        style={{ backgroundColor: "#F8FAFC" }}
      >
        <MapPin size={13} color="#94A3B8" />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-700 truncate">
            {hospital.name}
          </p>
          <p className="text-[10px] text-slate-400">
            {hospital.city}, {hospital.state}
          </p>
        </div>
      </div>

      {/* Features */}
      <div className="flex flex-wrap gap-2 mb-4">
        {[
          { icon: Video, text: "Video Call" },
          { icon: Shield, text: "Secure" },
          { icon: Zap, text: "Instant" },
        ].map((f) => (
          <span
            key={f.text}
            className="flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-lg"
            style={{
              backgroundColor: "rgba(14,165,233,0.06)",
              color: "#0369A1",
            }}
          >
            <f.icon size={10} />
            {f.text}
          </span>
        ))}
      </div>

      {/* Book button */}
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={handleBook}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white"
        style={{
          background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
          boxShadow: "0 4px 12px rgba(14,165,233,0.3)",
        }}
      >
        <Laptop size={15} />
        Book Video Consultation
        <ArrowRight size={14} />
      </motion.button>
    </motion.div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function OnlineConsultationPage() {
  const [doctors, setDoctors] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [specializationFilter, setSpecializationFilter] = useState("");
  const [allSpecializations, setAllSpecializations] = useState([]);

  const fetchDoctors = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await fetch(
        "/api/user/hospitals?onlineOnly=true&status=active&limit=50",
        { credentials: "include", cache: "no-store" }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      // Flatten hospitals → doctors
      const flat = [];
      const specs = new Set();

      (data.hospitals ?? []).forEach((hospital) => {
        (hospital.doctors ?? []).forEach((doctor) => {
          flat.push({ doctor, hospital });
          doctor.specializations?.forEach((s) => specs.add(s));
        });
      });

      setDoctors(flat);
      setAllSpecializations([...specs].sort());
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const filtered = doctors.filter(({ doctor, hospital }) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !searchQuery ||
      doctor.name?.toLowerCase().includes(q) ||
      hospital.name?.toLowerCase().includes(q) ||
      hospital.city?.toLowerCase().includes(q) ||
      doctor.specializations?.some((s) => s.toLowerCase().includes(q));

    const matchesSpec =
      !specializationFilter ||
      doctor.specializations?.includes(specializationFilter);

    return matchesSearch && matchesSpec;
  });

  return (
    <motion.div
      className="max-w-7xl mx-auto px-4 md:px-6 py-8"
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      {/* Hero */}
      <div
        className="rounded-3xl p-6 md:p-10 mb-8 relative overflow-hidden"
        style={{
          background: "linear-gradient(135deg, #0F172A, #1E3A5F)",
        }}
      >
        <div
          className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-10 blur-3xl pointer-events-none"
          style={{ backgroundColor: "#0EA5E9" }}
        />
        <div className="relative z-10">
          <motion.div
            className="flex items-center gap-3 mb-3"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{ backgroundColor: "rgba(14,165,233,0.2)" }}
            >
              <Laptop size={24} color="#0EA5E9" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-white">
                Online Consultation
              </h1>
              <p className="text-slate-400 text-sm">
                Consult top doctors from the comfort of your home
              </p>
            </div>
          </motion.div>

          {/* Feature pills */}
          <div className="flex flex-wrap gap-2 mt-4">
            {[
              { icon: Video, text: "HD Video Call" },
              { icon: Shield, text: "Secure & Private" },
              { icon: Zap, text: "Instant Booking" },
              { icon: CheckCircle2, text: "Verified Doctors" },
            ].map((f) => (
              <span
                key={f.text}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full"
                style={{
                  backgroundColor: "rgba(14,165,233,0.15)",
                  color: "#7DD3FC",
                }}
              >
                <f.icon size={12} />
                {f.text}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div
        className="bg-white rounded-2xl p-4 mb-6 flex flex-wrap items-center gap-3"
        style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
      >
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search doctor, hospital, specialization..."
            className="w-full pl-9 pr-9 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-300 focus:bg-white"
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

        {/* Specialization filter */}
        <select
          value={specializationFilter}
          onChange={(e) => setSpecializationFilter(e.target.value)}
          className="px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-300"
        >
          <option value="">All Specializations</option>
          {allSpecializations.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <button
          onClick={fetchDoctors}
          className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:border-sky-300"
        >
          <RefreshCw size={15} className={isLoading ? "animate-spin" : ""} />
        </button>

        {/* Results count */}
        <p className="text-xs text-slate-500 font-medium ml-auto">
          {isLoading ? "Loading..." : `${filtered.length} doctors available`}
        </p>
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

      {/* Doctor cards grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }, (_, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-5 animate-pulse"
              style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
            >
              <div className="flex gap-4 mb-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-200 flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                  <div className="h-3 bg-slate-200 rounded w-1/3" />
                </div>
              </div>
              <div className="h-12 bg-slate-100 rounded-xl mb-4" />
              <div className="h-10 bg-slate-200 rounded-xl" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-100">
          <Laptop size={48} className="opacity-20 mb-4" color="#94A3B8" />
          <p className="text-lg font-semibold text-slate-500">
            No online doctors found
          </p>
          <p className="text-sm text-slate-400 mt-1 text-center max-w-xs">
            {searchQuery || specializationFilter
              ? "Try adjusting your search or filters"
              : "No hospitals offer online consultations yet"}
          </p>
          {(searchQuery || specializationFilter) && (
            <button
              onClick={() => {
                setSearchQuery("");
                setSpecializationFilter("");
              }}
              className="mt-4 px-4 py-2 rounded-xl text-sm font-semibold text-sky-600 border border-sky-200"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(({ doctor, hospital }, i) => (
            <OnlineDoctorCard
              key={`${doctor.id}-${hospital.id}`}
              doctor={doctor}
              hospital={hospital}
              index={i}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
}