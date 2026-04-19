/**
 * @fileoverview Root Layout for StatBook
 * Applies global fonts, meta tags, and wraps all pages.
 * StatBook — Your Health, Instantly Booked
 */

import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

/** Geist Sans font — primary font for StatBook UI */
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

/** Geist Mono font — used for IDs, codes, invoice numbers */
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

/**
 * StatBook global metadata configuration.
 * @type {import('next').Metadata}
 */
export const metadata = {
  // ── Primary Meta ──────────────────────────────────────
  title: {
    default: "StatBook — Your Health, Instantly Booked",
    template: "%s | StatBook",
  },
  description:
    "StatBook is India's premier hospital aggregator platform. Book doctor consultations, lab tests, and healthcare services instantly. Your Health, Instantly Booked.",
  keywords: [
    "StatBook",
    "hospital booking",
    "doctor appointment",
    "online consultation",
    "lab tests",
    "healthcare India",
    "book doctor online",
    "hospital aggregator",
    "medical appointment",
    "health booking app",
  ],
  authors: [{ name: "StatBook", url: "https://statbook.in" }],
  creator: "StatBook",
  publisher: "StatBook",

  // ── Icons ─────────────────────────────────────────────
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },

  // ── Open Graph ────────────────────────────────────────
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: process.env.NEXT_PUBLIC_APP_URL ?? "https://statbook.in",
    siteName: "StatBook",
    title: "StatBook — Your Health, Instantly Booked",
    description:
      "Book doctor consultations, lab tests, and healthcare services instantly with StatBook — India's premier hospital aggregator.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "StatBook — Your Health, Instantly Booked",
      },
    ],
  },

  // ── Twitter Card ──────────────────────────────────────
  twitter: {
    card: "summary_large_image",
    title: "StatBook — Your Health, Instantly Booked",
    description:
      "Book doctor consultations, lab tests, and healthcare services instantly with StatBook.",
    images: ["/og-image.png"],
    creator: "@StatBook",
  },

  // ── Robots ────────────────────────────────────────────
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  applicationName: "StatBook",
  category: "healthcare",
};

/**
 * Root layout component.
 *
 * @param {{ children: React.ReactNode }} props
 * @returns {JSX.Element}
 */
export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link rel="preconnect" href="https://res.cloudinary.com" />
        <meta name="theme-color" content="#0EA5E9" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=5"
        />
        <script
          src="https://checkout.razorpay.com/v1/checkout.js"
          async
          defer
        />
      </head>
      <body className="antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}