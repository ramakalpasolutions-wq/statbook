/**
 * @fileoverview Super Admin Section Metadata
 *
 * Since super-admin/layout.js is a "use client" component,
 * we export metadata from this separate file.
 *
 * Import and re-export from page-level server components
 * within the super-admin section as needed.
 *
 * StatBook — Your Health, Instantly Booked
 */

/**
 * Super Admin section metadata.
 * Applied to super admin dashboard pages.
 *
 * @type {import("next").Metadata}
 */
export const superAdminMetadata = {
  title: {
    default: "Super Admin Dashboard | StatBook",
    template: "%s | StatBook Admin",
  },
  description:
    "StatBook Super Admin Panel — Manage hospitals, doctors, revenue settlements, and users across the platform.",
  robots: {
    index: false,
    follow: false,
    noarchive: true,
    nosnippet: true,
  },
  other: {
    "x-robots-tag": "noindex, nofollow",
  },
};

/**
 * Hospital Admin section metadata.
 *
 * @type {import("next").Metadata}
 */
export const hospitalAdminMetadata = {
  title: {
    default: "Hospital Admin | StatBook",
    template: "%s | StatBook Hospital Admin",
  },
  description:
    "Manage your hospital, doctors, consultations, and revenue on StatBook Hospital Admin Dashboard.",
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Doctor Admin section metadata.
 *
 * @type {import("next").Metadata}
 */
export const doctorAdminMetadata = {
  title: {
    default: "Doctor Dashboard | StatBook",
    template: "%s | StatBook Doctor",
  },
  description:
    "Manage your consultations, calendar, and profile on StatBook Doctor Dashboard.",
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Lab Admin section metadata.
 *
 * @type {import("next").Metadata}
 */
export const labAdminMetadata = {
  title: {
    default: "Lab Admin | StatBook",
    template: "%s | StatBook Lab Admin",
  },
  description:
    "Manage lab tests, orders, and revenue on StatBook Lab Admin Dashboard.",
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Returns metadata for a specific admin section page.
 *
 * @param {"super_admin"|"hospital_admin"|"doctor_admin"|"lab_admin"} role
 * @param {string} [pageTitle] - Override the page title
 * @returns {import("next").Metadata}
 *
 * @example
 * // In a server page component:
 * export const metadata = getAdminMetadata("super_admin", "Hospitals");
 * // → { title: "Hospitals | StatBook Admin", ... }
 */
export function getAdminMetadata(role, pageTitle) {
  const baseMetadata = {
    super_admin: superAdminMetadata,
    hospital_admin: hospitalAdminMetadata,
    doctor_admin: doctorAdminMetadata,
    lab_admin: labAdminMetadata,
  }[role] ?? superAdminMetadata;

  if (pageTitle) {
    return {
      ...baseMetadata,
      title: pageTitle,
    };
  }

  return baseMetadata;
}