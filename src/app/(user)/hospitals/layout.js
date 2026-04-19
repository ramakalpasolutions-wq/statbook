/**
 * @fileoverview Hospitals Section Layout with Metadata
 * StatBook — Your Health, Instantly Booked
 */

export const metadata = {
  title: "Find Hospitals | StatBook",
  description:
    "Browse and book appointments at 500+ verified hospitals across India. Find hospitals by city, specialization, and type on StatBook — Your Health, Instantly Booked.",
  keywords: [
    "hospitals near me",
    "book hospital appointment",
    "find doctor India",
    "StatBook hospitals",
    "healthcare booking",
  ],
  openGraph: {
    title: "Find Hospitals Near You | StatBook",
    description:
      "Browse 500+ verified hospitals, view available doctors, and book appointments instantly on StatBook.",
    images: ["/og-image.png"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Find Hospitals | StatBook",
    description:
      "Browse verified hospitals and book doctor appointments instantly.",
  },
};

/**
 * Hospitals section layout.
 * Passes children through — metadata is the primary purpose.
 *
 * @param {{ children: React.ReactNode }} props
 * @returns {JSX.Element}
 */
export default function HospitalsLayout({ children }) {
  return <>{children}</>;
}