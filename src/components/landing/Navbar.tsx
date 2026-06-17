"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useScroll, useMotionValueEvent } from "framer-motion";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => {
    setScrolled(y > 40);
  });

  return (
    <motion.nav
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
        scrolled ? "border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-md" : ""
      }`}
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded bg-[var(--accent)] flex items-center justify-center flex-shrink-0">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M6 1L2 4V8L6 11L10 8V4L6 1Z" fill="black" />
            </svg>
          </div>
          <span className="text-[var(--fg)] font-semibold text-sm tracking-tight">DocMint</span>
        </Link>

        <div className="hidden sm:flex items-center gap-7 text-sm text-[var(--muted)]">
          <Link href="/#how" className="hover:text-[var(--fg)] transition-colors">How it works</Link>
          <Link href="/#features" className="hover:text-[var(--fg)] transition-colors">Features</Link>
        </div>

        <Link
          href="/generate"
          className="text-sm px-4 py-2 rounded-lg bg-[var(--accent)] text-black font-semibold hover:opacity-90 transition-opacity"
        >
          Get started
        </Link>
      </div>
    </motion.nav>
  );
}
