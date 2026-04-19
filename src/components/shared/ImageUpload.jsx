/**
 * @fileoverview Reusable Image Upload Component
 * Used across all admin panels for logo/photo/avatar uploads.
 * Supports: drag & drop, click to browse, preview, progress.
 * Uploads via /api/upload/image server route.
 * StatBook — Your Health, Instantly Booked
 *
 * @module components/shared/ImageUpload
 */

"use client";

import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload, X, CheckCircle2, AlertCircle,
  Image as ImageIcon, Loader2, Camera,
} from "lucide-react";

/**
 * @typedef {Object} ImageUploadProps
 * @property {string}   [currentUrl]     - Existing image URL to display
 * @property {string}   uploadType       - "hospital_logo" | "doctor_photo" | "user_avatar" | "lab_logo"
 * @property {string}   [entityId]       - Entity ID for filename (optional)
 * @property {Function} onUploadSuccess  - Called with { url, publicId } on success
 * @property {Function} [onUploadError]  - Called with error message on failure
 * @property {"circle"|"square"|"rect"} [shape="square"] - Preview shape
 * @property {string}   [label]          - Label text above upload area
 * @property {string}   [sublabel]       - Sublabel / hint text
 * @property {number}   [size=120]       - Preview size in pixels
 * @property {boolean}  [disabled]       - Disable the upload
 * @property {string}   [className]      - Additional CSS classes
 */

/**
 * ImageUpload Component
 *
 * @param {ImageUploadProps} props
 * @returns {JSX.Element}
 *
 * @example
 * <ImageUpload
 *   currentUrl={hospital.logo}
 *   uploadType="hospital_logo"
 *   entityId={hospital.id}
 *   onUploadSuccess={({ url }) => setValue("logo", url)}
 *   shape="square"
 *   label="Hospital Logo"
 * />
 */
export default function ImageUpload({
  currentUrl,
  uploadType,
  entityId,
  onUploadSuccess,
  onUploadError,
  shape = "square",
  label,
  sublabel,
  size = 120,
  disabled = false,
  className = "",
}) {
  const [preview, setPreview] = useState(currentUrl ?? null);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState(null);
  const fileInputRef = useRef(null);

  const borderRadius =
    shape === "circle" ? "50%" : shape === "rect" ? "12px" : "16px";

  // ── Handle file selection ─────────────────────────────────────────────────

  const handleFile = useCallback(
    async (file) => {
      if (!file) return;
      setError("");

      // Validation
      const maxSize = 5 * 1024 * 1024; // 5MB
      const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

      if (!allowedTypes.includes(file.type)) {
        const msg = "Invalid file type. Please upload JPG, PNG, or WebP.";
        setError(msg);
        onUploadError?.(msg);
        return;
      }

      if (file.size > maxSize) {
        const msg = "File too large. Maximum size is 5MB.";
        setError(msg);
        onUploadError?.(msg);
        return;
      }

      // Show preview immediately
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target.result);
      reader.readAsDataURL(file);

      // Upload
      setIsUploading(true);
      setProgress(0);

      try {
        // Simulate progress
        const progressInterval = setInterval(() => {
          setProgress((prev) => {
            if (prev >= 85) {
              clearInterval(progressInterval);
              return 85;
            }
            return prev + Math.random() * 15;
          });
        }, 200);

        const formData = new FormData();
        formData.append("file", file);
        formData.append("type", uploadType);
        if (entityId) formData.append("entityId", entityId);

        const res = await fetch("/api/upload/image", {
          method: "POST",
          credentials: "include",
          body: formData,
        });

        clearInterval(progressInterval);

        const data = await res.json();

        if (!data.success) {
          throw new Error(data.error ?? "Upload failed");
        }

        setProgress(100);
        setUploadedUrl(data.url);
        setPreview(data.url);

        onUploadSuccess?.({
          url: data.url,
          publicId: data.publicId,
          width: data.width,
          height: data.height,
        });

        console.log(`[StatBook ImageUpload] Uploaded: ${data.url}`);

        // Reset progress after brief delay
        setTimeout(() => {
          setProgress(0);
          setIsUploading(false);
        }, 1000);
      } catch (err) {
        setProgress(0);
        setIsUploading(false);
        const msg = err.message ?? "Upload failed. Please try again.";
        setError(msg);
        setPreview(currentUrl ?? null); // Reset to original
        onUploadError?.(msg);
        console.error("[StatBook ImageUpload] Error:", err);
      }
    },
    [uploadType, entityId, currentUrl, onUploadSuccess, onUploadError]
  );

  // ── Drag and Drop ──────────────────────────────────────────────────────────

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    // Reset input so same file can be re-uploaded
    e.target.value = "";
  };

  const handleClear = (e) => {
    e.stopPropagation();
    setPreview(null);
    setUploadedUrl(null);
    setError("");
    onUploadSuccess?.({ url: null, publicId: null });
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className={`flex flex-col items-center gap-3 ${className}`}>
      {/* Label */}
      {label && (
        <p className="text-xs font-bold text-slate-600 uppercase tracking-wider self-start">
          {label}
        </p>
      )}

      {/* Upload area */}
      <div
        className="relative cursor-pointer"
        style={{ width: size, height: size }}
        onClick={() => !disabled && fileInputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* Preview / Placeholder */}
        <motion.div
          className="w-full h-full overflow-hidden flex items-center justify-center relative"
          style={{
            borderRadius,
            border: isDragging
              ? "2px dashed #0EA5E9"
              : preview
              ? "none"
              : "2px dashed #CBD5E1",
            backgroundColor: isDragging
              ? "rgba(14,165,233,0.05)"
              : preview
              ? "transparent"
              : "#F8FAFC",
          }}
          animate={isDragging ? { scale: 1.03 } : { scale: 1 }}
          transition={{ duration: 0.15 }}
        >
          {preview ? (
            <>
              {/* Image preview */}
              <img
                src={preview}
                alt="Upload preview"
                className="w-full h-full object-cover"
                style={{ borderRadius }}
              />

              {/* Hover overlay */}
              {!disabled && (
                <motion.div
                  className="absolute inset-0 flex flex-col items-center justify-center gap-1"
                  style={{
                    borderRadius,
                    background: "rgba(0,0,0,0)",
                  }}
                  whileHover={{ background: "rgba(0,0,0,0.45)" }}
                  transition={{ duration: 0.2 }}
                >
                  <motion.div
                    className="flex flex-col items-center gap-1 opacity-0"
                    whileHover={{ opacity: 1 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Camera size={20} color="white" />
                    <p
                      style={{
                        fontSize: 10,
                        color: "white",
                        fontWeight: 700,
                      }}
                    >
                      Change
                    </p>
                  </motion.div>
                </motion.div>
              )}

              {/* Clear button */}
              {!disabled && (
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleClear}
                  className="absolute top-1 right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center shadow-md z-10"
                  style={{ boxShadow: "0 2px 8px rgba(239,68,68,0.5)" }}
                >
                  <X size={10} color="white" />
                </motion.button>
              )}
            </>
          ) : (
            /* Empty state */
            <div className="flex flex-col items-center gap-2 p-3 text-center">
              <Upload
                size={size > 80 ? 28 : 20}
                color={isDragging ? "#0EA5E9" : "#94A3B8"}
              />
              {size > 80 && (
                <p
                  style={{
                    fontSize: 10,
                    color: isDragging ? "#0EA5E9" : "#94A3B8",
                    fontWeight: 600,
                    lineHeight: 1.3,
                  }}
                >
                  {isDragging ? "Drop here" : "Click or drag"}
                </p>
              )}
            </div>
          )}

          {/* Upload progress overlay */}
          <AnimatePresence>
            {isUploading && (
              <motion.div
                className="absolute inset-0 flex flex-col items-center justify-center gap-2"
                style={{
                  borderRadius,
                  background: "rgba(0,0,0,0.6)",
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {progress < 100 ? (
                  <>
                    <Loader2 size={24} color="white" className="animate-spin" />
                    <div
                      className="w-3/4 h-1 rounded-full overflow-hidden"
                      style={{ backgroundColor: "rgba(255,255,255,0.2)" }}
                    >
                      <motion.div
                        className="h-full rounded-full"
                        style={{
                          background:
                            "linear-gradient(90deg, #0EA5E9, #10B981)",
                        }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>
                    <p
                      style={{ fontSize: 10, color: "white", fontWeight: 600 }}
                    >
                      {Math.round(progress)}%
                    </p>
                  </>
                ) : (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 300 }}
                  >
                    <CheckCircle2 size={32} color="#10B981" />
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Success indicator */}
        <AnimatePresence>
          {uploadedUrl && !isUploading && (
            <motion.div
              className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center shadow"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500 }}
            >
              <CheckCircle2 size={12} color="white" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          className="hidden"
          onChange={handleInputChange}
          disabled={disabled}
        />
      </div>

      {/* Sublabel */}
      {sublabel && (
        <p className="text-[10px] text-slate-400 text-center max-w-[120px] leading-relaxed">
          {sublabel}
        </p>
      )}

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            className="flex items-center gap-1.5 text-xs text-red-600 max-w-[150px] text-center"
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <AlertCircle size={12} className="flex-shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload status text */}
      {isUploading && (
        <p className="text-[10px] text-sky-600 font-semibold animate-pulse">
          Uploading to StatBook...
        </p>
      )}
    </div>
  );
}

/**
 * Compact inline image upload — used in forms alongside other fields.
 * Shows a smaller version with a "Upload" button style.
 *
 * @param {ImageUploadProps} props
 * @returns {JSX.Element}
 *
 * @example
 * <InlineImageUpload
 *   currentUrl={doctor.photo}
 *   uploadType="doctor_photo"
 *   onUploadSuccess={({ url }) => setPhotoUrl(url)}
 *   label="Doctor Photo"
 * />
 */
export function InlineImageUpload({
  currentUrl,
  uploadType,
  entityId,
  onUploadSuccess,
  onUploadError,
  label = "Upload Image",
  disabled = false,
}) {
  const [preview, setPreview] = useState(currentUrl ?? null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  const handleFile = useCallback(
    async (file) => {
      if (!file) return;
      setError("");

      if (file.size > 5 * 1024 * 1024) {
        setError("Max 5MB");
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target.result);
      reader.readAsDataURL(file);

      setIsUploading(true);
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("type", uploadType);
        if (entityId) formData.append("entityId", entityId);

        const res = await fetch("/api/upload/image", {
          method: "POST",
          credentials: "include",
          body: formData,
        });

        const data = await res.json();
        if (!data.success) throw new Error(data.error);

        setPreview(data.url);
        onUploadSuccess?.({ url: data.url, publicId: data.publicId });
      } catch (err) {
        setError(err.message ?? "Upload failed");
        setPreview(currentUrl ?? null);
        onUploadError?.(err.message);
      } finally {
        setIsUploading(false);
      }
    },
    [uploadType, entityId, currentUrl, onUploadSuccess, onUploadError]
  );

  return (
    <div className="flex items-center gap-3">
      {/* Thumbnail */}
      <div
        className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center"
        style={{
          background: preview
            ? "transparent"
            : "linear-gradient(135deg, #F1F5F9, #E2E8F0)",
        }}
      >
        {isUploading ? (
          <Loader2 size={18} color="#0EA5E9" className="animate-spin" />
        ) : preview ? (
          <img
            src={preview}
            alt="Preview"
            className="w-full h-full object-cover"
          />
        ) : (
          <ImageIcon size={18} color="#94A3B8" />
        )}
      </div>

      {/* Upload button */}
      <div className="flex-1">
        <label className="cursor-pointer">
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
              isUploading
                ? "border-sky-200 bg-sky-50 text-sky-600"
                : "border-slate-200 text-slate-600 hover:border-sky-300 hover:bg-sky-50"
            }`}
          >
            {isUploading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Upload size={14} />
            )}
            {isUploading ? "Uploading..." : label}
          </motion.div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
            disabled={disabled || isUploading}
          />
        </label>
        {error && (
          <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
            <AlertCircle size={11} />
            {error}
          </p>
        )}
        {preview && !error && (
          <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
            <CheckCircle2 size={11} />
            Image ready
          </p>
        )}
      </div>
    </div>
  );
}