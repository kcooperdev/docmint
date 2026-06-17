"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const QUOTES = [
  {
    text: "I shipped my open source project for 6 months with a README that just said 'TODO'. DocMint fixed it in 22 seconds.",
    name: "Jake M.",
    role: "Senior SWE",
  },
  {
    text: "My repo went from 3 stars to 847 in a week after I DocMinted it.",
    name: "Priya K.",
    role: "OSS maintainer",
  },
  {
    text: "Our docs PR got more attention than any feature we've ever shipped.",
    name: "Marcus T.",
    role: "CTO",
  },
];

export default function ParallaxCTA() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);

  return (
    <section ref={ref} className="py-28 px-5 border-t border-[var(--border)]">
      <div className="max-w-6xl mx-auto">
        {/* Testimonials */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-20"
        >
          <p className="text-xs text-[var(--muted)] font-mono uppercase tracking-widest mb-10">
            From the community
          </p>
          <div className="grid md:grid-cols-3 gap-px bg-[var(--border)] border border-[var(--border)] rounded-xl overflow-hidden">
            {QUOTES.map((q, i) => (
              <motion.div
                key={q.name}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="bg-[var(--bg)] p-7 hover:bg-[var(--surface)] transition-colors"
              >
                <p className="text-sm text-[var(--muted)] leading-relaxed mb-6">&ldquo;{q.text}&rdquo;</p>
                <div>
                  <p className="text-sm font-semibold text-[var(--fg)]">{q.name}</p>
                  <p className="text-xs text-[var(--muted)]">{q.role}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Final CTA — parallax on the text block */}
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <motion.div style={{ y }} className="px-10 py-16 sm:py-24 text-center">
            <p className="text-xs text-[var(--muted)] font-mono uppercase tracking-widest mb-6">
              Ready?
            </p>
            <h2 className="text-4xl sm:text-5xl font-bold tracking-tight text-[var(--fg)] mb-5 max-w-xl mx-auto">
              Your next repo deserves better docs.
            </h2>
            <p className="text-[var(--muted)] text-base mb-10 max-w-sm mx-auto">
              Free to start. No account required. Works on any public GitHub repository.
            </p>
            <Link
              href="/generate"
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-lg bg-[var(--accent)] text-black font-semibold hover:opacity-90 transition-opacity text-sm"
            >
              Start for free
              <ArrowRight size={14} strokeWidth={2.5} />
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
