/**
 * @fileoverview Hospital Admin Profile Page
 * Edit hospital info, change password, bank details, facilities.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Building2, Lock, Banknote, Tag, Save,
  AlertCircle, CheckCircle2, Loader2, Plus, X,
  Eye, EyeOff, RefreshCw,
} from "lucide-react";

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const profileSchema = z.object({
  name: z.string().min(2, "Name is required"),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter valid 10-digit number"),
  address: z.string().min(5),
  city: z.string().min(2),
  district: z.string().min(2),
  state: z.string().min(2),
  type: z.string().min(1),
  website: z.string().url("Enter valid URL").optional().or(z.literal("")),
  description: z.string().optional(),
  openingTime: z.string().min(1),
  closingTime: z.string().min(1),
  onlineConsult: z.boolean().default(false),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "Min 8 characters"),
  confirmPassword: z.string().min(1, "Confirm password"),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

const bankSchema = z.object({
  accountHolder: z.string().min(2, "Name is required"),
  accountNumber: z.string().min(9, "Valid account number required"),
  ifsc: z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Valid IFSC required"),
  bankName: z.string().min(2, "Bank name required"),
  branch: z.string().min(2, "Branch required"),
});

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Delhi", "Jammu & Kashmir", "Ladakh", "Puducherry", "Chandigarh",
];

const HOSPITAL_TYPES = [
  "Government", "Private", "Trust", "Clinic", "Multispecialty",
  "Super Specialty", "Nursing Home", "Diagnostic Center",
];

const FACILITY_SUGGESTIONS = [
  "ICU", "Emergency", "Pharmacy", "Parking", "Ambulance",
  "Laboratory", "Radiology", "Blood Bank", "OT", "NICU",
  "Cafeteria", "Wifi", "ATM", "Lift", "Wheelchair Access",
];

const inputClass = (hasError) =>
  `w-full px-3.5 py-2.5 text-sm border rounded-xl bg-white transition-all outline-none placeholder:text-slate-400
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

export default function HospitalProfilePage() {
  const [hospital, setHospital] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [facilities, setFacilities] = useState([]);
  const [newFacility, setNewFacility] = useState("");
  const [toast, setToast] = useState(null);

  // Password visibility
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Profile form
  const {
    register: regProfile,
    handleSubmit: handleProfile,
    reset: resetProfile,
    watch: watchProfile,
    setValue: setProfileValue,
    formState: { errors: profileErrors, isSubmitting: profileSubmitting },
  } = useForm({ resolver: zodResolver(profileSchema) });

  const onlineConsult = watchProfile("onlineConsult");

  // Password form
  const {
    register: regPassword,
    handleSubmit: handlePassword,
    reset: resetPassword,
    formState: { errors: passwordErrors, isSubmitting: passwordSubmitting },
  } = useForm({ resolver: zodResolver(passwordSchema) });

  // Bank form
  const {
    register: regBank,
    handleSubmit: handleBank,
    reset: resetBank,
    formState: { errors: bankErrors, isSubmitting: bankSubmitting },
  } = useForm({ resolver: zodResolver(bankSchema) });

  // Fetch profile
  const fetchProfile = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/hospital-admin/profile", {
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setHospital(data.hospital);
        setFacilities(data.hospital.facilities ?? []);
        resetProfile({
          name: data.hospital.name ?? "",
          phone: data.hospital.phone ?? "",
          address: data.hospital.address ?? "",
          city: data.hospital.city ?? "",
          district: data.hospital.district ?? "",
          state: data.hospital.state ?? "",
          type: data.hospital.type ?? "",
          website: data.hospital.website ?? "",
          description: data.hospital.description ?? "",
          openingTime: data.hospital.timings?.opening ?? "",
          closingTime: data.hospital.timings?.closing ?? "",
          onlineConsult: data.hospital.onlineConsult ?? false,
        });
        if (data.hospital.bankDetails) {
          resetBank({
            accountHolder: data.hospital.bankDetails.accountHolder ?? "",
            accountNumber: data.hospital.bankDetails.accountNumber ?? "",
            ifsc: data.hospital.bankDetails.ifsc ?? "",
            bankName: data.hospital.bankDetails.bankName ?? "",
            branch: data.hospital.bankDetails.branch ?? "",
          });
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [resetProfile, resetBank]);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  // Submit profile
  const onSubmitProfile = async (data) => {
    try {
      const res = await fetch("/api/hospital-admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...data,
          timings: { opening: data.openingTime, closing: data.closingTime },
          facilities,
        }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      showToast("Hospital profile updated successfully!");
    } catch (err) {
      showToast(err.message ?? "Update failed", "error");
    }
  };

  // Submit password
  const onSubmitPassword = async (data) => {
    try {
      const res = await fetch("/api/hospital-admin/profile/password", {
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
      showToast(err.message ?? "Password change failed", "error");
    }
  };

  // Submit bank details
  const onSubmitBank = async (data) => {
    try {
      const res = await fetch("/api/hospital-admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ bankDetails: data }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      showToast("Bank details saved successfully!");
    } catch (err) {
      showToast(err.message ?? "Save failed", "error");
    }
  };

  const addFacility = () => {
    const trimmed = newFacility.trim();
    if (trimmed && !facilities.includes(trimmed)) {
      setFacilities((prev) => [...prev, trimmed]);
      setNewFacility("");
    }
  };

  const removeFacility = (f) => {
    setFacilities((prev) => prev.filter((item) => item !== f));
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
      className="p-4 md:p-6 lg:p-8 max-w-4xl mx-auto space-y-6"
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Hospital Profile</h1>
        <p className="text-slate-500 text-sm mt-0.5">
          {hospital?.hospitalId} — Manage your hospital information
        </p>
      </div>

      {/* ── Section 1: Hospital Info ──────────────────────────────────────── */}
      <SectionCard title="Hospital Information" icon={Building2} color="#0EA5E9">
        <form onSubmit={handleProfile(onSubmitProfile)} noValidate>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Hospital Name <span className="text-red-500">*</span>
              </label>
              <input
                {...regProfile("name")}
                className={inputClass(!!profileErrors.name)}
              />
              {profileErrors.name && (
                <p className="mt-1 text-xs text-red-600">
                  {profileErrors.name.message}
                </p>
              )}
            </div>

            {[
              { name: "phone", label: "Phone", type: "text" },
              { name: "city", label: "City", type: "text" },
              { name: "district", label: "District", type: "text" },
              { name: "openingTime", label: "Opening Time", type: "time" },
              { name: "closingTime", label: "Closing Time", type: "time" },
              { name: "website", label: "Website", type: "url" },
            ].map((f) => (
              <div key={f.name}>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {f.label}
                </label>
                <input
                  {...regProfile(f.name)}
                  type={f.type}
                  className={inputClass(!!profileErrors[f.name])}
                />
                {profileErrors[f.name] && (
                  <p className="mt-1 text-xs text-red-600">
                    {profileErrors[f.name].message}
                  </p>
                )}
              </div>
            ))}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                State
              </label>
              <select
                {...regProfile("state")}
                className={inputClass(!!profileErrors.state)}
              >
                <option value="">Select state...</option>
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Hospital Type
              </label>
              <select
                {...regProfile("type")}
                className={inputClass(!!profileErrors.type)}
              >
                <option value="">Select type...</option>
                {HOSPITAL_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Address
              </label>
              <input
                {...regProfile("address")}
                className={inputClass(!!profileErrors.address)}
              />
            </div>

            {/* Online consultation toggle */}
            <div className="md:col-span-2 flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
              <div>
                <p className="text-sm font-semibold text-slate-700">
                  Online Consultation
                </p>
                <p className="text-xs text-slate-400">
                  Enable online video consultations for doctors
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProfileValue("onlineConsult", !onlineConsult)}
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
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Description
              </label>
              <textarea
                {...regProfile("description")}
                rows={3}
                className={inputClass(false) + " resize-none"}
                placeholder="About your hospital..."
              />
            </div>
          </div>

          <div className="flex justify-end mt-5">
            <motion.button
              type="submit"
              disabled={profileSubmitting}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-70"
              style={{
                background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
                boxShadow: "0 4px 12px rgba(14,165,233,0.3)",
              }}
            >
              {profileSubmitting && <Loader2 size={15} className="animate-spin" />}
              <Save size={15} />
              {profileSubmitting ? "Saving..." : "Save Hospital Info"}
            </motion.button>
          </div>
        </form>
      </SectionCard>

      {/* ── Section 2: Change Password ────────────────────────────────────── */}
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
                label: "Confirm New Password",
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
              style={{
                background: "linear-gradient(135deg, #8B5CF6, #7C3AED)",
              }}
            >
              {passwordSubmitting && <Loader2 size={15} className="animate-spin" />}
              <Lock size={15} />
              {passwordSubmitting ? "Changing..." : "Change Password"}
            </motion.button>
          </div>
        </form>
      </SectionCard>

      {/* ── Section 3: Bank Details ───────────────────────────────────────── */}
      <SectionCard title="Bank Details" icon={Banknote} color="#10B981">
        <form onSubmit={handleBank(onSubmitBank)} noValidate>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { name: "accountHolder", label: "Account Holder Name", col: 2 },
              { name: "accountNumber", label: "Account Number", col: 1 },
              { name: "ifsc", label: "IFSC Code", col: 1 },
              { name: "bankName", label: "Bank Name", col: 1 },
              { name: "branch", label: "Branch", col: 1 },
            ].map((f) => (
              <div
                key={f.name}
                className={f.col === 2 ? "md:col-span-2" : ""}
              >
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {f.label} <span className="text-red-500">*</span>
                </label>
                <input
                  {...regBank(f.name)}
                  className={inputClass(!!bankErrors[f.name])}
                  placeholder={
                    f.name === "ifsc"
                      ? "HDFC0001234"
                      : f.name === "accountNumber"
                      ? "••••••••••"
                      : ""
                  }
                />
                {bankErrors[f.name] && (
                  <p className="mt-1 text-xs text-red-600">
                    {bankErrors[f.name].message}
                  </p>
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-end mt-5">
            <motion.button
              type="submit"
              disabled={bankSubmitting}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-70"
              style={{
                background: "linear-gradient(135deg, #10B981, #059669)",
              }}
            >
              {bankSubmitting && <Loader2 size={15} className="animate-spin" />}
              <Save size={15} />
              {bankSubmitting ? "Saving..." : "Save Bank Details"}
            </motion.button>
          </div>
        </form>
      </SectionCard>

      {/* ── Section 4: Facilities ─────────────────────────────────────────── */}
      <SectionCard title="Hospital Facilities" icon={Tag} color="#F59E0B">
        <div>
          {/* Current facilities */}
          <div className="flex flex-wrap gap-2 min-h-10 mb-4">
            {facilities.length === 0 && (
              <p className="text-xs text-slate-400">
                No facilities added yet
              </p>
            )}
            {facilities.map((f) => (
              <motion.span
                key={f}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
                style={{
                  backgroundColor: "rgba(14,165,233,0.08)",
                  color: "#0369A1",
                }}
              >
                {f}
                <button
                  onClick={() => removeFacility(f)}
                  className="hover:text-red-500 transition-colors"
                >
                  <X size={11} />
                </button>
              </motion.span>
            ))}
          </div>

          {/* Add facility input */}
          <div className="flex gap-2">
            <input
              value={newFacility}
              onChange={(e) => setNewFacility(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); addFacility(); }
              }}
              placeholder="Type a facility name..."
              className="flex-1 px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-300"
            />
            <motion.button
              onClick={addFacility}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-white"
              style={{
                background: "linear-gradient(135deg, #F59E0B, #D97706)",
              }}
            >
              <Plus size={15} />
              Add
            </motion.button>
          </div>

          {/* Suggestions */}
          <div className="mt-3">
            <p className="text-xs text-slate-400 font-medium mb-2">
              Quick add:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {FACILITY_SUGGESTIONS.filter((s) => !facilities.includes(s)).map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    if (!facilities.includes(s)) {
                      setFacilities((prev) => [...prev, s]);
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-200 text-slate-500 hover:border-amber-300 hover:text-amber-600 transition-all"
                >
                  + {s}
                </button>
              ))}
            </div>
          </div>

          {/* Save facilities */}
          <div className="flex justify-end mt-4">
            <motion.button
              onClick={async () => {
                try {
                  const res = await fetch("/api/hospital-admin/profile", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({ facilities }),
                  });
                  const data = await res.json();
                  if (!data.success) throw new Error(data.error);
                  showToast("Facilities saved!");
                } catch (err) {
                  showToast(err.message ?? "Save failed", "error");
                }
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
              style={{
                background: "linear-gradient(135deg, #F59E0B, #D97706)",
              }}
            >
              <Save size={15} />
              Save Facilities
            </motion.button>
          </div>
        </div>
      </SectionCard>

      {/* Toast */}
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