"use client";

import { useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function Hero() {
  const ref = useRef<HTMLDivElement>(null);
  const [url, setUrl] = useState("");

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);
  const opacity = useTransform(scrollYProgress, [0, 0.65], [1, 0]);

  return (
    <section
      ref={ref}
      className="relative min-h-screen flex flex-col items-center justify-center px-5"
    >
      <motion.div
        style={{ y, opacity }}
        className="relative z-10 max-w-3xl mx-auto w-full"
      >
        {/* Label */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="text-[var(--muted)] text-sm mb-8 font-mono"
        >
          README generation, rethought
        </motion.p>

        {/* Headline — typographic, no gradients */}
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08 }}
          className="text-[clamp(2.5rem,7vw,5.5rem)] font-bold tracking-tight leading-[1.05] text-[var(--fg)] mb-6"
        >
          Your README is
          <br />
          embarrassing you.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.18 }}
          className="text-lg text-[var(--muted)] max-w-xl leading-relaxed mb-10"
        >
          Paste a GitHub URL. DocMint reads your codebase and writes
          a complete, structured README in under 30 seconds. Then you
          drag, edit, and export it.
        </motion.p>

        {/* Input + CTA */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.26 }}
          className="flex flex-col sm:flex-row gap-2.5 max-w-xl"
        >
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && url.trim()) {
                window.location.href = `/generate?repo=${encodeURIComponent(url)}`;
              }
            }}
            placeholder="github.com/you/your-project"
            className="flex-1 px-4 py-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--border-strong)] text-sm transition-colors font-mono"
          />
          <Link
            href={url ? `/generate?repo=${encodeURIComponent(url)}` : "/generate"}
            className="px-5 py-3 rounded-lg bg-[var(--accent)] text-black font-semibold text-sm flex items-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap justify-center"
          >
            Mint my README
            <ArrowRight size={14} strokeWidth={2.5} />
          </Link>
        </motion.div>

        {/* Subtle social proof */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mt-6 text-xs text-[var(--muted)]"
        >
          Free to start · No account required · Works on any public GitHub repo
        </motion.p>
      </motion.div>

      {/* Scroll cue */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
          className="w-px h-10 bg-gradient-to-b from-[var(--border-strong)] to-transparent mx-auto"
        />
      </motion.div>
    </section>
  );
}
