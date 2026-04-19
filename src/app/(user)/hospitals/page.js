/**
 * @fileoverview User Hospitals Listing Page
 * Browse, search, and filter all hospitals on StatBook.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search, Filter, X, MapPin, Stethoscope,
  RefreshCw, ChevronLeft, ChevronRight,
  Laptop, Building2, Star, Clock, ArrowRight,
  SlidersHorizontal, CheckCircle2,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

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

// ── Constants ─────────────────────────────────────────────────────────────────

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar",
  "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh",
  "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra",
  "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi",
  "Jammu & Kashmir", "Ladakh", "Puducherry", "Chandigarh",
];

const HOSPITAL_TYPES = [
  "Government", "Private", "Trust", "Clinic", "Multispecialty",
  "Super Specialty", "Nursing Home", "Diagnostic Center",
];

// ── Hospital Card ─────────────────────────────────────────────────────────────

function HospitalCard({ hospital, index }) {
  const router = useRouter();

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
      onClick={() => router.push(`/hospitals/${hospital.id}`)}
      className="bg-white rounded-2xl overflow-hidden cursor-pointer border border-slate-100"
      style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
    >
      {/* Image / Logo area */}
      <div
        className="h-40 flex items-center justify-center relative overflow-hidden"
        style={{
          background: "linear-gradient(135deg, #0F172A, #1E293B)",
        }}
      >
        {hospital.logo ? (
          <img
            src={hospital.logo}
            alt={hospital.name}
            className="w-full h-full object-cover opacity-60"
          />
        ) : (
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl font-bold"
            style={{
              background: "linear-gradient(135deg, #0EA5E9, #10B981)",
            }}
          >
            {hospital.name?.slice(0, 2).toUpperCase()}
          </div>
        )}

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span
            className="text-xs font-bold px-2.5 py-1 rounded-full text-white"
            style={{ backgroundColor: "rgba(14,165,233,0.85)" }}
          >
            {hospital.type}
          </span>
        </div>

        {hospital.onlineConsult && (
          <div
            className="absolute top-3 right-3 flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full"
            style={{ backgroundColor: "rgba(16,185,129,0.9)", color: "white" }}
          >
            <Laptop size={10} />
            Online
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="font-bold text-slate-800 text-sm line-clamp-1 mb-1">
          {hospital.name}
        </h3>

        <div className="flex items-center gap-1.5 text-slate-500 text-xs mb-1">
          <MapPin size={11} />
          <span className="truncate">
            {hospital.city}, {hospital.state}
          </span>
        </div>

        {hospital.timings && (
          <div className="flex items-center gap-1.5 text-slate-400 text-xs mb-3">
            <Clock size={11} />
            <span>
              {hospital.timings.opening} – {hospital.timings.closing}
            </span>
          </div>
        )}

        {/* Specializations preview */}
        {hospital.doctors && hospital.doctors.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {[
              ...new Set(
                hospital.doctors.flatMap((d) => d.specializations ?? [])
              ),
            ]
              .slice(0, 3)
              .map((spec) => (
                <span
                  key={spec}
                  className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                  style={{
                    backgroundColor: "rgba(14,165,233,0.08)",
                    color: "#0369A1",
                  }}
                >
                  {spec}
                </span>
              ))}
          </div>
        )}

        {/* Bottom row */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <div className="flex items-center gap-1.5">
            <div
              className="w-6 h-6 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: "rgba(14,165,233,0.1)" }}
            >
              <Stethoscope size={12} color="#0EA5E9" />
            </div>
            <span className="text-xs text-slate-600 font-medium">
              {hospital._count?.doctors ?? 0} Doctors
            </span>
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/hospitals/${hospital.id}`);
            }}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-white"
            style={{
              background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
            }}
          >
            View & Book
            <ArrowRight size={11} />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}

// ── Filter Sidebar ────────────────────────────────────────────────────────────

function FilterPanel({ filters, onFilterChange, onReset, isOpen, onClose }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Mobile backdrop */}
          <motion.div
            className="fixed inset-0 z-40 bg-black/30 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            className="fixed left-0 top-0 h-full w-72 bg-white z-50 lg:relative lg:z-auto lg:h-auto shadow-xl lg:shadow-none flex flex-col"
            initial={{ x: -288 }}
            animate={{ x: 0 }}
            exit={{ x: -288 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            {/* Panel header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 flex-shrink-0 lg:px-0 lg:pb-4">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <SlidersHorizontal size={16} color="#0EA5E9" />
                Filters
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={onReset}
                  className="text-xs text-sky-600 font-semibold hover:underline"
                >
                  Reset All
                </button>
                <button
                  onClick={onClose}
                  className="lg:hidden p-1 text-slate-400 hover:text-slate-700"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 lg:p-0 lg:pt-4 space-y-5">
              {/* State */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  State
                </label>
                <select
                  value={filters.state}
                  onChange={(e) => onFilterChange("state", e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-300"
                >
                  <option value="">All States</option>
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* City */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  City
                </label>
                <input
                  type="text"
                  value={filters.city}
                  onChange={(e) => onFilterChange("city", e.target.value)}
                  placeholder="Enter city..."
                  className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-300"
                />
              </div>

              {/* Hospital Type */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Hospital Type
                </label>
                <div className="space-y-2">
                  {HOSPITAL_TYPES.map((type) => (
                    <button
                      key={type}
                      onClick={() =>
                        onFilterChange(
                          "type",
                          filters.type === type ? "" : type
                        )
                      }
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-all ${
                        filters.type === type
                          ? "bg-sky-50 text-sky-700 border border-sky-200 font-semibold"
                          : "text-slate-600 border border-slate-200 hover:border-sky-200"
                      }`}
                    >
                      {type}
                      {filters.type === type && (
                        <CheckCircle2 size={14} color="#0EA5E9" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Online Consult toggle */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Services
                </label>
                <button
                  onClick={() =>
                    onFilterChange("onlineOnly", !filters.onlineOnly)
                  }
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm border transition-all ${
                    filters.onlineOnly
                      ? "bg-sky-50 text-sky-700 border-sky-200 font-semibold"
                      : "text-slate-600 border-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Laptop size={14} />
                    Online Consultation
                  </div>
                  {filters.onlineOnly && (
                    <CheckCircle2 size={14} color="#0EA5E9" />
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ── Main Page with Suspense wrapper ──────────────────────────────────────────

function HospitalsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [hospitals, setHospitals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState(
    searchParams.get("search") ?? ""
  );
  const [filters, setFilters] = useState({
    state: "",
    city: "",
    type: "",
    onlineOnly: false,
  });
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const LIMIT = 12;

  const fetchHospitals = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      params.set("status", "active");
      params.set("limit", String(LIMIT));
      params.set("page", String(page));
      if (searchQuery) params.set("search", searchQuery);
      if (filters.state) params.set("state", filters.state);
      if (filters.city) params.set("city", filters.city);
      if (filters.type) params.set("type", filters.type);
      if (filters.onlineOnly) params.set("onlineOnly", "true");

      const res = await fetch(`/api/user/hospitals?${params}`, {
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setHospitals(data.hospitals ?? []);
      setTotalPages(data.totalPages ?? 1);
      setTotal(data.total ?? 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, filters, page]);

  useEffect(() => {
    fetchHospitals();
  }, [fetchHospitals]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleResetFilters = () => {
    setFilters({ state: "", city: "", type: "", onlineOnly: false });
    setSearchQuery("");
    setPage(1);
  };

  const activeFilterCount = [
    filters.state,
    filters.city,
    filters.type,
    filters.onlineOnly,
  ].filter(Boolean).length;

  return (
    <motion.div
      className="max-w-7xl mx-auto px-4 md:px-6 py-8"
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      {/* Header */}
      <div className="mb-6">
        <motion.h1
          className="text-2xl md:text-3xl font-bold text-slate-900"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          Find Hospitals
        </motion.h1>
        <motion.p
          className="text-slate-500 text-sm mt-1"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          {total > 0
            ? `${total.toLocaleString("en-IN")} hospitals found on StatBook`
            : "Search and filter hospitals across India"}
        </motion.p>
      </div>

      {/* Search + filter bar */}
      <div
        className="bg-white rounded-2xl p-4 mb-6 flex flex-wrap items-center gap-3"
        style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
      >
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search hospitals, cities, specializations..."
            className="w-full pl-9 pr-9 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-300 focus:bg-white"
          />
          {searchQuery && (
            <button
              onClick={() => { setSearchQuery(""); setPage(1); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filter button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowFilters((p) => !p)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all relative ${
            activeFilterCount > 0
              ? "border-sky-400 bg-sky-50 text-sky-700"
              : "border-slate-200 text-slate-600 hover:border-sky-300"
          }`}
        >
          <Filter size={15} />
          Filters
          {activeFilterCount > 0 && (
            <span
              className="w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center text-white"
              style={{ backgroundColor: "#0EA5E9" }}
            >
              {activeFilterCount}
            </span>
          )}
        </motion.button>

        {/* Refresh */}
        <button
          onClick={fetchHospitals}
          className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:border-sky-300 hover:text-sky-600 transition-all"
        >
          <RefreshCw size={15} className={isLoading ? "animate-spin" : ""} />
        </button>
      </div>

      {/* Main content: filters + grid */}
      <div className="flex gap-6">
        {/* Desktop Filter Panel */}
        <div className="hidden lg:block w-64 flex-shrink-0">
          <div
            className="bg-white rounded-2xl p-5 sticky top-24"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <SlidersHorizontal size={16} color="#0EA5E9" />
                Filters
              </h3>
              {activeFilterCount > 0 && (
                <button
                  onClick={handleResetFilters}
                  className="text-xs text-sky-600 font-semibold hover:underline"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="space-y-5">
              {/* State */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  State
                </label>
                <select
                  value={filters.state}
                  onChange={(e) => handleFilterChange("state", e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-300"
                >
                  <option value="">All States</option>
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* City */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  City
                </label>
                <input
                  type="text"
                  value={filters.city}
                  onChange={(e) => handleFilterChange("city", e.target.value)}
                  placeholder="Enter city..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-300"
                />
              </div>

              {/* Type */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Hospital Type
                </label>
                <div className="space-y-1.5">
                  {HOSPITAL_TYPES.map((type) => (
                    <button
                      key={type}
                      onClick={() =>
                        handleFilterChange(
                          "type",
                          filters.type === type ? "" : type
                        )
                      }
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-all ${
                        filters.type === type
                          ? "bg-sky-50 text-sky-700 border border-sky-200 font-bold"
                          : "text-slate-600 border border-slate-100 hover:border-sky-200"
                      }`}
                    >
                      {type}
                      {filters.type === type && (
                        <CheckCircle2 size={12} color="#0EA5E9" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Online toggle */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Services
                </label>
                <button
                  onClick={() =>
                    handleFilterChange("onlineOnly", !filters.onlineOnly)
                  }
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm border transition-all ${
                    filters.onlineOnly
                      ? "bg-sky-50 text-sky-700 border-sky-200 font-semibold"
                      : "text-slate-600 border-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Laptop size={13} />
                    Online Consult Only
                  </div>
                  {filters.onlineOnly && (
                    <CheckCircle2 size={13} color="#0EA5E9" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Hospital Grid */}
        <div className="flex-1 min-w-0">
          {/* Error */}
          {error && (
            <motion.div
              className="mb-4 flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <RefreshCw size={16} color="#DC2626" />
              <p className="text-red-700 text-sm">{error}</p>
              <button
                onClick={fetchHospitals}
                className="ml-auto text-red-600 text-sm font-semibold"
              >
                Retry
              </button>
            </motion.div>
          )}

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }, (_, i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl overflow-hidden animate-pulse"
                  style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
                >
                  <div className="h-40 bg-slate-200" />
                  <div className="p-4 space-y-2">
                    <div className="h-4 bg-slate-100 rounded w-3/4" />
                    <div className="h-3 bg-slate-100 rounded w-1/2" />
                    <div className="h-8 bg-slate-100 rounded mt-3" />
                  </div>
                </div>
              ))}
            </div>
          ) : hospitals.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-slate-100">
              <Building2 size={48} className="opacity-20 mb-4" color="#94A3B8" />
              <p className="text-lg font-semibold text-slate-500">
                No hospitals found
              </p>
              <p className="text-sm text-slate-400 mt-1 text-center max-w-xs">
                {searchQuery || activeFilterCount > 0
                  ? "Try adjusting your search or filters"
                  : "No hospitals registered yet on StatBook"}
              </p>
              {(searchQuery || activeFilterCount > 0) && (
                <button
                  onClick={handleResetFilters}
                  className="mt-4 px-4 py-2 rounded-xl text-sm font-semibold text-sky-600 border border-sky-200 hover:bg-sky-50"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {hospitals.map((hospital, i) => (
                  <HospitalCard
                    key={hospital.id}
                    hospital={hospital}
                    index={i}
                  />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <motion.div
                  className="flex items-center justify-center gap-3 mt-8"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                >
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border border-slate-200 text-slate-600 hover:border-sky-300 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={15} />
                    Previous
                  </button>

                  <div className="flex items-center gap-2">
                    {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                      const pageNum =
                        totalPages <= 5
                          ? i + 1
                          : page <= 3
                          ? i + 1
                          : page >= totalPages - 2
                          ? totalPages - 4 + i
                          : page - 2 + i;

                      return (
                        <button
                          key={pageNum}
                          onClick={() => setPage(pageNum)}
                          className={`w-9 h-9 rounded-xl text-sm font-bold transition-all ${
                            page === pageNum
                              ? "text-white shadow-md"
                              : "border border-slate-200 text-slate-600 hover:border-sky-300"
                          }`}
                          style={
                            page === pageNum
                              ? {
                                  background:
                                    "linear-gradient(135deg, #0EA5E9, #0284C7)",
                                }
                              : {}
                          }
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border border-slate-200 text-slate-600 hover:border-sky-300 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Next
                    <ChevronRight size={15} />
                  </button>
                </motion.div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Panel */}
      <FilterPanel
        filters={filters}
        onFilterChange={handleFilterChange}
        onReset={handleResetFilters}
        isOpen={showFilters}
        onClose={() => setShowFilters(false)}
      />
    </motion.div>
  );
}

export default function HospitalsPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-64">
        <RefreshCw size={24} color="#0EA5E9" className="animate-spin" />
      </div>
    }>
      <HospitalsPageContent />
    </Suspense>
  );
}