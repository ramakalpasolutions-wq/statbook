/**
 * @fileoverview Super Admin Hospitals Page
 * Full hospital management with TanStack Table, Add Modal,
 * Bulk Upload, View Panel, Search, Filters, Export CSV.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Upload,
  Search,
  Filter,
  Download,
  Printer,
  RefreshCw,
  Eye,
  Pencil,
  Hospital,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowUpDown,
  CheckCircle2,
  XCircle,
  X,
  AlertCircle,
} from "lucide-react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
} from "@tanstack/react-table";
import AddHospitalModal from "@/components/super-admin/AddHospitalModal";
import BulkUploadModal from "@/components/super-admin/BulkUploadModal";
import ViewHospitalPanel from "@/components/super-admin/ViewHospitalPanel";
import EditHospitalModal from "@/components/super-admin/EditHospitalModal";
import { formatDate, getStatusColor } from "@/lib/utils";

// ── Animation Variants ────────────────────────────────────────────────────────

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const tableVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.3, delay: 0.2 } },
};

const rowVariants = {
  initial: { opacity: 0, x: -10 },
  animate: (i) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.04, duration: 0.25 },
  }),
};

// ── Indian States List ────────────────────────────────────────────────────────

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Delhi", "Jammu & Kashmir", "Ladakh", "Puducherry", "Chandigarh",
];

const HOSPITAL_TYPES = [
  "Government", "Private", "Trust", "Clinic", "Multispecialty",
  "Super Specialty", "Nursing Home", "Diagnostic Center",
];

// ── Status Toggle Component ───────────────────────────────────────────────────

function StatusToggle({ hospitalId, currentStatus, onToggle }) {
  const [loading, setLoading] = useState(false);
  const isActive = currentStatus === "active";

  const handleToggle = async () => {
    setLoading(true);
    await onToggle(hospitalId, isActive ? "inactive" : "active");
    setLoading(false);
  };

  return (
    <motion.button
      onClick={handleToggle}
      disabled={loading}
      whileTap={{ scale: 0.95 }}
      className={`
        relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-300
        focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-60
        ${isActive
          ? "focus:ring-emerald-400"
          : "focus:ring-slate-400"
        }
      `}
      style={{
        backgroundColor: loading
          ? "#94A3B8"
          : isActive
          ? "#10B981"
          : "#CBD5E1",
      }}
      aria-label={`Toggle hospital status to ${isActive ? "inactive" : "active"}`}
    >
      <motion.span
        className="inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm"
        animate={{ x: isActive ? 18 : 2 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      />
    </motion.button>
  );
}

// ── Filter Bar Component ──────────────────────────────────────────────────────

function FilterBar({ filters, onFilterChange, onReset }) {
  return (
    <motion.div
      className="flex flex-wrap gap-3 mt-3"
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
    >
      {/* State filter */}
      <select
        value={filters.state}
        onChange={(e) => onFilterChange("state", e.target.value)}
        className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-300"
      >
        <option value="">All States</option>
        {INDIAN_STATES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>

      {/* Type filter */}
      <select
        value={filters.type}
        onChange={(e) => onFilterChange("type", e.target.value)}
        className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-300"
      >
        <option value="">All Types</option>
        {HOSPITAL_TYPES.map((t) => (
          <option key={t} value={t}>{t}</option>
        ))}
      </select>

      {/* Status filter */}
      <select
        value={filters.status}
        onChange={(e) => onFilterChange("status", e.target.value)}
        className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-300"
      >
        <option value="">All Status</option>
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
      </select>

      {/* Reset */}
      <button
        onClick={onReset}
        className="px-3 py-2 text-sm text-slate-500 hover:text-slate-700 border border-slate-200 rounded-xl bg-white flex items-center gap-1.5 transition-colors"
      >
        <X size={13} />
        Reset
      </button>
    </motion.div>
  );
}

// ── Main Hospitals Page ───────────────────────────────────────────────────────

export default function HospitalsPage() {
  const [hospitals, setHospitals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showViewPanel, setShowViewPanel] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedHospital, setSelectedHospital] = useState(null);

  // Table state
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ state: "", type: "", status: "" });

  // Toast
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // ── Fetch Hospitals ─────────────────────────────────────────────────────────

  const fetchHospitals = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (filters.state) params.set("state", filters.state);
      if (filters.type) params.set("type", filters.type);
      if (filters.status) params.set("status", filters.status);

      const res = await fetch(
        `/api/super-admin/hospitals?${params.toString()}`,
        { credentials: "include", cache: "no-store" }
      );
      const data = await res.json();

      if (!data.success) throw new Error(data.error ?? "Failed to load hospitals");
      setHospitals(data.hospitals ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchHospitals();
  }, [fetchHospitals]);

  // ── Toggle Hospital Status ──────────────────────────────────────────────────

  const handleStatusToggle = useCallback(async (hospitalId, newStatus) => {
    try {
      const res = await fetch(`/api/super-admin/hospitals/${hospitalId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setHospitals((prev) =>
        prev.map((h) =>
          h.id === hospitalId ? { ...h, status: newStatus } : h
        )
      );
      showToast(
        `Hospital ${newStatus === "active" ? "activated" : "deactivated"} successfully`
      );
    } catch (err) {
      showToast(err.message ?? "Failed to update status", "error");
    }
  }, [showToast]);

  // ── Export CSV ──────────────────────────────────────────────────────────────

  const handleExportCSV = useCallback(() => {
    const headers = [
      "Hospital ID", "Name", "Email", "Phone", "Type",
      "City", "District", "State", "Status", "Online Consult",
      "Total Doctors", "Created At",
    ];

    const rows = hospitals.map((h) => [
      h.hospitalId,
      h.name,
      h.email,
      h.phone,
      h.type,
      h.city,
      h.district,
      h.state,
      h.status,
      h.onlineConsult ? "Yes" : "No",
      h._count?.doctors ?? 0,
      formatDate(new Date(h.createdAt), "short"),
    ]);

    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${v}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `statbook-hospitals-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Hospitals exported to CSV");
  }, [hospitals, showToast]);

  // ── Print ───────────────────────────────────────────────────────────────────

  const handlePrint = () => window.print();

  // ── TanStack Table Columns ──────────────────────────────────────────────────

  const columns = useMemo(
    () => [
      {
        id: "sno",
        header: "S.No",
        cell: ({ row }) => (
          <span className="text-slate-400 text-xs font-medium">
            {row.index + 1}
          </span>
        ),
        size: 50,
        enableSorting: false,
      },
      {
        accessorKey: "hospitalId",
        header: "Hospital ID",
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
            className="flex items-center gap-1.5 font-semibold text-slate-600 hover:text-slate-900"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Hospital Name
            <ArrowUpDown size={13} />
          </button>
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-7 h-7 rounded-lg flex-shrink-0 flex items-center justify-center text-white text-xs font-bold"
              style={{
                background: "linear-gradient(135deg, #0EA5E9, #10B981)",
              }}
            >
              {row.original.name?.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800 truncate max-w-[180px]">
                {row.original.name}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {row.original.city}, {row.original.state}
              </p>
            </div>
          </div>
        ),
        size: 220,
      },
      {
        id: "totalConsultations",
        header: "Total Consults",
        accessorFn: (row) => row._count?.consultations ?? 0,
        cell: ({ getValue }) => (
          <span className="text-sm font-semibold text-slate-700">
            {getValue().toLocaleString("en-IN")}
          </span>
        ),
        size: 120,
      },
      {
        id: "todayConsultations",
        header: "Today",
        accessorFn: (row) => row.todayConsultations ?? 0,
        cell: ({ getValue }) => (
          <span className="text-sm font-semibold text-slate-700">
            {getValue()}
          </span>
        ),
        size: 80,
      },
      {
        id: "accepted",
        header: "Accepted",
        accessorFn: (row) => row.acceptedConsultations ?? 0,
        cell: ({ getValue }) => (
          <span className="text-sm font-semibold text-emerald-600">
            {getValue()}
          </span>
        ),
        size: 90,
      },
      {
        id: "declined",
        header: "Declined",
        accessorFn: (row) => row.declinedConsultations ?? 0,
        cell: ({ getValue }) => (
          <span className="text-sm font-semibold text-red-500">
            {getValue()}
          </span>
        ),
        size: 90,
      },
      {
        id: "rescheduled",
        header: "Rescheduled",
        accessorFn: (row) => row.rescheduledConsultations ?? 0,
        cell: ({ getValue }) => (
          <span className="text-sm font-semibold text-purple-500">
            {getValue()}
          </span>
        ),
        size: 100,
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <StatusToggle
            hospitalId={row.original.id}
            currentStatus={row.original.status}
            onToggle={handleStatusToggle}
          />
        ),
        size: 80,
        enableSorting: false,
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                setSelectedHospital(row.original);
                setShowViewPanel(true);
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition-colors"
              title="View Hospital"
            >
              <Eye size={15} />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                setSelectedHospital(row.original);
                setShowEditModal(true);
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors"
              title="Edit Hospital"
            >
              <Pencil size={15} />
            </motion.button>
          </div>
        ),
        size: 80,
        enableSorting: false,
      },
    ],
    [handleStatusToggle]
  );

  // ── TanStack Table Instance ─────────────────────────────────────────────────

  const table = useReactTable({
    data: hospitals,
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
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hospitals</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {hospitals.length.toLocaleString("en-IN")} hospitals registered on StatBook
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowBulkModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:border-sky-300 hover:text-sky-700 transition-all"
          >
            <Upload size={16} />
            <span className="hidden sm:inline">Bulk Upload</span>
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold transition-all"
            style={{
              background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
              boxShadow: "0 4px 12px rgba(14,165,233,0.35)",
            }}
          >
            <Plus size={16} />
            Add Hospital
          </motion.button>
        </div>
      </div>

      {/* ── Main Card ────────────────────────────────────────────────────── */}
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
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                placeholder="Search hospitals..."
                className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-300 focus:bg-white transition-all"
              />
              {globalFilter && (
                <button
                  onClick={() => setGlobalFilter("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Toolbar actions */}
            <div className="flex items-center gap-2 ml-auto">
              <button
                onClick={() => setShowFilters((p) => !p)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium border transition-all ${
                  showFilters
                    ? "border-sky-300 text-sky-700 bg-sky-50"
                    : "border-slate-200 text-slate-600 hover:border-sky-300"
                }`}
              >
                <Filter size={14} />
                <span className="hidden sm:inline">Filter</span>
              </button>
              <button
                onClick={fetchHospitals}
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium border border-slate-200 text-slate-600 hover:border-sky-300 transition-all"
                title="Refresh"
              >
                <RefreshCw size={14} />
              </button>
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium border border-slate-200 text-slate-600 hover:border-emerald-300 hover:text-emerald-600 transition-all"
                title="Export CSV"
              >
                <Download size={14} />
                <span className="hidden sm:inline">Export</span>
              </button>
              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium border border-slate-200 text-slate-600 hover:border-slate-400 transition-all"
                title="Print"
              >
                <Printer size={14} />
              </button>
            </div>
          </div>

          {/* Filter bar */}
          <AnimatePresence>
            {showFilters && (
              <FilterBar
                filters={filters}
                onFilterChange={(key, val) =>
                  setFilters((prev) => ({ ...prev, [key]: val }))
                }
                onReset={() =>
                  setFilters({ state: "", type: "", status: "" })
                }
              />
            )}
          </AnimatePresence>
        </div>

        {/* Error */}
        {error && (
          <div className="mx-4 mt-4 flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200">
            <AlertCircle size={16} color="#DC2626" />
            <p className="text-red-700 text-sm">{error}</p>
            <button
              onClick={fetchHospitals}
              className="ml-auto text-red-600 text-sm font-semibold hover:underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* ── Table ──────────────────────────────────────────────────────── */}
        <motion.div
          className="overflow-x-auto"
          variants={tableVariants}
          initial="initial"
          animate="animate"
        >
          <table className="w-full min-w-[900px]">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr
                  key={headerGroup.id}
                  className="border-b border-slate-100 bg-slate-50"
                >
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap"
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
              {isLoading ? (
                // Skeleton rows
                Array.from({ length: 8 }, (_, i) => (
                  <tr key={i} className="animate-pulse">
                    {columns.map((col) => (
                      <td key={col.id ?? col.accessorKey} className="px-4 py-3.5">
                        <div className="h-4 bg-slate-100 rounded-md" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-4 py-16 text-center"
                  >
                    <div className="flex flex-col items-center gap-3 text-slate-400">
                      <Hospital size={40} className="opacity-30" />
                      <p className="font-semibold text-slate-500">
                        No hospitals found
                      </p>
                      <p className="text-sm">
                        {globalFilter
                          ? "Try adjusting your search or filters"
                          : "Click 'Add Hospital' to register the first hospital"}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row, i) => (
                  <motion.tr
                    key={row.id}
                    custom={i}
                    variants={rowVariants}
                    initial="initial"
                    animate="animate"
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className="px-4 py-3.5 whitespace-nowrap"
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    ))}
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </motion.div>

        {/* ── Pagination ─────────────────────────────────────────────────── */}
        {!isLoading && hospitals.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-4 border-t border-slate-100">
            {/* Page info */}
            <p className="text-xs text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-700">
                {table.getState().pagination.pageIndex *
                  table.getState().pagination.pageSize +
                  1}
              </span>{" "}
              to{" "}
              <span className="font-semibold text-slate-700">
                {Math.min(
                  (table.getState().pagination.pageIndex + 1) *
                    table.getState().pagination.pageSize,
                  table.getFilteredRowModel().rows.length
                )}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-700">
                {table.getFilteredRowModel().rows.length}
              </span>{" "}
              hospitals
            </p>

            {/* Page size + navigation */}
            <div className="flex items-center gap-3">
              {/* Page size */}
              <select
                value={table.getState().pagination.pageSize}
                onChange={(e) => table.setPageSize(Number(e.target.value))}
                className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 text-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-300"
              >
                {[10, 20, 30, 50].map((size) => (
                  <option key={size} value={size}>
                    {size} / page
                  </option>
                ))}
              </select>

              {/* Nav buttons */}
              <div className="flex items-center gap-1">
                {[
                  {
                    icon: ChevronsLeft,
                    fn: () => table.setPageIndex(0),
                    disabled: !table.getCanPreviousPage(),
                    title: "First page",
                  },
                  {
                    icon: ChevronLeft,
                    fn: () => table.previousPage(),
                    disabled: !table.getCanPreviousPage(),
                    title: "Previous page",
                  },
                  {
                    icon: ChevronRight,
                    fn: () => table.nextPage(),
                    disabled: !table.getCanNextPage(),
                    title: "Next page",
                  },
                  {
                    icon: ChevronsRight,
                    fn: () => table.setPageIndex(table.getPageCount() - 1),
                    disabled: !table.getCanNextPage(),
                    title: "Last page",
                  },
                ].map(({ icon: Icon, fn, disabled, title }) => (
                  <button
                    key={title}
                    onClick={fn}
                    disabled={disabled}
                    title={title}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:border-sky-300 hover:text-sky-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    <Icon size={14} />
                  </button>
                ))}
              </div>

              {/* Page input */}
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span>Page</span>
                <input
                  type="number"
                  min={1}
                  max={table.getPageCount()}
                  value={table.getState().pagination.pageIndex + 1}
                  onChange={(e) => {
                    const page = e.target.value ? Number(e.target.value) - 1 : 0;
                    table.setPageIndex(page);
                  }}
                  className="w-12 text-center border border-slate-200 rounded-lg px-2 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-300"
                />
                <span>of {table.getPageCount()}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Modals & Panels ──────────────────────────────────────────────── */}
      <AddHospitalModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={() => {
          fetchHospitals();
          showToast("Hospital added successfully to StatBook!");
        }}
      />

      <BulkUploadModal
        isOpen={showBulkModal}
        onClose={() => setShowBulkModal(false)}
        onSuccess={(count) => {
          fetchHospitals();
          showToast(`${count} hospitals uploaded successfully!`);
        }}
      />

      <ViewHospitalPanel
        isOpen={showViewPanel}
        hospital={selectedHospital}
        onClose={() => {
          setShowViewPanel(false);
          setSelectedHospital(null);
        }}
      />

      <EditHospitalModal
        isOpen={showEditModal}
        hospital={selectedHospital}
        onClose={() => {
          setShowEditModal(false);
          setSelectedHospital(null);
        }}
        onSuccess={() => {
          fetchHospitals();
          showToast("Hospital updated successfully!");
        }}
      />

      {/* ── Toast Notification ─────────────────────────────────────────── */}
      <AnimatePresence>
        {toast && (
          <motion.div
            className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl"
            style={{
              backgroundColor:
                toast.type === "error" ? "#FEF2F2" : "#F0FDF4",
              border: `1px solid ${toast.type === "error" ? "#FECACA" : "#86EFAC"}`,
            }}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
          >
            {toast.type === "error" ? (
              <XCircle size={18} color="#DC2626" />
            ) : (
              <CheckCircle2 size={18} color="#16A34A" />
            )}
            <p
              className="text-sm font-semibold"
              style={{
                color: toast.type === "error" ? "#991B1B" : "#15803D",
              }}
            >
              {toast.message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}