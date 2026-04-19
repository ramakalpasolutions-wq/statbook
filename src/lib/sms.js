/**
 * @fileoverview StatBook SMS + WhatsApp Service
 * Uses Twilio for SMS and WhatsApp messaging.
 * All messages signed as "Team StatBook".
 *
 * @module lib/sms
 */

import twilio from "twilio";

// ── Twilio Client Singleton ───────────────────────────────────────────────────

let twilioClient = null;

/**
 * Returns the singleton Twilio client.
 * Creates one if it doesn't exist.
 *
 * @returns {import("twilio").Twilio} Twilio client
 * @throws {Error} If Twilio credentials are not configured
 */
function getTwilioClient() {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
    throw new Error(
      "[StatBook SMS] TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN must be set in .env"
    );
  }

  if (!twilioClient) {
    twilioClient = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
  }

  return twilioClient;
}

/**
 * Formats an Indian phone number to E.164 format.
 * Adds +91 prefix if not already present.
 *
 * @param {string} phone - Phone number (10 digits or with +91)
 * @returns {string} E.164 formatted number e.g. "+919876543210"
 *
 * @example
 * formatIndianPhone("9876543210");  // "+919876543210"
 * formatIndianPhone("+919876543210"); // "+919876543210"
 */
function formatIndianPhone(phone) {
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("91") && cleaned.length === 12) {
    return `+${cleaned}`;
  }
  if (cleaned.length === 10) {
    return `+91${cleaned}`;
  }
  return `+${cleaned}`;
}

// ── Core SMS Sender ───────────────────────────────────────────────────────────

/**
 * Sends an SMS message via Twilio.
 *
 * @param {Object} params
 * @param {string} params.to      - Recipient phone number
 * @param {string} params.body    - SMS message text (max 160 chars for 1 segment)
 * @returns {Promise<{ success: boolean, messageId?: string, error?: string }>}
 *
 * @example
 * await sendSMS({
 *   to: "9876543210",
 *   body: "Your appointment with Dr. Sharma is confirmed. - StatBook"
 * });
 */
export async function sendSMS({ to, body }) {
  try {
    const client = getTwilioClient();
    const formattedTo = formatIndianPhone(to);

    const message = await client.messages.create({
      body,
      from: process.env.TWILIO_PHONE,
      to: formattedTo,
    });

    console.log(
      `[StatBook SMS] Sent to ${formattedTo}: ${message.sid}`
    );

    return { success: true, messageId: message.sid };
  } catch (err) {
    console.error("[StatBook SMS] Failed:", err.message);
    return { success: false, error: err.message };
  }
}

// ── Core WhatsApp Sender ──────────────────────────────────────────────────────

/**
 * Sends a WhatsApp message via Twilio WhatsApp API.
 *
 * @param {Object} params
 * @param {string} params.to   - Recipient phone number
 * @param {string} params.body - WhatsApp message text
 * @returns {Promise<{ success: boolean, messageId?: string, error?: string }>}
 *
 * @example
 * await sendWhatsApp({
 *   to: "9876543210",
 *   body: "Your StatBook appointment is confirmed! 🏥"
 * });
 */
export async function sendWhatsApp({ to, body }) {
  try {
    const client = getTwilioClient();
    const formattedTo = `whatsapp:${formatIndianPhone(to)}`;
    const from =
      process.env.TWILIO_WHATSAPP_FROM ?? "whatsapp:+14155238886";

    const message = await client.messages.create({
      body,
      from,
      to: formattedTo,
    });

    console.log(
      `[StatBook WhatsApp] Sent to ${formattedTo}: ${message.sid}`
    );

    return { success: true, messageId: message.sid };
  } catch (err) {
    console.error("[StatBook WhatsApp] Failed:", err.message);
    return { success: false, error: err.message };
  }
}

// ── SMS Templates ─────────────────────────────────────────────────────────────

/**
 * Sends booking confirmation SMS to user.
 *
 * @param {Object} params
 * @param {string} params.phone          - User phone number
 * @param {string} params.userName       - User name
 * @param {string} params.doctorName     - Doctor name
 * @param {string} params.date           - Appointment date
 * @param {string} params.timeSlot       - Time slot
 * @param {string} params.consultationId - Booking ID
 * @param {string} params.type           - "online" or "offline"
 * @param {string} [params.hospitalName] - Hospital name
 * @returns {Promise<Object>}
 */
export async function sendBookingConfirmationSMS({
  phone,
  userName,
  doctorName,
  date,
  timeSlot,
  consultationId,
  type,
  hospitalName,
}) {
  const typeText = type === "online" ? "Online" : "In-Person";

  const body =
    `StatBook: Hi ${userName.split(" ")[0]}! Your ${typeText} appointment with ` +
    `Dr. ${doctorName} on ${date} at ${timeSlot} is CONFIRMED. ` +
    `ID: ${consultationId}. ` +
    `${type !== "online" ? `Hospital: ${hospitalName}. ` : ""}` +
    `- Team StatBook`;

  return sendSMS({ to: phone, body });
}

/**
 * Sends booking confirmation WhatsApp to user.
 *
 * @param {Object} params  - Same as sendBookingConfirmationSMS
 * @param {string} [params.meetLink] - Google Meet link for online
 * @returns {Promise<Object>}
 */
export async function sendBookingConfirmationWhatsApp({
  phone,
  userName,
  doctorName,
  specialization,
  hospitalName,
  date,
  timeSlot,
  type,
  consultationId,
  totalAmount,
  meetLink,
}) {
  const isOnline = type === "online";

  const body =
    `🏥 *StatBook — Appointment Confirmed!*\n\n` +
    `Hi ${userName}! Your appointment has been booked successfully.\n\n` +
    `👨‍⚕️ *Doctor:* Dr. ${doctorName}\n` +
    `🩺 *Specialization:* ${specialization}\n` +
    `🏥 *Hospital:* ${hospitalName}\n` +
    `📅 *Date:* ${date}\n` +
    `🕐 *Time:* ${timeSlot}\n` +
    `💻 *Type:* ${isOnline ? "Online Consultation" : "In-Person Visit"}\n` +
    `💰 *Amount Paid:* ₹${totalAmount?.toFixed(2)}\n` +
    `🔖 *Booking ID:* ${consultationId}\n` +
    `${isOnline && meetLink ? `\n🎥 *Meet Link:* ${meetLink}\n` : ""}` +
    `\nFor support: support@statbook.in\n` +
    `_Team StatBook — Your Health, Instantly Booked_`;

  return sendWhatsApp({ to: phone, body });
}

/**
 * Sends cancellation SMS to user.
 *
 * @param {Object} params
 * @param {string} params.phone          - User phone
 * @param {string} params.userName       - User name
 * @param {string} params.doctorName     - Doctor name
 * @param {string} params.date           - Cancelled date
 * @param {string} params.consultationId - Booking ID
 * @returns {Promise<Object>}
 */
export async function sendCancellationSMS({
  phone,
  userName,
  doctorName,
  date,
  consultationId,
}) {
  const body =
    `StatBook: Hi ${userName.split(" ")[0]}, your appointment with Dr. ${doctorName} ` +
    `on ${date} (ID: ${consultationId}) has been CANCELLED. ` +
    `Refund will process in 5-7 days. ` +
    `Rebook: statbook.in - Team StatBook`;

  return sendSMS({ to: phone, body });
}

/**
 * Sends reschedule SMS to user.
 *
 * @param {Object} params
 * @param {string} params.phone          - User phone
 * @param {string} params.userName       - User name
 * @param {string} params.doctorName     - Doctor name
 * @param {string} params.newDate        - New appointment date
 * @param {string} params.newTimeSlot    - New time slot
 * @param {string} params.consultationId - Booking ID
 * @returns {Promise<Object>}
 */
export async function sendRescheduleSMS({
  phone,
  userName,
  doctorName,
  newDate,
  newTimeSlot,
  consultationId,
}) {
  const body =
    `StatBook: Hi ${userName.split(" ")[0]}, your appointment with Dr. ${doctorName} ` +
    `has been RESCHEDULED to ${newDate} at ${newTimeSlot}. ` +
    `ID: ${consultationId}. ` +
    `Questions? support@statbook.in - Team StatBook`;

  return sendSMS({ to: phone, body });
}

/**
 * Sends doctor unavailable SMS to user.
 *
 * @param {Object} params
 * @param {string} params.phone          - User phone
 * @param {string} params.userName       - User name
 * @param {string} params.doctorName     - Doctor name
 * @param {string} params.date           - Affected date
 * @param {string} params.consultationId - Booking ID
 * @returns {Promise<Object>}
 */
export async function sendDoctorUnavailableSMS({
  phone,
  userName,
  doctorName,
  date,
  consultationId,
}) {
  const body =
    `StatBook: Hi ${userName.split(" ")[0]}, Dr. ${doctorName} is unavailable on ${date}. ` +
    `Your appointment (ID: ${consultationId}) needs rescheduling. ` +
    `Visit statbook.in/profile to manage. - Team StatBook`;

  return sendSMS({ to: phone, body });
}

/**
 * Sends OTP SMS for profile verification.
 *
 * @param {Object} params
 * @param {string} params.phone   - User phone
 * @param {string} params.otp     - 6-digit OTP
 * @param {string} params.purpose - "password_change" | "profile_edit"
 * @returns {Promise<Object>}
 */
export async function sendOTPSMS({ phone, otp, purpose }) {
  const purposeText =
    purpose === "password_change"
      ? "password change"
      : "profile verification";

  const body =
    `StatBook OTP: Your verification code for ${purposeText} is ` +
    `*${otp}*. Valid for 10 minutes. ` +
    `Do NOT share this OTP with anyone. - Team StatBook`;

  return sendSMS({ to: phone, body });
}