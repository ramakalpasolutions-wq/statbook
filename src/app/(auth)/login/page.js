/**
 * @fileoverview StatBook Login Page
 * Role-based authentication — user never selects their role manually.
 * System detects role from DB and redirects automatically.
 * After login, respects ?redirect param (e.g. from "Book Now" click).
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Eye, EyeOff, Mail, Lock, AlertCircle,
  CheckCircle2, ArrowRight, Stethoscope,
  Shield, Clock, Heart, RefreshCw,
} from "lucide-react";
import StatBookLogo from "@/components/shared/StatBookLogo";

// ── Zod Schema ────────────────────────────────────────────────────────────────

const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Please enter a valid email address"),
  password: z
    .string()
    .min(1, "Password is required")
    .min(6, "Password must be at least 6 characters"),
});

// ── Animation Variants ────────────────────────────────────────────────────────

const pageVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.6 } },
  exit:    { opacity: 0, transition: { duration: 0.3 } },
};

const cardVariants = {
  initial: { opacity: 0, y: 40, scale: 0.97 },
  animate: {
    opacity: 1, y: 0, scale: 1,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
};

const leftPanelVariants = {
  initial: { opacity: 0, x: -40 },
  animate: {
    opacity: 1, x: 0,
    transition: { duration: 0.6, delay: 0.2, ease: "easeOut" },
  },
};

const featureItemVariants = {
  initial: { opacity: 0, x: -20 },
  animate: (i) => ({
    opacity: 1, x: 0,
    transition: { delay: 0.4 + i * 0.12, duration: 0.4 },
  }),
};

const formVariants = {
  initial: { opacity: 0, x: 20 },
  animate: {
    opacity: 1, x: 0,
    transition: { duration: 0.5, delay: 0.3 },
  },
};

const alertVariants = {
  initial: { opacity: 0, y: -10, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.3 } },
  exit:    { opacity: 0, y: -10, scale: 0.97, transition: { duration: 0.2 } },
};

const buttonVariants = {
  rest:  { scale: 1 },
  hover: { scale: 1.02 },
  tap:   { scale: 0.98 },
};

const floatingVariants = {
  animate: {
    y: [0, -12, 0],
    transition: { duration: 3.5, repeat: Infinity, ease: "easeInOut" },
  },
};

// ── Constants ─────────────────────────────────────────────────────────────────

const features = [
  {
    icon:  Stethoscope,
    title: "Instant Doctor Booking",
    desc:  "Book appointments with top doctors in seconds",
    color: "#0EA5E9",
  },
  {
    icon:  Heart,
    title: "Lab Tests at Home",
    desc:  "Order lab tests with doorstep sample collection",
    color: "#10B981",
  },
  {
    icon:  Clock,
    title: "Real-time Slots",
    desc:  "Live availability with no double-booking guarantee",
    color: "#F59E0B",
  },
  {
    icon:  Shield,
    title: "100% Secure Payments",
    desc:  "Razorpay-powered UPI, cards & net banking",
    color: "#8B5CF6",
  },
];

const roleDisplayNames = {
  super_admin:    "Super Admin",
  hospital_admin: "Hospital Admin",
  doctor_admin:   "Doctor",
  lab_admin:      "Lab Admin",
  user:           "Patient",
};

// ─────────────────────────────────────────────────────────────────────────────
// FLOATING PARTICLES
// ─────────────────────────────────────────────────────────────────────────────

function FloatingParticles() {
  const particles = [
    { id: 0, size: 40, color: "#0EA5E9", opacity: 0.06, duration: 4,   delay: 0,   x: "8%",  y: "10%" },
    { id: 1, size: 60, color: "#10B981", opacity: 0.05, duration: 5,   delay: 1,   x: "85%", y: "20%" },
    { id: 2, size: 80, color: "#F59E0B", opacity: 0.04, duration: 6,   delay: 2,   x: "15%", y: "80%" },
    { id: 3, size: 50, color: "#0EA5E9", opacity: 0.07, duration: 4.5, delay: 0.5, x: "75%", y: "70%" },
    { id: 4, size: 70, color: "#10B981", opacity: 0.05, duration: 5.5, delay: 1.5, x: "50%", y: "40%" },
    { id: 5, size: 45, color: "#8B5CF6", opacity: 0.06, duration: 3.5, delay: 2.5, x: "92%", y: "60%" },
  ];

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full"
          style={{
            width:           p.size,
            height:          p.size,
            backgroundColor: p.color,
            opacity:         p.opacity,
            left:            p.x,
            top:             p.y,
          }}
          animate={{ y: [0, -20, 0], scale: [1, 1.1, 1] }}
          transition={{
            duration:   p.duration,
            delay:      p.delay,
            repeat:     Infinity,
            ease:       "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BUTTON SPINNER
// ─────────────────────────────────────────────────────────────────────────────

function ButtonSpinner() {
  return (
    <motion.div
      className="w-4 h-4 border-2 border-white border-t-transparent rounded-full"
      animate={{ rotate: 360 }}
      transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// LOGIN CONTENT (uses useSearchParams — must be inside Suspense)
// ─────────────────────────────────────────────────────────────────────────────

function LoginContent() {
  const router       = useRouter();
  const searchParams = useSearchParams();

  const [showPassword,   setShowPassword]   = useState(false);
  const [isLoading,      setIsLoading]      = useState(false);
  const [serverError,    setServerError]    = useState("");
  const [sessionExpired, setSessionExpired] = useState(false);
  const [loginSuccess,   setLoginSuccess]   = useState(false);
  const [detectedRole,   setDetectedRole]   = useState("");

  // ── Check for session_expired reason from middleware ───────────────────
  useEffect(() => {
    const reason = searchParams.get("reason");
    if (reason === "session_expired") {
      setSessionExpired(true);
    }
  }, [searchParams]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver:      zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  // ── Login submit handler ───────────────────────────────────────────────
  const onSubmit = async (data) => {
    setServerError("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method:      "POST",
        headers:     { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email:    data.email.trim().toLowerCase(),
          password: data.password,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setServerError(result.error ?? "Login failed. Please try again.");
        setIsLoading(false);
        return;
      }

      // ── Show success state ─────────────────────────────────────────────
      setDetectedRole(roleDisplayNames[result.role] ?? result.role);
      setLoginSuccess(true);

      // ── Determine where to redirect ────────────────────────────────────
      //
      // Scenario 1: Guest clicked "Book Now" → was sent to
      //   /login?redirect=/booking&reason=unauthenticated
      //   After login → go BACK to /booking ✅
      //
      // Scenario 2: Normal login (no redirect param)
      //   → go to role dashboard (result.redirectTo) ✅
      //
      // Scenario 3: Admin logging in with redirect param
      //   → ignore redirect, go to admin dashboard (security) ✅

      const redirectParam = searchParams.get("redirect");

      const canUseRedirect =
        redirectParam &&
        redirectParam.startsWith("/") &&           // security: internal only
        !redirectParam.startsWith("/login") &&     // avoid loop
        result.role === "user";                    // only for users, not admins

      const destination = canUseRedirect
        ? redirectParam      // ← go back to /booking, /labs etc.
        : result.redirectTo; // ← default role dashboard

      setTimeout(() => {
        router.push(destination);
        router.refresh();
      }, 1200);

    } catch (err) {
      console.error("[StatBook Login] Network error:", err);
      setServerError(
        "Unable to connect to StatBook servers. Please check your internet connection."
      );
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{
        background: "linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 50%, #ECFDF5 100%)",
      }}
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Background particles */}
      <FloatingParticles />

      {/* Gradient orbs */}
      <div
        className="absolute top-[-10%] left-[-5%] w-96 h-96 rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{ background: "radial-gradient(circle, #0EA5E9, transparent)" }}
      />
      <div
        className="absolute bottom-[-10%] right-[-5%] w-96 h-96 rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{ background: "radial-gradient(circle, #10B981, transparent)" }}
      />

      {/* Main card */}
      <motion.div
        className="relative w-full max-w-5xl mx-4 md:mx-6 lg:mx-auto"
        variants={cardVariants}
        initial="initial"
        animate="animate"
      >
        <div
          className="flex flex-col lg:flex-row rounded-3xl overflow-hidden shadow-2xl"
          style={{ minHeight: "600px" }}
        >

          {/* ── Left Panel ───────────────────────────────────────────────── */}
          <motion.div
            className="hidden lg:flex lg:w-5/12 flex-col justify-between p-10 relative overflow-hidden"
            style={{
              background: "linear-gradient(145deg, #0F172A 0%, #1E293B 60%, #0F172A 100%)",
            }}
            variants={leftPanelVariants}
            initial="initial"
            animate="animate"
          >
            {/* Dot grid */}
            <div className="absolute inset-0 opacity-5">
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
                  backgroundSize:  "32px 32px",
                }}
              />
            </div>

            {/* Floating stethoscope */}
            <div className="absolute top-12 right-8 opacity-10">
              <motion.div variants={floatingVariants} animate="animate">
                <Stethoscope size={120} color="#0EA5E9" strokeWidth={1} />
              </motion.div>
            </div>

            {/* Logo + tagline */}
            <div className="relative z-10">
              <StatBookLogo size="lg" theme="dark" animate />
              <motion.p
                className="mt-3 text-slate-400 text-sm leading-relaxed max-w-xs"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
              >
                India&apos;s most trusted hospital aggregator platform for
                instant healthcare bookings.
              </motion.p>
            </div>

            {/* Feature list */}
            <div className="relative z-10 space-y-5 my-8">
              {features.map((feature, i) => (
                <motion.div
                  key={feature.title}
                  className="flex items-start gap-4"
                  custom={i}
                  variants={featureItemVariants}
                  initial="initial"
                  animate="animate"
                >
                  <div
                    className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: feature.color + "20" }}
                  >
                    <feature.icon size={20} color={feature.color} />
                  </div>
                  <div>
                    <p className="text-white font-semibold text-sm">
                      {feature.title}
                    </p>
                    <p className="text-slate-400 text-xs mt-0.5">
                      {feature.desc}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Stats */}
            <motion.div
              className="relative z-10 grid grid-cols-3 gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9 }}
            >
              {[
                { value: "500+",  label: "Hospitals" },
                { value: "5000+", label: "Doctors" },
                { value: "1L+",   label: "Patients" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="text-center p-3 rounded-xl"
                  style={{ backgroundColor: "rgba(255,255,255,0.05)" }}
                >
                  <p className="text-white font-bold text-lg leading-none">
                    {stat.value}
                  </p>
                  <p className="text-slate-400 text-xs mt-1">{stat.label}</p>
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* ── Right Panel — Login Form ──────────────────────────────────── */}
          <motion.div
            className="flex-1 bg-white flex flex-col justify-center p-8 md:p-12 lg:p-14"
            variants={formVariants}
            initial="initial"
            animate="animate"
          >
            {/* Mobile logo */}
            <div className="lg:hidden mb-8 flex justify-center">
              <StatBookLogo size="lg" showTagline animate />
            </div>

            {/* Header */}
            <div className="mb-8">
              <motion.h1
                className="text-2xl md:text-3xl font-bold text-slate-900"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                Welcome back
              </motion.h1>
              <motion.p
                className="text-slate-500 mt-2 text-sm md:text-base"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                Sign in to your StatBook account to continue
              </motion.p>

              {/* Show redirect context — e.g. "Sign in to complete your booking" */}
              {searchParams.get("redirect") &&
                searchParams.get("redirect").startsWith("/booking") && (
                <motion.div
                  className="mt-3 flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold"
                  style={{ backgroundColor: "rgba(14,165,233,0.08)", color: "#0369A1" }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                >
                  <Shield size={13} />
                  Sign in to complete your booking — you&apos;ll be redirected back automatically
                </motion.div>
              )}
            </div>

            {/* ── Alert: Session Expired ────────────────────────────────── */}
            <AnimatePresence>
              {sessionExpired && !loginSuccess && (
                <motion.div
                  className="mb-6 flex items-start gap-3 p-4 rounded-xl border"
                  style={{ backgroundColor: "#FEF3C7", borderColor: "#FCD34D" }}
                  variants={alertVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                >
                  <AlertCircle size={18} color="#D97706" className="flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-amber-800 font-semibold text-sm">Session Expired</p>
                    <p className="text-amber-700 text-xs mt-0.5">
                      Your StatBook session has expired. Please sign in again.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── Alert: Server Error ───────────────────────────────────── */}
            <AnimatePresence>
              {serverError && !loginSuccess && (
                <motion.div
                  className="mb-6 flex items-start gap-3 p-4 rounded-xl border"
                  style={{ backgroundColor: "#FEF2F2", borderColor: "#FECACA" }}
                  variants={alertVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                >
                  <AlertCircle size={18} color="#DC2626" className="flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-red-800 font-semibold text-sm">Login Failed</p>
                    <p className="text-red-700 text-xs mt-0.5">{serverError}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── Alert: Login Success ──────────────────────────────────── */}
            <AnimatePresence>
              {loginSuccess && (
                <motion.div
                  className="mb-6 flex items-start gap-3 p-4 rounded-xl border"
                  style={{ backgroundColor: "#F0FDF4", borderColor: "#86EFAC" }}
                  variants={alertVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                >
                  <CheckCircle2 size={18} color="#16A34A" className="flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-green-800 font-semibold text-sm">Login Successful!</p>
                    <p className="text-green-700 text-xs mt-0.5">
                      {searchParams.get("redirect")
                        ? "Taking you back to complete your booking..."
                        : `Redirecting to your ${detectedRole} dashboard...`}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── Form ─────────────────────────────────────────────────── */}
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="space-y-5">

                {/* Email */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  <label
                    htmlFor="email"
                    className="block text-sm font-semibold text-slate-700 mb-2"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                      <Mail size={18} color={errors.email ? "#DC2626" : "#94A3B8"} />
                    </div>
                    <input
                      {...register("email")}
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      disabled={isLoading || loginSuccess}
                      onChange={(e) => {
                        register("email").onChange(e);
                        if (serverError) setServerError("");
                      }}
                      className={`
                        w-full pl-11 pr-4 py-3.5 rounded-xl border text-sm
                        transition-all duration-200 outline-none
                        placeholder:text-slate-400
                        disabled:opacity-60 disabled:cursor-not-allowed
                        ${errors.email
                          ? "border-red-300 bg-red-50 focus:border-red-400 focus:ring-2 focus:ring-red-100"
                          : "border-slate-200 bg-slate-50 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 focus:bg-white"
                        }
                      `}
                    />
                  </div>
                  <AnimatePresence>
                    {errors.email && (
                      <motion.p
                        className="mt-1.5 text-xs text-red-600 flex items-center gap-1"
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                      >
                        <AlertCircle size={12} />
                        {errors.email.message}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </motion.div>

                {/* Password */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                >
                  <label
                    htmlFor="password"
                    className="block text-sm font-semibold text-slate-700 mb-2"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                      <Lock size={18} color={errors.password ? "#DC2626" : "#94A3B8"} />
                    </div>
                    <input
                      {...register("password")}
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      disabled={isLoading || loginSuccess}
                      onChange={(e) => {
                        register("password").onChange(e);
                        if (serverError) setServerError("");
                      }}
                      className={`
                        w-full pl-11 pr-12 py-3.5 rounded-xl border text-sm
                        transition-all duration-200 outline-none
                        placeholder:text-slate-400
                        disabled:opacity-60 disabled:cursor-not-allowed
                        ${errors.password
                          ? "border-red-300 bg-red-50 focus:border-red-400 focus:ring-2 focus:ring-red-100"
                          : "border-slate-200 bg-slate-50 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 focus:bg-white"
                        }
                      `}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      disabled={isLoading || loginSuccess}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-50"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  <AnimatePresence>
                    {errors.password && (
                      <motion.p
                        className="mt-1.5 text-xs text-red-600 flex items-center gap-1"
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                      >
                        <AlertCircle size={12} />
                        {errors.password.message}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </motion.div>

                {/* Submit */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.7 }}
                >
                  <motion.button
                    type="submit"
                    disabled={isLoading || loginSuccess}
                    variants={buttonVariants}
                    initial="rest"
                    whileHover={!isLoading && !loginSuccess ? "hover" : "rest"}
                    whileTap={!isLoading && !loginSuccess ? "tap" : "rest"}
                    className="
                      w-full py-3.5 px-6 rounded-xl font-semibold text-white text-sm
                      flex items-center justify-center gap-2
                      transition-all duration-200
                      disabled:cursor-not-allowed disabled:opacity-80
                      focus:outline-none focus:ring-2 focus:ring-sky-400 focus:ring-offset-2
                    "
                    style={{
                      background: loginSuccess
                        ? "linear-gradient(135deg, #10B981, #059669)"
                        : "linear-gradient(135deg, #0EA5E9, #0284C7)",
                      boxShadow: loginSuccess
                        ? "0 4px 20px rgba(16,185,129,0.4)"
                        : "0 4px 20px rgba(14,165,233,0.4)",
                    }}
                  >
                    {isLoading ? (
                      <>
                        <ButtonSpinner />
                        <span>Signing in to StatBook...</span>
                      </>
                    ) : loginSuccess ? (
                      <>
                        <CheckCircle2 size={18} />
                        <span>Redirecting...</span>
                      </>
                    ) : (
                      <>
                        <span>Sign In to StatBook</span>
                        <ArrowRight size={18} />
                      </>
                    )}
                  </motion.button>
                </motion.div>
              </div>
            </form>

            {/* Role detection note */}
            <motion.div
              className="mt-8 p-4 rounded-xl"
              style={{ backgroundColor: "#F0F9FF" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9 }}
            >
              <div className="flex items-start gap-3">
                <Shield size={16} color="#0EA5E9" className="flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sky-800 font-semibold text-xs">
                    Automatic Role Detection
                  </p>
                  <p className="text-sky-600 text-xs mt-0.5 leading-relaxed">
                    StatBook automatically identifies your account type and
                    directs you to the correct dashboard — no role selection needed.
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Footer */}
            <motion.p
              className="mt-8 text-center text-xs text-slate-400"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
            >
              © {new Date().getFullYear()} StatBook. All rights reserved.
              <br />
              <span className="text-slate-500 font-medium">
                Your Health, Instantly Booked
              </span>
            </motion.p>
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT — wrapped in Suspense for useSearchParams
// ─────────────────────────────────────────────────────────────────────────────

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen flex items-center justify-center"
          style={{
            background: "linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 50%, #ECFDF5 100%)",
          }}
        >
          <div className="flex flex-col items-center gap-4">
            <motion.div
              className="w-10 h-10 border-[3px] border-sky-500 border-t-transparent rounded-full"
              animate={{ rotate: 360 }}
              transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
            />
            <p className="text-slate-500 text-sm font-semibold">
              Loading StatBook...
            </p>
          </div>
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}