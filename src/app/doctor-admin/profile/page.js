/**
 * @fileoverview Doctor Admin Profile Page
 * Edit all fields except name (read-only). Photo upload.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Lock, Save, AlertCircle, CheckCircle2,
  Loader2, Eye, EyeOff, Upload, RefreshCw,
} from "lucide-react";

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const profileSchema = z.object({
  specializations: z.array(z.string()).min(1, "Select at least one"),
  experience: z.number().min(0),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter valid 10-digit number"),
  address: z.string().min(5),
  qualification: z.string().min(2),
  dutyType: z.enum(["full_day", "interval"]),
  dutyStart: z.string().optional(),
  dutyEnd: z.string().optional(),
  consultationFee: z.number().min(1),
  bloodGroup: z.string().min(1),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Required"),
  newPassword: z.string().min(8, "Min 8 characters"),
  confirmPassword: z.string().min(1, "Required"),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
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
  `w-full px-3.5 py-2.5 text-sm border rounded-xl bg-white outline-none transition-all placeholder:text-slate-400
  ${hasError
    ? "border-red-300 focus:ring-2 focus:ring-red-100"
    : "border-slate-200 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
  }`;

function SectionCard({ title, icon: Icon, color, children }) {
  return (
    <motion.div
      className="bg-white rounded-2xl overflow-hidden"
      style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div
        className="flex items-center gap-3 px-5 py-4 border-b border-slate-100"
        style={{ backgroundColor: color + "08" }}
      >
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: color + "15" }}
        >
          <Icon size={16} color={color} />
        </div>
        <h2 className="text-sm font-bold text-slate-800">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </motion.div>
  );
}

export default function DoctorProfilePage() {
  const [doctor, setDoctor] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [toast, setToast] = useState(null);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const {
    register: regProfile,
    handleSubmit: handleProfile,
    reset: resetProfile,
    watch: watchProfile,
    setValue: setProfileValue,
    formState: { errors: profileErrors, isSubmitting: profileSubmitting },
  } = useForm({ resolver: zodResolver(profileSchema) });

  const {
    register: regPassword,
    handleSubmit: handlePassword,
    reset: resetPassword,
    formState: { errors: passwordErrors, isSubmitting: passwordSubmitting },
  } = useForm({ resolver: zodResolver(passwordSchema) });

  const dutyType = watchProfile("dutyType");
  const selectedSpecs = watchProfile("specializations") ?? [];

  const fetchProfile = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/doctor-admin/profile", { credentials: "include" });
      const data = await res.json();
      if (data.success) {
        setDoctor(data.doctor);
        setPhotoPreview(data.doctor.photo ?? null);
        resetProfile({
          specializations: data.doctor.specializations ?? [],
          experience: data.doctor.experience ?? 0,
          phone: data.doctor.phone ?? "",
          address: data.doctor.address ?? "",
          qualification: data.doctor.qualification ?? "",
          dutyType: data.doctor.dutyType ?? "full_day",
          dutyStart: data.doctor.dutyStart ?? "",
          dutyEnd: data.doctor.dutyEnd ?? "",
          consultationFee: data.doctor.consultationFee ?? 0,
          bloodGroup: data.doctor.bloodGroup ?? "",
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [resetProfile]);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  const toggleSpec = (spec) => {
    const current = selectedSpecs ?? [];
    if (current.includes(spec)) {
      setProfileValue("specializations", current.filter((s) => s !== spec));
    } else {
      setProfileValue("specializations", [...current, spec]);
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const onSubmitProfile = async (data) => {
    let photoUrl = doctor?.photo ?? null;

    if (photoFile) {
      setIsUploadingPhoto(true);
      try {
        const fd = new FormData();
        fd.append("file", photoFile);
        fd.append("upload_preset", "statbook_doctors");
        fd.append("folder", "statbook/doctors");
        const cloudRes = await fetch(
          `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
          { method: "POST", body: fd }
        );
        const cloudData = await cloudRes.json();
        if (cloudData.secure_url) photoUrl = cloudData.secure_url;
      } catch { /* continue without photo */ }
      finally { setIsUploadingPhoto(false); }
    }

    try {
      const res = await fetch("/api/doctor-admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...data,
          experience: Number(data.experience),
          consultationFee: Number(data.consultationFee),
          photo: photoUrl,
        }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      showToast("Profile updated successfully!");
      fetchProfile();
    } catch (err) {
      showToast(err.message ?? "Update failed", "error");
    }
  };

  const onSubmitPassword = async (data) => {
    try {
      const res = await fetch("/api/doctor-admin/profile/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          currentPassword: data.currentPassword,
          newPassword: data.newPassword,
        }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      resetPassword();
      showToast("Password changed successfully!");
    } catch (err) {
      showToast(err.message ?? "Failed", "error");
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-64">
        <RefreshCw size={24} color="#0EA5E9" className="animate-spin" />
      </div>
    );
  }

  return (
    <motion.div
      className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto space-y-6"
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
        <p className="text-slate-500 text-sm mt-0.5">
          {doctor?.doctorId} — Update your profile information
        </p>
      </div>

      {/* READ-ONLY NAME BANNER */}
      <div
        className="flex items-center gap-4 p-5 rounded-2xl"
        style={{
          background: "linear-gradient(135deg, #0F172A, #1E293B)",
          boxShadow: "0 4px 16px rgba(15,23,42,0.3)",
        }}
      >
        <div
          className="w-16 h-16 rounded-2xl overflow-hidden flex items-center justify-center text-white text-xl font-bold flex-shrink-0"
          style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
        >
          {photoPreview ? (
            <img src={photoPreview} alt="Photo" className="w-full h-full object-cover" />
          ) : (
            (doctor?.name ?? "DR").slice(0, 2).toUpperCase()
          )}
        </div>
        <div>
          <p className="text-white font-bold text-lg">Dr. {doctor?.name}</p>
          <p className="text-slate-400 text-sm">
            {doctor?.specializations?.join(", ")}
          </p>
          <div
            className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
            style={{ backgroundColor: "rgba(245,158,11,0.2)", color: "#F59E0B" }}
          >
            <Lock size={10} />
            Name is read-only — contact admin to change
          </div>
        </div>
      </div>

      {/* Photo upload */}
      <SectionCard title="Profile Photo" icon={Upload} color="#0EA5E9">
        <label className="block cursor-pointer">
          <div
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-all ${
              photoPreview && photoFile
                ? "border-emerald-300 bg-emerald-50"
                : "border-slate-200 hover:border-sky-300 hover:bg-sky-50"
            }`}
          >
            {photoPreview ? (
              <div className="flex flex-col items-center gap-2">
                <img
                  src={photoPreview}
                  alt="Preview"
                  className="w-20 h-20 rounded-full object-cover border-4 border-white shadow"
                />
                <p className="text-xs font-medium text-slate-500">
                  {photoFile ? "New photo selected — will save with profile" : "Current photo"}
                </p>
                <p className="text-xs text-slate-400">Click to change</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-2">
                <Upload size={28} color="#94A3B8" />
                <p className="text-sm font-medium text-slate-600">Upload Photo</p>
                <p className="text-xs text-slate-400">PNG, JPG up to 5MB</p>
              </div>
            )}
          </div>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handlePhotoChange}
          />
        </label>
      </SectionCard>

      {/* Profile details */}
      <SectionCard title="Professional Details" icon={Save} color="#10B981">
        <form onSubmit={handleProfile(onSubmitProfile)} noValidate>
          <div className="space-y-4">
            {/* Specializations */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Specializations <span className="text-red-500">*</span>
              </label>
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-2 border border-slate-200 rounded-xl">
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
              {profileErrors.specializations && (
                <p className="mt-1 text-xs text-red-600">
                  {profileErrors.specializations.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Experience (years)
                </label>
                <input
                  {...regProfile("experience", { valueAsNumber: true })}
                  type="number"
                  min={0}
                  className={inputClass(!!profileErrors.experience)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Blood Group
                </label>
                <select
                  {...regProfile("bloodGroup")}
                  className={inputClass(!!profileErrors.bloodGroup)}
                >
                  <option value="">Select...</option>
                  {BLOOD_GROUPS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Phone
                </label>
                <input
                  {...regProfile("phone")}
                  className={inputClass(!!profileErrors.phone)}
                />
                {profileErrors.phone && (
                  <p className="mt-1 text-xs text-red-600">
                    {profileErrors.phone.message}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Consultation Fee (₹)
                </label>
                <input
                  {...regProfile("consultationFee", { valueAsNumber: true })}
                  type="number"
                  className={inputClass(!!profileErrors.consultationFee)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Qualification
              </label>
              <input
                {...regProfile("qualification")}
                className={inputClass(!!profileErrors.qualification)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Address
              </label>
              <textarea
                {...regProfile("address")}
                rows={2}
                className={inputClass(!!profileErrors.address) + " resize-none"}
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
                    onClick={() => setProfileValue("dutyType", opt.value)}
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
                    {...regProfile("dutyStart")}
                    type="time"
                    className={inputClass(false)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    End Time
                  </label>
                  <input
                    {...regProfile("dutyEnd")}
                    type="time"
                    className={inputClass(false)}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end mt-5">
            <motion.button
              type="submit"
              disabled={profileSubmitting || isUploadingPhoto}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-70"
              style={{ background: "linear-gradient(135deg, #10B981, #059669)" }}
            >
              {(profileSubmitting || isUploadingPhoto) && (
                <Loader2 size={15} className="animate-spin" />
              )}
              <Save size={15} />
              {isUploadingPhoto
                ? "Uploading photo..."
                : profileSubmitting
                ? "Saving..."
                : "Save Profile"}
            </motion.button>
          </div>
        </form>
      </SectionCard>

      {/* Change Password */}
      <SectionCard title="Change Password" icon={Lock} color="#8B5CF6">
        <form onSubmit={handlePassword(onSubmitPassword)} noValidate>
          <div className="space-y-4">
            {[
              {
                name: "currentPassword",
                label: "Current Password",
                show: showCurrent,
                setShow: setShowCurrent,
                error: passwordErrors.currentPassword,
              },
              {
                name: "newPassword",
                label: "New Password",
                show: showNew,
                setShow: setShowNew,
                error: passwordErrors.newPassword,
              },
              {
                name: "confirmPassword",
                label: "Confirm Password",
                show: showConfirm,
                setShow: setShowConfirm,
                error: passwordErrors.confirmPassword,
              },
            ].map((field) => (
              <div key={field.name}>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {field.label} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    {...regPassword(field.name)}
                    type={field.show ? "text" : "password"}
                    className={inputClass(!!field.error) + " pr-10"}
                  />
                  <button
                    type="button"
                    onClick={() => field.setShow((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    {field.show ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {field.error && (
                  <p className="mt-1 text-xs text-red-600">{field.error.message}</p>
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-end mt-5">
            <motion.button
              type="submit"
              disabled={passwordSubmitting}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-70"
              style={{ background: "linear-gradient(135deg, #8B5CF6, #7C3AED)" }}
            >
              {passwordSubmitting && <Loader2 size={15} className="animate-spin" />}
              <Lock size={15} />
              {passwordSubmitting ? "Changing..." : "Change Password"}
            </motion.button>
          </div>
        </form>
      </SectionCard>

      <AnimatePresence>
        {toast && (
          <motion.div
            className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border"
            style={{
              backgroundColor: toast.type === "error" ? "#FEF2F2" : "#F0FDF4",
              borderColor: toast.type === "error" ? "#FECACA" : "#86EFAC",
            }}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
          >
            {toast.type === "error"
              ? <AlertCircle size={16} color="#DC2626" />
              : <CheckCircle2 size={16} color="#16A34A" />}
            <p
              className="text-sm font-semibold"
              style={{ color: toast.type === "error" ? "#991B1B" : "#15803D" }}
            >
              {toast.msg}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}