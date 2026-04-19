/**
 * @fileoverview Add Doctor Multi-Step Modal — Complete with ImageUpload
 * 5-step animated form. React Hook Form + Zod + Server-side Cloudinary upload.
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
  Stethoscope,
  ChevronRight,
  ChevronLeft,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import ImageUpload from "@/components/shared/ImageUpload";

// ── Zod Schemas per step ──────────────────────────────────────────────────────

const step1Schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  specializations: z
    .array(z.string())
    .min(1, "Select at least one specialization"),
  experience: z
    .number({ invalid_type_error: "Experience must be a number" })
    .min(0, "Cannot be negative")
    .max(60),
  bloodGroup: z.string().min(1, "Blood group is required"),
});

const step2Schema = z.object({
  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Enter valid 10-digit number"),
  email: z.string().email("Enter valid email"),
  address: z.string().min(5, "Address is required"),
  qualification: z.string().min(2, "Qualification is required"),
});

const step3Schema = z.object({
  dutyType: z.enum(["full_day", "interval"]),
  dutyStart: z.string().optional(),
  dutyEnd: z.string().optional(),
});

const step4Schema = z
  .object({
    consultationFee: z
      .number({ invalid_type_error: "Fee must be a number" })
      .min(1, "Fee must be at least ₹1"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

// ── Constants ─────────────────────────────────────────────────────────────────

const SPECIALIZATIONS = [
  "General Medicine",
  "Cardiology",
  "Neurology",
  "Orthopedics",
  "Pediatrics",
  "Gynecology",
  "Dermatology",
  "Ophthalmology",
  "ENT",
  "Psychiatry",
  "Oncology",
  "Urology",
  "Nephrology",
  "Gastroenterology",
  "Pulmonology",
  "Endocrinology",
  "Rheumatology",
  "Dentistry",
  "Radiology",
  "Anesthesiology",
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const STEP_SCHEMAS = [
  step1Schema,
  step2Schema,
  step3Schema,
  step4Schema,
];

const STEPS = [
  { title: "Basic Info", desc: "Name, specialization & experience" },
  { title: "Contact", desc: "Phone, email & address" },
  { title: "Duty Hours", desc: "Working schedule" },
  { title: "Credentials", desc: "Fee & login password" },
  { title: "Photo", desc: "Profile picture (optional)" },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

const inputClass = (hasError) =>
  `w-full px-3.5 py-2.5 text-sm border rounded-xl bg-white transition-all outline-none placeholder:text-slate-400
  ${
    hasError
      ? "border-red-300 focus:ring-2 focus:ring-red-100"
      : "border-slate-200 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
  }`;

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

// ── Step Progress Bar ─────────────────────────────────────────────────────────

function StepBar({ currentStep, totalSteps }) {
  return (
    <div className="flex items-center gap-0">
      {Array.from({ length: totalSteps }, (_, i) => (
        <div key={i} className="flex items-center flex-1">
          <div
            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-all duration-300 ${
              i < currentStep
                ? "bg-emerald-500 text-white"
                : i === currentStep
                ? "text-white"
                : "bg-slate-200 text-slate-400"
            }`}
            style={
              i === currentStep
                ? {
                    background:
                      "linear-gradient(135deg, #0EA5E9, #0284C7)",
                  }
                : {}
            }
          >
            {i < currentStep ? <CheckCircle2 size={14} /> : i + 1}
          </div>
          {i < totalSteps - 1 && (
            <div
              className="flex-1 h-0.5 mx-1 transition-all duration-300"
              style={{
                backgroundColor: i < currentStep ? "#10B981" : "#E2E8F0",
              }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

// ── Slide Variants ────────────────────────────────────────────────────────────

const slideVariants = {
  enterFromRight: { x: 60, opacity: 0 },
  enterFromLeft: { x: -60, opacity: 0 },
  center: {
    x: 0,
    opacity: 1,
    transition: { duration: 0.25 },
  },
  exitToLeft: { x: -60, opacity: 0, transition: { duration: 0.25 } },
  exitToRight: { x: 60, opacity: 0, transition: { duration: 0.25 } },
};

// ── Main Modal ────────────────────────────────────────────────────────────────

export default function AddDoctorModal({ isOpen, onClose, onSuccess }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState("right");
  const [formData, setFormData] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    getValues,
    reset,
    trigger,
  } = useForm({
    resolver: zodResolver(STEP_SCHEMAS[currentStep] ?? step1Schema),
    defaultValues: {
      dutyType: "full_day",
      specializations: [],
    },
  });

  const dutyType = watch("dutyType");
  const selectedSpecs = watch("specializations") ?? [];

  const handleClose = () => {
    reset();
    setCurrentStep(0);
    setFormData({});
    setPhotoUrl(null);
    setServerError("");
    onClose();
  };

  // ── Next step ───────────────────────────────────────────────────────────────

  const handleNext = async () => {
    const valid = await trigger();
    if (!valid) return;
    const stepData = getValues();
    setFormData((prev) => ({ ...prev, ...stepData }));
    setDirection("right");
    setCurrentStep((prev) => prev + 1);
  };

  // ── Previous step ───────────────────────────────────────────────────────────

  const handlePrev = () => {
    setDirection("left");
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  // ── Toggle specialization ───────────────────────────────────────────────────

  const toggleSpec = (spec) => {
    const current = selectedSpecs ?? [];
    if (current.includes(spec)) {
      setValue(
        "specializations",
        current.filter((s) => s !== spec)
      );
    } else {
      setValue("specializations", [...current, spec]);
    }
  };

  // ── Final submit ────────────────────────────────────────────────────────────

  const handleFinalSubmit = async () => {
    setIsSubmitting(true);
    setServerError("");

    try {
      const payload = {
        ...formData,
        photo: photoUrl || null,
        consultationFee: Number(formData.consultationFee),
        experience: Number(formData.experience),
      };

      const res = await fetch("/api/hospital-admin/doctors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const result = await res.json();

      if (!result.success) {
        setServerError(result.error ?? "Failed to add doctor");
        setIsSubmitting(false);
        return;
      }

      onSuccess?.();
      handleClose();
    } catch (err) {
      setServerError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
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
            onClick={handleClose}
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
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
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
                    <Stethoscope size={18} color="#0EA5E9" />
                  </div>
                  <div>
                    <h2 className="text-white font-bold">Add New Doctor</h2>
                    <p className="text-slate-400 text-xs">
                      Step {currentStep + 1} of {STEPS.length} —{" "}
                      {STEPS[currentStep]?.title}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleClose}
                  className="text-slate-400 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Step bar */}
              <div className="px-6 pt-4 pb-2 flex-shrink-0">
                <StepBar
                  currentStep={currentStep}
                  totalSteps={STEPS.length}
                />
                <p className="text-xs text-slate-400 mt-2">
                  {STEPS[currentStep]?.desc}
                </p>
              </div>

              {/* Form area */}
              <div className="flex-1 overflow-y-auto px-6 py-4">
                {serverError && (
                  <motion.div
                    className="mb-4 flex items-start gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <AlertCircle size={15} color="#DC2626" />
                    <p className="text-red-700 text-sm">{serverError}</p>
                  </motion.div>
                )}

                <AnimatePresence mode="wait">
                  {/* ── Step 1: Basic Info ───────────────────────────── */}
                  {currentStep === 0 && (
                    <motion.div
                      key="step1"
                      initial="enterFromRight"
                      animate="center"
                      exit="exitToLeft"
                      variants={slideVariants}
                      className="space-y-4"
                    >
                      <FormField
                        label="Full Name"
                        required
                        error={errors.name?.message}
                      >
                        <input
                          {...register("name")}
                          placeholder="Dr. Arjun Sharma"
                          className={inputClass(!!errors.name)}
                        />
                      </FormField>

                      <FormField
                        label="Specializations"
                        required
                        error={errors.specializations?.message}
                      >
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
                        {selectedSpecs.length > 0 && (
                          <p className="text-xs text-emerald-600 mt-1">
                            Selected: {selectedSpecs.join(", ")}
                          </p>
                        )}
                      </FormField>

                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          label="Experience (years)"
                          required
                          error={errors.experience?.message}
                        >
                          <input
                            {...register("experience", {
                              valueAsNumber: true,
                            })}
                            type="number"
                            min={0}
                            max={60}
                            placeholder="5"
                            className={inputClass(!!errors.experience)}
                          />
                        </FormField>

                        <FormField
                          label="Blood Group"
                          required
                          error={errors.bloodGroup?.message}
                        >
                          <select
                            {...register("bloodGroup")}
                            className={inputClass(!!errors.bloodGroup)}
                          >
                            <option value="">Select...</option>
                            {BLOOD_GROUPS.map((b) => (
                              <option key={b} value={b}>
                                {b}
                              </option>
                            ))}
                          </select>
                        </FormField>
                      </div>
                    </motion.div>
                  )}

                  {/* ── Step 2: Contact ──────────────────────────────── */}
                  {currentStep === 1 && (
                    <motion.div
                      key="step2"
                      initial={
                        direction === "right"
                          ? "enterFromRight"
                          : "enterFromLeft"
                      }
                      animate="center"
                      exit={
                        direction === "right"
                          ? "exitToLeft"
                          : "exitToRight"
                      }
                      variants={slideVariants}
                      className="space-y-4"
                    >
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

                      <FormField
                        label="Email Address"
                        required
                        error={errors.email?.message}
                      >
                        <input
                          {...register("email")}
                          type="email"
                          placeholder="doctor@example.com"
                          className={inputClass(!!errors.email)}
                        />
                      </FormField>

                      <FormField
                        label="Address"
                        required
                        error={errors.address?.message}
                      >
                        <textarea
                          {...register("address")}
                          rows={2}
                          placeholder="Full address..."
                          className={
                            inputClass(!!errors.address) + " resize-none"
                          }
                        />
                      </FormField>

                      <FormField
                        label="Qualification"
                        required
                        error={errors.qualification?.message}
                      >
                        <input
                          {...register("qualification")}
                          placeholder="MBBS, MD - Cardiology"
                          className={inputClass(!!errors.qualification)}
                        />
                      </FormField>
                    </motion.div>
                  )}

                  {/* ── Step 3: Duty Hours ───────────────────────────── */}
                  {currentStep === 2 && (
                    <motion.div
                      key="step3"
                      initial={
                        direction === "right"
                          ? "enterFromRight"
                          : "enterFromLeft"
                      }
                      animate="center"
                      exit={
                        direction === "right"
                          ? "exitToLeft"
                          : "exitToRight"
                      }
                      variants={slideVariants}
                      className="space-y-4"
                    >
                      <FormField
                        label="Duty Type"
                        required
                        error={errors.dutyType?.message}
                      >
                        <div className="grid grid-cols-2 gap-3">
                          {[
                            {
                              value: "full_day",
                              label: "Full Day",
                              desc: "9 AM – 6 PM",
                            },
                            {
                              value: "interval",
                              label: "Custom Hours",
                              desc: "Set your own",
                            },
                          ].map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() =>
                                setValue("dutyType", opt.value)
                              }
                              className={`p-3 rounded-xl border text-left transition-all ${
                                dutyType === opt.value
                                  ? "border-sky-400 bg-sky-50"
                                  : "border-slate-200 hover:border-sky-300"
                              }`}
                            >
                              <p
                                className={`text-sm font-semibold ${
                                  dutyType === opt.value
                                    ? "text-sky-700"
                                    : "text-slate-700"
                                }`}
                              >
                                {opt.label}
                              </p>
                              <p className="text-xs text-slate-400 mt-0.5">
                                {opt.desc}
                              </p>
                            </button>
                          ))}
                        </div>
                      </FormField>

                      {dutyType === "interval" && (
                        <motion.div
                          className="grid grid-cols-2 gap-4"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                        >
                          <FormField
                            label="Duty Start"
                            error={errors.dutyStart?.message}
                          >
                            <input
                              {...register("dutyStart")}
                              type="time"
                              className={inputClass(!!errors.dutyStart)}
                            />
                          </FormField>
                          <FormField
                            label="Duty End"
                            error={errors.dutyEnd?.message}
                          >
                            <input
                              {...register("dutyEnd")}
                              type="time"
                              className={inputClass(!!errors.dutyEnd)}
                            />
                          </FormField>
                        </motion.div>
                      )}
                    </motion.div>
                  )}

                  {/* ── Step 4: Credentials ──────────────────────────── */}
                  {currentStep === 3 && (
                    <motion.div
                      key="step4"
                      initial={
                        direction === "right"
                          ? "enterFromRight"
                          : "enterFromLeft"
                      }
                      animate="center"
                      exit={
                        direction === "right"
                          ? "exitToLeft"
                          : "exitToRight"
                      }
                      variants={slideVariants}
                      className="space-y-4"
                    >
                      <FormField
                        label="Consultation Fee (₹)"
                        required
                        error={errors.consultationFee?.message}
                      >
                        <input
                          {...register("consultationFee", {
                            valueAsNumber: true,
                          })}
                          type="number"
                          min={1}
                          placeholder="500"
                          className={inputClass(!!errors.consultationFee)}
                        />
                      </FormField>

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
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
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
                            type={
                              showConfirmPassword ? "text" : "password"
                            }
                            placeholder="Re-enter password"
                            className={
                              inputClass(!!errors.confirmPassword) + " pr-10"
                            }
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setShowConfirmPassword((p) => !p)
                            }
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                          >
                            {showConfirmPassword ? (
                              <EyeOff size={16} />
                            ) : (
                              <Eye size={16} />
                            )}
                          </button>
                        </div>
                      </FormField>
                    </motion.div>
                  )}

                  {/* ── Step 5: Photo ────────────────────────────────── */}
                  {currentStep === 4 && (
                    <motion.div
                      key="step5"
                      initial={
                        direction === "right"
                          ? "enterFromRight"
                          : "enterFromLeft"
                      }
                      animate="center"
                      exit={
                        direction === "right"
                          ? "exitToLeft"
                          : "exitToRight"
                      }
                      variants={slideVariants}
                      className="flex flex-col items-center gap-5"
                    >
                      <div className="text-center">
                        <p className="text-sm font-semibold text-slate-700">
                          Upload Doctor&apos;s Profile Photo
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          A professional photo helps patients identify
                          their doctor
                        </p>
                      </div>

                      {/* ImageUpload component */}
                      <ImageUpload
                        uploadType="doctor_photo"
                        currentUrl={photoUrl}
                        onUploadSuccess={({ url }) => {
                          setPhotoUrl(url);
                        }}
                        onUploadError={(err) => {
                          setServerError(
                            `Photo upload failed: ${err}. You can still add the doctor without a photo.`
                          );
                        }}
                        shape="circle"
                        size={130}
                        sublabel="JPG, PNG, WebP up to 5MB (optional)"
                      />

                      {photoUrl && (
                        <motion.div
                          className="flex items-center gap-2 text-xs text-emerald-600 font-semibold"
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                        >
                          <CheckCircle2 size={13} />
                          Photo uploaded successfully
                        </motion.div>
                      )}

                      {/* Summary card */}
                      <div
                        className="w-full p-4 rounded-xl"
                        style={{
                          background:
                            "linear-gradient(135deg, rgba(14,165,233,0.05), rgba(16,185,129,0.05))",
                          border: "1px solid rgba(14,165,233,0.15)",
                        }}
                      >
                        <p className="text-xs font-bold text-slate-600 mb-3 uppercase tracking-wider">
                          Summary
                        </p>
                        <div className="space-y-1.5 text-xs text-slate-500">
                          {[
                            { label: "Name", value: formData.name },
                            {
                              label: "Specializations",
                              value:
                                formData.specializations?.join(", ") ||
                                selectedSpecs.join(", "),
                            },
                            {
                              label: "Experience",
                              value: formData.experience
                                ? `${formData.experience} years`
                                : "—",
                            },
                            {
                              label: "Consultation Fee",
                              value: formData.consultationFee
                                ? `₹${formData.consultationFee}`
                                : "—",
                            },
                            { label: "Phone", value: formData.phone },
                            { label: "Email", value: formData.email },
                            {
                              label: "Duty Type",
                              value:
                                formData.dutyType === "full_day"
                                  ? "Full Day (9AM–6PM)"
                                  : `Custom: ${formData.dutyStart} – ${formData.dutyEnd}`,
                            },
                          ].map((item) => (
                            <div
                              key={item.label}
                              className="flex gap-2 flex-wrap"
                            >
                              <span className="text-slate-400 min-w-[100px]">
                                {item.label}:
                              </span>
                              <span className="font-semibold text-slate-700 break-all">
                                {item.value || "—"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Footer nav */}
              <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50 flex-shrink-0">
                <button
                  type="button"
                  onClick={currentStep === 0 ? handleClose : handlePrev}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-slate-600 hover:bg-slate-100"
                >
                  <ChevronLeft size={15} />
                  {currentStep === 0 ? "Cancel" : "Back"}
                </button>

                {currentStep < STEPS.length - 1 ? (
                  <motion.button
                    type="button"
                    onClick={handleNext}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
                    style={{
                      background:
                        "linear-gradient(135deg, #0EA5E9, #0284C7)",
                    }}
                  >
                    Next
                    <ChevronRight size={15} />
                  </motion.button>
                ) : (
                  <motion.button
                    type="button"
                    onClick={handleFinalSubmit}
                    disabled={isSubmitting}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-70"
                    style={{
                      background:
                        "linear-gradient(135deg, #10B981, #059669)",
                      boxShadow: "0 4px 12px rgba(16,185,129,0.3)",
                    }}
                  >
                    {isSubmitting && (
                      <Loader2 size={15} className="animate-spin" />
                    )}
                    {isSubmitting ? "Adding Doctor..." : "Add Doctor"}
                  </motion.button>
                )}
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}