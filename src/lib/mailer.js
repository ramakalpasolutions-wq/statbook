/**
 * @fileoverview StatBook Email Service
 * Primary: Resend API
 * Fallback: Nodemailer SMTP (Gmail)
 * All emails branded as StatBook — Your Health, Instantly Booked
 *
 * @module lib/mailer
 */

import { Resend } from "resend";
import nodemailer from "nodemailer";

// ── Resend Client ─────────────────────────────────────────────────────────────

const resend = new Resend(process.env.RESEND_API_KEY);

// ── Nodemailer SMTP Fallback ──────────────────────────────────────────────────

let smtpTransporter = null;

function getSmtpTransporter() {
  if (!smtpTransporter) {
    smtpTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return smtpTransporter;
}

// ── Brand Colors ──────────────────────────────────────────────────────────────

const COLORS = {
  primary: "#0EA5E9",
  secondary: "#10B981",
  accent: "#F59E0B",
  danger: "#EF4444",
  dark: "#0F172A",
  light: "#F0F9FF",
};

// ── Base Email Template ───────────────────────────────────────────────────────

/**
 * Generates the base HTML email wrapper with StatBook branding.
 *
 * @param {Object} params
 * @param {string} params.title      - Email title shown in preview
 * @param {string} params.preheader  - Preview text shown in inbox
 * @param {string} params.body       - Inner HTML body content
 * @returns {string} Complete HTML email string
 */
function baseTemplate({ title, preheader, body }) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} | StatBook</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, Helvetica, sans-serif; background-color: #F0F9FF; color: #171717; }
    .wrapper { max-width: 600px; margin: 0 auto; padding: 24px 16px; }
    .card { background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.08); }
    .header { background: linear-gradient(135deg, #0F172A, #1E293B); padding: 24px 32px; text-align: center; }
    .logo-text { font-size: 28px; font-weight: 900; letter-spacing: -0.5px; }
    .logo-stat { color: #0EA5E9; }
    .logo-book { color: #10B981; }
    .tagline { color: #94A3B8; font-size: 12px; margin-top: 4px; }
    .body { padding: 32px; }
    .hero-badge { display: inline-block; padding: 6px 16px; border-radius: 999px; font-size: 12px; font-weight: 700; margin-bottom: 16px; }
    h1 { font-size: 22px; font-weight: 800; color: #0F172A; margin-bottom: 8px; }
    p { font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 12px; }
    .info-box { background: #F8FAFC; border-radius: 12px; padding: 20px; margin: 20px 0; border-left: 4px solid #0EA5E9; }
    .info-row { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; }
    .info-row:last-child { margin-bottom: 0; }
    .info-label { font-size: 12px; color: #94A3B8; font-weight: 600; min-width: 120px; }
    .info-value { font-size: 13px; color: #1E293B; font-weight: 700; text-align: right; flex: 1; }
    .amount-box { background: linear-gradient(135deg, #0F172A, #1E293B); border-radius: 12px; padding: 20px; margin: 20px 0; }
    .amount-row { display: flex; justify-content: space-between; margin-bottom: 8px; }
    .amount-label { font-size: 12px; color: #94A3B8; }
    .amount-value { font-size: 12px; color: #E2E8F0; font-weight: 600; }
    .amount-total-label { font-size: 14px; color: #ffffff; font-weight: 700; }
    .amount-total-value { font-size: 18px; color: #34D399; font-weight: 900; }
    .divider { border: none; border-top: 1px solid #E2E8F0; margin: 20px 0; }
    .btn { display: inline-block; padding: 14px 28px; border-radius: 12px; font-size: 14px; font-weight: 700; text-decoration: none; text-align: center; margin: 8px 0; }
    .btn-primary { background: linear-gradient(135deg, #0EA5E9, #0284C7); color: #ffffff; }
    .btn-success { background: linear-gradient(135deg, #10B981, #059669); color: #ffffff; }
    .btn-danger { background: linear-gradient(135deg, #EF4444, #DC2626); color: #ffffff; }
    .meet-box { background: linear-gradient(135deg, rgba(14,165,233,0.08), rgba(16,185,129,0.08)); border: 1px solid rgba(14,165,233,0.25); border-radius: 12px; padding: 16px; margin: 16px 0; text-align: center; }
    .meet-link { color: #0EA5E9; font-weight: 700; font-size: 14px; text-decoration: none; }
    .alert-box { border-radius: 12px; padding: 16px; margin: 16px 0; }
    .alert-warning { background: #FEF3C7; border-left: 4px solid #F59E0B; }
    .alert-danger { background: #FEE2E2; border-left: 4px solid #EF4444; }
    .alert-success { background: #D1FAE5; border-left: 4px solid #10B981; }
    .footer { background: #F8FAFC; padding: 24px 32px; text-align: center; border-top: 1px solid #E2E8F0; }
    .footer p { font-size: 11px; color: #94A3B8; margin-bottom: 4px; }
    .footer a { color: #0EA5E9; text-decoration: none; font-weight: 600; }
    @media (max-width: 480px) {
      .body { padding: 20px; }
      .info-row { flex-direction: column; gap: 2px; }
      .info-value { text-align: left; }
    }
  </style>
</head>
<body>
  <!-- Preheader (hidden preview text) -->
  <div style="display:none;max-height:0;overflow:hidden;font-size:1px;color:#F0F9FF;">
    ${preheader}
  </div>

  <div class="wrapper">
    <div class="card">
      <!-- Header -->
      <div class="header">
        <div class="logo-text">
          <span class="logo-stat">Stat</span><span class="logo-book">Book</span>
        </div>
        <p class="tagline">Your Health, Instantly Booked</p>
      </div>

      <!-- Body -->
      <div class="body">
        ${body}
      </div>

      <!-- Footer -->
      <div class="footer">
        <p>© ${new Date().getFullYear()} StatBook. All rights reserved.</p>
        <p>
          <a href="${process.env.NEXT_PUBLIC_APP_URL ?? "https://statbook.in"}">statbook.in</a> •
          <a href="mailto:support@statbook.in">support@statbook.in</a> •
          <a href="tel:+911800782800">1800-STATBOOK</a>
        </p>
        <p style="margin-top:8px;">
          This is an automated email from StatBook. Please do not reply directly.
        </p>
        <p>Team StatBook</p>
      </div>
    </div>
  </div>
</body>
</html>
  `.trim();
}

// ── Core Email Sender ─────────────────────────────────────────────────────────

/**
 * Sends an email using Resend (primary) or Nodemailer SMTP (fallback).
 *
 * @param {Object} params
 * @param {string | string[]} params.to      - Recipient email(s)
 * @param {string}            params.subject - Email subject
 * @param {string}            params.html    - HTML email body
 * @param {string}            [params.text]  - Plain text fallback
 * @returns {Promise<{ success: boolean, messageId?: string, error?: string }>}
 *
 * @example
 * await sendEmail({
 *   to: "patient@example.com",
 *   subject: "Your StatBook Appointment Confirmed",
 *   html: "<p>Confirmed!</p>",
 * });
 */
export async function sendEmail({ to, subject, html, text }) {
  const from = process.env.SMTP_FROM ?? "StatBook <noreply@statbook.in>";
  const recipients = Array.isArray(to) ? to : [to];

  // ── Try Resend first ────────────────────────────────────────────────────────
  if (process.env.RESEND_API_KEY) {
    try {
      const result = await resend.emails.send({
        from,
        to: recipients,
        subject,
        html,
        text: text ?? "",
      });

      if (result.error) {
        throw new Error(result.error.message);
      }

      console.log(
        `[StatBook Email] Sent via Resend to ${recipients.join(", ")}: ${subject}`
      );
      return { success: true, messageId: result.data?.id };
    } catch (err) {
      console.warn(
        "[StatBook Email] Resend failed, falling back to SMTP:",
        err.message
      );
    }
  }

  // ── Fallback: Nodemailer SMTP ───────────────────────────────────────────────
  try {
    const transporter = getSmtpTransporter();
    const info = await transporter.sendMail({
      from,
      to: recipients.join(", "),
      subject,
      html,
      text: text ?? "",
    });

    console.log(
      `[StatBook Email] Sent via SMTP to ${recipients.join(", ")}: ${subject}`
    );
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error("[StatBook Email] SMTP also failed:", err.message);
    return { success: false, error: err.message };
  }
}

// ── Email Templates ───────────────────────────────────────────────────────────

/**
 * Sends booking confirmation email to the user/patient.
 *
 * @param {Object} params
 * @param {string} params.to               - User email
 * @param {string} params.userName         - Patient full name
 * @param {string} params.consultationId   - Booking reference ID
 * @param {string} params.doctorName       - Doctor full name
 * @param {string} params.specialization   - Doctor specialization
 * @param {string} params.hospitalName     - Hospital name
 * @param {string} params.date             - Appointment date (formatted)
 * @param {string} params.timeSlot         - Time slot string
 * @param {string} params.type             - "online" or "offline"
 * @param {string} params.patientName      - Patient name (may differ from user)
 * @param {number} params.totalAmount      - Total paid amount
 * @param {string} [params.meetLink]       - Google Meet link (for online)
 * @param {string} [params.paymentId]      - Razorpay payment ID
 * @returns {Promise<Object>} sendEmail result
 */
export async function sendBookingConfirmationToUser({
  to,
  userName,
  consultationId,
  doctorName,
  specialization,
  hospitalName,
  date,
  timeSlot,
  type,
  patientName,
  totalAmount,
  meetLink,
  paymentId,
}) {
  const isOnline = type === "online";

  const html = baseTemplate({
    title: "Appointment Confirmed",
    preheader: `Your appointment with Dr. ${doctorName} on ${date} at ${timeSlot} is confirmed!`,
    body: `
      <div class="hero-badge" style="background:${COLORS.light};color:${COLORS.secondary};">
        ✅ Booking Confirmed
      </div>

      <h1>Your appointment is confirmed!</h1>
      <p>Hi <strong>${userName}</strong>,</p>
      <p>
        Great news! Your consultation with <strong>Dr. ${doctorName}</strong>
        has been successfully booked on StatBook.
        ${isOnline
          ? "Your Google Meet link is ready below."
          : "Please arrive 10 minutes early at the hospital."}
      </p>

      <div class="info-box">
        <div class="info-row">
          <span class="info-label">Booking ID</span>
          <span class="info-value" style="font-family:monospace;">${consultationId}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Doctor</span>
          <span class="info-value">Dr. ${doctorName}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Specialization</span>
          <span class="info-value">${specialization}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Hospital</span>
          <span class="info-value">${hospitalName}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Patient</span>
          <span class="info-value">${patientName}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Date</span>
          <span class="info-value">${date}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Time</span>
          <span class="info-value">${timeSlot}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Type</span>
          <span class="info-value">${isOnline ? "🖥️ Online Consultation" : "🏥 In-Person Visit"}</span>
        </div>
      </div>

      ${
        isOnline && meetLink
          ? `
        <div class="meet-box">
          <p style="color:#0EA5E9;font-weight:700;margin-bottom:8px;">🎥 Join Your Video Consultation</p>
          <a href="${meetLink}" class="meet-link">${meetLink}</a>
          <p style="font-size:11px;color:#94A3B8;margin-top:8px;">
            Click the link above at your appointment time to join the video call.
          </p>
        </div>
      `
          : ""
      }

      <div class="amount-box">
        <div class="amount-row">
          <span class="amount-label">Amount Paid</span>
          <span class="amount-total-value">₹${totalAmount?.toFixed(2) ?? "0.00"}</span>
        </div>
        ${paymentId ? `
        <div class="amount-row" style="margin-top:4px;">
          <span class="amount-label">Payment ID</span>
          <span class="amount-value" style="font-family:monospace;font-size:11px;">${paymentId}</span>
        </div>` : ""}
      </div>

      <div class="alert-box alert-warning">
        <strong style="color:#D97706;">📋 Reminder:</strong>
        <span style="color:#92400E;font-size:13px;">
          ${isOnline
            ? " Please be ready 5 minutes before your scheduled time with a stable internet connection."
            : " Please carry a valid ID and any relevant medical records to the hospital."}
        </span>
      </div>

      <p>
        If you need to reschedule or have questions, please contact
        <a href="mailto:support@statbook.in" style="color:${COLORS.primary};">support@statbook.in</a>
        or call <strong>1800-STATBOOK</strong>.
      </p>

      <p>Stay healthy,<br/><strong>Team StatBook</strong></p>
    `,
  });

  return sendEmail({
    to,
    subject: `✅ Appointment Confirmed — Dr. ${doctorName} | StatBook`,
    html,
    text: `Your appointment with Dr. ${doctorName} on ${date} at ${timeSlot} is confirmed! Booking ID: ${consultationId}. Team StatBook.`,
  });
}

/**
 * Sends new appointment notification to the hospital admin.
 *
 * @param {Object} params
 * @param {string} params.to             - Hospital admin email
 * @param {string} params.hospitalName   - Hospital name
 * @param {string} params.doctorName     - Doctor name
 * @param {string} params.patientName    - Patient name
 * @param {string} params.userPhone      - Patient phone
 * @param {string} params.date           - Appointment date
 * @param {string} params.timeSlot       - Time slot
 * @param {string} params.type           - "online" or "offline"
 * @param {string} params.consultationId - Booking ID
 * @param {string} [params.description]  - Patient's description
 * @returns {Promise<Object>}
 */
export async function sendBookingNotificationToHospital({
  to,
  hospitalName,
  doctorName,
  patientName,
  userPhone,
  date,
  timeSlot,
  type,
  consultationId,
  description,
}) {
  const html = baseTemplate({
    title: "New Appointment",
    preheader: `New appointment booked: ${patientName} with Dr. ${doctorName} on ${date}`,
    body: `
      <div class="hero-badge" style="background:rgba(14,165,233,0.1);color:${COLORS.primary};">
        🔔 New Appointment
      </div>

      <h1>New appointment booked!</h1>
      <p>A patient has booked a consultation at <strong>${hospitalName}</strong> via StatBook.</p>

      <div class="info-box">
        <div class="info-row">
          <span class="info-label">Booking ID</span>
          <span class="info-value" style="font-family:monospace;">${consultationId}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Doctor</span>
          <span class="info-value">Dr. ${doctorName}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Patient</span>
          <span class="info-value">${patientName}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Patient Phone</span>
          <span class="info-value">${userPhone}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Date</span>
          <span class="info-value">${date}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Time</span>
          <span class="info-value">${timeSlot}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Type</span>
          <span class="info-value">${type === "online" ? "🖥️ Online" : "🏥 In-Person"}</span>
        </div>
        ${description ? `
        <div class="info-row">
          <span class="info-label">Description</span>
          <span class="info-value">${description}</span>
        </div>` : ""}
      </div>

      <p>
        Please log in to your
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/hospital-admin/consultation" style="color:${COLORS.primary};">
          StatBook Hospital Admin Dashboard
        </a>
        to view and manage this appointment.
      </p>

      <p>Regards,<br/><strong>Team StatBook</strong></p>
    `,
  });

  return sendEmail({
    to,
    subject: `🔔 New Appointment — ${patientName} with Dr. ${doctorName} | StatBook`,
    html,
    text: `New appointment: ${patientName} booked with Dr. ${doctorName} on ${date} at ${timeSlot}. Booking ID: ${consultationId}. Log in to StatBook to manage.`,
  });
}

/**
 * Sends cancellation email to the user.
 *
 * @param {Object} params
 * @param {string} params.to             - User email
 * @param {string} params.userName       - User name
 * @param {string} params.doctorName     - Doctor name
 * @param {string} params.hospitalName   - Hospital name
 * @param {string} params.date           - Appointment date
 * @param {string} params.timeSlot       - Time slot
 * @param {string} params.consultationId - Booking ID
 * @param {string} [params.reason]       - Cancellation reason
 * @param {string} [params.cancelledBy]  - Who cancelled
 * @returns {Promise<Object>}
 */
export async function sendCancellationEmail({
  to,
  userName,
  doctorName,
  hospitalName,
  date,
  timeSlot,
  consultationId,
  reason,
  cancelledBy,
}) {
  const html = baseTemplate({
    title: "Appointment Cancelled",
    preheader: `Your appointment with Dr. ${doctorName} on ${date} has been cancelled.`,
    body: `
      <div class="hero-badge" style="background:#FEE2E2;color:${COLORS.danger};">
        ❌ Appointment Cancelled
      </div>

      <h1>Your appointment has been cancelled</h1>
      <p>Hi <strong>${userName}</strong>,</p>
      <p>
        We regret to inform you that your appointment with
        <strong>Dr. ${doctorName}</strong> at <strong>${hospitalName}</strong>
        has been cancelled.
      </p>

      <div class="info-box" style="border-left-color:${COLORS.danger};">
        <div class="info-row">
          <span class="info-label">Booking ID</span>
          <span class="info-value" style="font-family:monospace;">${consultationId}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Doctor</span>
          <span class="info-value">Dr. ${doctorName}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Hospital</span>
          <span class="info-value">${hospitalName}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Date</span>
          <span class="info-value">${date}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Time</span>
          <span class="info-value">${timeSlot}</span>
        </div>
        ${cancelledBy ? `
        <div class="info-row">
          <span class="info-label">Cancelled By</span>
          <span class="info-value">${cancelledBy}</span>
        </div>` : ""}
        ${reason ? `
        <div class="info-row">
          <span class="info-label">Reason</span>
          <span class="info-value">${reason}</span>
        </div>` : ""}
      </div>

      <div class="alert-box alert-warning">
        <strong style="color:#D97706;">💰 Refund Information:</strong>
        <span style="color:#92400E;font-size:13px;">
          If you paid for this appointment, a refund will be processed to your
          original payment method within 5–7 business days.
        </span>
      </div>

      <p>
        We apologize for the inconvenience. You can book another appointment anytime on
        <a href="${process.env.NEXT_PUBLIC_APP_URL}" style="color:${COLORS.primary};">StatBook</a>.
      </p>

      <a href="${process.env.NEXT_PUBLIC_APP_URL}/hospitals" class="btn btn-primary">
        Book Another Appointment
      </a>

      <p style="margin-top:20px;">Regards,<br/><strong>Team StatBook</strong></p>
    `,
  });

  return sendEmail({
    to,
    subject: `❌ Appointment Cancelled — Dr. ${doctorName} | StatBook`,
    html,
    text: `Your appointment with Dr. ${doctorName} on ${date} at ${timeSlot} has been cancelled. Booking ID: ${consultationId}. Team StatBook.`,
  });
}

/**
 * Sends reschedule notification email to the user.
 *
 * @param {Object} params
 * @param {string} params.to              - User email
 * @param {string} params.userName        - User name
 * @param {string} params.doctorName      - Doctor name
 * @param {string} params.hospitalName    - Hospital name
 * @param {string} params.oldDate         - Original date
 * @param {string} params.oldTimeSlot     - Original time slot
 * @param {string} params.newDate         - New date
 * @param {string} params.newTimeSlot     - New time slot
 * @param {string} params.consultationId  - Booking ID
 * @param {string} [params.reason]        - Reschedule reason
 * @returns {Promise<Object>}
 */
export async function sendRescheduleEmail({
  to,
  userName,
  doctorName,
  hospitalName,
  oldDate,
  oldTimeSlot,
  newDate,
  newTimeSlot,
  consultationId,
  reason,
}) {
  const html = baseTemplate({
    title: "Appointment Rescheduled",
    preheader: `Your appointment with Dr. ${doctorName} has been rescheduled to ${newDate} at ${newTimeSlot}.`,
    body: `
      <div class="hero-badge" style="background:#EDE9FE;color:#7C3AED;">
        🔃 Appointment Rescheduled
      </div>

      <h1>Your appointment has been rescheduled</h1>
      <p>Hi <strong>${userName}</strong>,</p>
      <p>
        Your consultation with <strong>Dr. ${doctorName}</strong> at
        <strong>${hospitalName}</strong> has been rescheduled to a new date and time.
      </p>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:20px 0;">
        <div style="background:#FEE2E2;border-radius:12px;padding:16px;">
          <p style="font-size:11px;color:#DC2626;font-weight:700;margin-bottom:8px;">❌ OLD APPOINTMENT</p>
          <p style="font-size:14px;font-weight:700;color:#1E293B;">${oldDate}</p>
          <p style="font-size:13px;color:#64748B;">${oldTimeSlot}</p>
        </div>
        <div style="background:#D1FAE5;border-radius:12px;padding:16px;">
          <p style="font-size:11px;color:#059669;font-weight:700;margin-bottom:8px;">✅ NEW APPOINTMENT</p>
          <p style="font-size:14px;font-weight:700;color:#1E293B;">${newDate}</p>
          <p style="font-size:13px;color:#64748B;">${newTimeSlot}</p>
        </div>
      </div>

      <div class="info-box" style="border-left-color:#8B5CF6;">
        <div class="info-row">
          <span class="info-label">Booking ID</span>
          <span class="info-value" style="font-family:monospace;">${consultationId}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Doctor</span>
          <span class="info-value">Dr. ${doctorName}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Hospital</span>
          <span class="info-value">${hospitalName}</span>
        </div>
        ${reason ? `
        <div class="info-row">
          <span class="info-label">Reason</span>
          <span class="info-value">${reason}</span>
        </div>` : ""}
      </div>

      <p>
        If this new time doesn't work for you, please
        <a href="mailto:support@statbook.in" style="color:${COLORS.primary};">contact us</a>
        or visit your
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/profile" style="color:${COLORS.primary};">StatBook profile</a>
        to manage your appointments.
      </p>

      <p>Regards,<br/><strong>Team StatBook</strong></p>
    `,
  });

  return sendEmail({
    to,
    subject: `🔃 Appointment Rescheduled — Dr. ${doctorName} | StatBook`,
    html,
    text: `Your appointment with Dr. ${doctorName} has been rescheduled from ${oldDate} ${oldTimeSlot} to ${newDate} ${newTimeSlot}. Booking ID: ${consultationId}. Team StatBook.`,
  });
}

/**
 * Sends doctor unavailability notice with reschedule link to affected users.
 *
 * @param {Object} params
 * @param {string} params.to             - User email
 * @param {string} params.userName       - User name
 * @param {string} params.doctorName     - Doctor name
 * @param {string} params.hospitalName   - Hospital name
 * @param {string} params.date           - Affected appointment date
 * @param {string} params.timeSlot       - Affected time slot
 * @param {string} params.consultationId - Booking ID
 * @param {string} [params.reason]       - Why doctor is unavailable
 * @returns {Promise<Object>}
 */
export async function sendDoctorUnavailableEmail({
  to,
  userName,
  doctorName,
  hospitalName,
  date,
  timeSlot,
  consultationId,
  reason,
}) {
  const html = baseTemplate({
    title: "Doctor Unavailable — Action Required",
    preheader: `Dr. ${doctorName} is unavailable on ${date}. Your appointment needs rescheduling.`,
    body: `
      <div class="hero-badge" style="background:#FEF3C7;color:#D97706;">
        ⚠️ Action Required
      </div>

      <h1>Your doctor is unavailable</h1>
      <p>Hi <strong>${userName}</strong>,</p>
      <p>
        We regret to inform you that <strong>Dr. ${doctorName}</strong> at
        <strong>${hospitalName}</strong> has marked themselves as unavailable
        on your scheduled appointment date.
      </p>

      <div class="info-box" style="border-left-color:${COLORS.accent};">
        <div class="info-row">
          <span class="info-label">Booking ID</span>
          <span class="info-value" style="font-family:monospace;">${consultationId}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Doctor</span>
          <span class="info-value">Dr. ${doctorName}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Affected Date</span>
          <span class="info-value">${date}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Time Slot</span>
          <span class="info-value">${timeSlot}</span>
        </div>
        ${reason ? `
        <div class="info-row">
          <span class="info-label">Reason</span>
          <span class="info-value">${reason}</span>
        </div>` : ""}
      </div>

      <div class="alert-box alert-warning">
        <strong style="color:#D97706;">Action Required:</strong>
        <span style="color:#92400E;font-size:13px;">
          Please reschedule your appointment or contact StatBook support for assistance.
        </span>
      </div>

      <a href="${process.env.NEXT_PUBLIC_APP_URL}/profile" class="btn btn-primary">
        Manage My Appointments
      </a>

      <p style="margin-top:16px;">
        We apologize for the inconvenience. If you need immediate help,
        contact us at
        <a href="mailto:support@statbook.in" style="color:${COLORS.primary};">support@statbook.in</a>.
      </p>

      <p>Regards,<br/><strong>Team StatBook</strong></p>
    `,
  });

  return sendEmail({
    to,
    subject: `⚠️ Action Required: Dr. ${doctorName} Unavailable on ${date} | StatBook`,
    html,
    text: `Dr. ${doctorName} is unavailable on ${date}. Your appointment (${consultationId}) needs rescheduling. Visit StatBook to manage. Team StatBook.`,
  });
}

/**
 * Sends weekly settlement email to hospital/lab admin with invoice.
 *
 * @param {Object} params
 * @param {string} params.to           - Admin email
 * @param {string} params.adminName    - Hospital/Lab name
 * @param {string} params.entityType   - "hospital" or "lab"
 * @param {string} params.periodLabel  - "Sep 8 – Sep 14, 2024"
 * @param {number} params.totalAmount  - Total amount to be settled
 * @param {number} params.count        - Number of consultations/orders
 * @param {string} params.invoiceId    - Invoice ID
 * @param {string} [params.invoiceUrl] - Invoice PDF URL
 * @returns {Promise<Object>}
 */
export async function sendSettlementEmail({
  to,
  adminName,
  entityType,
  periodLabel,
  totalAmount,
  count,
  invoiceId,
  invoiceUrl,
}) {
  const entityLabel = entityType === "lab" ? "Lab Orders" : "Consultations";

  const html = baseTemplate({
    title: "Weekly Settlement Completed",
    preheader: `Your StatBook settlement of ₹${totalAmount?.toFixed(2)} for ${periodLabel} has been processed.`,
    body: `
      <div class="hero-badge" style="background:#D1FAE5;color:${COLORS.secondary};">
        💰 Settlement Completed
      </div>

      <h1>Your weekly settlement is ready!</h1>
      <p>Hi <strong>${adminName}</strong>,</p>
      <p>
        Your weekly revenue settlement from StatBook has been processed.
        Here's a summary for the period <strong>${periodLabel}</strong>.
      </p>

      <div class="amount-box">
        <div class="amount-row">
          <span class="amount-label">Settlement Period</span>
          <span class="amount-value">${periodLabel}</span>
        </div>
        <div class="amount-row">
          <span class="amount-label">${entityLabel}</span>
          <span class="amount-value">${count}</span>
        </div>
        <hr style="border:none;border-top:1px solid #334155;margin:12px 0;" />
        <div class="amount-row">
          <span class="amount-total-label">Amount Settled</span>
          <span class="amount-total-value">₹${totalAmount?.toFixed(2) ?? "0.00"}</span>
        </div>
      </div>

      <div class="info-box" style="border-left-color:${COLORS.secondary};">
        <div class="info-row">
          <span class="info-label">Invoice ID</span>
          <span class="info-value" style="font-family:monospace;">${invoiceId}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Status</span>
          <span class="info-value" style="color:${COLORS.secondary};">✅ Settled</span>
        </div>
      </div>

      ${invoiceUrl ? `
      <div style="text-align:center;margin:20px 0;">
        <a href="${invoiceUrl}" class="btn btn-success">
          📄 Download Invoice
        </a>
      </div>
      ` : ""}

      <p>
        The amount has been transferred to your registered bank account.
        Please allow 1–2 business days for it to reflect.
      </p>

      <p>
        View full revenue details in your
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/${entityType === "lab" ? "lab" : "hospital"}-admin/revenue" style="color:${COLORS.primary};">
          StatBook ${entityType === "lab" ? "Lab" : "Hospital"} Admin Dashboard
        </a>.
      </p>

      <p>Thank you for being a StatBook partner!</p>
      <p>Regards,<br/><strong>Team StatBook</strong></p>
    `,
  });

  return sendEmail({
    to,
    subject: `💰 Settlement Completed — ₹${totalAmount?.toFixed(2)} | StatBook`,
    html,
    text: `Your StatBook settlement of ₹${totalAmount?.toFixed(2)} for ${periodLabel} has been processed. Invoice: ${invoiceId}. Team StatBook.`,
  });
}

/**
 * Sends Super Admin weekly settlement summary.
 *
 * @param {Object} params
 * @param {string} params.to                - Super admin email
 * @param {string} params.periodLabel       - Settlement period
 * @param {number} params.totalHospitalAmt  - Total hospital settlements
 * @param {number} params.totalLabAmt       - Total lab settlements
 * @param {number} params.platformFeeTotal  - Total platform fees collected
 * @param {number} params.hospitalCount     - Number of hospitals settled
 * @param {number} params.labCount          - Number of labs settled
 * @returns {Promise<Object>}
 */
export async function sendSettlementSummaryToSuperAdmin({
  to,
  periodLabel,
  totalHospitalAmt,
  totalLabAmt,
  platformFeeTotal,
  hospitalCount,
  labCount,
}) {
  const totalSettled = totalHospitalAmt + totalLabAmt;

  const html = baseTemplate({
    title: "Weekly Settlement Summary",
    preheader: `StatBook weekly settlement summary for ${periodLabel} — ₹${totalSettled?.toFixed(2)} total settled.`,
    body: `
      <div class="hero-badge" style="background:rgba(14,165,233,0.1);color:${COLORS.primary};">
        📊 Settlement Summary
      </div>

      <h1>Weekly Settlement Summary</h1>
      <p>Here is the complete settlement summary for <strong>${periodLabel}</strong>.</p>

      <div class="amount-box">
        <div class="amount-row">
          <span class="amount-label">Hospital Settlements (${hospitalCount})</span>
          <span class="amount-value">₹${totalHospitalAmt?.toFixed(2)}</span>
        </div>
        <div class="amount-row">
          <span class="amount-label">Lab Settlements (${labCount})</span>
          <span class="amount-value">₹${totalLabAmt?.toFixed(2)}</span>
        </div>
        <div class="amount-row">
          <span class="amount-label">Platform Fees Collected</span>
          <span class="amount-value" style="color:#34D399;">₹${platformFeeTotal?.toFixed(2)}</span>
        </div>
        <hr style="border:none;border-top:1px solid #334155;margin:12px 0;" />
        <div class="amount-row">
          <span class="amount-total-label">Total Amount Settled</span>
          <span class="amount-total-value">₹${totalSettled?.toFixed(2)}</span>
        </div>
      </div>

      <p>
        View full revenue details in the
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/super-admin/revenue/hospital" style="color:${COLORS.primary};">
          StatBook Super Admin Dashboard
        </a>.
      </p>

      <p>Regards,<br/><strong>StatBook Automated System</strong></p>
    `,
  });

  return sendEmail({
    to,
    subject: `📊 Weekly Settlement Summary — ${periodLabel} | StatBook`,
    html,
    text: `StatBook settlement for ${periodLabel}: Hospitals ₹${totalHospitalAmt?.toFixed(2)}, Labs ₹${totalLabAmt?.toFixed(2)}, Platform Fees ₹${platformFeeTotal?.toFixed(2)}. Team StatBook.`,
  });
}