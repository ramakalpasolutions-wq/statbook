/**
 * @fileoverview Doctor Admin Layout
 * Wraps all doctor-admin pages with sidebar + header.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Laptop,
  CalendarCheck,
  CalendarDays,
  User,
  LogOut,
  Menu,
  X,
  Bell,
  ChevronRight,
} from "lucide-react";
import StatBookLogo from "@/components/shared/StatBookLogo";
import { StatBookLogoMark } from "@/components/shared/StatBookLogo";
import { getInitials } from "@/lib/utils";

// ── Nav Config ────────────────────────────────────────────────────────────────

const navItems = [
  {
    label: "Dashboard",
    href: "/doctor-admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Online Consultation",
    href: "/doctor-admin/online-consultation",
    icon: Laptop,
  },
  {
    label: "Consultation",
    href: "/doctor-admin/consultation",
    icon: CalendarCheck,
  },
  {
    label: "Calendar",
    href: "/doctor-admin/calendar",
    icon: CalendarDays,
  },
  {
    label: "Profile",
    href: "/doctor-admin/profile",
    icon: User,
  },
];

// ── NavItem ───────────────────────────────────────────────────────────────────

function NavItem({ item, index, isCollapsed, onNavigate }) {
  const pathname = usePathname();
  const isActive = pathname === item.href;

  return (
    <motion.div
      initial={{ opacity: 0, x: -15 }}
      animate={{
        opacity: 1,
        x: 0,
        transition: { delay: index * 0.05, duration: 0.3 },
      }}
    >
      <motion.button
        onClick={() => onNavigate(item.href)}
        whileHover={{ x: 3 }}
        whileTap={{ scale: 0.98 }}
        className={`
          w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
          text-sm font-medium transition-all duration-200
          ${isCollapsed ? "justify-center" : ""}
          ${
            isActive
              ? "text-white"
              : "text-slate-400 hover:text-white hover:bg-white/5"
          }
        `}
        style={
          isActive
            ? {
                background:
                  "linear-gradient(135deg, rgba(14,165,233,0.25), rgba(16,185,129,0.15))",
                borderLeft: "3px solid #0EA5E9",
              }
            : {}
        }
        title={isCollapsed ? item.label : undefined}
      >
        <item.icon
          size={18}
          color={isActive ? "#0EA5E9" : "currentColor"}
          className="flex-shrink-0"
        />
        {!isCollapsed && (
          <span className="truncate flex-1 text-left">{item.label}</span>
        )}
        {!isCollapsed && isActive && (
          <ChevronRight size={13} color="#0EA5E9" className="flex-shrink-0" />
        )}
      </motion.button>
    </motion.div>
  );
}

// ── Sidebar ───────────────────────────────────────────────────────────────────

function Sidebar({ isCollapsed, onClose, onNavigate, doctorData }) {
  return (
    <div className="flex flex-col h-full" style={{ backgroundColor: "#0F172A" }}>
      {/* Logo */}
      <div
        className={`flex items-center h-16 px-4 border-b border-slate-700/50 flex-shrink-0 ${
          isCollapsed ? "justify-center" : "justify-between"
        }`}
      >
        {isCollapsed ? (
          <StatBookLogoMark size={34} animate={false} />
        ) : (
          <StatBookLogo size="sm" theme="dark" animate={false} href={null} />
        )}
        {!isCollapsed && (
          <button
            onClick={onClose}
            className="lg:hidden text-slate-400 hover:text-white p-1"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Doctor info strip */}
      {!isCollapsed && doctorData && (
        <motion.div
          className="mx-3 mt-3 p-3 rounded-xl"
          style={{
            backgroundColor: "rgba(14,165,233,0.1)",
            border: "1px solid rgba(14,165,233,0.2)",
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <p className="text-sky-300 text-xs font-bold truncate">
            Dr. {doctorData.name}
          </p>
          <p className="text-slate-400 text-[10px] mt-0.5 truncate">
            {doctorData.specializations?.join(", ")}
          </p>
        </motion.div>
      )}

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {navItems.map((item, i) => (
          <NavItem
            key={item.label}
            item={item}
            index={i}
            isCollapsed={isCollapsed}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      {/* Logout */}
      <div className="flex-shrink-0 border-t border-slate-700/50 p-3">
        {!isCollapsed && doctorData && (
          <div
            className="flex items-center gap-2.5 px-3 py-2 mb-2 rounded-xl"
            style={{ backgroundColor: "rgba(255,255,255,0.04)" }}
          >
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0 overflow-hidden"
              style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
            >
              {doctorData.photo ? (
                <img
                  src={doctorData.photo}
                  alt={doctorData.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                getInitials(doctorData.name ?? "DA")
              )}
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-semibold truncate">
                Dr. {doctorData.name ?? "Doctor"}
              </p>
              <p className="text-slate-400 text-[10px] truncate">
                {doctorData.email}
              </p>
            </div>
          </div>
        )}
        <motion.button
          onClick={() => onNavigate("__logout__")}
          whileHover={{ x: 3 }}
          whileTap={{ scale: 0.98 }}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 text-sm font-medium transition-all ${
            isCollapsed ? "justify-center" : ""
          }`}
        >
          <LogOut size={17} className="flex-shrink-0" />
          {!isCollapsed && <span>Logout</span>}
        </motion.button>
      </div>
    </div>
  );
}

// ── Header ────────────────────────────────────────────────────────────────────

function Header({ onMenuClick, onToggleCollapse, doctorData, onProfileClick }) {
  const pathname = usePathname();

  const getPageTitle = () => {
    const last = pathname.split("/").filter(Boolean).pop();
    const map = {
      dashboard: "Dashboard",
      "online-consultation": "Online Consultations",
      consultation: "In-Person Consultations",
      calendar: "My Calendar",
      profile: "My Profile",
    };
    return map[last] ?? "Doctor Admin";
  };

  return (
    <header
      className="h-16 flex items-center justify-between px-4 md:px-6 border-b border-slate-100 bg-white flex-shrink-0 sticky top-0 z-30"
      style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}
    >
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
        >
          <Menu size={20} />
        </button>
        <button
          onClick={onToggleCollapse}
          className="hidden lg:flex p-2 rounded-lg text-slate-600 hover:bg-slate-100"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1 className="text-base md:text-lg font-bold text-slate-900">
            {getPageTitle()}
          </h1>
          <p className="text-xs text-slate-400 hidden sm:block">
            Dr. {doctorData?.name ?? "Doctor"} — StatBook
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100">
          <Bell size={18} />
          <span
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
            style={{ backgroundColor: "#EF4444" }}
          />
        </button>
        <motion.button
          onClick={onProfileClick}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          className="flex items-center gap-2 p-1.5 pr-3 rounded-xl border border-slate-200 hover:border-sky-300 hover:bg-sky-50 transition-all"
        >
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white overflow-hidden"
            style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
          >
            {doctorData?.photo ? (
              <img
                src={doctorData.photo}
                alt={doctorData.name}
                className="w-full h-full object-cover"
              />
            ) : (
              getInitials(doctorData?.name ?? "DA")
            )}
          </div>
          <span className="text-sm font-semibold text-slate-700 hidden sm:block max-w-[120px] truncate">
            Dr. {doctorData?.name ?? "Doctor"}
          </span>
        </motion.button>
      </div>
    </header>
  );
}

// ── Profile Panel ─────────────────────────────────────────────────────────────

function ProfilePanel({ isOpen, onClose, doctorData }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed top-0 right-0 h-full w-80 bg-white shadow-2xl z-50 flex flex-col"
            initial={{ x: 320 }}
            animate={{ x: 0 }}
            exit={{ x: 320 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <div
              className="flex items-center justify-between p-5 border-b border-slate-100"
              style={{ background: "linear-gradient(135deg, #0F172A, #1E293B)" }}
            >
              <div>
                <p className="text-white font-bold text-sm">Doctor Profile</p>
                <p className="text-slate-400 text-xs">StatBook Physician</p>
              </div>
              <button onClick={onClose} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="flex flex-col items-center mb-6 mt-2">
                <div
                  className="w-20 h-20 rounded-2xl overflow-hidden flex items-center justify-center text-2xl font-bold text-white mb-3"
                  style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
                >
                  {doctorData?.photo ? (
                    <img
                      src={doctorData.photo}
                      alt={doctorData.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    getInitials(doctorData?.name ?? "DA")
                  )}
                </div>
                <h2 className="text-slate-900 font-bold text-base text-center">
                  Dr. {doctorData?.name ?? "Doctor"}
                </h2>
                <p className="text-xs text-slate-500 mt-1 text-center">
                  {doctorData?.specializations?.join(", ")}
                </p>
                <span
                  className="mt-2 text-xs font-semibold px-3 py-1 rounded-full"
                  style={{
                    backgroundColor: "rgba(14,165,233,0.1)",
                    color: "#0EA5E9",
                  }}
                >
                  {doctorData?.status === "active" ? "✓ Active" : "✗ Inactive"}
                </span>
              </div>

              <div className="space-y-3">
                {[
                  { label: "Doctor ID", value: doctorData?.doctorId },
                  { label: "Email", value: doctorData?.email },
                  { label: "Phone", value: doctorData?.phone },
                  { label: "Experience", value: doctorData?.experience ? `${doctorData.experience} years` : "—" },
                  { label: "Qualification", value: doctorData?.qualification },
                  { label: "Consultation Fee", value: doctorData?.consultationFee ? `₹${doctorData.consultationFee}` : "—" },
                  { label: "Hospital", value: doctorData?.hospital?.name },
                ].map((d) => (
                  <div
                    key={d.label}
                    className="p-3 rounded-xl"
                    style={{ backgroundColor: "#F8FAFC" }}
                  >
                    <p className="text-xs text-slate-400 font-medium">{d.label}</p>
                    <p className="text-sm font-semibold text-slate-800 mt-0.5 break-all">
                      {d.value ?? "—"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ── Main Layout ───────────────────────────────────────────────────────────────

export default function DoctorAdminLayout({ children }) {
  const router = useRouter();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [doctorData, setDoctorData] = useState(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    fetch("/api/doctor-admin/profile", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => { if (d.success) setDoctorData(d.doctor); })
      .catch(console.error);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) setIsMobileSidebarOpen(false);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleNavigate = async (href) => {
    if (href === "__logout__") {
      setIsLoggingOut(true);
      try {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/login");
        router.refresh();
      } catch {
        router.push("/login");
      }
      return;
    }
    setIsMobileSidebarOpen(false);
    router.push(href);
  };

  const SIDEBAR_WIDTH = isSidebarCollapsed ? 72 : 256;

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Desktop Sidebar */}
      <motion.aside
        className="hidden lg:flex flex-col flex-shrink-0 overflow-hidden"
        animate={{ width: SIDEBAR_WIDTH }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        style={{ backgroundColor: "#0F172A" }}
      >
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          onClose={() => {}}
          onNavigate={handleNavigate}
          doctorData={doctorData}
        />
      </motion.aside>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {isMobileSidebarOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/50 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileSidebarOpen(false)}
            />
            <motion.aside
              className="fixed left-0 top-0 h-full z-50 w-64 lg:hidden"
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            >
              <Sidebar
                isCollapsed={false}
                onClose={() => setIsMobileSidebarOpen(false)}
                onNavigate={handleNavigate}
                doctorData={doctorData}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          onMenuClick={() => setIsMobileSidebarOpen(true)}
          onToggleCollapse={() => setIsSidebarCollapsed((p) => !p)}
          doctorData={doctorData}
          onProfileClick={() => setIsProfileOpen(true)}
        />
        <motion.main
          className="flex-1 overflow-y-auto"
          style={{ backgroundColor: "#F0F9FF" }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          {children}
        </motion.main>
      </div>

      <ProfilePanel
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        doctorData={doctorData}
      />

      {/* Logout overlay */}
      <AnimatePresence>
        {isLoggingOut && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white rounded-2xl p-8 flex flex-col items-center gap-4"
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
            >
              <motion.div
                className="w-10 h-10 border-[3px] border-sky-500 border-t-transparent rounded-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
              />
              <p className="text-slate-700 font-semibold">Logging out...</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}