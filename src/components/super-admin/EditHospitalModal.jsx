/**
 * @fileoverview Edit Hospital Modal
 * All fields editable. Pre-filled from selected hospital data.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { X, Pencil, AlertCircle, Loader2 } from "lucide-react";

const editHospitalSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  locationLink: z.string().url("Enter a valid Google Maps URL"),
  address: z.string().min(5, "Address is required"),
  city: z.string().min(2, "City is required"),
  district: z.string().min(2, "District is required"),
  state: z.string().min(2, "State is required"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit number"),
  openingTime: z.string().min(1, "Opening time required"),
  closingTime: z.string().min(1, "Closing time required"),
  type: z.string().min(1, "Type is required"),
  website: z.string().url("Enter a valid URL").optional().or(z.literal("")),
  onlineConsult: z.boolean().default(false),
  description: z.string().optional(),
});

const INDIAN_STATES = [
  "Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh",
  "Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka",
  "Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram",
  "Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu",
  "Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal",
  "Delhi","Jammu & Kashmir","Ladakh","Puducherry","Chandigarh",
];

const HOSPITAL_TYPES = [
  "Government","Private","Trust","Clinic","Multispecialty",
  "Super Specialty","Nursing Home","Diagnostic Center",
];

const inputClass = (hasError) =>
  `w-full px-3.5 py-2.5 text-sm border rounded-xl bg-white transition-all outline-none placeholder:text-slate-400
  ${hasError ? "border-red-300 focus:ring-2 focus:ring-red-100" : "border-slate-200 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"}`;

export default function EditHospitalModal({ isOpen, hospital, onClose, onSuccess }) {
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(editHospitalSchema) });

  const onlineConsult = watch("onlineConsult");

  useEffect(() => {
    if (hospital && isOpen) {
      reset({
        name: hospital.name ?? "",
        locationLink: hospital.locationLink ?? "",
        address: hospital.address ?? "",
        city: hospital.city ?? "",
        district: hospital.district ?? "",
        state: hospital.state ?? "",
        email: hospital.email ?? "",
        phone: hospital.phone ?? "",
        openingTime: hospital.timings?.opening ?? "",
        closingTime: hospital.timings?.closing ?? "",
        type: hospital.type ?? "",
        website: hospital.website ?? "",
        onlineConsult: hospital.onlineConsult ?? false,
        description: hospital.description ?? "",
      });
    }
  }, [hospital, isOpen, reset]);

  const onSubmit = async (data) => {
    setServerError("");
    try {
      const res = await fetch(`/api/super-admin/hospitals/${hospital.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...data,
          timings: { opening: data.openingTime, closing: data.closingTime },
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
              className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col"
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
                    <h2 className="text-white font-bold text-base">Edit Hospital</h2>
                    <p className="text-slate-400 text-xs font-mono">
                      {hospital?.hospitalId}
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
                <form
                  id="edit-hospital-form"
                  onSubmit={handleSubmit(onSubmit)}
                  noValidate
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Hospital Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        {...register("name")}
                        className={inputClass(!!errors.name)}
                      />
                      {errors.name && (
                        <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>
                      )}
                    </div>

                    {[
                      { name: "email", label: "Email", type: "email", col: 1 },
                      { name: "phone", label: "Phone", type: "text", col: 1 },
                      { name: "city", label: "City", type: "text", col: 1 },
                      { name: "district", label: "District", type: "text", col: 1 },
                      { name: "openingTime", label: "Opening Time", type: "time", col: 1 },
                      { name: "closingTime", label: "Closing Time", type: "time", col: 1 },
                      { name: "website", label: "Website", type: "url", col: 2 },
                    ].map((f) => (
                      <div key={f.name} className={f.col === 2 ? "md:col-span-2" : ""}>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          {f.label}
                        </label>
                        <input
                          {...register(f.name)}
                          type={f.type}
                          className={inputClass(!!errors[f.name])}
                        />
                        {errors[f.name] && (
                          <p className="mt-1 text-xs text-red-600">
                            {errors[f.name].message}
                          </p>
                        )}
                      </div>
                    ))}

                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Address <span className="text-red-500">*</span>
                      </label>
                      <input
                        {...register("address")}
                        className={inputClass(!!errors.address)}
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Google Maps Link <span className="text-red-500">*</span>
                      </label>
                      <input
                        {...register("locationLink")}
                        className={inputClass(!!errors.locationLink)}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">State</label>
                      <select {...register("state")} className={inputClass(!!errors.state)}>
                        <option value="">Select state...</option>
                        {INDIAN_STATES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">Type</label>
                      <select {...register("type")} className={inputClass(!!errors.type)}>
                        <option value="">Select type...</option>
                        {HOSPITAL_TYPES.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>

                    {/* Online consult toggle */}
                    <div className="md:col-span-2 flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
                      <div>
                        <p className="text-sm font-semibold text-slate-700">Online Consultation</p>
                        <p className="text-xs text-slate-400">Enable online video consultations</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setValue("onlineConsult", !onlineConsult)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          onlineConsult ? "bg-emerald-500" : "bg-slate-300"
                        }`}
                      >
                        <motion.span
                          className="inline-block h-4 w-4 rounded-full bg-white shadow"
                          animate={{ x: onlineConsult ? 22 : 4 }}
                          transition={{ type: "spring", stiffness: 500, damping: 30 }}
                        />
                      </button>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">Description</label>
                      <textarea
                        {...register("description")}
                        rows={3}
                        className={inputClass(false) + " resize-none"}
                        placeholder="About the hospital..."
                      />
                    </div>
                  </div>
                </form>
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50 flex-shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 border border-slate-200 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <motion.button
                  type="submit"
                  form="edit-hospital-form"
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