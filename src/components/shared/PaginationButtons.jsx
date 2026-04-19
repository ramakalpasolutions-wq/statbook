/**
 * @fileoverview Reusable Pagination Buttons Component
 * Fixes React key prop warning by using named string keys.
 * Used across all TanStack Table pages in StatBook.
 *
 * @module components/shared/PaginationButtons
 */

"use client";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

/**
 * PaginationButtons — renders First/Prev/Next/Last navigation.
 * Uses named string keys to avoid React list key warnings.
 *
 * @param {Object} props
 * @param {Object} props.table         - TanStack Table instance
 * @param {string} [props.activeColor] - Active/hover border color
 *
 * @returns {JSX.Element}
 *
 * @example
 * <PaginationButtons table={table} activeColor="#0EA5E9" />
 */
export default function PaginationButtons({
  table,
  activeColor = "#0EA5E9",
}) {
  const buttons = [
    {
      key: "pagination-first",
      icon: ChevronsLeft,
      onClick: () => table.setPageIndex(0),
      disabled: !table.getCanPreviousPage(),
      title: "First page",
    },
    {
      key: "pagination-prev",
      icon: ChevronLeft,
      onClick: () => table.previousPage(),
      disabled: !table.getCanPreviousPage(),
      title: "Previous page",
    },
    {
      key: "pagination-next",
      icon: ChevronRight,
      onClick: () => table.nextPage(),
      disabled: !table.getCanNextPage(),
      title: "Next page",
    },
    {
      key: "pagination-last",
      icon: ChevronsRight,
      onClick: () => table.setPageIndex(table.getPageCount() - 1),
      disabled: !table.getCanNextPage(),
      title: "Last page",
    },
  ];

  return (
    <div className="flex items-center gap-1">
      {buttons.map(({ key, icon: Icon, onClick, disabled, title }) => (
        <button
          key={key}
          onClick={onClick}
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

/**
 * PageSizeSelector — renders the rows-per-page dropdown.
 *
 * @param {Object}   props
 * @param {Object}   props.table   - TanStack Table instance
 * @param {number[]} [props.sizes] - Page size options
 *
 * @returns {JSX.Element}
 *
 * @example
 * <PageSizeSelector table={table} sizes={[10, 20, 50]} />
 */
export function PageSizeSelector({ table, sizes = [10, 20, 50] }) {
  return (
    <select
      value={table.getState().pagination.pageSize}
      onChange={(e) => table.setPageSize(Number(e.target.value))}
      className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-sky-300 text-slate-600"
    >
      {sizes.map((size) => (
        <option key={`page-size-${size}`} value={size}>
          {size} / page
        </option>
      ))}
    </select>
  );
}

/**
 * PaginationInfo — renders "Showing X-Y of Z" text.
 *
 * @param {Object} props
 * @param {Object} props.table - TanStack Table instance
 * @param {string} [props.label] - Item label e.g. "hospitals"
 *
 * @returns {JSX.Element}
 */
export function PaginationInfo({ table, label = "records" }) {
  const { pageIndex, pageSize } = table.getState().pagination;
  const total = table.getFilteredRowModel().rows.length;
  const from = pageIndex * pageSize + 1;
  const to = Math.min((pageIndex + 1) * pageSize, total);

  return (
    <p className="text-xs text-slate-500">
      Showing{" "}
      <span className="font-semibold text-slate-700">{from}</span>
      {" – "}
      <span className="font-semibold text-slate-700">{to}</span>
      {" of "}
      <span className="font-semibold text-slate-700">{total}</span>
      {" "}
      {label}
    </p>
  );
}

/**
 * FullPagination — combines Info + PageSize + Buttons in one row.
 * Drop-in replacement for all pagination footers.
 *
 * @param {Object}   props
 * @param {Object}   props.table  - TanStack Table instance
 * @param {string}   [props.label] - Item label
 * @param {number[]} [props.sizes] - Page size options
 *
 * @returns {JSX.Element}
 *
 * @example
 * <FullPagination table={table} label="hospitals" />
 */
export function FullPagination({ table, label = "records", sizes }) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
      <PaginationInfo table={table} label={label} />
      <div className="flex items-center gap-2">
        <PageSizeSelector table={table} sizes={sizes} />
        <PaginationButtons table={table} />
      </div>
    </div>
  );
}