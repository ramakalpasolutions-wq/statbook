/**
 * @fileoverview Lab Admin Tests & Pricing Page
 * Add, edit, toggle test status. Full TanStack Table.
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
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Plus, Search, RefreshCw, Pencil, FlaskConical,
  AlertCircle, X, ArrowUpDown, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, CheckCircle2, Loader2,
  Home, Building2, Clock,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const TEST_CATEGORIES = [
  "Blood Test", "Urine Test", "Imaging", "Pathology",
  "Microbiology", "Biochemistry", "Hormone", "Allergy",
  "Cardiac", "Thyroid", "Diabetes", "Liver", "Kidney", "Other",
];

const testSchema = z.object({
  name: z.string().min(2, "Test name required"),
  category: z.string().min(1, "Category required"),
  description: z.string().optional(),
  price: z.number({ invalid_type_error: "Price must be a number" }).min(1, "Price required"),
  homeVisit: z.boolean().default(false),
  turnaroundHours: z.number({ invalid_type_error: "TAT must be a number" }).min(1, "TAT required"),
});

const inputClass = (hasError) =>
  `w-full px-3.5 py-2.5 text-sm border rounded-xl bg-white outline-none transition-all placeholder:text-slate-400
  ${hasError
    ? "border-red-300 focus:ring-2 focus:ring-red-100"
    : "border-slate-200 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
  }`;

// ── Add / Edit Modal ──────────────────────────────────────────────────────────

function TestModal({ isOpen, test, onClose, onSuccess }) {
  const isEdit = !!test;
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(testSchema),
    defaultValues: { homeVisit: false },
  });

  const homeVisit = watch("homeVisit");

  useEffect(() => {
    if (isOpen) {
      if (test) {
        reset({
          name: test.name ?? "",
          category: test.category ?? "",
          description: test.description ?? "",
          price: test.price ?? 0,
          homeVisit: test.homeVisit ?? false,
          turnaroundHours: test.turnaroundHours ?? 24,
        });
      } else {
        reset({ homeVisit: false, turnaroundHours: 24 });
      }
      setServerError("");
    }
  }, [isOpen, test, reset]);

  const onSubmit = async (data) => {
    setServerError("");
    try {
      const url = isEdit
        ? `/api/lab-admin/tests/${test.id}`
        : "/api/lab-admin/tests";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...data,
          price: Number(data.price),
          turnaroundHours: Number(data.turnaroundHours),
        }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error ?? "Failed");
      onSuccess?.();
      onClose();
    } catch (err) {
      setServerError(err.message ?? "Failed. Please try again.");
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
                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{
                      backgroundColor: isEdit
                        ? "rgba(245,158,11,0.2)"
                        : "rgba(16,185,129,0.2)",
                    }}
                  >
                    {isEdit ? (
                      <Pencil size={16} color="#F59E0B" />
                    ) : (
                      <Plus size={16} color="#10B981" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-white font-bold text-sm">
                      {isEdit ? "Edit Test" : "Add New Test"}
                    </h2>
                    <p className="text-slate-400 text-xs">
                      {isEdit ? test?.name : "Add a lab test to your catalog"}
                    </p>
                  </div>
                </div>
                <button onClick={onClose} className="text-slate-400 hover:text-white">
                  <X size={20} />
                </button>
              </div>

              {/* Form */}
              <div className="flex-1 overflow-y-auto p-6">
                {serverError && (
                  <motion.div
                    className="mb-4 flex items-start gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <AlertCircle size={15} color="#DC2626" />
                    <p className="text-red-700 text-sm">{serverError}</p>
                  </motion.div>
                )}

                <form
                  id="test-form"
                  onSubmit={handleSubmit(onSubmit)}
                  noValidate
                >
                  <div className="space-y-4">
                    {/* Test name */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Test Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        {...register("name")}
                        placeholder="e.g. Complete Blood Count (CBC)"
                        className={inputClass(!!errors.name)}
                      />
                      {errors.name && (
                        <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>
                      )}
                    </div>

                    {/* Category */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Category <span className="text-red-500">*</span>
                      </label>
                      <select
                        {...register("category")}
                        className={inputClass(!!errors.category)}
                      >
                        <option value="">Select category...</option>
                        {TEST_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      {errors.category && (
                        <p className="mt-1 text-xs text-red-600">{errors.category.message}</p>
                      )}
                    </div>

                    {/* Description */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Description
                      </label>
                      <textarea
                        {...register("description")}
                        rows={2}
                        placeholder="What does this test check for?"
                        className={inputClass(false) + " resize-none"}
                      />
                    </div>

                    {/* Price + TAT */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Price (₹) <span className="text-red-500">*</span>
                        </label>
                        <input
                          {...register("price", { valueAsNumber: true })}
                          type="number"
                          min={1}
                          placeholder="500"
                          className={inputClass(!!errors.price)}
                        />
                        {errors.price && (
                          <p className="mt-1 text-xs text-red-600">{errors.price.message}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Turnaround (hrs) <span className="text-red-500">*</span>
                        </label>
                        <input
                          {...register("turnaroundHours", { valueAsNumber: true })}
                          type="number"
                          min={1}
                          placeholder="24"
                          className={inputClass(!!errors.turnaroundHours)}
                        />
                        {errors.turnaroundHours && (
                          <p className="mt-1 text-xs text-red-600">
                            {errors.turnaroundHours.message}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Home visit toggle */}
                    <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
                      <div>
                        <p className="text-sm font-semibold text-slate-700">
                          Home Visit Available
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Allow sample collection at patient&apos;s home
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setValue("homeVisit", !homeVisit)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          homeVisit ? "bg-emerald-500" : "bg-slate-300"
                        }`}
                      >
                        <motion.span
                          className="inline-block h-4 w-4 rounded-full bg-white shadow"
                          animate={{ x: homeVisit ? 22 : 4 }}
                          transition={{ type: "spring", stiffness: 500, damping: 30 }}
                        />
                      </button>
                    </div>
                  </div>
                </form>
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50 flex-shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <motion.button
                  type="submit"
                  form="test-form"
                  disabled={isSubmitting}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-70"
                  style={{
                    background: isEdit
                      ? "linear-gradient(135deg, #F59E0B, #D97706)"
                      : "linear-gradient(135deg, #10B981, #059669)",
                    boxShadow: isEdit
                      ? "0 4px 12px rgba(245,158,11,0.3)"
                      : "0 4px 12px rgba(16,185,129,0.3)",
                  }}
                >
                  {isSubmitting && <Loader2 size={15} className="animate-spin" />}
                  {isSubmitting
                    ? isEdit ? "Saving..." : "Adding..."
                    : isEdit ? "Save Changes" : "Add Test"}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ── Status Toggle ─────────────────────────────────────────────────────────────

function StatusToggle({ testId, currentStatus, onToggle }) {
  const [loading, setLoading] = useState(false);
  const isActive = currentStatus === "active";

  const handleToggle = async () => {
    setLoading(true);
    await onToggle(testId, isActive ? "inactive" : "active");
    setLoading(false);
  };

  return (
    <motion.button
      onClick={handleToggle}
      disabled={loading}
      whileTap={{ scale: 0.95 }}
      className="relative inline-flex h-5 w-9 items-center rounded-full transition-colors disabled:opacity-60"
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

export default function TestsPage() {
  const [tests, setTests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editTest, setEditTest] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const fetchTests = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (categoryFilter) params.set("category", categoryFilter);
      const res = await fetch(
        `/api/lab-admin/tests?${params}`,
        { credentials: "include", cache: "no-store" }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setTests(data.tests ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [categoryFilter]);

  useEffect(() => { fetchTests(); }, [fetchTests]);

  const handleStatusToggle = useCallback(async (testId, newStatus) => {
    try {
      const res = await fetch(`/api/lab-admin/tests/${testId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setTests((prev) =>
        prev.map((t) => t.id === testId ? { ...t, status: newStatus } : t)
      );
      showToast(`Test ${newStatus === "active" ? "activated" : "deactivated"}!`);
    } catch (err) {
      showToast(err.message ?? "Failed", "error");
    }
  }, [showToast]);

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
      accessorKey: "testId",
      header: "Test ID",
      cell: ({ getValue }) => (
        <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
          {getValue()}
        </span>
      ),
      size: 130,
    },
    {
      accessorKey: "name",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-700"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Test Name <ArrowUpDown size={12} />
        </button>
      ),
      cell: ({ row }) => (
        <div>
          <p className="text-sm font-semibold text-slate-800">
            {row.original.name}
          </p>
          {row.original.description && (
            <p className="text-xs text-slate-400 truncate max-w-[180px]">
              {row.original.description}
            </p>
          )}
        </div>
      ),
      size: 220,
    },
    {
      accessorKey: "category",
      header: "Category",
      cell: ({ getValue }) => (
        <span
          className="text-xs font-semibold px-2.5 py-1 rounded-full"
          style={{
            backgroundColor: "rgba(16,185,129,0.08)",
            color: "#059669",
          }}
        >
          {getValue()}
        </span>
      ),
      size: 130,
    },
    {
      accessorKey: "price",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-700"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Price <ArrowUpDown size={12} />
        </button>
      ),
      cell: ({ getValue }) => (
        <span className="text-sm font-bold text-slate-800">
          {formatCurrency(getValue())}
        </span>
      ),
      size: 100,
    },
    {
      accessorKey: "homeVisit",
      header: "Home Visit",
      cell: ({ getValue }) => (
        <span
          className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
            getValue()
              ? "bg-sky-100 text-sky-700"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          {getValue() ? "✓ Yes" : "✗ No"}
        </span>
      ),
      size: 100,
    },
    {
      accessorKey: "turnaroundHours",
      header: "TAT",
      cell: ({ getValue }) => (
        <div className="flex items-center gap-1.5">
          <Clock size={12} color="#94A3B8" />
          <span className="text-sm text-slate-600">
            {getValue()} hrs
          </span>
        </div>
      ),
      size: 90,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <StatusToggle
          testId={row.original.id}
          currentStatus={row.original.status}
          onToggle={handleStatusToggle}
        />
      ),
      size: 80,
      enableSorting: false,
    },
    {
      id: "actions",
      header: "Action",
      cell: ({ row }) => (
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            setEditTest(row.original);
            setShowModal(true);
          }}
          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors"
          title="Edit Test"
        >
          <Pencil size={15} />
        </motion.button>
      ),
      size: 60,
      enableSorting: false,
    },
  ], [handleStatusToggle]);

  const table = useReactTable({
    data: tests,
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
          <h1 className="text-2xl font-bold text-slate-900">Tests & Pricing</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {tests.length} tests in your catalog
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => { setEditTest(null); setShowModal(true); }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold"
          style={{
            background: "linear-gradient(135deg, #10B981, #059669)",
            boxShadow: "0 4px 12px rgba(16,185,129,0.3)",
          }}
        >
          <Plus size={16} />
          Add Test
        </motion.button>
      </div>

      {/* Table card */}
      <div
        className="bg-white rounded-2xl overflow-hidden"
        style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
      >
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 p-4 border-b border-slate-100">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Search tests..."
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-300"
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
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300"
            >
              <option value="">All Categories</option>
              {TEST_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <button
              onClick={fetchTests}
              className="p-2.5 rounded-xl border border-slate-200 text-slate-600"
            >
              <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {error && (
          <div className="m-4 flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200">
            <AlertCircle size={16} color="#DC2626" />
            <p className="text-red-700 text-sm">{error}</p>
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
                        <FlaskConical size={36} className="opacity-30" />
                        <p className="font-semibold text-slate-500">No tests found</p>
                        <p className="text-sm">
                          Click &quot;Add Test&quot; to add your first lab test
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
        {!isLoading && tests.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              {table.getFilteredRowModel().rows.length} tests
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
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:border-emerald-300 disabled:opacity-40"
                  >
                    <Icon size={13} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      <TestModal
        isOpen={showModal}
        test={editTest}
        onClose={() => { setShowModal(false); setEditTest(null); }}
        onSuccess={() => {
          fetchTests();
          showToast(editTest ? "Test updated!" : "Test added successfully!");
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