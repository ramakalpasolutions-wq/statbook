/**
 * @fileoverview Root page — redirects to /login
 * StatBook — Your Health, Instantly Booked
 * next.config.mjs handles the redirect at edge level,
 * this is the fallback server-side redirect.
 */

import { redirect } from "next/navigation";

/**
 * Root page — immediately redirects to /login.
 * The middleware and next.config.mjs also handle this,
 * but this ensures SSR redirect as a third safety layer.
 *
 * @returns {never} Never renders — always redirects
 */
export default function RootPage() {
  redirect("/login");
}

/**
 * @type {import('next').Metadata}
 */
export const metadata = {
  title: "StatBook — Your Health, Instantly Booked",
  description: "Redirecting to StatBook login...",
  robots: {
    index: false,
    follow: false,
  },
};