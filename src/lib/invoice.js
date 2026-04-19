/**
 * @fileoverview Invoice Generator for StatBook
 *
 * Generates HTML-based invoice that can be converted to PDF.
 * Uploads invoice to Cloudinary as a raw HTML file.
 * Returns a public URL for download.
 *
 * Business Rules:
 * - Invoice generated per hospital/lab per settlement week
 * - Invoice ID format: INV-YYYYMMDD-XXXX
 * - StatBook branded with all settlement details
 *
 * @module lib/invoice
 */

import { uploadToCloudinary } from "./cloudinary";
import { generateInvoiceId } from "./generateId";
import { formatDate } from "./utils";

/**
 * @typedef {Object} InvoiceData
 * @property {string} invoiceId      - Unique invoice ID
 * @property {string} entityName     - Hospital or Lab name
 * @property {string} entityType     - "hospital" or "lab"
 * @property {string} entityId       - Hospital/Lab unique ID (HSP-xxx or LAB-xxx)
 * @property {string} entityEmail    - Admin email
 * @property {string} entityAddress  - Entity address
 * @property {string} periodLabel    - "Sep 8 – Sep 14, 2024"
 * @property {Date}   weekStart      - Week start date
 * @property {Date}   weekEnd        - Week end date
 * @property {number} consultationCount - Number of paid consultations/orders
 * @property {number} totalAmount    - Total amount to pay to entity
 * @property {number} platformFee    - Total platform fees collected
 * @property {Object} [bankDetails]  - Entity's bank details
 * @property {Date}   settledAt      - Settlement timestamp
 */

/**
 * Generates a StatBook-branded HTML invoice string.
 *
 * @param {InvoiceData} data - Invoice data
 * @returns {string} Complete HTML invoice string
 */
export function generateInvoiceHTML(data) {
  const {
    invoiceId,
    entityName,
    entityType,
    entityId,
    entityEmail,
    entityAddress,
    periodLabel,
    weekStart,
    weekEnd,
    consultationCount,
    totalAmount,
    platformFee,
    bankDetails,
    settledAt,
  } = data;

  const entityLabel = entityType === "lab" ? "Lab" : "Hospital";
  const serviceLabel =
    entityType === "lab" ? "Lab Test Orders" : "Consultations";

  const formattedSettledAt = settledAt
    ? formatDate(new Date(settledAt), "datetime")
    : formatDate(new Date(), "datetime");

  const formattedWeekStart = weekStart
    ? formatDate(new Date(weekStart), "short")
    : "—";
  const formattedWeekEnd = weekEnd
    ? formatDate(new Date(weekEnd), "short")
    : "—";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Invoice ${invoiceId} | StatBook</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      background: #F0F9FF;
      color: #1E293B;
      padding: 40px 20px;
    }
    .invoice-wrapper {
      max-width: 800px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(0,0,0,0.10);
    }

    /* Header */
    .header {
      background: linear-gradient(135deg, #0F172A, #1E293B);
      padding: 32px 40px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .logo-text { font-size: 32px; font-weight: 900; }
    .logo-stat { color: #0EA5E9; }
    .logo-book { color: #10B981; }
    .tagline { color: #64748B; font-size: 12px; margin-top: 4px; }
    .invoice-label {
      text-align: right;
      color: #94A3B8;
    }
    .invoice-label h2 {
      color: #ffffff;
      font-size: 24px;
      font-weight: 700;
    }
    .invoice-label p { font-size: 13px; margin-top: 4px; }
    .invoice-id {
      font-family: monospace;
      color: #0EA5E9;
      font-size: 14px;
      font-weight: 700;
    }

    /* Body */
    .body { padding: 40px; }

    /* Parties */
    .parties {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      margin-bottom: 32px;
    }
    .party-box { padding: 20px; border-radius: 12px; background: #F8FAFC; }
    .party-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #94A3B8;
      margin-bottom: 8px;
    }
    .party-name { font-size: 16px; font-weight: 800; color: #0F172A; }
    .party-detail { font-size: 12px; color: #64748B; margin-top: 4px; line-height: 1.5; }

    /* Period */
    .period-box {
      background: linear-gradient(135deg, rgba(14,165,233,0.06), rgba(16,185,129,0.06));
      border: 1px solid rgba(14,165,233,0.2);
      border-radius: 12px;
      padding: 16px 20px;
      margin-bottom: 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .period-label { font-size: 12px; color: #64748B; font-weight: 600; }
    .period-value { font-size: 15px; font-weight: 800; color: #0F172A; }

    /* Table */
    .table-wrapper { margin-bottom: 24px; border-radius: 12px; overflow: hidden; border: 1px solid #E2E8F0; }
    table { width: 100%; border-collapse: collapse; }
    thead { background: #F1F5F9; }
    thead th {
      padding: 12px 16px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #64748B;
      text-align: left;
    }
    thead th:last-child { text-align: right; }
    tbody td {
      padding: 14px 16px;
      font-size: 13px;
      color: #374151;
      border-top: 1px solid #E2E8F0;
    }
    tbody td:last-child { text-align: right; font-weight: 700; }
    tfoot td {
      padding: 14px 16px;
      border-top: 2px solid #E2E8F0;
    }
    .total-label { font-size: 15px; font-weight: 800; color: #0F172A; }
    .total-value { font-size: 20px; font-weight: 900; color: #10B981; text-align: right; }

    /* Bank details */
    .bank-box {
      background: #F8FAFC;
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 24px;
    }
    .bank-title {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #94A3B8;
      margin-bottom: 12px;
    }
    .bank-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 6px;
      font-size: 13px;
    }
    .bank-key { color: #64748B; }
    .bank-val { font-weight: 700; color: #0F172A; font-family: monospace; }

    /* Status badge */
    .status-badge {
      display: inline-block;
      padding: 6px 16px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      background: #D1FAE5;
      color: #065F46;
    }

    /* Footer */
    .footer {
      background: #F8FAFC;
      padding: 24px 40px;
      border-top: 1px solid #E2E8F0;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .footer-logo { font-size: 18px; font-weight: 900; }
    .footer-note { font-size: 11px; color: #94A3B8; text-align: right; }

    @media print {
      body { background: white; padding: 0; }
      .invoice-wrapper { box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="invoice-wrapper">

    <!-- Header -->
    <div class="header">
      <div>
        <div class="logo-text">
          <span class="logo-stat">Stat</span><span class="logo-book">Book</span>
        </div>
        <p class="tagline">Your Health, Instantly Booked</p>
      </div>
      <div class="invoice-label">
        <h2>INVOICE</h2>
        <p class="invoice-id">${invoiceId}</p>
        <p>Settled: ${formattedSettledAt}</p>
        <p style="margin-top:8px;"><span class="status-badge">✓ Settled</span></p>
      </div>
    </div>

    <!-- Body -->
    <div class="body">

      <!-- Parties -->
      <div class="parties">
        <!-- From: StatBook -->
        <div class="party-box">
          <div class="party-label">From</div>
          <div class="party-name">StatBook</div>
          <div class="party-detail">
            StatBook Healthcare Pvt. Ltd.<br/>
            India<br/>
            support@statbook.in<br/>
            statbook.in
          </div>
        </div>

        <!-- To: Hospital/Lab -->
        <div class="party-box">
          <div class="party-label">To (${entityLabel})</div>
          <div class="party-name">${entityName}</div>
          <div class="party-detail">
            ${entityId}<br/>
            ${entityAddress ?? "—"}<br/>
            ${entityEmail}
          </div>
        </div>
      </div>

      <!-- Settlement Period -->
      <div class="period-box">
        <div>
          <div class="period-label">Settlement Period</div>
          <div class="period-value">${periodLabel}</div>
        </div>
        <div style="text-align:right;">
          <div class="period-label">Period Dates</div>
          <div class="period-value">${formattedWeekStart} — ${formattedWeekEnd}</div>
        </div>
      </div>

      <!-- Invoice Table -->
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Description</th>
              <th>Quantity</th>
              <th>Rate</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>1</td>
              <td>
                ${serviceLabel} via StatBook<br/>
                <span style="font-size:11px;color:#94A3B8;">Period: ${periodLabel}</span>
              </td>
              <td>${consultationCount} ${entityType === "lab" ? "orders" : "consultations"}</td>
              <td>As billed</td>
              <td>₹${totalAmount?.toFixed(2)}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3"></td>
              <td style="font-size:12px;color:#64748B;font-weight:600;">Platform Fee Collected</td>
              <td style="text-align:right;font-size:13px;color:#0EA5E9;font-weight:700;">
                ₹${platformFee?.toFixed(2)}
              </td>
            </tr>
            <tr>
              <td colspan="3"></td>
              <td class="total-label">Net Payable to ${entityLabel}</td>
              <td class="total-value">₹${totalAmount?.toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <!-- Bank Details -->
      ${
        bankDetails
          ? `
      <div class="bank-box">
        <div class="bank-title">Bank Transfer Details</div>
        ${bankDetails.accountHolder ? `
        <div class="bank-row">
          <span class="bank-key">Account Holder</span>
          <span class="bank-val">${bankDetails.accountHolder}</span>
        </div>` : ""}
        ${bankDetails.accountNumber ? `
        <div class="bank-row">
          <span class="bank-key">Account Number</span>
          <span class="bank-val">••••${bankDetails.accountNumber.slice(-4)}</span>
        </div>` : ""}
        ${bankDetails.ifsc ? `
        <div class="bank-row">
          <span class="bank-key">IFSC Code</span>
          <span class="bank-val">${bankDetails.ifsc}</span>
        </div>` : ""}
        ${bankDetails.bankName ? `
        <div class="bank-row">
          <span class="bank-key">Bank</span>
          <span class="bank-val">${bankDetails.bankName} — ${bankDetails.branch ?? ""}</span>
        </div>` : ""}
      </div>
      `
          : `
      <div class="bank-box">
        <div class="bank-title">Bank Details</div>
        <p style="font-size:13px;color:#64748B;">
          No bank details registered. Please update your bank details in your
          StatBook admin dashboard to receive future settlements.
        </p>
      </div>
      `
      }

      <!-- Note -->
      <div style="padding:16px;background:#FEF3C7;border-radius:12px;border-left:4px solid #F59E0B;">
        <p style="font-size:12px;color:#92400E;">
          <strong>Note:</strong> The platform fee (₹${platformFee?.toFixed(2)}) has been collected
          from patients by StatBook and retained as service charges.
          The net payable amount (₹${totalAmount?.toFixed(2)}) represents ${entityLabel.toLowerCase()} fees
          charged to patients during this settlement period.
          Transfers may take 1–2 business days to reflect in your account.
        </p>
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <div>
        <div class="footer-logo">
          <span style="color:#0EA5E9;">Stat</span><span style="color:#10B981;">Book</span>
        </div>
        <p style="font-size:11px;color:#94A3B8;margin-top:4px;">
          Your Health, Instantly Booked
        </p>
      </div>
      <div class="footer-note">
        <p>This is a computer-generated invoice. No signature required.</p>
        <p>© ${new Date().getFullYear()} StatBook. All rights reserved.</p>
        <p>support@statbook.in • statbook.in</p>
      </div>
    </div>

  </div>
</body>
</html>
  `.trim();
}

/**
 * Generates an invoice HTML, uploads it to Cloudinary, and returns the URL.
 *
 * @param {InvoiceData} data - Invoice data
 * @returns {Promise<{ invoiceId: string, invoiceUrl: string }>}
 *
 * @example
 * const { invoiceId, invoiceUrl } = await generateAndUploadInvoice({
 *   entityName: "Apollo Hospital",
 *   entityType: "hospital",
 *   entityId: "HSP-LQ3K7F8X-A4BZ",
 *   entityEmail: "apollo@example.com",
 *   entityAddress: "21 Greams Lane, Chennai",
 *   periodLabel: "Sep 8 – Sep 14, 2024",
 *   weekStart: new Date("2024-09-08"),
 *   weekEnd: new Date("2024-09-14"),
 *   consultationCount: 45,
 *   totalAmount: 22500,
 *   platformFee: 562.50,
 *   bankDetails: { accountNumber: "123456789", ifsc: "HDFC0001234", bankName: "HDFC Bank", branch: "Chennai" },
 *   settledAt: new Date(),
 * });
 */
export async function generateAndUploadInvoice(data) {
  // Generate invoice ID if not provided
  const invoiceId = data.invoiceId ?? generateInvoiceId();
  const invoiceData = { ...data, invoiceId };

  // Generate HTML
  const html = generateInvoiceHTML(invoiceData);

  // Convert to buffer
  const htmlBuffer = Buffer.from(html, "utf-8");

  // Upload to Cloudinary as raw HTML file
  const uploadResult = await uploadToCloudinary(htmlBuffer, {
    folder: "statbook/invoices",
    publicId: invoiceId,
    resourceType: "raw",
  });

  console.log(
    `[StatBook Invoice] Generated and uploaded: ${invoiceId} → ${uploadResult.secure_url}`
  );

  return {
    invoiceId,
    invoiceUrl: uploadResult.secure_url,
  };
}