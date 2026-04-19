/**
 * @fileoverview Lab Admin Orders Page
 * View, filter, complete orders. View order details modal.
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
  PackageOpen, Search, Filter, RefreshCw, Eye,
  AlertCircle, X, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, ArrowUpDown,
  CheckCircle2, Home, Building2, Clock, User,
  FlaskConical, Phone, Mail,
} from "lucide-react";
import { formatDate, formatCurrency } from "@/lib/utils";

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

// ── Order Detail Modal ────────────────────────────────────────────────────────

function OrderDetailModal({ isOpen, order, onClose, onComplete }) {
  if (!order) return null;

  const statusConfig = {
    pending:   { bg: "#FEF3C7", text: "#D97706", label: "Pending" },
    confirmed: { bg: "#D1FAE5", text: "#059669", label: "Confirmed" },
    completed: { bg: "#DBEAFE", text: "#2563EB", label: "Completed" },
    cancelled: { bg: "#FEE2E2", text: "#DC2626", label: "Cancelled" },
  };
  const s = statusConfig[order.status] ?? statusConfig.pending;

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
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col"
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div
                className="flex items-center justify-between px-5 py-4 border-b border-slate-100 flex-shrink-0"
                style={{ background: "linear-gradient(135deg, #0F172A, #1E293B)" }}
              >
                <div className="flex items-center gap-3">
                  <PackageOpen size={18} color="#10B981" />
                  <div>
                    <h2 className="text-white font-bold text-sm">Order Details</h2>
                    <p className="text-slate-400 text-xs font-mono">{order.orderId}</p>
                  </div>
                </div>
                <button onClick={onClose} className="text-slate-400 hover:text-white">
                  <X size={18} />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {/* Status */}
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold"
                  style={{ backgroundColor: s.bg, color: s.text }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: s.text }}
                  />
                  {s.label}
                </span>

                {/* Patient info */}
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Patient Information
                  </p>
                  <div className="space-y-2">
                    {[
                      { icon: User, value: order.userName },
                      { icon: Mail, value: order.userEmail },
                      { icon: Phone, value: order.userPhone },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center gap-2.5 text-sm">
                        <item.icon size={13} color="#94A3B8" />
                        <span className="text-slate-700 font-medium">
                          {item.value ?? "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Test info */}
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Test Information
                  </p>
                  <div
                    className="p-3 rounded-xl border border-slate-200"
                    style={{ backgroundColor: "#F8FAFC" }}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <FlaskConical size={14} color="#10B981" />
                      <span className="text-sm font-bold text-slate-800">
                        {order.testName}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      Category: {order.testCategory}
                    </p>
                  </div>
                </div>

                {/* Visit info */}
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Visit Details
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50">
                      <p className="text-xs text-slate-400">Visit Type</p>
                      <p className="text-sm font-semibold text-slate-800 mt-0.5 flex items-center gap-1">
                        {order.visitType === "home" ? (
                          <><Home size={12} color="#0EA5E9" /> Home Visit</>
                        ) : (
                          <><Building2 size={12} color="#10B981" /> Lab Visit</>
                        )}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50">
                      <p className="text-xs text-slate-400">Scheduled Date</p>
                      <p className="text-sm font-semibold text-slate-800 mt-0.5">
                        {order.date
                          ? formatDate(new Date(order.date), "short")
                          : "—"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Payment */}
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Payment
                  </p>
                  <div className="space-y-2">
                    {[
                      { label: "Test Price", value: formatCurrency(order.amount) },
                      { label: "Platform Fee", value: formatCurrency(order.platformFee) },
                      { label: "Total Paid", value: formatCurrency(order.totalAmount), bold: true },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between"
                      >
                        <span className="text-xs text-slate-500">{item.label}</span>
                        <span
                          className={`text-sm ${item.bold ? "font-bold text-slate-900" : "text-slate-700"}`}
                        >
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        order.paymentStatus === "paid"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      Payment: {order.paymentStatus ?? "—"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex gap-3 px-5 py-4 border-t border-slate-100 flex-shrink-0">
                <button
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-slate-600"
                >
                  Close
                </button>
                {order.status !== "completed" && order.status !== "cancelled" && (
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => { onComplete(order.id); onClose(); }}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-white"
                    style={{
                      background: "linear-gradient(135deg, #10B981, #059669)",
                    }}
                  >
                    <CheckCircle2 size={14} />
                    Mark Complete
                  </motion.button>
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

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    visitType: "",
    status: "",
    dateFrom: "",
    dateTo: "",
  });
  const [selectedOrder, setSelectedOrder] = useState(null);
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
      if (filters.visitType) params.set("visitType", filters.visitType);
      if (filters.status) params.set("status", filters.status);
      if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
      if (filters.dateTo) params.set("dateTo", filters.dateTo);

      const res = await fetch(
        `/api/lab-admin/orders?${params}`,
        { credentials: "include", cache: "no-store" }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setOrders(data.orders ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleComplete = useCallback(async (id) => {
    setActionLoadingId(id);
    try {
      const res = await fetch(`/api/lab-admin/orders/${id}/complete`, {
        method: "PATCH",
        credentials: "include",
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setOrders((prev) =>
        prev.map((o) => o.id === id ? { ...o, status: "completed" } : o)
      );
      showToast("Order marked as completed!");
    } catch (err) {
      showToast(err.message ?? "Failed", "error");
    } finally {
      setActionLoadingId(null);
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
      accessorKey: "orderId",
      header: "Order ID",
      cell: ({ getValue }) => (
        <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
          {getValue()}
        </span>
      ),
      size: 130,
    },
    {
      id: "userName",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-700"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          User Name <ArrowUpDown size={12} />
        </button>
      ),
      accessorFn: (row) => row.userName ?? "",
      cell: ({ row }) => (
        <div>
          <p className="text-sm font-semibold text-slate-800">
            {row.original.userName ?? "—"}
          </p>
          <p className="text-xs text-slate-400">{row.original.userPhone ?? "—"}</p>
        </div>
      ),
      size: 160,
    },
    {
      id: "testName",
      header: "Test",
      accessorFn: (row) => row.testName ?? "",
      cell: ({ getValue }) => (
        <div className="flex items-center gap-1.5">
          <FlaskConical size={13} color="#10B981" />
          <span className="text-sm text-slate-700 truncate max-w-[140px]">
            {getValue()}
          </span>
        </div>
      ),
      size: 170,
    },
    {
      accessorKey: "visitType",
      header: "Visit",
      cell: ({ getValue }) => {
        const type = getValue();
        return (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
              type === "home"
                ? "bg-sky-100 text-sky-700"
                : "bg-emerald-100 text-emerald-700"
            }`}
          >
            {type === "home" ? <Home size={10} /> : <Building2 size={10} />}
            {type === "home" ? "Home" : "Lab"}
          </span>
        );
      },
      size: 90,
    },
    {
      id: "date",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-700"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Date <ArrowUpDown size={12} />
        </button>
      ),
      accessorFn: (row) => row.date,
      cell: ({ getValue }) => (
        <span className="text-sm text-slate-600">
          {getValue() ? formatDate(new Date(getValue()), "short") : "—"}
        </span>
      ),
      size: 110,
    },
    {
      id: "totalAmount",
      header: "Amount",
      accessorFn: (row) => row.totalAmount,
      cell: ({ getValue }) => (
        <span className="text-sm font-bold text-slate-800">
          {formatCurrency(getValue())}
        </span>
      ),
      size: 100,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ getValue }) => {
        const s = getValue();
        const config = {
          pending:   { bg: "#FEF3C7", text: "#D97706", label: "Pending" },
          confirmed: { bg: "#D1FAE5", text: "#059669", label: "Confirmed" },
          completed: { bg: "#DBEAFE", text: "#2563EB", label: "Completed" },
          cancelled: { bg: "#FEE2E2", text: "#DC2626", label: "Cancelled" },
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
      size: 100,
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const o = row.original;
        const isActive = o.status !== "completed" && o.status !== "cancelled";
        const isLoading = actionLoadingId === o.id;

        return (
          <div className="flex items-center gap-1.5">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setSelectedOrder(o)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50"
              title="View Details"
            >
              <Eye size={14} />
            </motion.button>
            {isActive && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleComplete(o.id)}
                disabled={isLoading}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white disabled:opacity-60"
                style={{
                  background: "linear-gradient(135deg, #10B981, #059669)",
                }}
              >
                {isLoading ? (
                  <RefreshCw size={11} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={11} />
                )}
                <span className="hidden sm:inline">Complete</span>
              </motion.button>
            )}
          </div>
        );
      },
      size: 140,
      enableSorting: false,
    },
  ], [actionLoadingId, handleComplete]);

  const table = useReactTable({
    data: orders,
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
          <h1 className="text-2xl font-bold text-slate-900">Orders</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {orders.length} total lab orders
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={fetchData}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold"
          style={{ background: "linear-gradient(135deg, #10B981, #059669)" }}
        >
          <RefreshCw size={15} className={isLoading ? "animate-spin" : ""} />
          Refresh
        </motion.button>
      </div>

      {/* Table */}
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
                placeholder="Search orders..."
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
              <button
                onClick={() => setShowFilters((p) => !p)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                  showFilters
                    ? "border-emerald-400 bg-emerald-50 text-emerald-700"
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
                <select
                  value={filters.visitType}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, visitType: e.target.value }))
                  }
                  className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300"
                >
                  <option value="">All Visit Types</option>
                  <option value="home">Home Visit</option>
                  <option value="lab">Lab Visit</option>
                </select>

                <select
                  value={filters.status}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, status: e.target.value }))
                  }
                  className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300"
                >
                  <option value="">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>

                <input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, dateFrom: e.target.value }))
                  }
                  className="px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-300"
                />
                <input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, dateTo: e.target.value }))
                  }
                  className="px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-300"
                />

                <button
                  onClick={() =>
                    setFilters({ visitType: "", status: "", dateFrom: "", dateTo: "" })
                  }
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
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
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
                        <PackageOpen size={36} className="opacity-30" />
                        <p className="font-semibold text-slate-500">No orders found</p>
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
        {!isLoading && orders.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              {table.getFilteredRowModel().rows.length} orders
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

      {/* Order Detail Modal */}
      <OrderDetailModal
        isOpen={!!selectedOrder}
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onComplete={handleComplete}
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