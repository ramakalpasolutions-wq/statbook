/**
 * @fileoverview Hospital Admin Doctor Management Page
 * Add, view, edit, toggle doctors. Multi-step add form.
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
  Plus, Search, RefreshCw, Eye, Pencil,
  Stethoscope, AlertCircle, X, ArrowUpDown,
  ChevronLeft, ChevronRight, ChevronsLeft,
  ChevronsRight, CheckCircle2, Filter,
} from "lucide-react";
import { getInitials, formatDate } from "@/lib/utils";
import AddDoctorModal from "@/components/hospital-admin/AddDoctorModal";
import ViewDoctorPanel from "@/components/hospital-admin/ViewDoctorPanel";
import EditDoctorModal from "@/components/hospital-admin/EditDoctorModal";

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

// ── Status Toggle ─────────────────────────────────────────────────────────────

function StatusToggle({ doctorId, currentStatus, onToggle }) {
  const [loading, setLoading] = useState(false);
  const isActive = currentStatus === "active";

  const handleToggle = async () => {
    setLoading(true);
    await onToggle(doctorId, isActive ? "inactive" : "active");
    setLoading(false);
  };

  return (
    <motion.button
      onClick={handleToggle}
      disabled={loading}
      whileTap={{ scale: 0.95 }}
      className="relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-300 focus:outline-none disabled:opacity-60"
      style={{ backgroundColor: loading ? "#94A3B8" : isActive ? "#10B981" : "#CBD5E1" }}
    >
      <motion.span
        className="inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm"
        animate={{ x: isActive ? 18 : 2 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      />
    </motion.button>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function DoctorManagementPage() {
  const [doctors, setDoctors] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState([]);
  const [specializationFilter, setSpecializationFilter] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showViewPanel, setShowViewPanel] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);

  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const fetchDoctors = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (specializationFilter) params.set("specialization", specializationFilter);
      const res = await fetch(
        `/api/hospital-admin/doctors?${params}`,
        { credentials: "include", cache: "no-store" }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setDoctors(data.doctors ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [specializationFilter]);

  useEffect(() => { fetchDoctors(); }, [fetchDoctors]);

  const handleStatusToggle = useCallback(async (doctorId, newStatus) => {
    try {
      const res = await fetch(`/api/hospital-admin/doctors/${doctorId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setDoctors((prev) =>
        prev.map((d) => d.id === doctorId ? { ...d, status: newStatus } : d)
      );
      showToast(`Doctor ${newStatus === "active" ? "activated" : "deactivated"}`);
    } catch (err) {
      showToast(err.message ?? "Failed to update", "error");
    }
  }, [showToast]);

  // Unique specializations for filter
  const specializations = useMemo(() => {
    const all = doctors.flatMap((d) => d.specializations ?? []);
    return [...new Set(all)].sort();
  }, [doctors]);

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
      accessorKey: "doctorId",
      header: "Doctor ID",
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
          Name <ArrowUpDown size={12} />
        </button>
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg flex-shrink-0 overflow-hidden flex items-center justify-center text-white text-xs font-bold"
            style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
          >
            {row.original.photo ? (
              <img
                src={row.original.photo}
                alt={row.original.name}
                className="w-full h-full object-cover"
              />
            ) : (
              getInitials(row.original.name)
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800">
              Dr. {row.original.name}
            </p>
            <p className="text-xs text-slate-400">{row.original.email}</p>
          </div>
        </div>
      ),
      size: 220,
    },
    {
      id: "specialization",
      header: "Specialization",
      accessorFn: (row) => row.specializations?.join(", ") ?? "",
      cell: ({ getValue }) => (
        <p className="text-xs text-slate-600 max-w-[150px] truncate" title={getValue()}>
          {getValue() || "—"}
        </p>
      ),
      size: 160,
    },
    {
      accessorKey: "experience",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-700"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Exp <ArrowUpDown size={12} />
        </button>
      ),
      cell: ({ getValue }) => (
        <span className="text-sm text-slate-600">{getValue()} yrs</span>
      ),
      size: 80,
    },
    {
      accessorKey: "phone",
      header: "Phone",
      cell: ({ getValue }) => (
        <span className="text-sm text-slate-600">{getValue()}</span>
      ),
      size: 120,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <StatusToggle
          doctorId={row.original.id}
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
              setSelectedDoctor(row.original);
              setShowViewPanel(true);
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition-colors"
            title="View Doctor"
          >
            <Eye size={15} />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => {
              setSelectedDoctor(row.original);
              setShowEditModal(true);
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors"
            title="Edit Doctor"
          >
            <Pencil size={15} />
          </motion.button>
        </div>
      ),
      size: 80,
      enableSorting: false,
    },
  ], [handleStatusToggle]);

  const table = useReactTable({
    data: doctors,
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
          <h1 className="text-2xl font-bold text-slate-900">Doctors</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {doctors.length} doctors in your hospital
          </p>
        </div>
        <div className="flex items-center gap-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold"
            style={{
              background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
              boxShadow: "0 4px 12px rgba(14,165,233,0.3)",
            }}
          >
            <Plus size={16} />
            Add Doctor
          </motion.button>
        </div>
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
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                placeholder="Search doctor name..."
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
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium border transition-all ${
                  showFilters
                    ? "border-sky-400 bg-sky-50 text-sky-700"
                    : "border-slate-200 text-slate-600"
                }`}
              >
                <Filter size={14} />
                Filter
              </button>
              <button
                onClick={fetchDoctors}
                className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:border-sky-300"
              >
                <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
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
                <select
                  value={specializationFilter}
                  onChange={(e) => setSpecializationFilter(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-300"
                >
                  <option value="">All Specializations</option>
                  {specializations.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <button
                  onClick={() => setSpecializationFilter("")}
                  className="flex items-center gap-1.5 px-3 py-2 text-sm border border-slate-200 rounded-xl text-slate-500"
                >
                  <X size={13} /> Reset
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {error && (
          <div className="m-4 flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200">
            <AlertCircle size={16} color="#DC2626" />
            <p className="text-red-700 text-sm">{error}</p>
            <button
              onClick={fetchDoctors}
              className="ml-auto text-red-600 text-sm font-semibold"
            >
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
                ? Array.from({ length: 6 }, (_, i) => (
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
                        <Stethoscope size={36} className="opacity-30" />
                        <p className="font-semibold text-slate-500">
                          No doctors found
                        </p>
                        <p className="text-sm">
                          Click &quot;Add Doctor&quot; to register the first doctor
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
        {!isLoading && doctors.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              {table.getFilteredRowModel().rows.length} doctors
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

      {/* Modals */}
      <AddDoctorModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={() => {
          fetchDoctors();
          showToast("Doctor added successfully!");
        }}
      />

      <ViewDoctorPanel
        isOpen={showViewPanel}
        doctor={selectedDoctor}
        onClose={() => {
          setShowViewPanel(false);
          setSelectedDoctor(null);
        }}
      />

      <EditDoctorModal
        isOpen={showEditModal}
        doctor={selectedDoctor}
        onClose={() => {
          setShowEditModal(false);
          setSelectedDoctor(null);
        }}
        onSuccess={() => {
          fetchDoctors();
          showToast("Doctor updated successfully!");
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