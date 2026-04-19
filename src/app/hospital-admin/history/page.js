/**
 * @fileoverview Hospital Admin Consultation History Page
 * Full history with filters by doctor name and date range.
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
  History, Search, Filter, RefreshCw, X,
  AlertCircle, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, ArrowUpDown,
  Activity, CalendarCheck, CalendarDays,
  Laptop, Building2, Clock,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

function StatusBadge({ status }) {
  const config = {
    pending:     { bg: "#FEF3C7", text: "#D97706", label: "Pending" },
    confirmed:   { bg: "#D1FAE5", text: "#059669", label: "Confirmed" },
    completed:   { bg: "#DBEAFE", text: "#2563EB", label: "Completed" },
    cancelled:   { bg: "#FEE2E2", text: "#DC2626", label: "Cancelled" },
    rescheduled: { bg: "#EDE9FE", text: "#7C3AED", label: "Rescheduled" },
  };
  const c = config[status] ?? config.pending;
  return (
    <span
      className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold"
      style={{ backgroundColor: c.bg, color: c.text }}
    >
      {c.label}
    </span>
  );
}

export default function HistoryPage() {
  const [consultations, setConsultations] = useState([]);
  const [stats, setStats] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState([{ id: "datetime", desc: true }]);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    doctorId: "",
    dateFrom: "",
    dateTo: "",
    status: "",
  });

  // Fetch doctors for filter dropdown
  useEffect(() => {
    fetch("/api/hospital-admin/doctors", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => { if (d.success) setDoctors(d.doctors ?? []); })
      .catch(console.error);
  }, []);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (filters.status) params.set("status", filters.status);
      if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
      if (filters.dateTo) params.set("dateTo", filters.dateTo);
      if (filters.doctorId) params.set("doctorId", filters.doctorId);

      const [consultRes, statsRes] = await Promise.all([
        fetch(`/api/hospital-admin/consultations?${params}`, {
          credentials: "include",
          cache: "no-store",
        }),
        fetch("/api/hospital-admin/history/stats", {
          credentials: "include",
          cache: "no-store",
        }),
      ]);

      const [consultData, statsData] = await Promise.all([
        consultRes.json(),
        statsRes.json(),
      ]);

      if (!consultData.success) throw new Error(consultData.error);
      setConsultations(consultData.consultations ?? []);
      if (statsData.success) setStats(statsData.stats);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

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
      id: "doctorName",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-700"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Doctor <ArrowUpDown size={12} />
        </button>
      ),
      accessorFn: (row) => row.doctor?.name ?? "",
      cell: ({ getValue }) => (
        <span className="text-sm font-medium text-slate-700">
          Dr. {getValue() || "—"}
        </span>
      ),
      size: 160,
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
        <div>
          <p className="text-sm font-semibold text-slate-800">
            {row.original.patientName}
          </p>
          <p className="text-xs text-slate-400">
            {row.original.user?.phone ?? "—"}
          </p>
        </div>
      ),
      size: 180,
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
      cell: ({ getValue }) => <StatusBadge status={getValue()} />,
      size: 110,
    },
  ], []);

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
    initialState: { pagination: { pageSize: 15 } },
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
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <History size={22} color="#8B5CF6" />
            Consultation History
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Complete consultation records for your hospital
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
            label: "Total",
            value: stats?.total ?? consultations.length,
            icon: History,
            color: "#8B5CF6",
          },
          {
            label: "This Month",
            value: stats?.thisMonth ?? 0,
            icon: CalendarDays,
            color: "#0EA5E9",
          },
          {
            label: "Today",
            value: stats?.today ?? 0,
            icon: Activity,
            color: "#10B981",
          },
        ].map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0, transition: { delay: i * 0.08 } }}
            whileHover={{ y: -3 }}
            className="bg-white rounded-2xl p-5 relative overflow-hidden"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <div
              className="absolute top-0 right-0 w-20 h-20 rounded-full opacity-[0.07] -translate-y-4 translate-x-4"
              style={{ backgroundColor: card.color }}
            />
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center mb-3"
              style={{ backgroundColor: card.color + "15" }}
            >
              <card.icon size={18} color={card.color} />
            </div>
            <p className="text-2xl font-bold text-slate-900">
              {(card.value ?? 0).toLocaleString("en-IN")}
            </p>
            <p className="text-sm text-slate-500 mt-1">{card.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Table card */}
      <div
        className="bg-white rounded-2xl overflow-hidden"
        style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
      >
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                placeholder="Search patient or doctor..."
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

            <div className="flex items-center gap-2 ml-auto">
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
            </div>
          </div>

          <AnimatePresence>
            {showFilters && (
              <motion.div
                className="flex flex-wrap gap-3 mt-3"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
              >
                {/* Doctor filter */}
                <select
                  value={filters.doctorId}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, doctorId: e.target.value }))
                  }
                  className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-300"
                >
                  <option value="">All Doctors</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      Dr. {d.name}
                    </option>
                  ))}
                </select>

                {/* Status filter */}
                <select
                  value={filters.status}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, status: e.target.value }))
                  }
                  className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-300"
                >
                  <option value="">All Status</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="rescheduled">Rescheduled</option>
                  <option value="pending">Pending</option>
                </select>

                <input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, dateFrom: e.target.value }))
                  }
                  className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-300"
                />
                <input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, dateTo: e.target.value }))
                  }
                  className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-300"
                />

                <button
                  onClick={() =>
                    setFilters({ doctorId: "", dateFrom: "", dateTo: "", status: "" })
                  }
                  className="flex items-center gap-1.5 px-3 py-2 text-sm border border-slate-200 rounded-xl text-slate-500"
                >
                  <X size={13} />
                  Reset
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {error && (
          <div className="m-4 flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200">
            <AlertCircle size={16} color="#DC2626" />
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* Table */}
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
                ? Array.from({ length: 8 }, (_, i) => (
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
                        <History size={36} className="opacity-30" />
                        <p className="font-semibold text-slate-500">
                          No consultation history found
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
                    transition={{ delay: i * 0.02 }}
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
              {table.getFilteredRowModel().rows.length} records
            </p>
            <div className="flex items-center gap-2">
              <select
                value={table.getState().pagination.pageSize}
                onChange={(e) => table.setPageSize(Number(e.target.value))}
                className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none"
              >
                {[15, 30, 50].map((s) => (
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
    </motion.div>
  );
}