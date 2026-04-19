/**
 * @fileoverview Add Hospital Modal — Complete with ImageUpload component
 * React Hook Form + Zod validation + Server-side Cloudinary logo upload
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  X,
  Hospital,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import ImageUpload from "@/components/shared/ImageUpload";

// ── Zod Schema ────────────────────────────────────────────────────────────────

const addHospitalSchema = z
  .object({
    name: z.string().min(2, "Hospital name must be at least 2 characters"),
    locationLink: z.string().url("Please enter a valid Google Maps URL"),
    address: z.string().min(5, "Address must be at least 5 characters"),
    city: z.string().min(2, "City is required"),
    district: z.string().min(2, "District is required"),
    state: z.string().min(2, "State is required"),
    email: z.string().email("Please enter a valid email address"),
    phone: z
      .string()
      .regex(
        /^[6-9]\d{9}$/,
        "Please enter a valid 10-digit Indian mobile number"
      ),
    openingTime: z.string().min(1, "Opening time is required"),
    closingTime: z.string().min(1, "Closing time is required"),
    type: z.string().min(1, "Hospital type is required"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm the password"),
    website: z
      .string()
      .url("Please enter a valid URL")
      .optional()
      .or(z.literal("")),
    onlineConsult: z.boolean().default(false),
    description: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

// ── Constants ─────────────────────────────────────────────────────────────────

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Delhi",
  "Jammu & Kashmir",
  "Ladakh",
  "Puducherry",
  "Chandigarh",
];

const HOSPITAL_TYPES = [
  "Government",
  "Private",
  "Trust",
  "Clinic",
  "Multispecialty",
  "Super Specialty",
  "Nursing Home",
  "Diagnostic Center",
];

// ── Form Field Component ──────────────────────────────────────────────────────

function FormField({ label, required, error, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      <AnimatePresence>
        {error && (
          <motion.p
            className="mt-1 text-xs text-red-600 flex items-center gap-1"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <AlertCircle size={11} />
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

const inputClass = (hasError) =>
  `w-full px-3.5 py-2.5 text-sm border rounded-xl bg-white transition-all outline-none
  placeholder:text-slate-400
  ${
    hasError
      ? "border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-100"
      : "border-slate-200 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
  }`;

function SectionTitle({ title }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div
        className="h-4 w-1 rounded-full"
        style={{ backgroundColor: "#0EA5E9" }}
      />
      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
        {title}
      </p>
    </div>
  );
}

// ── Main Modal ────────────────────────────────────────────────────────────────

export default function AddHospitalModal({ isOpen, onClose, onSuccess }) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [logoUrl, setLogoUrl] = useState(null);
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
    setValue,
  } = useForm({
    resolver: zodResolver(addHospitalSchema),
    defaultValues: {
      onlineConsult: false,
    },
  });

  const onlineConsultValue = watch("onlineConsult");

  // ── Form submit ─────────────────────────────────────────────────────────────

  const onSubmit = async (data) => {
    setServerError("");

    try {
      const payload = {
        name: data.name,
        locationLink: data.locationLink,
        address: data.address,
        city: data.city,
        district: data.district,
        state: data.state,
        email: data.email,
        phone: data.phone,
        timings: {
          opening: data.openingTime,
          closing: data.closingTime,
        },
        type: data.type,
        password: data.password,
        website: data.website || null,
        onlineConsult: data.onlineConsult,
        description: data.description || null,
        logo: logoUrl || null,
      };

      const res = await fetch("/api/super-admin/hospitals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const result = await res.json();

      if (!result.success) {
        setServerError(result.error ?? "Failed to add hospital");
        return;
      }

      reset();
      setLogoUrl(null);
      onSuccess?.();
      onClose();
    } catch (err) {
      setServerError("Network error. Please try again.");
    }
  };

  const handleClose = () => {
    reset();
    setLogoUrl(null);
    setServerError("");
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />

          {/* Modal */}
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div
                className="flex items-center justify-between px-6 py-4 border-b border-slate-100 flex-shrink-0"
                style={{
                  background: "linear-gradient(135deg, #0F172A, #1E293B)",
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: "rgba(14,165,233,0.2)" }}
                  >
                    <Hospital size={18} color="#0EA5E9" />
                  </div>
                  <div>
                    <h2 className="text-white font-bold text-base">
                      Add New Hospital
                    </h2>
                    <p className="text-slate-400 text-xs">
                      Register a hospital on StatBook
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleClose}
                  className="text-slate-400 hover:text-white transition-colors p-1"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Scrollable form body */}
              <div className="flex-1 overflow-y-auto p-6">
                {/* Server error */}
                {serverError && (
                  <motion.div
                    className="mb-4 flex items-start gap-3 p-3.5 rounded-xl bg-red-50 border border-red-200"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <AlertCircle
                      size={16}
                      color="#DC2626"
                      className="flex-shrink-0 mt-0.5"
                    />
                    <p className="text-red-700 text-sm">{serverError}</p>
                  </motion.div>
                )}

                <form
                  id="add-hospital-form"
                  onSubmit={handleSubmit(onSubmit)}
                  noValidate
                >
                  {/* ── Section: Basic Info ────────────────────────────── */}
                  <SectionTitle title="Basic Information" />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                    <div className="md:col-span-2">
                      <FormField
                        label="Hospital Name"
                        required
                        error={errors.name?.message}
                      >
                        <input
                          {...register("name")}
                          placeholder="e.g. Apollo Hospitals Chennai"
                          className={inputClass(!!errors.name)}
                        />
                      </FormField>
                    </div>

                    <FormField
                      label="Hospital Type"
                      required
                      error={errors.type?.message}
                    >
                      <select
                        {...register("type")}
                        className={inputClass(!!errors.type)}
                      >
                        <option value="">Select type...</option>
                        {HOSPITAL_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </FormField>

                    <FormField
                      label="Website"
                      error={errors.website?.message}
                    >
                      <input
                        {...register("website")}
                        placeholder="https://hospital.com"
                        className={inputClass(!!errors.website)}
                      />
                    </FormField>
                  </div>

                  {/* ── Section: Location ──────────────────────────────── */}
                  <SectionTitle title="Location Details" />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                    <div className="md:col-span-2">
                      <FormField
                        label="Google Maps Location Link"
                        required
                        error={errors.locationLink?.message}
                      >
                        <input
                          {...register("locationLink")}
                          placeholder="https://maps.google.com/..."
                          className={inputClass(!!errors.locationLink)}
                        />
                      </FormField>
                    </div>

                    <div className="md:col-span-2">
                      <FormField
                        label="Full Address"
                        required
                        error={errors.address?.message}
                      >
                        <input
                          {...register("address")}
                          placeholder="Street address, landmark..."
                          className={inputClass(!!errors.address)}
                        />
                      </FormField>
                    </div>

                    <FormField
                      label="City"
                      required
                      error={errors.city?.message}
                    >
                      <input
                        {...register("city")}
                        placeholder="Chennai"
                        className={inputClass(!!errors.city)}
                      />
                    </FormField>

                    <FormField
                      label="District"
                      required
                      error={errors.district?.message}
                    >
                      <input
                        {...register("district")}
                        placeholder="Chennai"
                        className={inputClass(!!errors.district)}
                      />
                    </FormField>

                    <FormField
                      label="State"
                      required
                      error={errors.state?.message}
                    >
                      <select
                        {...register("state")}
                        className={inputClass(!!errors.state)}
                      >
                        <option value="">Select state...</option>
                        {INDIAN_STATES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </FormField>
                  </div>

                  {/* ── Section: Contact ───────────────────────────────── */}
                  <SectionTitle title="Contact Details" />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                    <FormField
                      label="Email Address"
                      required
                      error={errors.email?.message}
                    >
                      <input
                        {...register("email")}
                        type="email"
                        placeholder="hospital@example.com"
                        className={inputClass(!!errors.email)}
                      />
                    </FormField>

                    <FormField
                      label="Phone Number"
                      required
                      error={errors.phone?.message}
                    >
                      <input
                        {...register("phone")}
                        placeholder="9876543210"
                        maxLength={10}
                        className={inputClass(!!errors.phone)}
                      />
                    </FormField>
                  </div>

                  {/* ── Section: Timings ───────────────────────────────── */}
                  <SectionTitle title="Working Hours" />
                  <div className="grid grid-cols-2 gap-4 mb-5">
                    <FormField
                      label="Opening Time"
                      required
                      error={errors.openingTime?.message}
                    >
                      <input
                        {...register("openingTime")}
                        type="time"
                        className={inputClass(!!errors.openingTime)}
                      />
                    </FormField>

                    <FormField
                      label="Closing Time"
                      required
                      error={errors.closingTime?.message}
                    >
                      <input
                        {...register("closingTime")}
                        type="time"
                        className={inputClass(!!errors.closingTime)}
                      />
                    </FormField>
                  </div>

                  {/* ── Section: Login Credentials ─────────────────────── */}
                  <SectionTitle title="Login Credentials" />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                    <FormField
                      label="Password"
                      required
                      error={errors.password?.message}
                    >
                      <div className="relative">
                        <input
                          {...register("password")}
                          type={showPassword ? "text" : "password"}
                          placeholder="Min. 8 characters"
                          className={
                            inputClass(!!errors.password) + " pr-10"
                          }
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((p) => !p)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          {showPassword ? (
                            <EyeOff size={16} />
                          ) : (
                            <Eye size={16} />
                          )}
                        </button>
                      </div>
                    </FormField>

                    <FormField
                      label="Confirm Password"
                      required
                      error={errors.confirmPassword?.message}
                    >
                      <div className="relative">
                        <input
                          {...register("confirmPassword")}
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="Re-enter password"
                          className={
                            inputClass(!!errors.confirmPassword) + " pr-10"
                          }
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((p) => !p)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          {showConfirmPassword ? (
                            <EyeOff size={16} />
                          ) : (
                            <Eye size={16} />
                          )}
                        </button>
                      </div>
                    </FormField>
                  </div>

                  {/* ── Section: Settings ──────────────────────────────── */}
                  <SectionTitle title="Settings" />
                  <div className="mb-5 space-y-4">
                    {/* Online Consultation Toggle */}
                    <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
                      <div>
                        <p className="text-sm font-semibold text-slate-700">
                          Online Consultation
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Allow doctors to take online video consultations
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setValue("onlineConsult", !onlineConsultValue)
                        }
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                          onlineConsultValue
                            ? "bg-emerald-500"
                            : "bg-slate-300"
                        }`}
                      >
                        <motion.span
                          className="inline-block h-4 w-4 rounded-full bg-white shadow"
                          animate={{ x: onlineConsultValue ? 22 : 4 }}
                          transition={{
                            type: "spring",
                            stiffness: 500,
                            damping: 30,
                          }}
                        />
                      </button>
                    </div>

                    {/* Description */}
                    <FormField
                      label="Description"
                      error={errors.description?.message}
                    >
                      <textarea
                        {...register("description")}
                        rows={3}
                        placeholder="Brief description about the hospital..."
                        className={
                          inputClass(!!errors.description) + " resize-none"
                        }
                      />
                    </FormField>
                  </div>

                  {/* ── Section: Logo Upload ────────────────────────────── */}
                  <SectionTitle title="Hospital Logo" />
                  <div className="mb-2 flex flex-col items-center">
                    <ImageUpload
                      uploadType="hospital_logo"
                      currentUrl={logoUrl}
                      onUploadSuccess={({ url }) => {
                        setLogoUrl(url);
                      }}
                      onUploadError={(err) => {
                        setServerError(
                          `Logo upload failed: ${err}. You can still add the hospital without a logo.`
                        );
                      }}
                      shape="square"
                      size={130}
                      sublabel="JPG, PNG, WebP up to 5MB (optional)"
                    />

                    {logoUrl && (
                      <motion.div
                        className="mt-3 flex items-center gap-2 text-xs text-emerald-600 font-semibold"
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                      >
                        <CheckCircle2 size={13} />
                        Logo uploaded successfully
                      </motion.div>
                    )}
                  </div>
                </form>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50 flex-shrink-0">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 border border-slate-200 hover:bg-slate-100 transition-all"
                >
                  Cancel
                </button>
                <motion.button
                  type="submit"
                  form="add-hospital-form"
                  disabled={isSubmitting}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-70"
                  style={{
                    background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
                    boxShadow: "0 4px 12px rgba(14,165,233,0.3)",
                  }}
                >
                  {isSubmitting && (
                    <Loader2 size={15} className="animate-spin" />
                  )}
                  {isSubmitting ? "Adding Hospital..." : "Add Hospital"}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}