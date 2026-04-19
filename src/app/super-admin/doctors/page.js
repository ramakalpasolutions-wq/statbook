/**
 * @fileoverview Super Admin Doctors Page
 * View all doctors across all hospitals with consultation breakdown.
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
  Stethoscope, Search, RefreshCw, Eye, ArrowUpDown,
  AlertCircle, X, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, Users, CalendarCheck,
  Laptop, Building2,
} from "lucide-react";
import { formatDate, getInitials } from "@/lib/utils";

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

// ── Doctor Detail Modal ───────────────────────────────────────────────────────

function DoctorDetailModal({ isOpen, doctor, onClose }) {
  const [details, setDetails] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && doctor?.id) {
      setIsLoading(true);
      fetch(`/api/super-admin/doctors/${doctor.id}`, { credentials: "include" })
        .then((r) => r.json())
        .then((d) => { if (d.success) setDetails(d.doctor); })
        .catch(console.error)
        .finally(() => setIsLoading(false));
    }
    if (!isOpen) setDetails(null);
  }, [isOpen, doctor?.id]);

  const data = details ?? doctor;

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
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col"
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
                    className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                    style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
                  >
                    {data?.photo ? (
                      <img src={data.photo} alt={data.name} className="w-full h-full object-cover" />
                    ) : (
                      getInitials(data?.name ?? "DR")
                    )}
                  </div>
                  <div>
                    <h2 className="text-white font-bold">Dr. {data?.name ?? "Doctor"}</h2>
                    <p className="text-slate-400 text-xs font-mono">{data?.doctorId ?? "—"}</p>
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
                    {Array.from({ length: 8 }, (_, i) => (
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

                    {/* Doctor info */}
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: "Specialization", value: data?.specializations?.join(", ") },
                        { label: "Experience", value: data?.experience ? `${data.experience} years` : "—" },
                        { label: "Qualification", value: data?.qualification },
                        { label: "Blood Group", value: data?.bloodGroup },
                        { label: "Phone", value: data?.phone },
                        { label: "Email", value: data?.email },
                        { label: "Duty Type", value: data?.dutyType },
                        { label: "Consultation Fee", value: data?.consultationFee ? `₹${data.consultationFee}` : "—" },
                      ].map((item) => (
                        <div key={item.label} className="p-3 rounded-xl bg-slate-50">
                          <p className="text-xs text-slate-400">{item.label}</p>
                          <p className="text-sm font-semibold text-slate-800 mt-0.5 break-all">
                            {item.value ?? "—"}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Hospital */}
                    {data?.hospital && (
                      <div className="p-3 rounded-xl border border-slate-200">
                        <p className="text-xs text-slate-400 mb-1">Hospital</p>
                        <p className="text-sm font-bold text-slate-800">{data.hospital.name}</p>
                        <p className="text-xs text-slate-400 font-mono">{data.hospital.hospitalId}</p>
                      </div>
                    )}

                    {/* Consultation stats */}
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { label: "Total", value: details?._count?.consultations ?? 0, color: "#0EA5E9" },
                        { label: "Online", value: details?.onlineCount ?? 0, color: "#10B981" },
                        { label: "In-Person", value: details?.offlineCount ?? 0, color: "#F59E0B" },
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

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [showDetail, setShowDetail] = useState(false);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await fetch("/api/super-admin/doctors", {
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setDoctors(data.doctors ?? []);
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
      cell: ({ row }) => <span className="text-slate-400 text-xs">{row.index + 1}</span>,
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
          Doctor Name <ArrowUpDown size={12} />
        </button>
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg flex-shrink-0 overflow-hidden flex items-center justify-center text-white text-xs font-bold"
            style={{ background: "linear-gradient(135deg, #0EA5E9, #10B981)" }}
          >
            {row.original.photo ? (
              <img src={row.original.photo} alt={row.original.name} className="w-full h-full object-cover" />
            ) : (
              getInitials(row.original.name)
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800">Dr. {row.original.name}</p>
            <p className="text-xs text-slate-400">{row.original.hospital?.name ?? "—"}</p>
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
        <p className="text-xs text-slate-600 max-w-[160px] truncate" title={getValue()}>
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
          Exp. <ArrowUpDown size={12} />
        </button>
      ),
      cell: ({ getValue }) => (
        <span className="text-sm text-slate-600">{getValue()} yrs</span>
      ),
      size: 80,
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
        <span className="text-sm font-semibold text-slate-700">{getValue()}</span>
      ),
      size: 130,
    },
    {
      id: "cancelled",
      header: "Cancelled",
      accessorFn: (row) => row.cancelledCount ?? 0,
      cell: ({ getValue }) => (
        <span className="text-sm font-semibold text-red-500">{getValue()}</span>
      ),
      size: 90,
    },
    {
      id: "rescheduled",
      header: "Rescheduled",
      accessorFn: (row) => row.rescheduledCount ?? 0,
      cell: ({ getValue }) => (
        <span className="text-sm font-semibold text-purple-500">{getValue()}</span>
      ),
      size: 100,
    },
    {
      id: "actions",
      header: "Action",
      cell: ({ row }) => (
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            setSelectedDoctor(row.original);
            setShowDetail(true);
          }}
          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition-colors"
        >
          <Eye size={15} />
        </motion.button>
      ),
      size: 70,
      enableSorting: false,
    },
  ], []);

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
            {doctors.length.toLocaleString("en-IN")} doctors across all hospitals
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total Doctors", value: (stats?.totalDoctors ?? 0).toLocaleString("en-IN"), icon: Stethoscope, color: "#0EA5E9" },
          { label: "Total Consultations", value: (stats?.totalConsultations ?? 0).toLocaleString("en-IN"), icon: CalendarCheck, color: "#10B981" },
          { label: "Online Consultations", value: (stats?.onlineConsultations ?? 0).toLocaleString("en-IN"), icon: Laptop, color: "#F59E0B" },
          { label: "In-Hospital", value: (stats?.inPersonConsultations ?? 0).toLocaleString("en-IN"), icon: Building2, color: "#8B5CF6" },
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
        <div className="flex items-center gap-3 p-4 border-b border-slate-100">
          <div className="relative flex-1 max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Search by doctor name, ID, or hospital..."
              className="w-full pl-9 pr-9 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-300"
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
          </div>
        )}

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
                        <Stethoscope size={36} className="opacity-30" />
                        <p className="font-semibold text-slate-500">No doctors found</p>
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

        {!isLoading && doctors.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              {table.getFilteredRowModel().rows.length} doctors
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

      <DoctorDetailModal
        isOpen={showDetail}
        doctor={selectedDoctor}
        onClose={() => { setShowDetail(false); setSelectedDoctor(null); }}
      />
    </motion.div>
  );
}