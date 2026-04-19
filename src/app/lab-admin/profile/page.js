/**
 * @fileoverview Lab Admin Profile Page
 * Edit lab info, change password, bank details.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Building2, Lock, Banknote, Save, AlertCircle,
  CheckCircle2, Loader2, Eye, EyeOff, RefreshCw,
} from "lucide-react";

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const profileSchema = z.object({
  name: z.string().min(2, "Name required"),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter valid 10-digit number"),
  address: z.string().min(5),
  city: z.string().min(2),
  district: z.string().min(2),
  state: z.string().min(2),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Required"),
  newPassword: z.string().min(8, "Min 8 characters"),
  confirmPassword: z.string().min(1, "Required"),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

const bankSchema = z.object({
  accountHolder: z.string().min(2),
  accountNumber: z.string().min(9),
  ifsc: z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Valid IFSC required"),
  bankName: z.string().min(2),
  branch: z.string().min(2),
});

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Delhi", "Jammu & Kashmir", "Ladakh", "Puducherry", "Chandigarh",
];

const inputClass = (hasError) =>
  `w-full px-3.5 py-2.5 text-sm border rounded-xl bg-white outline-none transition-all placeholder:text-slate-400
  ${hasError
    ? "border-red-300 focus:ring-2 focus:ring-red-100"
    : "border-slate-200 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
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

export default function LabProfilePage() {
  const [lab, setLab] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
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
    formState: { errors: profileErrors, isSubmitting: profileSubmitting },
  } = useForm({ resolver: zodResolver(profileSchema) });

  const {
    register: regPassword,
    handleSubmit: handlePassword,
    reset: resetPassword,
    formState: { errors: passwordErrors, isSubmitting: passwordSubmitting },
  } = useForm({ resolver: zodResolver(passwordSchema) });

  const {
    register: regBank,
    handleSubmit: handleBank,
    reset: resetBank,
    formState: { errors: bankErrors, isSubmitting: bankSubmitting },
  } = useForm({ resolver: zodResolver(bankSchema) });

  const fetchProfile = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/lab-admin/profile", { credentials: "include" });
      const data = await res.json();
      if (data.success) {
        setLab(data.lab);
        resetProfile({
          name: data.lab.name ?? "",
          phone: data.lab.phone ?? "",
          address: data.lab.address ?? "",
          city: data.lab.city ?? "",
          district: data.lab.district ?? "",
          state: data.lab.state ?? "",
        });
        if (data.lab.bankDetails) {
          resetBank({
            accountHolder: data.lab.bankDetails.accountHolder ?? "",
            accountNumber: data.lab.bankDetails.accountNumber ?? "",
            ifsc: data.lab.bankDetails.ifsc ?? "",
            bankName: data.lab.bankDetails.bankName ?? "",
            branch: data.lab.bankDetails.branch ?? "",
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

  const onSubmitProfile = async (data) => {
    try {
      const res = await fetch("/api/lab-admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      showToast("Lab profile updated successfully!");
    } catch (err) {
      showToast(err.message ?? "Update failed", "error");
    }
  };

  const onSubmitPassword = async (data) => {
    try {
      const res = await fetch("/api/lab-admin/profile/password", {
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

  const onSubmitBank = async (data) => {
    try {
      const res = await fetch("/api/lab-admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ bankDetails: data }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      showToast("Bank details saved!");
    } catch (err) {
      showToast(err.message ?? "Failed", "error");
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-64">
        <RefreshCw size={24} color="#10B981" className="animate-spin" />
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
        <h1 className="text-2xl font-bold text-slate-900">Lab Profile</h1>
        <p className="text-slate-500 text-sm mt-0.5">
          {lab?.labId} — Manage your lab information
        </p>
      </div>

      {/* Lab info */}
      <SectionCard title="Lab Information" icon={Building2} color="#10B981">
        <form onSubmit={handleProfile(onSubmitProfile)} noValidate>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Lab Name <span className="text-red-500">*</span>
              </label>
              <input
                {...regProfile("name")}
                className={inputClass(!!profileErrors.name)}
              />
              {profileErrors.name && (
                <p className="mt-1 text-xs text-red-600">{profileErrors.name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Phone <span className="text-red-500">*</span>
              </label>
              <input
                {...regProfile("phone")}
                className={inputClass(!!profileErrors.phone)}
              />
              {profileErrors.phone && (
                <p className="mt-1 text-xs text-red-600">{profileErrors.phone.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                City <span className="text-red-500">*</span>
              </label>
              <input
                {...regProfile("city")}
                className={inputClass(!!profileErrors.city)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                District <span className="text-red-500">*</span>
              </label>
              <input
                {...regProfile("district")}
                className={inputClass(!!profileErrors.district)}
              />
            </div>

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

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Address <span className="text-red-500">*</span>
              </label>
              <textarea
                {...regProfile("address")}
                rows={2}
                className={inputClass(!!profileErrors.address) + " resize-none"}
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
                background: "linear-gradient(135deg, #10B981, #059669)",
                boxShadow: "0 4px 12px rgba(16,185,129,0.3)",
              }}
            >
              {profileSubmitting && <Loader2 size={15} className="animate-spin" />}
              <Save size={15} />
              {profileSubmitting ? "Saving..." : "Save Lab Info"}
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

      {/* Bank Details */}
      <SectionCard title="Bank Details" icon={Banknote} color="#0EA5E9">
        <form onSubmit={handleBank(onSubmitBank)} noValidate>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { name: "accountHolder", label: "Account Holder Name", col: 2 },
              { name: "accountNumber", label: "Account Number", col: 1 },
              { name: "ifsc", label: "IFSC Code", col: 1 },
              { name: "bankName", label: "Bank Name", col: 1 },
              { name: "branch", label: "Branch", col: 1 },
            ].map((f) => (
              <div key={f.name} className={f.col === 2 ? "md:col-span-2" : ""}>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {f.label} <span className="text-red-500">*</span>
                </label>
                <input
                  {...regBank(f.name)}
                  className={inputClass(!!bankErrors[f.name])}
                  placeholder={f.name === "ifsc" ? "HDFC0001234" : ""}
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
              style={{ background: "linear-gradient(135deg, #0EA5E9, #0284C7)" }}
            >
              {bankSubmitting && <Loader2 size={15} className="animate-spin" />}
              <Save size={15} />
              {bankSubmitting ? "Saving..." : "Save Bank Details"}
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