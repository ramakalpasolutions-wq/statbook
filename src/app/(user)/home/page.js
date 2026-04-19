/**
 * @fileoverview User Home Page — Swiggy-style layout
 * Hero search, quick access, specializations, hospitals near you, footer.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Search,
  MapPin,
  ArrowRight,
  Stethoscope,
  Laptop,
  FlaskConical,
  Ambulance,
  Heart,
  Brain,
  Bone,
  Eye,
  Smile,
  Baby,
  Droplets,
  Activity,
  Ear,
  Wind,
  Shield,
  Phone,
  Mail,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  X,
  Building2,
} from "lucide-react";
import StatBookLogo from "@/components/shared/StatBookLogo";
import Link from "next/link";

// ── Animation Variants ────────────────────────────────────────────────────────

const pageVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.5 } },
};

const fadeUp = {
  initial: { opacity: 0, y: 30 },
  animate: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.08,
      duration: 0.5,
      ease: [0.22, 1, 0.36, 1],
    },
  }),
};

const cardHover = {
  rest: { y: 0, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" },
  hover: {
    y: -4,
    boxShadow: "0 20px 40px rgba(0,0,0,0.12)",
    transition: { duration: 0.2 },
  },
};

// ── Specializations data ──────────────────────────────────────────────────────

const specializations = [
  {
    name: "General Medicine",
    icon: Activity,
    color: "#0EA5E9",
    slug: "general-medicine",
  },
  {
    name: "Cardiology",
    icon: Heart,
    color: "#EF4444",
    slug: "cardiology",
  },
  {
    name: "Neurology",
    icon: Brain,
    color: "#8B5CF6",
    slug: "neurology",
  },
  {
    name: "Orthopedics",
    icon: Bone,
    color: "#F59E0B",
    slug: "orthopedics",
  },
  {
    name: "Ophthalmology",
    icon: Eye,
    color: "#06B6D4",
    slug: "ophthalmology",
  },
  {
    name: "Dentistry",
    icon: Smile,
    color: "#10B981",
    slug: "dentistry",
  },
  {
    name: "Pediatrics",
    icon: Baby,
    color: "#EC4899",
    slug: "pediatrics",
  },
  {
    name: "Dermatology",
    icon: Droplets,
    color: "#F97316",
    slug: "dermatology",
  },
  { name: "ENT", icon: Ear, color: "#84CC16", slug: "ent" },
  {
    name: "Pulmonology",
    icon: Wind,
    color: "#0EA5E9",
    slug: "pulmonology",
  },
  {
    name: "Gynecology",
    icon: Shield,
    color: "#EC4899",
    slug: "gynecology",
  },
  {
    name: "Psychiatry",
    icon: Brain,
    color: "#7C3AED",
    slug: "psychiatry",
  },
];

// ── Quick access items ────────────────────────────────────────────────────────

const quickAccessItems = [
  {
    label: "Online Consultation",
    icon: Laptop,
    color: "#0EA5E9",
    bg: "#E0F2FE",
    href: "/online-consultation",
    comingSoon: false,
  },
  {
    label: "In-Hospital Visit",
    icon: Stethoscope,
    color: "#10B981",
    bg: "#D1FAE5",
    href: "/hospitals",
    comingSoon: false,
  },
  {
    label: "Emergency",
    icon: Ambulance,
    color: "#EF4444",
    bg: "#FEE2E2",
    href: "/emergency",
    comingSoon: true,
  },
  {
    label: "Lab Tests",
    icon: FlaskConical,
    color: "#F59E0B",
    bg: "#FEF3C7",
    href: "/labs",
    comingSoon: false,
  },
];

// ── Search suggestions ────────────────────────────────────────────────────────

const SEARCH_SUGGESTIONS = [
  "Apollo Hospital",
  "Cardiologist near me",
  "Blood test at home",
  "Online consultation",
  "Orthopedic doctor",
  "Pediatrician",
  "Dermatologist",
  "Eye specialist",
];

// ── Hero Search Bar ───────────────────────────────────────────────────────────

function HeroSearchBar({ onSearch }) {
  const [query, setQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [focused, setFocused] = useState(false);

  const filtered = SEARCH_SUGGESTIONS.filter((s) =>
    s.toLowerCase().includes(query.toLowerCase())
  );

  const handleSearch = (value) => {
    const q = value ?? query;
    if (q.trim()) {
      onSearch(q.trim());
      setShowSuggestions(false);
    }
  };

  return (
    <div className="relative w-full max-w-2xl mx-auto">
      <motion.div
        className={`flex items-center gap-3 bg-white rounded-2xl px-4 py-3.5 transition-all ${
          focused ? "shadow-xl ring-2 ring-sky-400/30" : "shadow-lg"
        }`}
        animate={focused ? { scale: 1.01 } : { scale: 1 }}
        transition={{ duration: 0.15 }}
      >
        <Search size={20} color="#0EA5E9" className="flex-shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowSuggestions(true);
          }}
          onFocus={() => {
            setFocused(true);
            setShowSuggestions(true);
          }}
          onBlur={() => {
            setFocused(false);
            setTimeout(() => setShowSuggestions(false), 150);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSearch();
          }}
          placeholder="Search hospitals, doctors, specializations..."
          className="flex-1 outline-none text-slate-700 placeholder:text-slate-400 text-sm md:text-base bg-transparent"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            className="text-slate-400 hover:text-slate-600 flex-shrink-0"
          >
            <X size={16} />
          </button>
        )}
        <motion.button
          onClick={() => handleSearch()}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="flex-shrink-0 px-4 py-2 rounded-xl text-white text-sm font-bold"
          style={{
            background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
          }}
        >
          Search
        </motion.button>
      </motion.div>

      {/* Suggestions */}
      <AnimatePresence>
        {showSuggestions && query.length > 0 && filtered.length > 0 && (
          <motion.div
            className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-50"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
          >
            {filtered.map((suggestion) => (
              <button
                key={suggestion}
                onMouseDown={() => handleSearch(suggestion)}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 transition-colors text-left"
              >
                <Search size={14} color="#94A3B8" />
                {suggestion}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Quick Access Card ─────────────────────────────────────────────────────────

function QuickAccessCard({ item, index }) {
  const router = useRouter();

  return (
    <motion.div
      custom={index}
      variants={fadeUp}
      initial="initial"
      animate="animate"
      className="relative"
    >
      <motion.button
        onClick={() => !item.comingSoon && router.push(item.href)}
        whileHover={{ y: -4, transition: { duration: 0.2 } }}
        whileTap={{ scale: 0.97 }}
        className="flex flex-col items-center gap-3 p-4 md:p-5 rounded-2xl w-full relative overflow-hidden"
        style={{
          backgroundColor: item.bg,
          border: `1px solid ${item.color}20`,
        }}
      >
        <div
          className="w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center"
          style={{
            background: `linear-gradient(135deg, ${item.color}20, ${item.color}30)`,
          }}
        >
          <item.icon size={24} color={item.color} />
        </div>
        <p
          className="text-xs md:text-sm font-bold text-center leading-tight"
          style={{ color: item.color }}
        >
          {item.label}
        </p>

        {item.comingSoon && (
          <div
            className="absolute top-2 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded-full"
            style={{
              backgroundColor: item.color + "20",
              color: item.color,
            }}
          >
            SOON
          </div>
        )}
      </motion.button>
    </motion.div>
  );
}

// ── Specialization Card ───────────────────────────────────────────────────────

function SpecializationCard({ spec, index }) {
  const router = useRouter();

  return (
    <motion.button
      custom={index}
      variants={fadeUp}
      initial="initial"
      whileInView="animate"
      viewport={{ once: true }}
      onClick={() => router.push(`/specialization/${spec.slug}`)}
      whileHover={{ y: -3, scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      className="flex flex-col items-center gap-2.5 p-4 rounded-2xl bg-white border border-slate-100 transition-all min-w-[90px] md:min-w-[110px]"
      style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center"
        style={{ backgroundColor: spec.color + "15" }}
      >
        <spec.icon size={20} color={spec.color} />
      </div>
      <p className="text-[11px] md:text-xs font-semibold text-slate-700 text-center leading-tight">
        {spec.name}
      </p>
    </motion.button>
  );
}

// ── Hospital Card ─────────────────────────────────────────────────────────────

function HospitalCard({ hospital, index }) {
  const router = useRouter();

  return (
    <motion.div
      custom={index}
      variants={fadeUp}
      initial="initial"
      whileInView="animate"
      viewport={{ once: true }}
    >
      <motion.div
        variants={cardHover}
        initial="rest"
        whileHover="hover"
        onClick={() => router.push(`/hospitals/${hospital.id}`)}
        className="bg-white rounded-2xl overflow-hidden cursor-pointer border border-slate-100"
        style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
      >
        {/* Hospital image / logo */}
        <div
          className="h-36 flex items-center justify-center relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, #0F172A, #1E293B)`,
          }}
        >
          {hospital.logo ? (
            <img
              src={hospital.logo}
              alt={hospital.name}
              className="w-full h-full object-cover opacity-70"
            />
          ) : (
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-2xl font-bold"
              style={{
                background: "linear-gradient(135deg, #0EA5E9, #10B981)",
              }}
            >
              {hospital.name?.slice(0, 2).toUpperCase()}
            </div>
          )}

          {/* Type badge */}
          <div
            className="absolute top-3 left-3 text-xs font-bold px-2.5 py-1 rounded-full text-white"
            style={{ backgroundColor: "rgba(14,165,233,0.8)" }}
          >
            {hospital.type}
          </div>

          {/* Online badge */}
          {hospital.onlineConsult && (
            <div
              className="absolute top-3 right-3 text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1"
              style={{ backgroundColor: "rgba(16,185,129,0.9)", color: "white" }}
            >
              <Laptop size={10} />
              Online
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-4">
          <h3 className="font-bold text-slate-800 text-sm mb-1 line-clamp-1">
            {hospital.name}
          </h3>
          <div className="flex items-center gap-1.5 text-slate-500 text-xs mb-3">
            <MapPin size={11} />
            <span className="truncate">
              {hospital.city}, {hospital.state}
            </span>
          </div>

          {hospital.timings && (
            <div className="flex items-center gap-1.5 text-slate-400 text-xs mb-3">
              <Clock size={11} />
              <span>
                {hospital.timings.opening} – {hospital.timings.closing}
              </span>
            </div>
          )}

          {/* Bottom row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <div
                className="w-6 h-6 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: "rgba(14,165,233,0.1)" }}
              >
                <Stethoscope size={12} color="#0EA5E9" />
              </div>
              <span className="text-xs text-slate-600 font-medium">
                {hospital._count?.doctors ?? 0} Doctors
              </span>
            </div>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation();
                router.push(`/hospitals/${hospital.id}`);
              }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-white"
              style={{
                background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
              }}
            >
              Book Now
              <ArrowRight size={11} />
            </motion.button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Section Header ────────────────────────────────────────────────────────────

function SectionHeader({ title, subtitle, actionLabel, actionHref }) {
  const router = useRouter();

  return (
    <div className="flex items-end justify-between mb-5">
      <div>
        <motion.h2
          className="text-xl md:text-2xl font-bold text-slate-900"
          initial={{ opacity: 0, x: -10 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
        >
          {title}
        </motion.h2>
        {subtitle && (
          <motion.p
            className="text-slate-500 text-sm mt-0.5"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.15 }}
          >
            {subtitle}
          </motion.p>
        )}
      </div>
      {actionLabel && actionHref && (
        <motion.button
          onClick={() => router.push(actionHref)}
          whileHover={{ x: 3 }}
          className="flex items-center gap-1.5 text-sm font-bold text-sky-600 hover:text-sky-700 transition-colors flex-shrink-0"
        >
          {actionLabel}
          <ChevronRight size={16} />
        </motion.button>
      )}
    </div>
  );
}

// ── Footer ────────────────────────────────────────────────────────────────────

function HomeFooter() {
  return (
    <motion.footer
      className="mt-16"
      style={{ backgroundColor: "#0F172A" }}
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
          {/* Brand */}
          <div className="lg:col-span-1">
            <StatBookLogo
              size="md"
              theme="dark"
              href={null}
              animate={false}
            />
            <p className="text-slate-400 text-sm mt-3 leading-relaxed max-w-xs">
              India&apos;s premier hospital aggregator. Book doctor
              consultations, lab tests, and healthcare services instantly.
            </p>
            <div className="flex items-center gap-3 mt-5">
              {["FB", "TW", "IG", "LI"].map((s) => (
                <div
                  key={s}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 text-xs font-bold cursor-pointer hover:text-white transition-colors"
                  style={{ backgroundColor: "rgba(255,255,255,0.05)" }}
                >
                  {s}
                </div>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-bold text-sm mb-4">
              Quick Links
            </h4>
            <div className="space-y-2.5">
              {[
                { label: "Home", href: "/home" },
                { label: "Find Hospitals", href: "/hospitals" },
                { label: "Online Consultation", href: "/online-consultation" },
                { label: "Lab Tests", href: "/labs" },
                { label: "My Profile", href: "/profile" },
              ].map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="block text-slate-400 text-sm hover:text-sky-400 transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Services */}
          <div>
            <h4 className="text-white font-bold text-sm mb-4">
              Services
            </h4>
            <div className="space-y-2.5">
              {[
                "Doctor Consultation",
                "Online Video Consult",
                "Lab Tests at Home",
                "Specialist Booking",
                "Emergency (Coming Soon)",
                "Healthcare Escort (Soon)",
              ].map((s) => (
                <p key={s} className="text-slate-400 text-sm">
                  {s}
                </p>
              ))}
            </div>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-white font-bold text-sm mb-4">
              Contact Us
            </h4>
            <div className="space-y-3">
              {[
                {
                  icon: Mail,
                  label: "support@statbook.in",
                  href: "mailto:support@statbook.in",
                },
                {
                  icon: Phone,
                  label: "+91 1800-STATBOOK",
                  href: "tel:+911800782800",
                },
                {
                  icon: MessageCircle,
                  label: "Live Chat Support",
                  href: "#",
                },
              ].map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  className="flex items-center gap-3 text-slate-400 text-sm hover:text-sky-400 transition-colors"
                >
                  <item.icon size={15} />
                  {item.label}
                </a>
              ))}
            </div>

            {/* App badges */}
            <div className="mt-5 space-y-2">
              <p className="text-xs text-slate-500 font-medium">
                Coming soon on
              </p>
              <div className="flex gap-2">
                {["App Store", "Google Play"].map((store) => (
                  <div
                    key={store}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-400 border border-slate-700"
                  >
                    {store}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-slate-700/50 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-slate-500 text-xs">
            © {new Date().getFullYear()} StatBook. All rights reserved.
            Your Health, Instantly Booked.
          </p>
          <div className="flex items-center gap-4">
            {["Privacy Policy", "Terms of Service", "Refund Policy"].map(
              (l) => (
                <a
                  key={l}
                  href="#"
                  className="text-slate-500 text-xs hover:text-slate-300 transition-colors"
                >
                  {l}
                </a>
              )
            )}
          </div>
        </div>
      </div>
    </motion.footer>
  );
}

// ── Main Home Page ────────────────────────────────────────────────────────────

export default function UserHomePage() {
  const router = useRouter();
  const specScrollRef = useRef(null);
  const [hospitals, setHospitals] = useState([]);
  const [isLoadingHospitals, setIsLoadingHospitals] = useState(true);
  const [userData, setUserData] = useState(null);

  const fetchHospitals = useCallback(async () => {
    setIsLoadingHospitals(true);
    try {
      const res = await fetch(
        "/api/user/hospitals?limit=8&status=active",
        { credentials: "include" }
      );
      const data = await res.json();
      if (data.success) setHospitals(data.hospitals ?? []);
    } catch (err) {
      console.error("[StatBook] Hospitals fetch error:", err);
    } finally {
      setIsLoadingHospitals(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/user/profile", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setUserData(d.user);
      })
      .catch(console.error);

    fetchHospitals();
  }, [fetchHospitals]);

  const handleSearch = (query) => {
    router.push(`/hospitals?search=${encodeURIComponent(query)}`);
  };

  const scrollSpecs = (dir) => {
    if (specScrollRef.current) {
      specScrollRef.current.scrollBy({
        left: dir * 220,
        behavior: "smooth",
      });
    }
  };

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      {/* ── HERO SECTION ────────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden py-12 md:py-16 px-4 md:px-6"
        style={{
          background:
            "linear-gradient(135deg, #0F172A 0%, #1E3A5F 50%, #0F172A 100%)",
        }}
      >
        {/* Background blobs */}
        <div
          className="absolute top-0 left-1/4 w-96 h-96 rounded-full opacity-10 blur-3xl pointer-events-none"
          style={{ backgroundColor: "#0EA5E9" }}
        />
        <div
          className="absolute bottom-0 right-1/4 w-64 h-64 rounded-full opacity-10 blur-3xl pointer-events-none"
          style={{ backgroundColor: "#10B981" }}
        />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          {/* Welcome */}
          <motion.p
            className="text-sky-400 font-semibold text-sm md:text-base mb-3"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            {userData?.name
              ? `Welcome back, ${userData.name.split(" ")[0]}! 👋`
              : "Welcome to StatBook 👋"}
          </motion.p>

          <motion.h1
            className="text-3xl md:text-4xl lg:text-5xl font-bold text-white leading-tight mb-3"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
          >
            Your Health,{" "}
            <span
              className="text-transparent bg-clip-text"
              style={{
                backgroundImage:
                  "linear-gradient(135deg, #0EA5E9, #10B981)",
              }}
            >
              Instantly Booked
            </span>
          </motion.h1>

          <motion.p
            className="text-slate-400 text-sm md:text-base mb-8 max-w-xl mx-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35 }}
          >
            Book doctor consultations, lab tests, and healthcare services
            from 500+ hospitals across India
          </motion.p>

          {/* Search */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.5 }}
          >
            <HeroSearchBar onSearch={handleSearch} />
          </motion.div>

          {/* Stats row */}
          <motion.div
            className="flex items-center justify-center gap-6 md:gap-10 mt-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
          >
            {[
              { value: "500+", label: "Hospitals" },
              { value: "5,000+", label: "Doctors" },
              { value: "1 Lakh+", label: "Happy Patients" },
              { value: "50+", label: "Cities" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-white font-bold text-lg md:text-xl">
                  {stat.value}
                </p>
                <p className="text-slate-400 text-xs md:text-sm">
                  {stat.label}
                </p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── MAIN CONTENT ────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12">

        {/* Quick Access Icons */}
        <section className="mb-10 md:mb-14">
          <SectionHeader
            title="What are you looking for?"
            subtitle="Choose the type of healthcare service you need"
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4">
            {quickAccessItems.map((item, i) => (
              <QuickAccessCard key={item.label} item={item} index={i} />
            ))}
          </div>
        </section>

        {/* Specializations */}
        <section className="mb-10 md:mb-14">
          <div className="flex items-center justify-between mb-5">
            <div>
              <motion.h2
                className="text-xl md:text-2xl font-bold text-slate-900"
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
              >
                Browse by Specialization
              </motion.h2>
              <motion.p
                className="text-slate-500 text-sm mt-0.5"
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
              >
                Find doctors by their specialty
              </motion.p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => scrollSpecs(-1)}
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:border-sky-300 hover:text-sky-600 transition-all"
                aria-label="Scroll left"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => scrollSpecs(1)}
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:border-sky-300 hover:text-sky-600 transition-all"
                aria-label="Scroll right"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div
            ref={specScrollRef}
            className="flex gap-3 overflow-x-auto pb-2"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {specializations.map((spec, i) => (
              <div key={spec.slug} className="flex-shrink-0">
                <SpecializationCard spec={spec} index={i} />
              </div>
            ))}
          </div>
        </section>

        {/* Hospitals */}
        <section className="mb-10 md:mb-14">
          <SectionHeader
            title="Hospitals on StatBook"
            subtitle="Verified hospitals with qualified doctors"
            actionLabel="View All"
            actionHref="/hospitals"
          />

          {isLoadingHospitals ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }, (_, i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl overflow-hidden animate-pulse"
                  style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
                >
                  <div className="h-36 bg-slate-200" />
                  <div className="p-4 space-y-2">
                    <div className="h-4 bg-slate-100 rounded w-3/4" />
                    <div className="h-3 bg-slate-100 rounded w-1/2" />
                    <div className="h-8 bg-slate-100 rounded mt-3" />
                  </div>
                </div>
              ))}
            </div>
          ) : hospitals.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400 bg-white rounded-2xl border border-slate-100">
              <Building2 size={40} className="opacity-30 mb-3" />
              <p className="text-sm font-medium text-slate-500">
                No hospitals found
              </p>
              <p className="text-xs mt-1">
                Hospitals will appear here once registered
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {hospitals.map((hospital, i) => (
                  <HospitalCard
                    key={hospital.id}
                    hospital={hospital}
                    index={i}
                  />
                ))}
              </div>

              {hospitals.length >= 8 && (
                <motion.div
                  className="flex justify-center mt-6"
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                >
                  <motion.button
                    onClick={() => router.push("/hospitals")}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    className="flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold text-white"
                    style={{
                      background:
                        "linear-gradient(135deg, #0EA5E9, #0284C7)",
                      boxShadow: "0 4px 16px rgba(14,165,233,0.35)",
                    }}
                  >
                    View All Hospitals
                    <ArrowRight size={16} />
                  </motion.button>
                </motion.div>
              )}
            </>
          )}
        </section>

        {/* Why StatBook */}
        <section className="mb-10 md:mb-14">
          <div
            className="rounded-3xl p-6 md:p-10 relative overflow-hidden"
            style={{
              background: "linear-gradient(135deg, #0F172A, #1E3A5F)",
            }}
          >
            <div
              className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-10 blur-3xl"
              style={{ backgroundColor: "#0EA5E9" }}
            />

            <div className="relative z-10">
              <motion.h2
                className="text-2xl md:text-3xl font-bold text-white mb-2"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
              >
                Why StatBook?
              </motion.h2>
              <motion.p
                className="text-slate-400 text-sm mb-8 max-w-lg"
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
              >
                We make healthcare accessible, transparent, and instant for
                every Indian.
              </motion.p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    icon: "⚡",
                    title: "Instant Booking",
                    desc: "Book appointments in under 60 seconds",
                  },
                  {
                    icon: "✅",
                    title: "Verified Hospitals",
                    desc: "Only NABH-compliant verified facilities",
                  },
                  {
                    icon: "💰",
                    title: "Transparent Pricing",
                    desc: "No hidden charges. Pay what you see.",
                  },
                  {
                    icon: "🔒",
                    title: "Secure Payments",
                    desc: "Razorpay-powered. 100% safe & encrypted.",
                  },
                ].map((item, i) => (
                  <motion.div
                    key={item.title}
                    custom={i}
                    variants={fadeUp}
                    initial="initial"
                    whileInView="animate"
                    viewport={{ once: true }}
                    className="p-4 rounded-2xl"
                    style={{ backgroundColor: "rgba(255,255,255,0.05)" }}
                  >
                    <div className="text-2xl mb-2">{item.icon}</div>
                    <p className="text-white font-bold text-sm">
                      {item.title}
                    </p>
                    <p className="text-slate-400 text-xs mt-1">
                      {item.desc}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* About StatBook */}
        <section className="mb-10">
          <div
            className="flex flex-col md:flex-row items-center gap-6 md:gap-10 p-6 md:p-8 rounded-3xl bg-white border border-slate-100"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <div className="flex-shrink-0">
              <StatBookLogo
                size="xl"
                href={null}
                animate={false}
                showTagline
              />
            </div>
            <div className="flex-1">
              <p className="text-slate-600 text-sm md:text-base leading-relaxed mb-4">
                StatBook is India&apos;s premier hospital aggregator platform
                connecting patients with hospitals, doctors, and diagnostic
                labs. Founded with the mission to make quality healthcare
                instantly accessible to every Indian, StatBook provides a
                seamless experience from booking to consultation.
              </p>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => router.push("/hospitals")}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white"
                style={{
                  background:
                    "linear-gradient(135deg, #0EA5E9, #10B981)",
                }}
              >
                Explore StatBook
                <ArrowRight size={15} />
              </motion.button>
            </div>
          </div>
        </section>
      </div>

      {/* Footer */}
      <HomeFooter />
    </motion.div>
  );
}