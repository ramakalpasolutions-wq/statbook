/**
 * @fileoverview Hospital Admin Consultation Management Page
 * Search, filter, complete, and reschedule consultations.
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
  Search, Filter, RefreshCw, CheckCircle2,
  CalendarDays, AlertCircle, X, ChevronLeft,
  ChevronRight, ChevronsLeft, ChevronsRight,
  ArrowUpDown, Laptop, Building2, Clock,
  User, Stethoscope, Phone,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

// ── Reschedule Modal ──────────────────────────────────────────────────────────

function RescheduleModal({ isOpen, consultation, onClose, onSuccess }) {
  const [newDate, setNewDate] = useState("");
  const [newSlot, setNewSlot] = useState("");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const TIME_SLOTS = [
    "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
    "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM",
  ];

  const handleSubmit = async () => {
    if (!newDate || !newSlot) {
      setError("Please select date and time slot");
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      const res = await fetch(
        `/api/hospital-admin/consultations/${consultation.id}/reschedule`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            newDate,
            newTimeSlot: newSlot,
            reason,
          }),
        }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.message ?? "Reschedule failed");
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
            onClick={onClose}
          />
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md"
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div
                className="flex items-center justify-between px-5 py-4 border-b border-slate-100"
                style={{ background: "linear-gradient(135deg, #0F172A, #1E293B)" }}
              >
                <div className="flex items-center gap-3">
                  <CalendarDays size={18} color="#0EA5E9" />
                  <h2 className="text-white font-bold">Reschedule Consultation</h2>
                </div>
                <button onClick={onClose} className="text-slate-400 hover:text-white">
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 space-y-4">
                {/* Patient info */}
                {consultation && (
                  <div
                    className="p-3 rounded-xl border border-slate-200 text-sm"
                    style={{ backgroundColor: "#F8FAFC" }}
                  >
                    <p className="font-semibold text-slate-800">
                      {consultation.patientName}
                    </p>
                    <p className="text-slate-400 text-xs mt-0.5">
                      Dr. {consultation.doctorName} •{" "}
                      {consultation.date
                        ? formatDate(new Date(consultation.date), "short")
                        : "—"}{" "}
                      • {consultation.timeSlot}
                    </p>
                  </div>
                )}

                {error && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200">
                    <AlertCircle size={14} color="#DC2626" />
                    <p className="text-red-700 text-sm">{error}</p>
                  </div>
                )}

                {/* New date */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    New Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={newDate}
                    min={new Date().toISOString().split("T")[0]}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-300"
                  />
                </div>

                {/* New time slot */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    New Time Slot <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {TIME_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setNewSlot(slot)}
                        className={`px-2 py-2 rounded-lg text-xs font-semibold border transition-all ${
                          newSlot === slot
                            ? "border-sky-400 bg-sky-50 text-sky-700"
                            : "border-slate-200 text-slate-600 hover:border-sky-300"
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Reason */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Reason (optional)
                  </label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={2}
                    placeholder="Reason for rescheduling..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-300 resize-none"
                  />
                </div>
              </div>

              <div className="flex gap-3 px-5 py-4 border-t border-slate-100">
                <button
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-60"
                  style={{
                    background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
                  }}
                >
                  {isSubmitting ? "Rescheduling..." : "Confirm Reschedule"}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function ConsultationPage() {
  const [consultations, setConsultations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    status: "",
    dateFrom: "",
    dateTo: "",
    today: false,
  });
  const [selectedConsultation, setSelectedConsultation] = useState(null);
  const [showReschedule, setShowReschedule] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (filters.status) params.set("status", filters.status);
      if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
      if (filters.dateTo) params.set("dateTo", filters.dateTo);
      if (filters.today) params.set("today", "true");

      const res = await fetch(
        `/api/hospital-admin/consultations?${params}`,
        { credentials: "include", cache: "no-store" }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setConsultations(data.consultations ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── Mark Complete ───────────────────────────────────────────────────────────

  const handleComplete = useCallback(async (consultationId) => {
    setActionLoadingId(consultationId);
    try {
      const res = await fetch(
        `/api/hospital-admin/consultations/${consultationId}/complete`,
        { method: "PATCH", credentials: "include" }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setConsultations((prev) =>
        prev.map((c) =>
          c.id === consultationId ? { ...c, status: "completed" } : c
        )
      );
      showToast("Consultation marked as completed!");
    } catch (err) {
      showToast(err.message ?? "Action failed", "error");
    } finally {
      setActionLoadingId(null);
    }
  }, [showToast]);

  // ── Columns ─────────────────────────────────────────────────────────────────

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
      id: "patient",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-700"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Patient <ArrowUpDown size={12} />
        </button>
      ),
      accessorFn: (row) => row.patientName,
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center text-white text-xs font-bold"
            style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
          >
            {row.original.patientName?.[0]?.toUpperCase() ?? "P"}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800">
              {row.original.patientName}
            </p>
            <p className="text-xs text-slate-400 font-mono">
              {row.original.user?.userId ?? "—"}
            </p>
          </div>
        </div>
      ),
      size: 200,
    },
    {
      id: "doctor",
      header: "Doctor",
      accessorFn: (row) => row.doctor?.name ?? "",
      cell: ({ getValue }) => (
        <div className="flex items-center gap-1.5">
          <Stethoscope size={13} color="#0EA5E9" />
          <span className="text-sm text-slate-600">Dr. {getValue()}</span>
        </div>
      ),
      size: 160,
    },
    {
      id: "datetime",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-700"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Date & Time <ArrowUpDown size={12} />
        </button>
      ),
      accessorFn: (row) => row.date,
      cell: ({ row }) => (
        <div>
          <p className="text-sm font-semibold text-slate-800">
            {row.original.date
              ? formatDate(new Date(row.original.date), "short")
              : "—"}
          </p>
          <p className="text-xs text-slate-400 flex items-center gap-1">
            <Clock size={10} />
            {row.original.timeSlot}
          </p>
        </div>
      ),
      size: 140,
    },
    {
      id: "type",
      header: "Type",
      accessorFn: (row) => row.type,
      cell: ({ getValue }) => {
        const type = getValue();
        return (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
              type === "online"
                ? "bg-sky-100 text-sky-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {type === "online" ? <Laptop size={10} /> : <Building2 size={10} />}
            {type === "online" ? "Online" : "In-Person"}
          </span>
        );
      },
      size: 110,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ getValue }) => {
        const s = getValue();
        const config = {
          pending:     { bg: "#FEF3C7", text: "#D97706", label: "Pending" },
          confirmed:   { bg: "#D1FAE5", text: "#059669", label: "Confirmed" },
          completed:   { bg: "#DBEAFE", text: "#2563EB", label: "Completed" },
          cancelled:   { bg: "#FEE2E2", text: "#DC2626", label: "Cancelled" },
          rescheduled: { bg: "#EDE9FE", text: "#7C3AED", label: "Rescheduled" },
        };
        const c = config[s] ?? config.pending;
        return (
          <span
            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold"
            style={{ backgroundColor: c.bg, color: c.text }}
          >
            {c.label}
          </span>
        );
      },
      size: 110,
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const c = row.original;
        const isActive =
          c.status !== "completed" && c.status !== "cancelled";
        const isLoading = actionLoadingId === c.id;

        return (
          <div className="flex items-center gap-1.5">
            {isActive && (
              <>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleComplete(c.id)}
                  disabled={isLoading}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white disabled:opacity-60"
                  style={{
                    background: "linear-gradient(135deg, #10B981, #059669)",
                  }}
                  title="Mark Complete"
                >
                  {isLoading ? (
                    <RefreshCw size={11} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={11} />
                  )}
                  <span className="hidden sm:inline">Complete</span>
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setSelectedConsultation({
                      ...c,
                      doctorName: c.doctor?.name,
                    });
                    setShowReschedule(true);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-sky-700 border border-sky-200 hover:bg-sky-50"
                  title="Reschedule"
                >
                  <CalendarDays size={11} />
                  <span className="hidden sm:inline">Reschedule</span>
                </motion.button>
              </>
            )}
            {!isActive && (
              <span className="text-xs text-slate-300">—</span>
            )}
          </div>
        );
      },
      size: 180,
      enableSorting: false,
    },
  ], [actionLoadingId, handleComplete]);

  const table = useReactTable({
    data: consultations,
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
          <h1 className="text-2xl font-bold text-slate-900">Consultations</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {consultations.length} total consultations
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

      {/* Table card */}
      <div
        className="bg-white rounded-2xl overflow-hidden"
        style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
      >
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                placeholder="Search by User ID or name..."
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

            <div className="flex items-center gap-2 ml-auto flex-wrap">
              {/* Today filter */}
              <button
                onClick={() =>
                  setFilters((p) => ({ ...p, today: !p.today, dateFrom: "", dateTo: "" }))
                }
                className={`px-3 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                  filters.today
                    ? "border-sky-400 bg-sky-50 text-sky-700"
                    : "border-slate-200 text-slate-600 hover:border-sky-300"
                }`}
              >
                Today
              </button>

              {/* Filter toggle */}
              <button
                onClick={() => setShowFilters((p) => !p)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                  showFilters
                    ? "border-sky-400 bg-sky-50 text-sky-700"
                    : "border-slate-200 text-slate-600"
                }`}
              >
                <Filter size={14} />
                Filters
              </button>

              <button
                onClick={fetchData}
                className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:border-sky-300"
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </div>

          {/* Filter bar */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                className="flex flex-wrap gap-3 mt-3"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
              >
                <select
                  value={filters.status}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, status: e.target.value }))
                  }
                  className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-300"
                >
                  <option value="">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="rescheduled">Rescheduled</option>
                </select>

                <input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, dateFrom: e.target.value, today: false }))
                  }
                  className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-300"
                  placeholder="From date"
                />
                <input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, dateTo: e.target.value, today: false }))
                  }
                  className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-300"
                  placeholder="To date"
                />

                <button
                  onClick={() =>
                    setFilters({ status: "", dateFrom: "", dateTo: "", today: false })
                  }
                  className="flex items-center gap-1.5 px-3 py-2 text-sm border border-slate-200 rounded-xl text-slate-500 hover:text-slate-700"
                >
                  <X size={13} />
                  Reset
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Error */}
        {error && (
          <div className="m-4 flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200">
            <AlertCircle size={16} color="#DC2626" />
            <p className="text-red-700 text-sm">{error}</p>
            <button onClick={fetchData} className="ml-auto text-red-600 text-sm font-semibold">
              Retry
            </button>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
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
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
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
                        <CalendarDays size={36} className="opacity-30" />
                        <p className="font-semibold text-slate-500">
                          No consultations found
                        </p>
                        <p className="text-sm">
                          {globalFilter
                            ? "Try adjusting your search"
                            : "Consultations will appear here when patients book"}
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
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    ))}
                  </motion.tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!isLoading && consultations.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              Showing{" "}
              {table.getState().pagination.pageIndex *
                table.getState().pagination.pageSize + 1}
              –
              {Math.min(
                (table.getState().pagination.pageIndex + 1) *
                  table.getState().pagination.pageSize,
                table.getFilteredRowModel().rows.length
              )}{" "}
              of {table.getFilteredRowModel().rows.length}
            </p>
            <div className="flex items-center gap-2">
              <select
                value={table.getState().pagination.pageSize}
                onChange={(e) => table.setPageSize(Number(e.target.value))}
                className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none"
              >
                {[10, 20, 50].map((s) => (
                  <option key={s} value={s}>{s}/page</option>
                ))}
              </select>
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
          </div>
        )}
      </div>

      {/* Reschedule Modal */}
      <RescheduleModal
        isOpen={showReschedule}
        consultation={selectedConsultation}
        onClose={() => {
          setShowReschedule(false);
          setSelectedConsultation(null);
        }}
        onSuccess={() => {
          fetchData();
          showToast("Consultation rescheduled successfully!");
        }}
      />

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