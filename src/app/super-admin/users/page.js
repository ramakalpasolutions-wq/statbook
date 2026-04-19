/**
 * @fileoverview Super Admin Users Page
 * Search, view, and manage all patient accounts.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
} from "@tanstack/react-table";
import {
  Users, UserCheck, UserX, Search, RefreshCw,
  Eye, ArrowUpDown, AlertCircle, X, Calendar,
  Phone, Mail, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, CheckCircle2,
  Clock, Stethoscope,
} from "lucide-react";
import { formatDate, formatCurrency, getInitials } from "@/lib/utils";

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

// ── User Detail Modal ─────────────────────────────────────────────────────────

function UserDetailModal({ isOpen, user, onClose }) {
  const [details, setDetails] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && user?.id) {
      setIsLoading(true);
      fetch(`/api/super-admin/users/${user.id}`, { credentials: "include" })
        .then((r) => r.json())
        .then((d) => { if (d.success) setDetails(d.user); })
        .catch(console.error)
        .finally(() => setIsLoading(false));
    }
    if (!isOpen) setDetails(null);
  }, [isOpen, user?.id]);

  const data = details ?? user;

  const statusConfig = {
    pending:     { bg: "#FEF3C7", text: "#D97706", label: "Pending" },
    confirmed:   { bg: "#D1FAE5", text: "#059669", label: "Confirmed" },
    completed:   { bg: "#DBEAFE", text: "#2563EB", label: "Completed" },
    cancelled:   { bg: "#FEE2E2", text: "#DC2626", label: "Cancelled" },
    rescheduled: { bg: "#EDE9FE", text: "#7C3AED", label: "Rescheduled" },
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
            onClick={onClose}
          />
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col"
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div
                className="flex items-center justify-between px-6 py-4 border-b border-slate-100 flex-shrink-0"
                style={{ background: "linear-gradient(135deg, #0F172A, #1E293B)" }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm"
                    style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
                  >
                    {getInitials(data?.name ?? "U")}
                  </div>
                  <div>
                    <h2 className="text-white font-bold">{data?.name ?? "User"}</h2>
                    <p className="text-slate-400 text-xs font-mono">{data?.userId ?? "—"}</p>
                  </div>
                </div>
                <button onClick={onClose} className="text-slate-400 hover:text-white">
                  <X size={20} />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-6">
                {isLoading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 6 }, (_, i) => (
                      <div key={i} className="h-5 bg-slate-100 rounded animate-pulse" />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-5">
                    {/* Status */}
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                        data?.status === "active"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${data?.status === "active" ? "bg-emerald-500" : "bg-red-500"}`} />
                      {data?.status === "active" ? "Active" : "Inactive"}
                    </span>

                    {/* Personal info */}
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                        Personal Information
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[
                          { icon: Mail, label: "Email", value: data?.email },
                          { icon: Phone, label: "Phone", value: data?.phone },
                          { icon: Calendar, label: "Joined", value: data?.createdAt ? formatDate(new Date(data.createdAt), "short") : "—" },
                        ].map((item) => (
                          <div
                            key={item.label}
                            className="flex items-start gap-3 p-3 rounded-xl bg-slate-50"
                          >
                            <item.icon size={15} color="#94A3B8" className="mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="text-xs text-slate-400">{item.label}</p>
                              <p className="text-sm font-semibold text-slate-800 break-all">
                                {item.value ?? "—"}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Consultation stats */}
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                        Consultation History
                      </p>
                      <div className="grid grid-cols-3 gap-3 mb-4">
                        {[
                          { label: "Total", value: details?._count?.consultations ?? 0, color: "#0EA5E9" },
                          { label: "Completed", value: details?.completedCount ?? 0, color: "#10B981" },
                          { label: "Cancelled", value: details?.cancelledCount ?? 0, color: "#EF4444" },
                        ].map((s) => (
                          <div
                            key={s.label}
                            className="text-center p-3 rounded-xl"
                            style={{ backgroundColor: s.color + "10" }}
                          >
                            <p className="text-xl font-bold" style={{ color: s.color }}>
                              {s.value}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
                          </div>
                        ))}
                      </div>

                      {/* Consultation list */}
                      {details?.consultations && details.consultations.length > 0 && (
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {details.consultations.map((c) => {
                            const sc = statusConfig[c.status] ?? statusConfig.pending;
                            return (
                              <div
                                key={c.id}
                                className="flex items-center justify-between p-3 rounded-xl border border-slate-100"
                              >
                                <div className="flex items-center gap-3">
                                  <div
                                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                                    style={{ backgroundColor: "rgba(14,165,233,0.1)" }}
                                  >
                                    <Stethoscope size={14} color="#0EA5E9" />
                                  </div>
                                  <div>
                                    <p className="text-sm font-semibold text-slate-800">
                                      Dr. {c.doctor?.name ?? "—"}
                                    </p>
                                    <p className="text-xs text-slate-400">
                                      {c.date ? formatDate(new Date(c.date), "short") : "—"} •{" "}
                                      {c.type}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex flex-col items-end gap-1">
                                  <span
                                    className="text-xs font-bold px-2 py-0.5 rounded-full"
                                    style={{ backgroundColor: sc.bg, color: sc.text }}
                                  >
                                    {sc.label}
                                  </span>
                                  {c.statusChangedBy && (
                                    <p className="text-[10px] text-slate-400">
                                      by {c.statusChangedBy}
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Family members */}
                    {data?.familyMembers && data.familyMembers.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                          Family Members ({data.familyMembers.length})
                        </p>
                        <div className="space-y-2">
                          {data.familyMembers.map((m, i) => (
                            <div
                              key={i}
                              className="flex items-center gap-3 p-3 rounded-xl bg-slate-50"
                            >
                              <div
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white"
                                style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
                              >
                                {getInitials(m.name ?? "FM")}
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-slate-800">{m.name}</p>
                                <p className="text-xs text-slate-400">
                                  {m.relation} • Age: {m.age ?? "—"}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ── Main Users Page ───────────────────────────────────────────────────────────

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showDetail, setShowDetail] = useState(false);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await fetch("/api/super-admin/users", {
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setUsers(data.users ?? []);
      setStats(data.stats ?? null);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const columns = useMemo(() => [
    {
      id: "sno",
      header: "S.No",
      cell: ({ row }) => (
        <span className="text-slate-400 text-xs">{row.index + 1}</span>
      ),
      size: 50,
      enableSorting: false,
    },
    {
      accessorKey: "userId",
      header: "User ID",
      cell: ({ getValue }) => (
        <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
          {getValue()}
        </span>
      ),
      size: 140,
    },
    {
      accessorKey: "name",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-700"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Username <ArrowUpDown size={12} />
        </button>
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center text-white text-xs font-bold"
            style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
          >
            {getInitials(row.original.name)}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800">{row.original.name}</p>
            <p className="text-xs text-slate-400">{row.original.email}</p>
          </div>
        </div>
      ),
      size: 220,
    },
    {
      id: "totalConsultations",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-700"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Total Consults <ArrowUpDown size={12} />
        </button>
      ),
      accessorFn: (row) => row._count?.consultations ?? 0,
      cell: ({ getValue }) => (
        <span className="text-sm font-semibold text-slate-700">
          {getValue()}
        </span>
      ),
      size: 130,
    },
    {
      id: "lastConsultation",
      header: "Last Consultation",
      accessorFn: (row) => row.lastConsultationDate ?? null,
      cell: ({ getValue }) => (
        <span className="text-sm text-slate-500">
          {getValue()
            ? formatDate(new Date(getValue()), "short")
            : <span className="text-slate-300">Never</span>}
        </span>
      ),
      size: 150,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ getValue }) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
            getValue() === "active"
              ? "bg-emerald-100 text-emerald-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              getValue() === "active" ? "bg-emerald-500" : "bg-red-500"
            }`}
          />
          {getValue() === "active" ? "Active" : "Inactive"}
        </span>
      ),
      size: 90,
    },
    {
      id: "actions",
      header: "Action",
      cell: ({ row }) => (
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            setSelectedUser(row.original);
            setShowDetail(true);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-sky-600 border border-sky-200 hover:bg-sky-50 transition-all"
        >
          <Eye size={13} />
          View Details
        </motion.button>
      ),
      size: 110,
      enableSorting: false,
    },
  ], []);

  const table = useReactTable({
    data: users,
    columns,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  return (
    <motion.div
      className="p-4 md:p-6 lg:p-8 max-w-[1400px] mx-auto"
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Users</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {users.length.toLocaleString("en-IN")} registered patients on StatBook
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={fetchData}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold"
          style={{ background: "linear-gradient(135deg, #0EA5E9, #0284C7)" }}
        >
          <RefreshCw size={15} className={isLoading ? "animate-spin" : ""} />
          Refresh
        </motion.button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {[
          {
            label: "Total Users", value: (stats?.totalUsers ?? 0).toLocaleString("en-IN"),
            icon: Users, color: "#0EA5E9", index: 0,
          },
          {
            label: "Active Users", value: (stats?.activeUsers ?? 0).toLocaleString("en-IN"),
            icon: UserCheck, color: "#10B981", index: 1,
          },
          {
            label: "Inactive Users", value: (stats?.inactiveUsers ?? 0).toLocaleString("en-IN"),
            icon: UserX, color: "#EF4444", index: 2,
          },
        ].map((card) => (
          <motion.div
            key={card.label}
            custom={card.index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0, transition: { delay: card.index * 0.08 } }}
            whileHover={{ y: -3 }}
            className="bg-white rounded-2xl p-5 relative overflow-hidden"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <div
              className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-[0.07] -translate-y-4 translate-x-4"
              style={{ backgroundColor: card.color }}
            />
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
              style={{ backgroundColor: card.color + "15" }}
            >
              <card.icon size={20} color={card.color} />
            </div>
            <p className="text-2xl font-bold text-slate-900">{card.value}</p>
            <p className="text-sm text-slate-500 mt-1">{card.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Table */}
      <div
        className="bg-white rounded-2xl overflow-hidden"
        style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
      >
        {/* Toolbar */}
        <div className="flex items-center gap-3 p-4 border-b border-slate-100">
          <div className="relative flex-1 max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Search by username or User ID..."
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-300"
            />
            {globalFilter && (
              <button
                onClick={() => setGlobalFilter("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="m-4 flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200">
            <AlertCircle size={16} color="#DC2626" />
            <p className="text-red-700 text-sm">{error}</p>
            <button onClick={fetchData} className="ml-auto text-red-600 text-sm font-semibold">Retry</button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="border-b border-slate-100 bg-slate-50">
                  {hg.headers.map((header) => (
                    <th
                      key={header.id}
                      className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider"
                      style={{ width: header.getSize() }}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-slate-50">
              {isLoading
                ? Array.from({ length: 7 }, (_, i) => (
                    <tr key={i} className="animate-pulse">
                      {columns.map((col) => (
                        <td key={col.id ?? col.accessorKey} className="px-4 py-4">
                          <div className="h-4 bg-slate-100 rounded" />
                        </td>
                      ))}
                    </tr>
                  ))
                : table.getRowModel().rows.length === 0
                ? (
                  <tr>
                    <td colSpan={columns.length} className="px-4 py-16 text-center">
                      <div className="flex flex-col items-center gap-3 text-slate-400">
                        <Users size={36} className="opacity-30" />
                        <p className="font-semibold text-slate-500">
                          {globalFilter ? "No users match your search" : "No users registered yet"}
                        </p>
                      </div>
                    </td>
                  </tr>
                )
                : table.getRowModel().rows.map((row, i) => (
                  <motion.tr
                    key={row.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3.5 whitespace-nowrap">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </motion.tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!isLoading && users.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              Showing {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}–
              {Math.min(
                (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                table.getFilteredRowModel().rows.length
              )} of {table.getFilteredRowModel().rows.length}
            </p>
            <div className="flex items-center gap-1">
              {[
                { icon: ChevronsLeft, fn: () => table.setPageIndex(0), disabled: !table.getCanPreviousPage() },
                { icon: ChevronLeft, fn: () => table.previousPage(), disabled: !table.getCanPreviousPage() },
                { icon: ChevronRight, fn: () => table.nextPage(), disabled: !table.getCanNextPage() },
                { icon: ChevronsRight, fn: () => table.setPageIndex(table.getPageCount() - 1), disabled: !table.getCanNextPage() },
              ].map(({ icon: Icon, fn, disabled }, idx) => (
                <button
                  key={idx}
                  onClick={fn}
                  disabled={disabled}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:border-sky-300 disabled:opacity-40"
                >
                  <Icon size={13} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* User Detail Modal */}
      <UserDetailModal
        isOpen={showDetail}
        user={selectedUser}
        onClose={() => { setShowDetail(false); setSelectedUser(null); }}
      />
    </motion.div>
  );
}