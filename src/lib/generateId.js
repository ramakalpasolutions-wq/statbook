/**
 * @fileoverview ID Generator for StatBook
 * Generates unique, human-readable IDs for all entities.
 * Format: PREFIX + TIMESTAMP_BASE36 + RANDOM_SUFFIX
 *
 * @module lib/generateId
 */

/**
 * Generates a random alphanumeric suffix of given length.
 *
 * @param {number} length - Length of random suffix
 * @returns {string} Uppercase alphanumeric string
 */
function randomSuffix(length = 4) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Generates a base ID using current timestamp + random suffix.
 *
 * @param {string} prefix - Entity prefix e.g. "HSP", "DOC"
 * @returns {string} Generated ID string
 */
function generateBase(prefix) {
  const timestamp = Date.now().toString(36).toUpperCase();
  const suffix = randomSuffix(4);
  return `${prefix}-${timestamp}-${suffix}`;
}

/**
 * Generates a unique Hospital ID.
 * Format: HSP-<timestamp_base36>-<4_random_chars>
 *
 * @returns {string} Hospital ID e.g. "HSP-LQ3K7F8X-A4BZ"
 *
 * @example
 * const id = generateHospitalId(); // "HSP-LQ3K7F8X-A4BZ"
 */
export function generateHospitalId() {
  return generateBase("HSP");
}

/**
 * Generates a unique Doctor ID.
 * Format: DOC-<timestamp_base36>-<4_random_chars>
 *
 * @returns {string} Doctor ID e.g. "DOC-LQ3K7F8X-C9DY"
 *
 * @example
 * const id = generateDoctorId(); // "DOC-LQ3K7F8X-C9DY"
 */
export function generateDoctorId() {
  return generateBase("DOC");
}

/**
 * Generates a unique User ID.
 * Format: USR-<timestamp_base36>-<4_random_chars>
 *
 * @returns {string} User ID e.g. "USR-LQ3K7F8X-E2FW"
 *
 * @example
 * const id = generateUserId(); // "USR-LQ3K7F8X-E2FW"
 */
export function generateUserId() {
  return generateBase("USR");
}

/**
 * Generates a unique Lab ID.
 * Format: LAB-<timestamp_base36>-<4_random_chars>
 *
 * @returns {string} Lab ID e.g. "LAB-LQ3K7F8X-G7HV"
 *
 * @example
 * const id = generateLabId(); // "LAB-LQ3K7F8X-G7HV"
 */
export function generateLabId() {
  return generateBase("LAB");
}

/**
 * Generates a unique Lab Test ID.
 * Format: TST-<timestamp_base36>-<4_random_chars>
 *
 * @returns {string} Test ID e.g. "TST-LQ3K7F8X-I5JU"
 *
 * @example
 * const id = generateTestId(); // "TST-LQ3K7F8X-I5JU"
 */
export function generateTestId() {
  return generateBase("TST");
}

/**
 * Generates a unique Consultation ID.
 * Format: CON-<timestamp_base36>-<4_random_chars>
 *
 * @returns {string} Consultation ID e.g. "CON-LQ3K7F8X-K3LT"
 *
 * @example
 * const id = generateConsultationId(); // "CON-LQ3K7F8X-K3LT"
 */
export function generateConsultationId() {
  return generateBase("CON");
}

/**
 * Generates a unique Lab Order ID.
 * Format: ORD-<timestamp_base36>-<4_random_chars>
 *
 * @returns {string} Order ID e.g. "ORD-LQ3K7F8X-M1NS"
 *
 * @example
 * const id = generateOrderId(); // "ORD-LQ3K7F8X-M1NS"
 */
export function generateOrderId() {
  return generateBase("ORD");
}

/**
 * Generates a unique Invoice ID.
 * Format: INV-<YYYYMMDD>-<4_random_chars>
 *
 * @returns {string} Invoice ID e.g. "INV-20240915-P8QR"
 *
 * @example
 * const id = generateInvoiceId(); // "INV-20240915-P8QR"
 */
export function generateInvoiceId() {
  const today = new Date();
  const dateStr = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("");
  return `INV-${dateStr}-${randomSuffix(4)}`;
}

/**
 * Generates a unique OTP record ID.
 * Format: OTP-<timestamp_base36>-<4_random_chars>
 *
 * @returns {string} OTP record ID
 */
export function generateOTPId() {
  return generateBase("OTP");
}