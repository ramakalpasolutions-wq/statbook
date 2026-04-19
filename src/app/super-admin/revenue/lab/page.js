/**
 * @fileoverview Super Admin Lab Revenue Page — Fixed key prop warnings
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
  FlaskConical, DollarSign, Calendar, CheckCircle2,
  Search, Download, RefreshCw, AlertCircle, FileText,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  ArrowUpDown, Banknote,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

function SettlementBadge({ status }) {
  const config = {
    settled: { bg: "#D1FAE5", text: "#065F46", label: "Settled", dot: "#10B981" },
    unsettled: { bg: "#FEF3C7", text: "#92400E", label: "Pending", dot: "#F59E0B" },
  };
  const c = config[status] ?? config.unsettled;
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold"
      style={{ backgroundColor: c.bg, color: c.text }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: c.dot }} />
      {c.label}
    </span>
  );
}

// ── Pagination Button Component (fixes key prop) ──────────────────────────────

function PaginationButtons({ table }) {
  const buttons = [
    {
      key: "first",
      icon: ChevronsLeft,
      fn: () => table.setPageIndex(0),
      disabled: !table.getCanPreviousPage(),
      title: "First page",
    },
    {
      key: "prev",
      icon: ChevronLeft,
      fn: () => table.previousPage(),
      disabled: !table.getCanPreviousPage(),
      title: "Previous page",
    },
    {
      key: "next",
      icon: ChevronRight,
      fn: () => table.nextPage(),
      disabled: !table.getCanNextPage(),
      title: "Next page",
    },
    {
      key: "last",
      icon: ChevronsRight,
      fn: () => table.setPageIndex(table.getPageCount() - 1),
      disabled: !table.getCanNextPage(),
      title: "Last page",
    },
  ];

  return (
    <div className="flex items-center gap-1">
      {buttons.map(({ key, icon: Icon, fn, disabled, title }) => (
        <button
          key={key}
          onClick={fn}
          disabled={disabled}
          title={title}
          className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:border-sky-300 hover:text-sky-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          <Icon size={13} />
        </button>
      ))}
    </div>
  );
}

export default function LabRevenuePage() {
  const [revenues, setRevenues] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [settlingId, setSettlingId] = useState(null);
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
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(
        `/api/super-admin/revenue/lab?${params}`,
        { credentials: "include", cache: "no-store" }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setRevenues(data.revenues ?? []);
      setStats(data.stats ?? null);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleMarkSettled = async (revenueId) => {
    setSettlingId(revenueId);
    try {
      const res = await fetch(
        `/api/super-admin/revenue/lab/${revenueId}/settle`,
        { method: "PATCH", credentials: "include" }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setRevenues((prev) =>
        prev.map((r) =>
          r.id === revenueId
            ? { ...r, status: "settled", settledAt: new Date().toISOString() }
            : r
        )
      );
      showToast("Lab settlement marked successfully!");
    } catch (err) {
      showToast(err.message ?? "Failed to settle", "error");
    } finally {
      setSettlingId(null);
    }
  };

  const handleExport = () => {
    const headers = [
      "Lab Name", "Lab ID", "Week Period", "Orders",
      "Revenue (₹)", "Platform Fee (₹)", "Net Payable (₹)", "Status",
    ];
    const rows = revenues.map((r) => [
      r.lab?.name ?? "—",
      r.lab?.labId ?? "—",
      `${formatDate(new Date(r.weekStart), "short")} - ${formatDate(new Date(r.weekEnd), "short")}`,
      r.orderCount ?? 0,
      r.amount,
      r.platformFeeCollected ?? 0,
      r.amount,
      r.status,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${v}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `statbook-lab-revenue-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
      id: "labName",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-700"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Lab <ArrowUpDown size={12} />
        </button>
      ),
      accessorFn: (row) => row.lab?.name ?? "",
      cell: ({ row }) => (
        <div>
          <p className="text-sm font-semibold text-slate-800 truncate max-w-[160px]">
            {row.original.lab?.name ?? "—"}
          </p>
          <p className="text-xs text-slate-400 font-mono">
            {row.original.lab?.labId ?? "—"}
          </p>
        </div>
      ),
      size: 180,
    },
    {
      id: "period",
      header: "Week Period",
      cell: ({ row }) => (
        <div className="text-xs text-slate-600">
          <p className="font-semibold">
            {formatDate(new Date(row.original.weekStart), "short")}
          </p>
          <p className="text-slate-400">
            — {formatDate(new Date(row.original.weekEnd), "short")}
          </p>
        </div>
      ),
      size: 130,
      enableSorting: false,
    },
    {
      id: "amount",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-700"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Amount <ArrowUpDown size={12} />
        </button>
      ),
      accessorFn: (row) => row.amount,
      cell: ({ getValue }) => (
        <span className="text-sm font-bold text-slate-800">
          {formatCurrency(getValue())}
        </span>
      ),
      size: 120,
    },
    {
      id: "platformFee",
      header: "Platform Fee",
      accessorFn: (row) => row.platformFeeCollected ?? 0,
      cell: ({ getValue }) => (
        <span className="text-sm font-semibold text-sky-600">
          {formatCurrency(getValue())}
        </span>
      ),
      size: 120,
    },
    {
      id: "netPayable",
      header: "Net Payable",
      accessorFn: (row) => row.amount,
      cell: ({ getValue }) => (
        <span className="text-sm font-bold text-emerald-600">
          {formatCurrency(getValue())}
        </span>
      ),
      size: 120,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ getValue }) => <SettlementBadge status={getValue()} />,
      size: 100,
    },
    {
      id: "action",
      header: "Action",
      cell: ({ row }) =>
        row.original.status === "unsettled" ? (
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => handleMarkSettled(row.original.id)}
            disabled={settlingId === row.original.id}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white disabled:opacity-60"
            style={{ background: "linear-gradient(135deg, #10B981, #059669)" }}
          >
            {settlingId === row.original.id
              ? <RefreshCw size={11} className="animate-spin" />
              : <CheckCircle2 size={11} />}
            Mark Settled
          </motion.button>
        ) : (
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <CheckCircle2 size={12} color="#10B981" />
            {row.original.settledAt
              ? formatDate(new Date(row.original.settledAt), "short")
              : "Settled"}
          </div>
        ),
      size: 130,
      enableSorting: false,
    },
  ], [settlingId, handleMarkSettled]);

  const table = useReactTable({
    data: revenues,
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
          <h1 className="text-2xl font-bold text-slate-900">Lab Revenue</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Weekly lab settlement — Sunday to Saturday
          </p>
        </div>
        <div className="flex items-center gap-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold"
          >
            <Download size={15} />
            Export
          </motion.button>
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
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          {
            key: "totalRevenue",
            label: "Total Revenue",
            value: formatCurrency(stats?.totalRevenue ?? 0),
            icon: DollarSign,
            color: "#0EA5E9",
          },
          {
            key: "thisWeek",
            label: "This Week",
            value: formatCurrency(stats?.thisWeekRevenue ?? 0),
            icon: Calendar,
            color: "#10B981",
          },
          {
            key: "unsettled",
            label: "Total Unsettled",
            value: formatCurrency(stats?.totalUnsettled ?? 0),
            icon: Banknote,
            color: "#F59E0B",
          },
          {
            key: "lastSettlement",
            label: "Last Settlement",
            value: stats?.lastSettlementDate
              ? formatDate(new Date(stats.lastSettlementDate), "short")
              : "None",
            icon: CheckCircle2,
            color: "#8B5CF6",
          },
        ].map((card) => (
          <motion.div
            key={card.key}
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{
              opacity: 1, y: 0, scale: 1,
              transition: { duration: 0.4 },
            }}
            whileHover={{ y: -3 }}
            className="bg-white rounded-2xl p-5 relative overflow-hidden"
            style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <div
              className="absolute top-0 right-0 w-28 h-28 rounded-full opacity-[0.07] -translate-y-6 translate-x-6"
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
        <div className="flex flex-wrap items-center gap-3 p-4 border-b border-slate-100">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Search lab..."
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-300"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-300"
          >
            <option value="">All Status</option>
            <option value="settled">Settled</option>
            <option value="unsettled">Unsettled</option>
          </select>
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
                ? Array.from({ length: 5 }, (_, i) => (
                    <tr key={`skeleton-${i}`} className="animate-pulse">
                      {columns.map((col) => (
                        <td key={col.id ?? col.accessorKey} className="px-4 py-4">
                          <div className="h-4 bg-slate-100 rounded" />
                        </td>
                      ))}
                    </tr>
                  ))
                : table.getRowModel().rows.length === 0
                ? (
                  <tr key="empty-row">
                    <td colSpan={columns.length} className="px-4 py-16 text-center">
                      <div className="flex flex-col items-center gap-3 text-slate-400">
                        <FlaskConical size={36} className="opacity-30" />
                        <p className="font-semibold text-slate-500">
                          No lab revenue records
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
        {!isLoading && revenues.length > 0 && (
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
                {[10, 20, 50].map((s) => (
                  <option key={s} value={s}>{s}/page</option>
                ))}
              </select>
              {/* ✅ Fixed: Using PaginationButtons component with unique keys */}
              <PaginationButtons table={table} />
            </div>
          </div>
        )}
      </div>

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