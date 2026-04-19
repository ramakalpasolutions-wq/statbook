/**
 * @fileoverview Hospital Admin Revenue Page
 * Weekly settlement view for this hospital.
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
  DollarSign, TrendingUp, Calendar, CheckCircle2,
  Banknote, Download, RefreshCw, AlertCircle,
  FileText, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, ArrowUpDown,
  Clock,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { getNextSettlementDate } from "@/lib/settlement";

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

export default function HospitalRevenuePage() {
  const [revenues, setRevenues] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(
        `/api/hospital-admin/revenue?${params}`,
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

  const handleExport = () => {
    const headers = [
      "Week Period", "Consultations", "Revenue (₹)",
      "Platform Fee (₹)", "Net Payable (₹)", "Status", "Settled At",
    ];
    const rows = revenues.map((r) => [
      `${formatDate(new Date(r.weekStart), "short")} - ${formatDate(new Date(r.weekEnd), "short")}`,
      r.consultationCount ?? 0,
      r.amount,
      r.platformFeeCollected ?? 0,
      r.amount,
      r.status,
      r.settledAt ? formatDate(new Date(r.settledAt), "short") : "—",
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${v}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `statbook-revenue-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const nextSettlement = getNextSettlementDate();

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
      size: 150,
      enableSorting: false,
    },
    {
      id: "consultations",
      header: "Consultations",
      accessorFn: (row) => row.consultationCount ?? 0,
      cell: ({ getValue }) => (
        <span className="text-sm font-semibold text-slate-700">
          {getValue()}
        </span>
      ),
      size: 120,
    },
    {
      id: "amount",
      header: ({ column }) => (
        <button
          className="flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-700"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Revenue <ArrowUpDown size={12} />
        </button>
      ),
      accessorFn: (row) => row.amount,
      cell: ({ getValue }) => (
        <span className="text-sm font-bold text-slate-800">
          {formatCurrency(getValue())}
        </span>
      ),
      size: 130,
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
      size: 130,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ getValue }) => <SettlementBadge status={getValue()} />,
      size: 100,
    },
    {
      id: "settledAt",
      header: "Settled At",
      accessorFn: (row) => row.settledAt ?? null,
      cell: ({ getValue }) => (
        <span className="text-xs text-slate-500">
          {getValue()
            ? formatDate(new Date(getValue()), "short")
            : <span className="text-slate-300">—</span>}
        </span>
      ),
      size: 110,
    },
    {
      id: "invoice",
      header: "Invoice",
      cell: ({ row }) => (
        row.original.invoiceUrl ? (
          <a
            href={row.original.invoiceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-sky-600 font-semibold hover:underline"
          >
            <FileText size={12} />
            Download
          </a>
        ) : (
          <span className="text-xs text-slate-300">—</span>
        )
      ),
      size: 90,
      enableSorting: false,
    },
  ], []);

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
          <h1 className="text-2xl font-bold text-slate-900">Revenue</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Weekly settlement — Sunday to Saturday cycle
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
            label: "Total Revenue",
            value: formatCurrency(stats?.totalRevenue ?? 0),
            icon: DollarSign,
            color: "#0EA5E9",
            sub: `${stats?.totalConsultations ?? 0} consultations`,
          },
          {
            label: "This Week",
            value: formatCurrency(stats?.thisWeekRevenue ?? 0),
            icon: TrendingUp,
            color: "#10B981",
            sub: `${stats?.thisWeekConsultations ?? 0} this week`,
          },
          {
            label: "Unsettled",
            value: formatCurrency(stats?.unsettledAmount ?? 0),
            icon: Banknote,
            color: "#F59E0B",
            sub: `${stats?.unsettledCount ?? 0} pending`,
          },
          {
            label: "Next Settlement",
            value: formatDate(nextSettlement, "short"),
            icon: Clock,
            color: "#8B5CF6",
            sub: "Every Sunday 6 AM",
          },
        ].map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{
              opacity: 1, y: 0, scale: 1,
              transition: { delay: i * 0.08, duration: 0.4 },
            }}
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
            <p className="text-xl font-bold text-slate-900">{card.value}</p>
            <p className="text-sm text-slate-500 mt-1">{card.label}</p>
            {card.sub && (
              <p className="text-xs text-slate-400 mt-1">{card.sub}</p>
            )}
          </motion.div>
        ))}
      </div>

      {/* Table */}
      <div
        className="bg-white rounded-2xl overflow-hidden"
        style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
      >
        <div className="flex flex-wrap items-center gap-3 p-4 border-b border-slate-100">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-300"
          >
            <option value="">All Status</option>
            <option value="settled">Settled</option>
            <option value="unsettled">Unsettled / Pending</option>
          </select>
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
                    <tr key={i} className="animate-pulse">
                      {columns.map((col) => (
                        <td key={col.id} className="px-4 py-4">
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
                        <DollarSign size={36} className="opacity-30" />
                        <p className="font-semibold text-slate-500">
                          No revenue records yet
                        </p>
                        <p className="text-sm">
                          Revenue is generated when consultations are completed and paid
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

        {!isLoading && revenues.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              {table.getFilteredRowModel().rows.length} records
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
    </motion.div>
  );
}