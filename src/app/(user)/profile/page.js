/**
 * @fileoverview User Profile Page
 * Tabs: My Profile | Family Members | Consultations | Lab Orders | Contact Us
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  User, Users, History, MessageCircle,
  Save, Lock, Plus, Trash2, Edit3,
  CheckCircle2, AlertCircle, Loader2,
  Eye, EyeOff, RefreshCw, Phone, Mail,
  Calendar, Building2, Laptop,
  Clock, ChevronRight, X, Upload,
  FlaskConical, Home, Package,
} from "lucide-react";
import { formatDate, formatCurrency, getInitials } from "@/lib/utils";

// ── Animation Variants ────────────────────────────────────────────────────────

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const tabContentVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  exit:    { opacity: 0, y: -10, transition: { duration: 0.2 } },
};

// ── Validation Schemas ────────────────────────────────────────────────────────

const profileSchema = z.object({
  name:  z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword:     z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path:    ["confirmPassword"],
  });

const familyMemberSchema = z.object({
  name:       z.string().min(1, "Name is required"),
  relation:   z.string().min(1, "Relation is required"),
  age:        z.number({ invalid_type_error: "Enter a valid age" }).min(0).max(120).optional().nullable(),
  bloodGroup: z.string().optional(),
});

// ── Constants ─────────────────────────────────────────────────────────────────

const TABS = [
  { key: "profile",  label: "My Profile",     icon: User },
  { key: "family",   label: "Family Members", icon: Users },
  { key: "history",  label: "Consultations",  icon: History },
  { key: "laborders",label: "Lab Orders",     icon: FlaskConical },
  { key: "contact",  label: "Contact Us",     icon: MessageCircle },
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const RELATIONS = [
  "Spouse", "Parent", "Child", "Sibling",
  "Grandparent", "Grandchild", "Friend", "Other",
];

const inputClass = (hasError) =>
  `w-full px-3.5 py-2.5 text-sm border rounded-xl bg-white outline-none transition-all placeholder:text-slate-400
  ${hasError
    ? "border-red-300 focus:ring-2 focus:ring-red-100"
    : "border-slate-200 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
  }`;

// ── Status configs ────────────────────────────────────────────────────────────

const consultationStatusConfig = {
  pending:     { bg: "#FEF3C7", text: "#D97706", label: "Pending" },
  confirmed:   { bg: "#D1FAE5", text: "#059669", label: "Confirmed" },
  completed:   { bg: "#DBEAFE", text: "#2563EB", label: "Completed" },
  cancelled:   { bg: "#FEE2E2", text: "#DC2626", label: "Cancelled" },
  rescheduled: { bg: "#EDE9FE", text: "#7C3AED", label: "Rescheduled" },
};

const labOrderStatusConfig = {
  pending:   { bg: "#FEF3C7", text: "#D97706", label: "Pending" },
  confirmed: { bg: "#D1FAE5", text: "#059669", label: "Confirmed" },
  collected: { bg: "#DBEAFE", text: "#2563EB", label: "Sample Collected" },
  completed: { bg: "#ECFDF5", text: "#059669", label: "Report Ready" },
  cancelled: { bg: "#FEE2E2", text: "#DC2626", label: "Cancelled" },
};

// ── Toast Component ───────────────────────────────────────────────────────────

function Toast({ toast }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border"
          style={{
            backgroundColor: toast.type === "error" ? "#FEF2F2" : "#F0FDF4",
            borderColor:     toast.type === "error" ? "#FECACA" : "#86EFAC",
          }}
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
        >
          {toast.type === "error" ? (
            <AlertCircle size={16} color="#DC2626" />
          ) : (
            <CheckCircle2 size={16} color="#16A34A" />
          )}
          <p
            className="text-sm font-semibold"
            style={{ color: toast.type === "error" ? "#991B1B" : "#15803D" }}
          >
            {toast.msg}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Tab: My Profile ───────────────────────────────────────────────────────────

function ProfileTab({ userData, onSuccess, showToast }) {
  const [avatarFile,       setAvatarFile]       = useState(null);
  const [avatarPreview,    setAvatarPreview]    = useState(null);
  const [isUploadingAvatar,setIsUploadingAvatar]= useState(false);
  const [showCurrent,      setShowCurrent]      = useState(false);
  const [showNew,          setShowNew]          = useState(false);
  const [showConfirm,      setShowConfirm]      = useState(false);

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

  useEffect(() => {
    if (userData) {
      resetProfile({ name: userData.name ?? "", phone: userData.phone ?? "" });
      setAvatarPreview(userData.avatar ?? null);
    }
  }, [userData, resetProfile]);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("Avatar must be under 5MB", "error");
      return;
    }
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setAvatarPreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const onSubmitProfile = async (data) => {
    let avatarUrl = userData?.avatar ?? null;
    if (avatarFile) {
      setIsUploadingAvatar(true);
      try {
        const fd = new FormData();
        fd.append("file", avatarFile);
        fd.append("upload_preset", "statbook_avatars");
        fd.append("folder", "statbook/avatars");
        const cloudRes = await fetch(
          `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
          { method: "POST", body: fd }
        );
        const cloudData = await cloudRes.json();
        if (cloudData.secure_url) avatarUrl = cloudData.secure_url;
      } catch { /* continue without avatar */ }
      finally { setIsUploadingAvatar(false); }
    }

    try {
      const res = await fetch("/api/user/profile", {
        method:      "PUT",
        headers:     { "Content-Type": "application/json" },
        credentials: "include",
        body:        JSON.stringify({ ...data, avatar: avatarUrl }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      showToast("Profile updated successfully!");
      onSuccess?.();
    } catch (err) {
      showToast(err.message ?? "Update failed", "error");
    }
  };

  const onSubmitPassword = async (data) => {
    try {
      const res = await fetch("/api/user/profile/password", {
        method:      "PUT",
        headers:     { "Content-Type": "application/json" },
        credentials: "include",
        body:        JSON.stringify({
          currentPassword: data.currentPassword,
          newPassword:     data.newPassword,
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

  return (
    <motion.div
      variants={tabContentVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-6"
    >
      {/* Personal Info */}
      <div className="bg-white rounded-2xl p-6" style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
        <h2 className="font-bold text-slate-800 mb-5 flex items-center gap-2">
          <User size={16} color="#0EA5E9" />
          Personal Information
        </h2>

        {/* Avatar */}
        <div className="flex items-center gap-5 mb-6">
          <label className="cursor-pointer group relative">
            <div
              className="w-20 h-20 rounded-2xl overflow-hidden flex items-center justify-center text-white text-2xl font-bold relative"
              style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
            >
              {avatarPreview ? (
                <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                getInitials(userData?.name ?? "U")
              )}
              <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Upload size={18} color="white" />
              </div>
            </div>
            <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
          </label>
          <div>
            <p className="font-bold text-slate-800">{userData?.name ?? "Patient"}</p>
            <p className="text-xs text-slate-500 mt-0.5">{userData?.userId}</p>
            <p className="text-xs text-slate-400 mt-1">Click avatar to change photo</p>
          </div>
        </div>

        <form onSubmit={handleProfile(onSubmitProfile)} noValidate>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input {...regProfile("name")} className={inputClass(!!profileErrors.name)} placeholder="Your full name" />
              {profileErrors.name && <p className="mt-1 text-xs text-red-600">{profileErrors.name.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Phone Number <span className="text-red-500">*</span>
              </label>
              <input {...regProfile("phone")} className={inputClass(!!profileErrors.phone)} placeholder="10-digit mobile number" maxLength={10} />
              {profileErrors.phone && <p className="mt-1 text-xs text-red-600">{profileErrors.phone.message}</p>}
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email Address</label>
              <input value={userData?.email ?? ""} disabled className="w-full px-3.5 py-2.5 text-sm border border-slate-100 rounded-xl bg-slate-50 text-slate-400 cursor-not-allowed" />
              <p className="text-xs text-slate-400 mt-1">Email cannot be changed. Contact StatBook support if needed.</p>
            </div>
          </div>
          <div className="flex justify-end">
            <motion.button
              type="submit"
              disabled={profileSubmitting || isUploadingAvatar}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-70"
              style={{ background: "linear-gradient(135deg, #0EA5E9, #0284C7)", boxShadow: "0 4px 12px rgba(14,165,233,0.3)" }}
            >
              {(profileSubmitting || isUploadingAvatar) && <Loader2 size={15} className="animate-spin" />}
              <Save size={15} />
              {isUploadingAvatar ? "Uploading..." : profileSubmitting ? "Saving..." : "Save Changes"}
            </motion.button>
          </div>
        </form>
      </div>

      {/* Change Password */}
      <div className="bg-white rounded-2xl p-6" style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
        <h2 className="font-bold text-slate-800 mb-5 flex items-center gap-2">
          <Lock size={16} color="#8B5CF6" />
          Change Password
        </h2>
        <form onSubmit={handlePassword(onSubmitPassword)} noValidate>
          <div className="space-y-4">
            {[
              { name: "currentPassword", label: "Current Password", show: showCurrent, setShow: setShowCurrent, error: passwordErrors.currentPassword },
              { name: "newPassword",     label: "New Password",     show: showNew,     setShow: setShowNew,     error: passwordErrors.newPassword },
              { name: "confirmPassword", label: "Confirm New Password", show: showConfirm, setShow: setShowConfirm, error: passwordErrors.confirmPassword },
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
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => field.setShow((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {field.show ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {field.error && <p className="mt-1 text-xs text-red-600">{field.error.message}</p>}
              </div>
            ))}
          </div>
          <div className="flex justify-end mt-5">
            <motion.button
              type="submit"
              disabled={passwordSubmitting}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-70"
              style={{ background: "linear-gradient(135deg, #8B5CF6, #7C3AED)" }}
            >
              {passwordSubmitting && <Loader2 size={15} className="animate-spin" />}
              <Lock size={15} />
              {passwordSubmitting ? "Changing..." : "Change Password"}
            </motion.button>
          </div>
        </form>
      </div>
    </motion.div>
  );
}

// ── Tab: Family Members ───────────────────────────────────────────────────────

function FamilyTab({ userData, onSuccess, showToast }) {
  const [familyMembers, setFamilyMembers] = useState([]);
  const [showForm,      setShowForm]      = useState(false);
  const [editingIndex,  setEditingIndex]  = useState(null);
  const [isSaving,      setIsSaving]      = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(familyMemberSchema) });

  useEffect(() => {
    setFamilyMembers(userData?.familyMembers ?? []);
  }, [userData]);

  const openAddForm = () => {
    reset({ name: "", relation: "", age: null, bloodGroup: "" });
    setEditingIndex(null);
    setShowForm(true);
  };

  const openEditForm = (index) => {
    const member = familyMembers[index];
    reset({ name: member.name ?? "", relation: member.relation ?? "", age: member.age ?? null, bloodGroup: member.bloodGroup ?? "" });
    setEditingIndex(index);
    setShowForm(true);
  };

  const saveMembers = async (members) => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/user/profile", {
        method:      "PUT",
        headers:     { "Content-Type": "application/json" },
        credentials: "include",
        body:        JSON.stringify({ familyMembers: members }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setFamilyMembers(members);
      showToast("Family members saved!");
      onSuccess?.();
    } catch (err) {
      showToast(err.message ?? "Failed to save", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const onSubmitMember = async (data) => {
    const newMember = {
      name:       data.name,
      relation:   data.relation,
      age:        data.age ?? null,
      bloodGroup: data.bloodGroup || undefined,
    };
    const updated = editingIndex !== null
      ? familyMembers.map((m, i) => i === editingIndex ? newMember : m)
      : [...familyMembers, newMember];
    await saveMembers(updated);
    setShowForm(false);
    setEditingIndex(null);
    reset();
  };

  const handleDelete = async (index) => {
    await saveMembers(familyMembers.filter((_, i) => i !== index));
  };

  const AVATAR_COLORS = [
    "linear-gradient(135deg, #0EA5E9, #10B981)",
    "linear-gradient(135deg, #8B5CF6, #7C3AED)",
    "linear-gradient(135deg, #F59E0B, #EF4444)",
    "linear-gradient(135deg, #10B981, #059669)",
    "linear-gradient(135deg, #EC4899, #BE185D)",
  ];

  return (
    <motion.div
      variants={tabContentVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-slate-800">Family Members</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {familyMembers.length} member{familyMembers.length !== 1 ? "s" : ""} added
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={openAddForm}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white"
          style={{ background: "linear-gradient(135deg, #0EA5E9, #0284C7)" }}
        >
          <Plus size={15} />
          Add Member
        </motion.button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div
            className="bg-white rounded-2xl p-5 border-2 border-sky-200"
            style={{ boxShadow: "0 4px 16px rgba(14,165,233,0.15)" }}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800 text-sm">
                {editingIndex !== null ? "Edit Member" : "Add Family Member"}
              </h3>
              <button onClick={() => { setShowForm(false); setEditingIndex(null); reset(); }} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit(onSubmitMember)} noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Full Name <span className="text-red-500">*</span></label>
                  <input {...register("name")} placeholder="Member's name" className={inputClass(!!errors.name)} />
                  {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Relation <span className="text-red-500">*</span></label>
                  <select {...register("relation")} className={inputClass(!!errors.relation)}>
                    <option value="">Select relation...</option>
                    {RELATIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                  {errors.relation && <p className="mt-1 text-xs text-red-600">{errors.relation.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Age (optional)</label>
                  <input {...register("age", { valueAsNumber: true })} type="number" min={0} max={120} placeholder="Age" className={inputClass(!!errors.age)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Blood Group (optional)</label>
                  <select {...register("bloodGroup")} className={inputClass(false)}>
                    <option value="">Select...</option>
                    {BLOOD_GROUPS.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setShowForm(false); setEditingIndex(null); reset(); }}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-slate-600"
                >
                  Cancel
                </button>
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white"
                  style={{ background: "linear-gradient(135deg, #0EA5E9, #0284C7)" }}
                >
                  {isSaving && <Loader2 size={14} className="animate-spin" />}
                  {editingIndex !== null ? "Save Changes" : "Add Member"}
                </motion.button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {familyMembers.length === 0 && !showForm ? (
        <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border-2 border-dashed border-slate-200">
          <Users size={40} className="opacity-20 mb-4" color="#94A3B8" />
          <p className="font-semibold text-slate-500">No family members added</p>
          <p className="text-sm text-slate-400 mt-1 text-center max-w-xs">
            Add family members to book consultations on their behalf
          </p>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={openAddForm}
            className="mt-4 flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white"
            style={{ background: "linear-gradient(135deg, #0EA5E9, #0284C7)" }}
          >
            <Plus size={14} />
            Add First Member
          </motion.button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {familyMembers.map((member, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="bg-white rounded-2xl p-4 border border-slate-100 flex items-start gap-4"
              style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}
            >
              <div
                className="w-12 h-12 rounded-xl flex-shrink-0 flex items-center justify-center text-white font-bold"
                style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}
              >
                {getInitials(member.name ?? "FM")}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-slate-800 text-sm">{member.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {member.relation}
                  {member.age ? ` • ${member.age} years` : ""}
                  {member.bloodGroup ? ` • ${member.bloodGroup}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => openEditForm(i)} className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors">
                  <Edit3 size={14} />
                </motion.button>
                <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => handleDelete(i)} disabled={isSaving} className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-40">
                  <Trash2 size={14} />
                </motion.button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

// ── Tab: Consultation History ─────────────────────────────────────────────────

function HistoryTab({ showToast }) {
  const [consultations, setConsultations] = useState([]);
  const [isLoading,     setIsLoading]     = useState(true);
  const [expandedId,    setExpandedId]    = useState(null);
  const [filterStatus,  setFilterStatus]  = useState("");
  const [filterType,    setFilterType]    = useState("");

  const fetchConsultations = useCallback(async () => {
    setIsLoading(true);
    try {
      const res  = await fetch("/api/user/booking", { credentials: "include", cache: "no-store" });
      const data = await res.json();
      if (data.success) setConsultations(data.consultations ?? []);
    } catch {
      showToast("Failed to load consultations", "error");
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => { fetchConsultations(); }, [fetchConsultations]);

  const filtered = consultations.filter((c) => {
    const matchStatus = !filterStatus || c.status === filterStatus;
    const matchType   = !filterType   || c.type   === filterType;
    return matchStatus && matchType;
  });

  return (
    <motion.div
      variants={tabContentVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-4"
    >
      {/* Header + filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-slate-800">My Consultations</h2>
          <p className="text-xs text-slate-500 mt-0.5">{consultations.length} total consultations</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-300">
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="rescheduled">Rescheduled</option>
          </select>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-300">
            <option value="">All Types</option>
            <option value="online">Online</option>
            <option value="offline">In-Person</option>
          </select>
          <button onClick={fetchConsultations} className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:border-sky-300">
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 animate-pulse" style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-200 flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-1/3" />
                  <div className="h-3 bg-slate-200 rounded w-1/4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-slate-100">
          <History size={40} className="opacity-20 mb-3" color="#94A3B8" />
          <p className="font-semibold text-slate-500">
            {consultations.length === 0 ? "No consultations yet" : "No consultations match your filters"}
          </p>
          <p className="text-sm text-slate-400 mt-1">
            {consultations.length === 0 ? "Book your first consultation on StatBook" : "Try changing your filter options"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((consultation, i) => {
            const sc        = consultationStatusConfig[consultation.status] ?? consultationStatusConfig.pending;
            const isExpanded= expandedId === consultation.id;

            return (
              <motion.div
                key={consultation.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="bg-white rounded-2xl overflow-hidden border border-slate-100"
                style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}
              >
                <div
                  className="flex items-center gap-4 p-4 cursor-pointer hover:bg-slate-50 transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : consultation.id)}
                >
                  <div
                    className="w-12 h-12 rounded-xl flex-shrink-0 overflow-hidden flex items-center justify-center text-white font-bold text-sm"
                    style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
                  >
                    {consultation.doctor?.photo ? (
                      <img src={consultation.doctor.photo} alt={consultation.doctor.name} className="w-full h-full object-cover" />
                    ) : (
                      getInitials(consultation.doctor?.name ?? "DR")
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-slate-800 text-sm">
                        Dr. {consultation.doctor?.name ?? "—"}
                      </p>
                      <span
                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: consultation.type === "online" ? "rgba(14,165,233,0.1)" : "rgba(245,158,11,0.1)",
                          color:           consultation.type === "online" ? "#0369A1" : "#D97706",
                        }}
                      >
                        {consultation.type === "online" ? <Laptop size={9} /> : <Building2 size={9} />}
                        {consultation.type === "online" ? "Online" : "In-Person"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{consultation.hospital?.name ?? "—"}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <div className="flex items-center gap-1 text-xs text-slate-400">
                        <Calendar size={10} />
                        {consultation.date ? formatDate(new Date(consultation.date), "short") : "—"}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-slate-400">
                        <Clock size={10} />
                        {consultation.timeSlot}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ backgroundColor: sc.bg, color: sc.text }}>
                      {sc.label}
                    </span>
                    <ChevronRight size={15} color="#94A3B8" className={`transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                  </div>
                </div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-slate-100 p-4 space-y-4">
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                          {[
                            { label: "Consultation ID", value: consultation.consultationId, mono: true },
                            { label: "Patient",         value: consultation.patientName },
                            { label: "Amount Paid",     value: consultation.totalAmount ? formatCurrency(consultation.totalAmount) : "—" },
                            { label: "Payment Status",  value: consultation.paymentStatus ?? "—" },
                          ].map((item) => (
                            <div key={item.label} className="p-3 rounded-xl" style={{ backgroundColor: "#F8FAFC" }}>
                              <p className="text-xs text-slate-400 font-medium">{item.label}</p>
                              <p className={`text-sm font-semibold text-slate-800 mt-0.5 ${item.mono ? "font-mono text-xs" : ""}`}>
                                {item.value ?? "—"}
                              </p>
                            </div>
                          ))}
                        </div>

                        {consultation.description && (
                          <div className="p-3 rounded-xl bg-slate-50">
                            <p className="text-xs text-slate-400 font-medium mb-1">Description</p>
                            <p className="text-sm text-slate-700">{consultation.description}</p>
                          </div>
                        )}

                        {consultation.type === "online" && consultation.meetLink && (
                          <a
                            href={consultation.meetLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between p-3 rounded-xl transition-all hover:opacity-90"
                            style={{ background: "linear-gradient(135deg, rgba(14,165,233,0.08), rgba(16,185,129,0.08))", border: "1px solid rgba(14,165,233,0.2)" }}
                          >
                            <div className="flex items-center gap-2">
                              <Laptop size={14} color="#0EA5E9" />
                              <span className="text-sm font-bold text-sky-700">Join Google Meet</span>
                            </div>
                            <ChevronRight size={14} color="#0EA5E9" />
                          </a>
                        )}

                        {consultation.statusHistory?.length > 0 && (
                          <div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Status History</p>
                            <div className="space-y-2">
                              {consultation.statusHistory.map((history, hi) => (
                                <div key={hi} className="flex items-start gap-3 text-xs">
                                  <div
                                    className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0"
                                    style={{ backgroundColor: consultationStatusConfig[history.to]?.text ?? "#94A3B8" }}
                                  />
                                  <div className="flex-1">
                                    <span className="font-semibold text-slate-700 capitalize">{history.to}</span>
                                    {history.changedBy && <span className="text-slate-400 ml-1">by {history.changedBy}</span>}
                                  </div>
                                  <span className="text-slate-400 flex-shrink-0">
                                    {history.changedAt ? formatDate(new Date(history.changedAt), "datetime") : ""}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

// ── Tab: Lab Orders ───────────────────────────────────────────────────────────

function LabOrdersTab({ showToast }) {
  const [orders,        setOrders]        = useState([]);
  const [isLoading,     setIsLoading]     = useState(true);
  const [expandedId,    setExpandedId]    = useState(null);
  const [filterStatus,  setFilterStatus]  = useState("");
  const [filterVisit,   setFilterVisit]   = useState("");

  const fetchOrders = useCallback(async () => {
    setIsLoading(true);
    try {
      const res  = await fetch("/api/user/labs/order", {
        credentials: "include",
        cache:       "no-store",
      });
      const data = await res.json();
      if (data.success) {
        setOrders(data.orders ?? []);
      } else {
        throw new Error(data.error);
      }
    } catch (err) {
      showToast(err.message ?? "Failed to load lab orders", "error");
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const filtered = orders.filter((o) => {
    const matchStatus = !filterStatus || o.status    === filterStatus;
    const matchVisit  = !filterVisit  || o.visitType === filterVisit;
    return matchStatus && matchVisit;
  });

  return (
    <motion.div
      variants={tabContentVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-4"
    >
      {/* Header + filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-slate-800">My Lab Orders</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {orders.length} total order{orders.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Status filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300"
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="collected">Sample Collected</option>
            <option value="completed">Report Ready</option>
            <option value="cancelled">Cancelled</option>
          </select>

          {/* Visit type filter */}
          <select
            value={filterVisit}
            onChange={(e) => setFilterVisit(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300"
          >
            <option value="">All Types</option>
            <option value="lab">Lab Visit</option>
            <option value="home">Home Visit</option>
          </select>

          <button
            onClick={fetchOrders}
            className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:border-emerald-300"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Loading skeleton */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-5 animate-pulse"
              style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}
            >
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-200 flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-1/3" />
                  <div className="h-3 bg-slate-200 rounded w-1/4" />
                  <div className="h-3 bg-slate-200 rounded w-1/5" />
                </div>
              </div>
            </div>
          ))}
        </div>

      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-slate-100">
          <FlaskConical size={40} className="opacity-20 mb-3" color="#94A3B8" />
          <p className="font-semibold text-slate-500">
            {orders.length === 0 ? "No lab orders yet" : "No orders match your filters"}
          </p>
          <p className="text-sm text-slate-400 mt-1">
            {orders.length === 0
              ? "Book your first lab test on StatBook"
              : "Try changing your filter options"}
          </p>
        </div>

      ) : (
        <div className="space-y-3">
          {filtered.map((order, i) => {
            const sc         = labOrderStatusConfig[order.status] ?? labOrderStatusConfig.pending;
            const isExpanded = expandedId === order.id;

            return (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="bg-white rounded-2xl overflow-hidden border border-slate-100"
                style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}
              >
                {/* ── Main row ────────────────────────────────────────── */}
                <div
                  className="flex items-center gap-4 p-4 cursor-pointer hover:bg-slate-50 transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : order.id)}
                >
                  {/* Icon */}
                  <div
                    className="w-12 h-12 rounded-xl flex-shrink-0 flex items-center justify-center"
                    style={{ background: "linear-gradient(135deg, #10B981, #059669)" }}
                  >
                    <FlaskConical size={20} color="white" />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-slate-800 text-sm line-clamp-1">
                        {order.test?.name ?? "Lab Test"}
                      </p>
                      {/* Visit type badge */}
                      <span
                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: order.visitType === "home"
                            ? "rgba(14,165,233,0.1)"
                            : "rgba(16,185,129,0.1)",
                          color: order.visitType === "home" ? "#0369A1" : "#059669",
                        }}
                      >
                        {order.visitType === "home"
                          ? <Home size={9} />
                          : <Building2 size={9} />}
                        {order.visitType === "home" ? "Home Visit" : "Lab Visit"}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {order.lab?.name ?? "—"} • {order.lab?.city ?? ""}
                    </p>

                    <div className="flex items-center gap-3 mt-1">
                      <div className="flex items-center gap-1 text-xs text-slate-400">
                        <Calendar size={10} />
                        {order.date ? formatDate(new Date(order.date), "short") : "—"}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-slate-400">
                        <Package size={10} />
                        {order.test?.category ?? "—"}
                      </div>
                    </div>
                  </div>

                  {/* Status + toggle */}
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <span
                      className="text-xs font-bold px-2.5 py-1 rounded-full"
                      style={{ backgroundColor: sc.bg, color: sc.text }}
                    >
                      {sc.label}
                    </span>
                    <ChevronRight
                      size={15}
                      color="#94A3B8"
                      className={`transition-transform ${isExpanded ? "rotate-90" : ""}`}
                    />
                  </div>
                </div>

                {/* ── Expanded details ─────────────────────────────────── */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-slate-100 p-4 space-y-4">
                        {/* Details grid */}
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                          {[
                            {
                              label: "Order ID",
                              value: order.orderId,
                              mono:  true,
                            },
                            {
                              label: "Test Name",
                              value: order.test?.name ?? "—",
                            },
                            {
                              label: "Category",
                              value: order.test?.category ?? "—",
                            },
                            {
                              label: "Lab Name",
                              value: order.lab?.name ?? "—",
                            },
                            {
                              label: "Visit Type",
                              value: order.visitType === "home"
                                ? "🏠 Home Visit"
                                : "🏥 Lab Visit",
                            },
                            {
                              label: "Amount Paid",
                              value: order.totalAmount
                                ? formatCurrency(order.totalAmount)
                                : "—",
                            },
                            {
                              label: "Turnaround",
                              value: order.test?.turnaroundHours
                                ? `${order.test.turnaroundHours} hours`
                                : "—",
                            },
                            {
                              label: "Payment Status",
                              value: order.paymentStatus ?? "—",
                            },
                          ].map((item) => (
                            <div
                              key={item.label}
                              className="p-3 rounded-xl"
                              style={{ backgroundColor: "#F8FAFC" }}
                            >
                              <p className="text-xs text-slate-400 font-medium">
                                {item.label}
                              </p>
                              <p className={`text-sm font-semibold text-slate-800 mt-0.5 ${item.mono ? "font-mono text-xs" : ""}`}>
                                {item.value ?? "—"}
                              </p>
                            </div>
                          ))}
                        </div>

                        {/* Fee breakdown */}
                        <div
                          className="p-4 rounded-2xl"
                          style={{ background: "linear-gradient(135deg, #0F172A, #1E293B)" }}
                        >
                          <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-3">
                            Payment Breakdown
                          </p>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-400">Test Fee</span>
                              <span className="text-white font-semibold">
                                {order.amount ? formatCurrency(order.amount) : "—"}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-400">Platform Fee</span>
                              <span className="text-sky-400 font-semibold">
                                {order.platformFee ? formatCurrency(order.platformFee) : "—"}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm pt-2 border-t border-slate-700">
                              <span className="text-white font-bold">Total Paid</span>
                              <span className="text-emerald-400 font-bold text-base">
                                {order.totalAmount ? formatCurrency(order.totalAmount) : "—"}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Lab contact */}
                        {order.lab?.phone && (
                          <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                            <Phone size={14} color="#10B981" />
                            <div>
                              <p className="text-xs text-emerald-600 font-medium">
                                Lab Contact
                              </p>
                              <p className="text-sm font-bold text-emerald-700">
                                {order.lab.phone}
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Tracking timeline */}
                        <div>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                            Order Tracking
                          </p>
                          <div className="space-y-0">
                            {[
                              {
                                key:   "pending",
                                label: "Order Placed",
                                desc:  "Your lab order has been received",
                                icon:  Package,
                              },
                              {
                                key:   "confirmed",
                                label: "Order Confirmed",
                                desc:  "Lab has confirmed your booking",
                                icon:  CheckCircle2,
                              },
                              {
                                key:   "collected",
                                label: "Sample Collected",
                                desc:  order.visitType === "home"
                                  ? "Technician visited and collected sample"
                                  : "Sample collected at lab",
                                icon:  FlaskConical,
                              },
                              {
                                key:   "completed",
                                label: "Report Ready",
                                desc:  "Your test report is ready",
                                icon:  CheckCircle2,
                              },
                            ].map((step, si) => {
                              const statusOrder = ["pending", "confirmed", "collected", "completed"];
                              const currentIdx  = statusOrder.indexOf(order.status);
                              const stepIdx     = statusOrder.indexOf(step.key);
                              const isDone      = stepIdx <= currentIdx;
                              const isActive    = stepIdx === currentIdx;
                              const isLast      = si === 3;

                              return (
                                <div key={step.key} className="flex gap-3">
                                  {/* Timeline line */}
                                  <div className="flex flex-col items-center">
                                    <div
                                      className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-all"
                                      style={{
                                        backgroundColor: isDone
                                          ? "#10B981"
                                          : isActive
                                          ? "rgba(16,185,129,0.2)"
                                          : "#F1F5F9",
                                        border: isActive
                                          ? "2px solid #10B981"
                                          : "none",
                                      }}
                                    >
                                      <step.icon
                                        size={13}
                                        color={isDone ? "white" : isActive ? "#10B981" : "#CBD5E1"}
                                      />
                                    </div>
                                    {!isLast && (
                                      <div
                                        className="w-0.5 h-8 my-1"
                                        style={{
                                          backgroundColor: stepIdx < currentIdx
                                            ? "#10B981"
                                            : "#E2E8F0",
                                        }}
                                      />
                                    )}
                                  </div>

                                  {/* Step info */}
                                  <div className={`flex-1 pb-4 ${isLast ? "" : ""}`}>
                                    <p className={`text-sm font-bold ${isDone ? "text-slate-800" : "text-slate-400"}`}>
                                      {step.label}
                                    </p>
                                    <p className={`text-xs mt-0.5 ${isDone ? "text-slate-500" : "text-slate-300"}`}>
                                      {step.desc}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

// ── Tab: Contact Us ───────────────────────────────────────────────────────────

function ContactTab() {
  const [formData,     setFormData]     = useState({ subject: "", message: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted,    setSubmitted]    = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.subject || !formData.message) return;
    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setIsSubmitting(false);
    setSubmitted(true);
    setFormData({ subject: "", message: "" });
  };

  return (
    <motion.div
      variants={tabContentVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-6"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { icon: Phone,         label: "Phone Support", value: "+91 1800-STATBOOK", sub: "Mon–Sat, 9AM–8PM",    color: "#0EA5E9", href: "tel:+911800782800" },
          { icon: Mail,          label: "Email Support", value: "support@statbook.in", sub: "Response within 24hrs", color: "#10B981", href: "mailto:support@statbook.in" },
          { icon: MessageCircle, label: "Live Chat",     value: "Chat with us",      sub: "Available 24/7",      color: "#8B5CF6", href: "#" },
        ].map((contact) => (
          <motion.a
            key={contact.label}
            href={contact.href}
            whileHover={{ y: -3, boxShadow: "0 12px 28px rgba(0,0,0,0.10)" }}
            className="bg-white rounded-2xl p-5 border border-slate-100 flex flex-col items-center text-center gap-3 transition-all"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ backgroundColor: contact.color + "15" }}>
              <contact.icon size={22} color={contact.color} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{contact.label}</p>
              <p className="font-bold text-sm mt-1" style={{ color: contact.color }}>{contact.value}</p>
              <p className="text-xs text-slate-400 mt-0.5">{contact.sub}</p>
            </div>
          </motion.a>
        ))}
      </div>

      <div className="bg-white rounded-2xl p-6" style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
        <h2 className="font-bold text-slate-800 mb-5">Send us a message</h2>
        {submitted ? (
          <motion.div
            className="flex flex-col items-center py-8 text-center"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, delay: 0.1 }}>
              <CheckCircle2 size={48} color="#10B981" />
            </motion.div>
            <h3 className="font-bold text-slate-800 text-lg mt-4">Message Sent!</h3>
            <p className="text-slate-500 text-sm mt-2 max-w-xs">
              Thank you for reaching out. Our StatBook support team will respond within 24 hours.
            </p>
            <button onClick={() => setSubmitted(false)} className="mt-5 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50">
              Send Another Message
            </button>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Subject <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.subject}
                onChange={(e) => setFormData((p) => ({ ...p, subject: e.target.value }))}
                className={inputClass(!formData.subject && isSubmitting)}
              >
                <option value="">Select a topic...</option>
                {["Booking Issue", "Payment Problem", "Cancellation / Refund", "Doctor / Hospital Complaint", "Lab Test Issue", "Account Problem", "Technical Issue", "Feedback / Suggestion", "Other"].map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Message <span className="text-red-500">*</span>
              </label>
              <textarea
                value={formData.message}
                onChange={(e) => setFormData((p) => ({ ...p, message: e.target.value }))}
                rows={4}
                placeholder="Describe your issue or query in detail..."
                className={inputClass(false) + " resize-none"}
              />
            </div>
            <div className="flex justify-end">
              <motion.button
                type="submit"
                disabled={isSubmitting || !formData.subject || !formData.message}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-60"
                style={{ background: "linear-gradient(135deg, #0EA5E9, #0284C7)", boxShadow: "0 4px 12px rgba(14,165,233,0.3)" }}
              >
                {isSubmitting ? <Loader2 size={15} className="animate-spin" /> : <MessageCircle size={15} />}
                {isSubmitting ? "Sending..." : "Send Message"}
              </motion.button>
            </div>
          </form>
        )}
      </div>

      <div className="bg-white rounded-2xl p-6" style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
        <h2 className="font-bold text-slate-800 mb-5">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {[
            { q: "How do I cancel a booking?",          a: "You can view your bookings in the consultation history and contact the hospital admin or StatBook support for cancellations." },
            { q: "Is my payment secure on StatBook?",   a: "Yes! All payments are processed through Razorpay, which is PCI-DSS compliant and uses bank-grade encryption." },
            { q: "How do I get a refund?",              a: "Refunds for cancelled consultations are processed within 5-7 business days to your original payment method." },
            { q: "Can I book for a family member?",     a: "Yes! Add family members in the Family Members tab and select them during booking." },
            { q: "What if I miss my appointment?",      a: "Please contact the hospital admin through StatBook to reschedule. No-show policies vary by hospital." },
            { q: "How do I track my lab test report?",  a: "Go to Profile → Lab Orders tab to see real-time status of your lab tests from Order Placed to Report Ready." },
          ].map((faq, i) => (
            <motion.div
              key={faq.q}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="p-4 rounded-xl border border-slate-100"
              style={{ backgroundColor: "#F8FAFC" }}
            >
              <p className="text-sm font-bold text-slate-800 mb-1.5">{faq.q}</p>
              <p className="text-xs text-slate-500 leading-relaxed">{faq.a}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ── Main Profile Page ─────────────────────────────────────────────────────────

export default function UserProfilePage() {
  const [activeTab, setActiveTab] = useState("profile");
  const [userData,  setUserData]  = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [toast,     setToast]     = useState(null);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const fetchUser = useCallback(async () => {
    setIsLoading(true);
    try {
      const res  = await fetch("/api/user/profile", { credentials: "include", cache: "no-store" });
      const data = await res.json();
      if (data.success) setUserData(data.user);
    } catch (err) {
      console.error("[StatBook] Profile fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchUser(); }, [fetchUser]);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 flex flex-col items-center gap-4">
        <RefreshCw size={28} color="#0EA5E9" className="animate-spin" />
        <p className="text-slate-500 text-sm">Loading your profile...</p>
      </div>
    );
  }

  return (
    <motion.div
      className="max-w-4xl mx-auto px-4 md:px-6 py-8"
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      {/* Profile header */}
      <motion.div
        className="rounded-3xl p-6 md:p-8 mb-8 relative overflow-hidden"
        style={{ background: "linear-gradient(135deg, #0F172A, #1E3A5F)", boxShadow: "0 8px 32px rgba(15,23,42,0.25)" }}
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-10 blur-3xl pointer-events-none" style={{ backgroundColor: "#0EA5E9" }} />
        <div className="relative z-10 flex items-center gap-5">
          <div
            className="w-20 h-20 rounded-2xl overflow-hidden flex items-center justify-center text-white text-2xl font-bold flex-shrink-0 shadow-xl"
            style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
          >
            {userData?.avatar ? (
              <img src={userData.avatar} alt={userData.name} className="w-full h-full object-cover" />
            ) : (
              getInitials(userData?.name ?? "U")
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-white">{userData?.name ?? "Patient"}</h1>
            <p className="text-slate-400 text-sm mt-0.5">{userData?.email}</p>
            <div className="flex flex-wrap items-center gap-3 mt-2">
              <span className="text-xs font-semibold text-sky-400 font-mono">{userData?.userId}</span>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ backgroundColor: "rgba(16,185,129,0.2)", color: "#34D399" }}>
                ✓ Active
              </span>
            </div>
          </div>
          <div className="hidden sm:flex flex-col items-end gap-3">
            <div className="text-right">
              <p className="text-2xl font-bold text-white">{userData?._count?.consultations ?? 0}</p>
              <p className="text-xs text-slate-400">Consultations</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-emerald-400">{userData?._count?.labOrders ?? 0}</p>
              <p className="text-xs text-slate-400">Lab Orders</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Tab navigation */}
      <div className="flex overflow-x-auto gap-1 mb-6 pb-1" style={{ scrollbarWidth: "none" }}>
        {TABS.map((tab) => (
          <motion.button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`
              flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold
              whitespace-nowrap transition-all flex-shrink-0
              ${activeTab === tab.key
                ? "text-white shadow-md"
                : "text-slate-600 border border-slate-200 hover:border-sky-300"}
            `}
            style={
              activeTab === tab.key
                ? { background: "linear-gradient(135deg, #0EA5E9, #0284C7)" }
                : {}
            }
          >
            <tab.icon size={15} />
            {tab.label}
          </motion.button>
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        {activeTab === "profile" && (
          <ProfileTab key="profile" userData={userData} onSuccess={fetchUser} showToast={showToast} />
        )}
        {activeTab === "family" && (
          <FamilyTab key="family" userData={userData} onSuccess={fetchUser} showToast={showToast} />
        )}
        {activeTab === "history" && (
          <HistoryTab key="history" showToast={showToast} />
        )}
        {activeTab === "laborders" && (
          <LabOrdersTab key="laborders" showToast={showToast} />
        )}
        {activeTab === "contact" && (
          <ContactTab key="contact" />
        )}
      </AnimatePresence>

      <Toast toast={toast} />
    </motion.div>
  );
}