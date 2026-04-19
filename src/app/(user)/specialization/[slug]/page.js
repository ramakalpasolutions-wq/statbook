/**
 * @fileoverview Specialization Page
 * Shows all hospitals with doctors matching the specialization.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter, useParams } from "next/navigation";
import {
  ChevronLeft, Stethoscope, MapPin, Clock,
  ArrowRight, Building2, Laptop, RefreshCw,
  AlertCircle, IndianRupee,
} from "lucide-react";
import { formatCurrency, deslugify } from "@/lib/utils";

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

function DoctorSpecCard({ doctor, hospital, index }) {
  const router = useRouter();

  const handleBook = (type) => {
    const query = new URLSearchParams({
      hospitalId: hospital.id,
      doctorId: doctor.id,
      type,
    }).toString();
    router.push(`/booking?${query}`);
  };

  return (
    <motion.div
      custom={index}
      variants={cardVariants}
      initial="initial"
      animate="animate"
      whileHover={{ y: -3, boxShadow: "0 16px 32px rgba(0,0,0,0.10)" }}
      className="bg-white rounded-2xl p-5 border border-slate-100"
      style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
    >
      {/* Doctor info */}
      <div className="flex items-start gap-4 mb-4">
        <div
          className="w-14 h-14 rounded-2xl flex-shrink-0 overflow-hidden flex items-center justify-center text-white font-bold text-lg"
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
          <h3 className="font-bold text-slate-800">Dr. {doctor.name}</h3>
          <p className="text-xs text-sky-600 font-semibold mt-0.5">
            {doctor.specializations?.join(", ")}
          </p>
          <div className="flex flex-wrap gap-2 mt-1.5">
            <span className="text-xs text-slate-500">
              {doctor.experience} yrs exp.
            </span>
            <span className="text-xs font-bold text-emerald-600">
              {formatCurrency(doctor.consultationFee)}
            </span>
          </div>
        </div>
      </div>

      {/* Hospital info */}
      <div
        className="p-3 rounded-xl mb-4"
        style={{ backgroundColor: "#F8FAFC" }}
      >
        <p className="text-xs font-bold text-slate-600 truncate">
          {hospital.name}
        </p>
        <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
          <MapPin size={10} />
          {hospital.city}, {hospital.state}
        </p>
        {hospital.timings && (
          <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
            <Clock size={10} />
            {hospital.timings.opening} – {hospital.timings.closing}
          </p>
        )}
      </div>

      {/* Booking buttons */}
      <div className="flex gap-2">
        {hospital.onlineConsult && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleBook("online")}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold border border-sky-200 text-sky-700 hover:bg-sky-50"
          >
            <Laptop size={12} />
            Online
          </motion.button>
        )}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleBook("offline")}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-white"
          style={{ background: "linear-gradient(135deg, #0EA5E9, #0284C7)" }}
        >
          <Building2 size={12} />
          Book Visit
        </motion.button>
      </div>
    </motion.div>
  );
}

export default function SpecializationPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.slug;

  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const specialization = deslugify(slug ?? "");

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      setError("");
      try {
        const res = await fetch(
          `/api/user/hospitals?specialization=${encodeURIComponent(specialization)}&status=active&limit=50`,
          { credentials: "include" }
        );
        const data = await res.json();
        if (!data.success) throw new Error(data.error);

        // Flatten hospitals → doctors matching this specialization
        const flat = [];
        (data.hospitals ?? []).forEach((hospital) => {
          (hospital.doctors ?? []).forEach((doctor) => {
            if (
              doctor.specializations?.some(
                (s) => s.toLowerCase() === specialization.toLowerCase()
              )
            ) {
              flat.push({ doctor, hospital });
            }
          });
        });

        setResults(flat);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    }
    if (specialization) fetchData();
  }, [specialization]);

  return (
    <motion.div
      className="max-w-6xl mx-auto px-4 md:px-6 py-8"
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      {/* Back */}
      <motion.button
        onClick={() => router.back()}
        whileHover={{ x: -3 }}
        className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-6 font-semibold"
      >
        <ChevronLeft size={17} />
        Back
      </motion.button>

      {/* Header */}
      <div className="mb-8">
        <motion.div
          className="flex items-center gap-3 mb-2"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: "rgba(14,165,233,0.1)" }}
          >
            <Stethoscope size={20} color="#0EA5E9" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
            {specialization}
          </h1>
        </motion.div>
        <motion.p
          className="text-slate-500 text-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          {isLoading
            ? "Finding specialists..."
            : `${results.length} specialist${results.length !== 1 ? "s" : ""} found across StatBook hospitals`}
        </motion.p>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-6 flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200">
          <AlertCircle size={16} color="#DC2626" />
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      )}

      {/* Results */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }, (_, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-5 animate-pulse"
              style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
            >
              <div className="flex gap-4 mb-4">
                <div className="w-14 h-14 rounded-2xl bg-slate-200 flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                  <div className="h-3 bg-slate-200 rounded w-1/3" />
                </div>
              </div>
              <div className="h-16 bg-slate-100 rounded-xl mb-4" />
              <div className="h-9 bg-slate-200 rounded-xl" />
            </div>
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-100">
          <Stethoscope size={48} className="opacity-20 mb-4" color="#94A3B8" />
          <p className="text-lg font-semibold text-slate-500">
            No {specialization} specialists found
          </p>
          <p className="text-sm text-slate-400 mt-1">
            Try browsing all hospitals or check back later
          </p>
          <button
            onClick={() => router.push("/hospitals")}
            className="mt-4 flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white"
            style={{ background: "linear-gradient(135deg, #0EA5E9, #0284C7)" }}
          >
            Browse All Hospitals
            <ArrowRight size={14} />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {results.map(({ doctor, hospital }, i) => (
            <DoctorSpecCard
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