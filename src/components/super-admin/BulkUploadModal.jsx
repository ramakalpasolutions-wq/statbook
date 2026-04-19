/**
 * @fileoverview Bulk Upload Modal for Hospitals
 * Supports Excel/CSV upload with preview table before confirming.
 * StatBook — Your Health, Instantly Booked
 */

"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Loader2,
  Eye,
  Trash2,
} from "lucide-react";
import * as XLSX from "xlsx";
import Papa from "papaparse";

// ── Template columns ──────────────────────────────────────────────────────────

const TEMPLATE_HEADERS = [
  "name", "locationLink", "address", "city", "district", "state",
  "email", "phone", "openingTime", "closingTime", "type", "password",
  "website", "onlineConsult", "description",
];

const TEMPLATE_SAMPLE = [
  "Apollo Hospital Chennai",
  "https://maps.google.com/?q=Apollo+Hospital+Chennai",
  "21 Greams Lane, Thousand Lights",
  "Chennai", "Chennai", "Tamil Nadu",
  "apollo.chennai@example.com", "9876543210",
  "08:00", "20:00", "Multispecialty", "Apollo@123",
  "https://apollohospitals.com", "true",
  "Premier multispecialty hospital in Chennai",
];

// ── Download template ─────────────────────────────────────────────────────────

function downloadTemplate() {
  const ws = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS, TEMPLATE_SAMPLE]);

  // Column widths
  ws["!cols"] = TEMPLATE_HEADERS.map(() => ({ wch: 22 }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Hospitals");
  XLSX.writeFile(wb, "statbook-hospital-upload-template.xlsx");
}

// ── Parse file ────────────────────────────────────────────────────────────────

function parseFile(file) {
  return new Promise((resolve, reject) => {
    const ext = file.name.split(".").pop()?.toLowerCase();

    if (ext === "csv") {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (result) => resolve(result.data),
        error: (err) => reject(err),
      });
    } else if (ext === "xlsx" || ext === "xls") {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const wb = XLSX.read(e.target.result, { type: "array" });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const data = XLSX.utils.sheet_to_json(ws, { defval: "" });
          resolve(data);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    } else {
      reject(new Error("Unsupported file type. Please upload .xlsx, .xls, or .csv"));
    }
  });
}

// ── Validate row ──────────────────────────────────────────────────────────────

function validateRow(row, index) {
  const errors = [];
  const required = ["name", "email", "phone", "city", "district", "state", "type", "password"];

  required.forEach((field) => {
    if (!row[field] || String(row[field]).trim() === "") {
      errors.push(`${field} is required`);
    }
  });

  if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) {
    errors.push("Invalid email format");
  }
  if (row.phone && !/^[6-9]\d{9}$/.test(String(row.phone).trim())) {
    errors.push("Invalid phone number");
  }

  return errors;
}

// ── Main Modal ────────────────────────────────────────────────────────────────

export default function BulkUploadModal({ isOpen, onClose, onSuccess }) {
  const [step, setStep] = useState("upload"); // "upload" | "preview" | "uploading" | "done"
  const [parsedData, setParsedData] = useState([]);
  const [validationResults, setValidationResults] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState("");
  const [parseError, setParseError] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState(null);

  const handleClose = () => {
    setStep("upload");
    setParsedData([]);
    setValidationResults([]);
    setFileName("");
    setParseError("");
    setUploadProgress(0);
    setUploadResult(null);
    onClose();
  };

  const processFile = useCallback(async (file) => {
    setParseError("");
    try {
      const data = await parseFile(file);
      if (!data || data.length === 0) {
        setParseError("The file appears to be empty. Please check and re-upload.");
        return;
      }

      if (data.length > 500) {
        setParseError("Maximum 500 hospitals per upload. Please split your file.");
        return;
      }

      // Validate each row
      const results = data.map((row, i) => ({
        index: i + 1,
        data: row,
        errors: validateRow(row, i),
        isValid: validateRow(row, i).length === 0,
      }));

      setParsedData(data);
      setValidationResults(results);
      setFileName(file.name);
      setStep("preview");
    } catch (err) {
      setParseError(err.message ?? "Failed to parse file. Please check the format.");
    }
  }, []);

  const handleFileInput = (e) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleConfirmUpload = async () => {
    const validRows = validationResults
      .filter((r) => r.isValid)
      .map((r) => r.data);

    if (validRows.length === 0) {
      setParseError("No valid rows to upload.");
      return;
    }

    setStep("uploading");

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => Math.min(prev + 8, 85));
      }, 200);

      const res = await fetch("/api/super-admin/hospitals/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ hospitals: validRows }),
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      const data = await res.json();

      if (!data.success) {
        throw new Error(data.error ?? "Bulk upload failed");
      }

      setUploadResult({
        success: true,
        created: data.created,
        skipped: data.skipped,
        errors: data.errors ?? [],
      });
      setStep("done");
      onSuccess?.(data.created);
    } catch (err) {
      setUploadResult({
        success: false,
        error: err.message,
      });
      setStep("done");
    }
  };

  const validCount = validationResults.filter((r) => r.isValid).length;
  const invalidCount = validationResults.filter((r) => !r.isValid).length;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col"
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
                    style={{ backgroundColor: "rgba(16,185,129,0.2)" }}
                  >
                    <FileSpreadsheet size={18} color="#10B981" />
                  </div>
                  <div>
                    <h2 className="text-white font-bold text-base">
                      Bulk Upload Hospitals
                    </h2>
                    <p className="text-slate-400 text-xs">
                      Upload Excel or CSV — max 500 hospitals
                    </p>
                  </div>
                </div>
                <button onClick={handleClose} className="text-slate-400 hover:text-white">
                  <X size={20} />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-6">

                {/* ── Step: Upload ──────────────────────────────────────── */}
                {step === "upload" && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    {/* Download template */}
                    <div
                      className="flex items-center justify-between p-4 rounded-xl mb-5 border"
                      style={{
                        backgroundColor: "#F0F9FF",
                        borderColor: "#BAE6FD",
                      }}
                    >
                      <div>
                        <p className="text-sm font-semibold text-sky-800">
                          Download Upload Template
                        </p>
                        <p className="text-xs text-sky-600 mt-0.5">
                          Fill in the Excel template with hospital data before uploading
                        </p>
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={downloadTemplate}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white"
                        style={{
                          background: "linear-gradient(135deg, #0EA5E9, #0284C7)",
                        }}
                      >
                        <Download size={15} />
                        Download Template
                      </motion.button>
                    </div>

                    {/* Drop zone */}
                    <label
                      className={`block border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${
                        isDragging
                          ? "border-sky-400 bg-sky-50"
                          : "border-slate-200 hover:border-sky-300 hover:bg-slate-50"
                      }`}
                      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                    >
                      <div className="flex flex-col items-center gap-3">
                        <motion.div
                          animate={isDragging ? { scale: 1.1 } : { scale: 1 }}
                        >
                          <Upload size={40} color={isDragging ? "#0EA5E9" : "#94A3B8"} />
                        </motion.div>
                        <div>
                          <p className="text-base font-semibold text-slate-700">
                            Drop your file here, or{" "}
                            <span className="text-sky-600">browse</span>
                          </p>
                          <p className="text-sm text-slate-400 mt-1">
                            Supports .xlsx, .xls, .csv files up to 5MB
                          </p>
                        </div>
                      </div>
                      <input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        className="hidden"
                        onChange={handleFileInput}
                      />
                    </label>

                    {parseError && (
                      <motion.div
                        className="mt-4 flex items-start gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                      >
                        <AlertCircle size={15} color="#DC2626" className="mt-0.5" />
                        <p className="text-red-700 text-sm">{parseError}</p>
                      </motion.div>
                    )}

                    {/* Format guide */}
                    <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Required Columns
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {["name", "email", "phone", "city", "district", "state", "type", "password"].map((col) => (
                          <span
                            key={col}
                            className="px-2 py-0.5 text-xs font-mono rounded-md bg-slate-200 text-slate-700"
                          >
                            {col}
                          </span>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* ── Step: Preview ─────────────────────────────────────── */}
                {step === "preview" && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    {/* Summary bar */}
                    <div className="flex flex-wrap items-center gap-4 mb-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center gap-2">
                        <FileSpreadsheet size={16} color="#64748B" />
                        <span className="text-sm font-semibold text-slate-700 truncate max-w-xs">
                          {fileName}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 ml-auto flex-wrap">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
                          <CheckCircle2 size={12} />
                          {validCount} valid
                        </span>
                        {invalidCount > 0 && (
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-red-700 bg-red-100 px-2.5 py-1 rounded-full">
                            <AlertCircle size={12} />
                            {invalidCount} errors
                          </span>
                        )}
                        <button
                          onClick={() => setStep("upload")}
                          className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1"
                        >
                          <Trash2 size={12} />
                          Re-upload
                        </button>
                      </div>
                    </div>

                    {/* Preview table */}
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200">
                            <th className="px-3 py-2.5 text-left font-semibold text-slate-500 w-10">
                              #
                            </th>
                            <th className="px-3 py-2.5 text-left font-semibold text-slate-500">Name</th>
                            <th className="px-3 py-2.5 text-left font-semibold text-slate-500">Email</th>
                            <th className="px-3 py-2.5 text-left font-semibold text-slate-500">Phone</th>
                            <th className="px-3 py-2.5 text-left font-semibold text-slate-500">City</th>
                            <th className="px-3 py-2.5 text-left font-semibold text-slate-500">State</th>
                            <th className="px-3 py-2.5 text-left font-semibold text-slate-500">Type</th>
                            <th className="px-3 py-2.5 text-left font-semibold text-slate-500">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {validationResults.slice(0, 50).map((result) => (
                            <tr
                              key={result.index}
                              className={`${
                                result.isValid
                                  ? "hover:bg-slate-50"
                                  : "bg-red-50 hover:bg-red-100"
                              } transition-colors`}
                            >
                              <td className="px-3 py-2 text-slate-400 font-mono">
                                {result.index}
                              </td>
                              <td className="px-3 py-2 font-medium text-slate-700 max-w-[140px] truncate">
                                {result.data.name || "—"}
                              </td>
                              <td className="px-3 py-2 text-slate-500 max-w-[160px] truncate">
                                {result.data.email || "—"}
                              </td>
                              <td className="px-3 py-2 text-slate-500">
                                {result.data.phone || "—"}
                              </td>
                              <td className="px-3 py-2 text-slate-500">
                                {result.data.city || "—"}
                              </td>
                              <td className="px-3 py-2 text-slate-500">
                                {result.data.state || "—"}
                              </td>
                              <td className="px-3 py-2 text-slate-500">
                                {result.data.type || "—"}
                              </td>
                              <td className="px-3 py-2">
                                {result.isValid ? (
                                  <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                                    <CheckCircle2 size={11} />
                                    Valid
                                  </span>
                                ) : (
                                  <span
                                    className="text-red-600 font-semibold cursor-help"
                                    title={result.errors.join(", ")}
                                  >
                                    ✕ {result.errors[0]}
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {validationResults.length > 50 && (
                        <p className="text-center text-xs text-slate-400 py-3 border-t border-slate-100">
                          Showing first 50 of {validationResults.length} rows
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* ── Step: Uploading ───────────────────────────────────── */}
                {step === "uploading" && (
                  <motion.div
                    className="flex flex-col items-center justify-center py-16 gap-6"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    >
                      <Loader2 size={48} color="#0EA5E9" />
                    </motion.div>
                    <div className="text-center">
                      <p className="text-slate-700 font-semibold">
                        Uploading {validCount} hospitals to StatBook...
                      </p>
                      <p className="text-slate-400 text-sm mt-1">
                        Please don&apos;t close this window
                      </p>
                    </div>
                    <div className="w-full max-w-sm">
                      <div className="flex justify-between text-xs text-slate-500 mb-1.5">
                        <span>Progress</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full rounded-full"
                          style={{
                            background: "linear-gradient(90deg, #0EA5E9, #10B981)",
                          }}
                          animate={{ width: `${uploadProgress}%` }}
                          transition={{ duration: 0.3 }}
                        />
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* ── Step: Done ────────────────────────────────────────── */}
                {step === "done" && uploadResult && (
                  <motion.div
                    className="flex flex-col items-center justify-center py-12 gap-5"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 200 }}
                  >
                    {uploadResult.success ? (
                      <>
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: "spring", stiffness: 300, delay: 0.1 }}
                        >
                          <CheckCircle2 size={64} color="#10B981" />
                        </motion.div>
                        <div className="text-center">
                          <h3 className="text-xl font-bold text-slate-800">
                            Upload Successful!
                          </h3>
                          <p className="text-slate-500 mt-2">
                            {uploadResult.created} hospitals added to StatBook
                          </p>
                          {uploadResult.skipped > 0 && (
                            <p className="text-amber-600 text-sm mt-1">
                              {uploadResult.skipped} skipped (already exist)
                            </p>
                          )}
                        </div>
                        <button
                          onClick={handleClose}
                          className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white"
                          style={{
                            background: "linear-gradient(135deg, #10B981, #059669)",
                          }}
                        >
                          Done
                        </button>
                      </>
                    ) : (
                      <>
                        <AlertCircle size={64} color="#EF4444" />
                        <div className="text-center">
                          <h3 className="text-xl font-bold text-slate-800">
                            Upload Failed
                          </h3>
                          <p className="text-red-600 text-sm mt-2">
                            {uploadResult.error}
                          </p>
                        </div>
                        <button
                          onClick={() => setStep("preview")}
                          className="px-6 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
                        >
                          Try Again
                        </button>
                      </>
                    )}
                  </motion.div>
                )}
              </div>

              {/* Footer */}
              {(step === "upload" || step === "preview") && (
                <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50 flex-shrink-0">
                  <button
                    onClick={handleClose}
                    className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 border border-slate-200 hover:bg-slate-100"
                  >
                    Cancel
                  </button>

                  {step === "preview" && (
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleConfirmUpload}
                      disabled={validCount === 0}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-60"
                      style={{
                        background: "linear-gradient(135deg, #10B981, #059669)",
                        boxShadow: "0 4px 12px rgba(16,185,129,0.3)",
                      }}
                    >
                      <Upload size={15} />
                      Upload {validCount} Hospitals
                    </motion.button>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}