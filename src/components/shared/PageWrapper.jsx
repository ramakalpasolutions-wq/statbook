/**
 * @fileoverview Page Wrapper Component
 * Wraps page content with consistent animations and error boundaries.
 * StatBook — Your Health, Instantly Booked
 *
 * @module components/shared/PageWrapper
 */

"use client";

import { motion } from "framer-motion";

/**
 * PageWrapper — wraps all page content with entrance animation.
 *
 * @param {Object}   props
 * @param {React.ReactNode} props.children     - Page content
 * @param {string}   [props.className]         - Additional classes
 * @param {boolean}  [props.padded=true]       - Add default padding
 * @param {string}   [props.maxWidth="7xl"]    - Max width class
 *
 * @returns {JSX.Element}
 *
 * @example
 * <PageWrapper>
 *   <h1>Page Content</h1>
 * </PageWrapper>
 */
export default function PageWrapper({
  children,
  className = "",
  padded = true,
  maxWidth = "7xl",
}) {
  return (
    <motion.div
      className={`
        ${padded ? "p-4 md:p-6 lg:p-8" : ""}
        max-w-${maxWidth} mx-auto
        ${className}
      `}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

/**
 * AnimatedLayout — wraps sections with staggered child animations.
 *
 * @param {Object}   props
 * @param {React.ReactNode} props.children  - Child elements
 * @param {string}   [props.className]      - Additional classes
 *
 * @returns {JSX.Element}
 *
 * @example
 * <AnimatedLayout>
 *   <Card /> {/* Animates in with delay 0 * /}
 *   <Card /> {/* Animates in with delay 1 * /}
 *   <Card /> {/* Animates in with delay 2 * /}
 * </AnimatedLayout>
 */
export function AnimatedLayout({ children, className = "" }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: {
            staggerChildren: 0.08,
            delayChildren: 0.1,
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

/**
 * AnimatedItem — child of AnimatedLayout, fades in with slide.
 *
 * @param {Object}   props
 * @param {React.ReactNode} props.children  - Content
 * @param {string}   [props.className]      - Additional classes
 *
 * @returns {JSX.Element}
 */
export function AnimatedItem({ children, className = "" }) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
        },
      }}
    >
      {children}
    </motion.div>
  );
}