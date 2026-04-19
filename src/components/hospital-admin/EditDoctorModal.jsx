/**
 * @fileoverview Edit Doctor Modal
 * All fields editable EXCEPT name (read-only per spec).
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { X, Pencil, AlertCircle, Loader2, Lock } from "lucide-react";

const editDoctorSchema = z.object({
  specializations: z.array(z.string()).min(1, "Select at least one"),
  experience: z.number().min(0).max(60),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter valid 10-digit number"),
  email: z.string().email("Enter valid email"),
  address: z.string().min(5),
  qualification: z.string().min(2),
  dutyType: z.enum(["full_day", "interval"]),
  dutyStart: z.string().optional(),
  dutyEnd: z.string().optional(),
  consultationFee: z.number().min(1),
  bloodGroup: z.string().min(1),
});

const SPECIALIZATIONS = [
  "General Medicine", "Cardiology", "Neurology", "Orthopedics",
  "Pediatrics", "Gynecology", "Dermatology", "Ophthalmology",
  "ENT", "Psychiatry", "Oncology", "Urology", "Nephrology",
  "Gastroenterology", "Pulmonology", "Endocrinology",
  "Rheumatology", "Dentistry", "Radiology", "Anesthesiology",
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const inputClass = (hasError) =>
  `w-full px-3.5 py-2.5 text-sm border rounded-xl bg-white transition-all outline-none placeholder:text-slate-400
  ${hasError
    ? "border-red-300 focus:ring-2 focus:ring-red-100"
    : "border-slate-200 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
  }`;

export default function EditDoctorModal({ isOpen, doctor, onClose, onSuccess }) {
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(editDoctorSchema) });

  const dutyType = watch("dutyType");
  const selectedSpecs = watch("specializations") ?? [];

  useEffect(() => {
    if (doctor && isOpen) {
      reset({
        specializations: doctor.specializations ?? [],
        experience: doctor.experience ?? 0,
        phone: doctor.phone ?? "",
        email: doctor.email ?? "",
        address: doctor.address ?? "",
        qualification: doctor.qualification ?? "",
        dutyType: doctor.dutyType ?? "full_day",
        dutyStart: doctor.dutyStart ?? "",
        dutyEnd: doctor.dutyEnd ?? "",
        consultationFee: doctor.consultationFee ?? 0,
        bloodGroup: doctor.bloodGroup ?? "",
      });
    }
  }, [doctor, isOpen, reset]);

  const toggleSpec = (spec) => {
    const current = selectedSpecs ?? [];
    if (current.includes(spec)) {
      setValue("specializations", current.filter((s) => s !== spec));
    } else {
      setValue("specializations", [...current, spec]);
    }
  };

  const onSubmit = async (data) => {
    setServerError("");
    try {
      const res = await fetch(`/api/hospital-admin/doctors/${doctor.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...data,
          consultationFee: Number(data.consultationFee),
          experience: Number(data.experience),
        }),
      });
      const result = await res.json();
      if (!result.success) {
        setServerError(result.error ?? "Update failed");
        return;
      }
      onSuccess?.();
      onClose();
    } catch {
      setServerError("Network error. Please try again.");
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
              className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col"
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div
                className="flex items-center justify-between px-6 py-4 border-b border-slate-100 flex-shrink-0"
                style={{ background: "linear-gradient(135deg, #0F172A, #1E293B)" }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: "rgba(245,158,11,0.2)" }}
                  >
                    <Pencil size={18} color="#F59E0B" />
                  </div>
                  <div>
                    <h2 className="text-white font-bold">Edit Doctor</h2>
                    <p className="text-slate-400 text-xs font-mono">
                      {doctor?.doctorId}
                    </p>
                  </div>
                </div>
                <button onClick={onClose} className="text-slate-400 hover:text-white">
                  <X size={20} />
                </button>
              </div>

              {/* Form */}
              <div className="flex-1 overflow-y-auto p-6">
                {serverError && (
                  <div className="mb-4 flex items-start gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200">
                    <AlertCircle size={15} color="#DC2626" />
                    <p className="text-red-700 text-sm">{serverError}</p>
                  </div>
                )}

                {/* Doctor name — READ-ONLY */}
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Doctor Name
                    <span
                      className="ml-2 text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor: "rgba(245,158,11,0.15)",
                        color: "#D97706",
                      }}
                    >
                      READ ONLY
                    </span>
                  </label>
                  <div className="flex items-center gap-2 px-3.5 py-2.5 text-sm border border-slate-100 rounded-xl bg-slate-50 text-slate-500">
                    <Lock size={13} color="#94A3B8" />
                    Dr. {doctor?.name}
                  </div>
                </div>

                <form id="edit-doctor-form" onSubmit={handleSubmit(onSubmit)} noValidate>
                  <div className="space-y-4">
                    {/* Specializations */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Specializations <span className="text-red-500">*</span>
                      </label>
                      <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2 border border-slate-200 rounded-xl">
                        {SPECIALIZATIONS.map((spec) => (
                          <button
                            key={spec}
                            type="button"
                            onClick={() => toggleSpec(spec)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                              selectedSpecs.includes(spec)
                                ? "border-sky-400 bg-sky-50 text-sky-700"
                                : "border-slate-200 text-slate-600 hover:border-sky-300"
                            }`}
                          >
                            {spec}
                          </button>
                        ))}
                      </div>
                      {errors.specializations && (
                        <p className="mt-1 text-xs text-red-600">
                          {errors.specializations.message}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Experience (years) <span className="text-red-500">*</span>
                        </label>
                        <input
                          {...register("experience", { valueAsNumber: true })}
                          type="number"
                          min={0}
                          className={inputClass(!!errors.experience)}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Blood Group <span className="text-red-500">*</span>
                        </label>
                        <select
                          {...register("bloodGroup")}
                          className={inputClass(!!errors.bloodGroup)}
                        >
                          <option value="">Select...</option>
                          {BLOOD_GROUPS.map((b) => (
                            <option key={b} value={b}>{b}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Phone <span className="text-red-500">*</span>
                        </label>
                        <input
                          {...register("phone")}
                          className={inputClass(!!errors.phone)}
                        />
                        {errors.phone && (
                          <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Consultation Fee (₹) <span className="text-red-500">*</span>
                        </label>
                        <input
                          {...register("consultationFee", { valueAsNumber: true })}
                          type="number"
                          className={inputClass(!!errors.consultationFee)}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Email <span className="text-red-500">*</span>
                      </label>
                      <input
                        {...register("email")}
                        type="email"
                        className={inputClass(!!errors.email)}
                      />
                      {errors.email && (
                        <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Qualification <span className="text-red-500">*</span>
                      </label>
                      <input
                        {...register("qualification")}
                        className={inputClass(!!errors.qualification)}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Address <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        {...register("address")}
                        rows={2}
                        className={inputClass(!!errors.address) + " resize-none"}
                      />
                    </div>

                    {/* Duty type */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Duty Type
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { value: "full_day", label: "Full Day" },
                          { value: "interval", label: "Custom Hours" },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setValue("dutyType", opt.value)}
                            className={`p-3 rounded-xl border text-sm font-semibold transition-all ${
                              dutyType === opt.value
                                ? "border-sky-400 bg-sky-50 text-sky-700"
                                : "border-slate-200 text-slate-600"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {dutyType === "interval" && (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                            Start Time
                          </label>
                          <input
                            {...register("dutyStart")}
                            type="time"
                            className={inputClass(false)}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                            End Time
                          </label>
                          <input
                            {...register("dutyEnd")}
                            type="time"
                            className={inputClass(false)}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </form>
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50 flex-shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <motion.button
                  type="submit"
                  form="edit-doctor-form"
                  disabled={isSubmitting}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-70"
                  style={{
                    background: "linear-gradient(135deg, #F59E0B, #D97706)",
                    boxShadow: "0 4px 12px rgba(245,158,11,0.3)",
                  }}
                >
                  {isSubmitting && <Loader2 size={15} className="animate-spin" />}
                  {isSubmitting ? "Saving..." : "Save Changes"}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}