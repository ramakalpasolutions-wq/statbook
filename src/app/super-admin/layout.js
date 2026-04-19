/**
 * @fileoverview Super Admin Layout
 * Wraps all super-admin pages with sidebar + header.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Hospital,
  DollarSign,
  Users,
  Stethoscope,
  FlaskConical,
  Ambulance,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  Bell,
  User,
} from "lucide-react";
import StatBookLogo from "@/components/shared/StatBookLogo";
import { StatBookLogoMark } from "@/components/shared/StatBookLogo";
import { getInitials } from "@/lib/utils";

// ── Navigation Config ─────────────────────────────────────────────────────────

const navItems = [
  {
    label: "Dashboard",
    href: "/super-admin/dashboard",
    icon: LayoutDashboard,
    comingSoon: false,
  },
  {
    label: "Hospitals",
    href: "/super-admin/hospitals",
    icon: Hospital,
    comingSoon: false,
  },
  {
    label: "Revenue",
    href: null,
    icon: DollarSign,
    comingSoon: false,
    children: [
      {
        label: "Hospital Revenue",
        href: "/super-admin/revenue/hospital",
        icon: Hospital,
      },
      {
        label: "Lab Revenue",
        href: "/super-admin/revenue/lab",
        icon: FlaskConical,
      },
    ],
  },
  {
    label: "Users",
    href: "/super-admin/users",
    icon: Users,
    comingSoon: false,
  },
  {
    label: "Doctors",
    href: "/super-admin/doctors",
    icon: Stethoscope,
    comingSoon: false,
  },
  {
    label: "Labs",
    href: "/super-admin/labs",
    icon: FlaskConical,
    comingSoon: true,
  },
  {
    label: "Healthcare Escort",
    href: "/super-admin/healthcare-escort",
    icon: Ambulance,
    comingSoon: true,
  },
];

// ── Animation Variants ────────────────────────────────────────────────────────

const sidebarVariants = {
  open: {
    x: 0,
    transition: { type: "spring", stiffness: 300, damping: 30 },
  },
  closed: {
    x: -320,
    transition: { type: "spring", stiffness: 300, damping: 30 },
  },
};

const overlayVariants = {
  open: { opacity: 1, pointerEvents: "auto" },
  closed: { opacity: 0, pointerEvents: "none" },
};

const navItemVariants = {
  initial: { opacity: 0, x: -15 },
  animate: (i) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.05, duration: 0.3 },
  }),
};

const contentVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

// ── NavItem Component ─────────────────────────────────────────────────────────

function NavItem({ item, index, isCollapsed, onNavigate }) {
  const pathname = usePathname();
  const [isExpanded, setIsExpanded] = useState(false);

  const isActive = item.href
    ? pathname === item.href
    : item.children?.some((c) => pathname === c.href);

  const hasChildren = item.children && item.children.length > 0;

  useEffect(() => {
    if (hasChildren && item.children.some((c) => pathname === c.href)) {
      setIsExpanded(true);
    }
  }, [pathname, hasChildren, item.children]);

  const handleClick = () => {
    if (hasChildren) {
      setIsExpanded((prev) => !prev);
    } else if (item.href && !item.comingSoon) {
      onNavigate(item.href);
    }
  };

  return (
    <motion.div
      custom={index}
      variants={navItemVariants}
      initial="initial"
      animate="animate"
    >
      <motion.button
        onClick={handleClick}
        whileHover={{ x: 3 }}
        whileTap={{ scale: 0.98 }}
        className={`
          w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
          text-sm font-medium transition-all duration-200 relative
          ${isCollapsed ? "justify-center" : "justify-between"}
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
        <div className="flex items-center gap-3 min-w-0">
          <item.icon
            size={18}
            color={isActive ? "#0EA5E9" : "currentColor"}
            className="flex-shrink-0"
          />
          {!isCollapsed && (
            <span className="truncate">{item.label}</span>
          )}
        </div>

        {!isCollapsed && (
          <div className="flex items-center gap-2 flex-shrink-0">
            {item.comingSoon && (
              <span
                className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                style={{
                  background: "rgba(245,158,11,0.2)",
                  color: "#F59E0B",
                }}
              >
                SOON
              </span>
            )}
            {hasChildren && (
              <motion.div
                animate={{ rotate: isExpanded ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronDown size={14} />
              </motion.div>
            )}
          </div>
        )}

        {isCollapsed && isActive && (
          <div
            className="absolute right-1 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: "#0EA5E9" }}
          />
        )}
      </motion.button>

      {/* Children dropdown */}
      <AnimatePresence>
        {hasChildren && isExpanded && !isCollapsed && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="ml-4 mt-1 space-y-1 border-l border-slate-700 pl-3">
              {item.children.map((child) => {
                const childActive = pathname === child.href;
                return (
                  <motion.button
                    key={child.href}
                    onClick={() => onNavigate(child.href)}
                    whileHover={{ x: 3 }}
                    whileTap={{ scale: 0.98 }}
                    className={`
                      w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg
                      text-xs font-medium transition-all duration-200
                      ${
                        childActive
                          ? "text-sky-400"
                          : "text-slate-400 hover:text-white"
                      }
                    `}
                  >
                    <child.icon size={14} className="flex-shrink-0" />
                    <span>{child.label}</span>
                    {childActive && (
                      <ChevronRight
                        size={12}
                        className="ml-auto"
                        color="#0EA5E9"
                      />
                    )}
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Sidebar Component ─────────────────────────────────────────────────────────

function Sidebar({ isCollapsed, onClose, onNavigate, adminData }) {
  return (
    <div
      className="flex flex-col h-full"
      style={{ backgroundColor: "#0F172A" }}
    >
      {/* Logo */}
      <div
        className={`flex items-center h-16 px-4 border-b border-slate-700/50 flex-shrink-0 ${
          isCollapsed ? "justify-center" : "justify-between"
        }`}
      >
        {isCollapsed ? (
          <StatBookLogoMark size={36} animate={false} />
        ) : (
          <StatBookLogo
            size="sm"
            theme="dark"
            animate={false}
            href={null}
          />
        )}
        {!isCollapsed && (
          <button
            onClick={onClose}
            className="lg:hidden text-slate-400 hover:text-white transition-colors p-1"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {/* Nav items */}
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

      {/* Admin profile + logout */}
      <div className="flex-shrink-0 border-t border-slate-700/50 p-3">
        {!isCollapsed && adminData && (
          <motion.div
            className="flex items-center gap-3 px-3 py-2.5 mb-2 rounded-xl"
            style={{ backgroundColor: "rgba(255,255,255,0.05)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold text-white"
              style={{
                background: "linear-gradient(135deg, #0EA5E9, #10B981)",
              }}
            >
              {adminData.name
                ? adminData.name.slice(0, 2).toUpperCase()
                : "SA"}
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-semibold truncate">
                {adminData.name ?? "Super Admin"}
              </p>
              <p className="text-slate-400 text-[10px] truncate">
                {adminData.email ?? ""}
              </p>
            </div>
          </motion.div>
        )}

        {/* Logout */}
        <motion.button
          onClick={() => onNavigate("__logout__")}
          whileHover={{ x: 3 }}
          whileTap={{ scale: 0.98 }}
          className={`
            w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
            text-slate-400 hover:text-red-400 hover:bg-red-500/10
            text-sm font-medium transition-all duration-200
            ${isCollapsed ? "justify-center" : ""}
          `}
          title={isCollapsed ? "Logout" : undefined}
        >
          <LogOut size={18} className="flex-shrink-0" />
          {!isCollapsed && <span>Logout</span>}
        </motion.button>
      </div>
    </div>
  );
}

// ── Header Component ──────────────────────────────────────────────────────────

function Header({
  onMenuClick,
  isCollapsed,
  onToggleCollapse,
  adminData,
  onProfileClick,
}) {
  const pathname = usePathname();

  const getPageTitle = () => {
    const segments = pathname.split("/").filter(Boolean);
    const last = segments[segments.length - 1];
    const titleMap = {
      dashboard: "Dashboard",
      hospitals: "Hospitals",
      hospital: "Hospital Revenue",
      lab: "Lab Revenue",
      users: "Users",
      doctors: "Doctors",
      labs: "Labs",
      "healthcare-escort": "Healthcare Escort",
      revenue: "Revenue",
    };
    return titleMap[last] ?? "StatBook Admin";
  };

  return (
    <header
      className="h-16 flex items-center justify-between px-4 md:px-6 border-b border-slate-100 bg-white flex-shrink-0 sticky top-0 z-30"
      style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}
    >
      <div className="flex items-center gap-4">
        {/* Mobile menu */}
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        {/* Desktop collapse */}
        <button
          onClick={onToggleCollapse}
          className="hidden lg:flex p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
          aria-label="Toggle sidebar"
        >
          <Menu size={20} />
        </button>

        <div>
          <h1 className="text-base md:text-lg font-bold text-slate-900">
            {getPageTitle()}
          </h1>
          <p className="text-xs text-slate-400 hidden sm:block">
            StatBook Super Admin Panel
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        {/* Bell */}
        <button className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors">
          <Bell size={18} />
          <span
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
            style={{ backgroundColor: "#EF4444" }}
          />
        </button>

        {/* Profile */}
        <motion.button
          onClick={onProfileClick}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="flex items-center gap-2 p-1.5 pr-3 rounded-xl border border-slate-200 hover:border-sky-300 hover:bg-sky-50 transition-all"
        >
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white"
            style={{
              background: "linear-gradient(135deg, #0EA5E9, #10B981)",
            }}
          >
            {adminData?.name
              ? adminData.name.slice(0, 2).toUpperCase()
              : "SA"}
          </div>
          <span className="text-sm font-semibold text-slate-700 hidden sm:block">
            {adminData?.name ?? "Super Admin"}
          </span>
        </motion.button>
      </div>
    </header>
  );
}

// ── Profile Slide Panel ───────────────────────────────────────────────────────

function ProfilePanel({ isOpen, onClose, adminData }) {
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
            initial={{ x: 320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 320, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            {/* Panel header */}
            <div
              className="flex items-center justify-between p-5 border-b border-slate-100"
              style={{
                background:
                  "linear-gradient(135deg, #0F172A 0%, #1E293B 100%)",
              }}
            >
              <div>
                <p className="text-white font-bold text-sm">
                  Super Admin
                </p>
                <p className="text-slate-400 text-xs">
                  StatBook Administrator
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Profile content */}
            <div className="flex-1 overflow-y-auto p-5">
              {/* Avatar */}
              <div className="flex flex-col items-center mb-6 mt-2">
                <div
                  className="w-20 h-20 rounded-2xl flex items-center justify-center text-2xl font-bold text-white mb-3"
                  style={{
                    background:
                      "linear-gradient(135deg, #0EA5E9, #10B981)",
                  }}
                >
                  {adminData?.name
                    ? adminData.name.slice(0, 2).toUpperCase()
                    : "SA"}
                </div>
                <h2 className="text-slate-900 font-bold text-lg">
                  {adminData?.name ?? "Super Admin"}
                </h2>
                <span
                  className="mt-1.5 text-xs font-semibold px-3 py-1 rounded-full"
                  style={{
                    backgroundColor: "rgba(14,165,233,0.1)",
                    color: "#0EA5E9",
                  }}
                >
                  Super Administrator
                </span>
              </div>

              {/* Details */}
              <div className="space-y-3">
                {[
                  { label: "Email", value: adminData?.email ?? "—" },
                  { label: "Phone", value: adminData?.phone ?? "—" },
                  {
                    label: "Account Created",
                    value: adminData?.createdAt
                      ? new Date(adminData.createdAt).toLocaleDateString(
                          "en-IN"
                        )
                      : "—",
                  },
                ].map((detail) => (
                  <div
                    key={detail.label}
                    className="p-3 rounded-xl"
                    style={{ backgroundColor: "#F8FAFC" }}
                  >
                    <p className="text-xs text-slate-400 font-medium mb-1">
                      {detail.label}
                    </p>
                    <p className="text-sm text-slate-800 font-semibold break-all">
                      {detail.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Platform info */}
              <div
                className="mt-5 p-4 rounded-xl"
                style={{
                  background:
                    "linear-gradient(135deg, rgba(14,165,233,0.05), rgba(16,185,129,0.05))",
                  border: "1px solid rgba(14,165,233,0.15)",
                }}
              >
                <p className="text-xs text-slate-500 font-medium mb-2">
                  Platform
                </p>
                <p className="text-sm font-bold text-slate-800">
                  StatBook
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Your Health, Instantly Booked
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ── Main Layout ───────────────────────────────────────────────────────────────

export default function SuperAdminLayout({ children }) {
  const router = useRouter();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [adminData, setAdminData] = useState(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    async function fetchAdminData() {
      try {
        const res = await fetch("/api/super-admin/profile", {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          setAdminData(data.admin);
        }
      } catch (err) {
        console.error("[StatBook] Failed to fetch admin profile:", err);
      }
    }
    fetchAdminData();
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsMobileSidebarOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleNavigate = async (href) => {
    if (href === "__logout__") {
      await handleLogout();
      return;
    }
    setIsMobileSidebarOpen(false);
    router.push(href);
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      router.push("/login");
    }
  };

  const SIDEBAR_WIDTH = isSidebarCollapsed ? 72 : 260;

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
          adminData={adminData}
        />
      </motion.aside>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {isMobileSidebarOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/50 lg:hidden"
              variants={overlayVariants}
              initial="closed"
              animate="open"
              exit="closed"
              onClick={() => setIsMobileSidebarOpen(false)}
            />
            <motion.aside
              className="fixed left-0 top-0 h-full z-50 w-[260px] lg:hidden"
              variants={sidebarVariants}
              initial="closed"
              animate="open"
              exit="closed"
            >
              <Sidebar
                isCollapsed={false}
                onClose={() => setIsMobileSidebarOpen(false)}
                onNavigate={handleNavigate}
                adminData={adminData}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          onMenuClick={() => setIsMobileSidebarOpen(true)}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed((p) => !p)}
          adminData={adminData}
          onProfileClick={() => setIsProfileOpen(true)}
        />

        <motion.main
          className="flex-1 overflow-y-auto"
          style={{ backgroundColor: "#F0F9FF" }}
          variants={contentVariants}
          initial="initial"
          animate="animate"
        >
          {children}
        </motion.main>
      </div>

      {/* Profile slide panel */}
      <ProfilePanel
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        adminData={adminData}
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
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
            >
              <motion.div
                className="w-10 h-10 border-[3px] border-sky-500 border-t-transparent rounded-full"
                animate={{ rotate: 360 }}
                transition={{
                  duration: 0.8,
                  repeat: Infinity,
                  ease: "linear",
                }}
              />
              <p className="text-slate-700 font-semibold">
                Logging out of StatBook...
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}