"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

const BAD = `# my project

this is my project. it does stuff.

## how to run

run it

## license

idk mit i guess`;

const GOOD = `# AwesomeProject

> Real-time analytics pipeline for production systems

[![MIT](https://img.shields.io/badge/License-MIT-green.svg)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white)]()

## Features

- Sub-10ms query latency via connection pooling
- Auto-retry with exponential backoff  
- Built-in Prometheus metrics endpoint

## Quick Start

\`\`\`bash
npm install && npm run dev
\`\`\`

Requires Node 18+ and PostgreSQL 14+.`;

function CodePane({
  label,
  content,
  variant,
}: {
  label: string;
  content: string;
  variant: "bad" | "good";
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-2.5 border-b border-[var(--border)]">
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[var(--muted-2)]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[var(--muted-2)]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[var(--muted-2)]" />
        </div>
        <span className="text-xs text-[var(--muted)] font-mono">README.md</span>
        <span
          className={`ml-auto text-xs px-2 py-0.5 rounded font-mono ${
            variant === "bad"
              ? "text-[var(--muted)] bg-[var(--surface-2)]"
              : "text-[var(--accent)] bg-[var(--accent-dim)]"
          }`}
        >
          {label}
        </span>
      </div>
      <pre className="p-5 font-mono text-xs text-[var(--muted)] whitespace-pre-wrap leading-relaxed">
        {content}
      </pre>
    </div>
  );
}

export default function PainSection() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const leftX = useTransform(scrollYProgress, [0.1, 0.45], [-40, 0]);
  const rightX = useTransform(scrollYProgress, [0.1, 0.45], [40, 0]);
  const panelOpacity = useTransform(scrollYProgress, [0.1, 0.45], [0, 1]);

  return (
    <section ref={ref} className="py-28 px-5">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-14"
        >
          <p className="text-xs text-[var(--muted)] font-mono uppercase tracking-widest mb-4">
            The reality check
          </p>
          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight text-[var(--fg)] max-w-xl">
            Developers judge your repo in 8 seconds.
          </h2>
        </motion.div>

        <motion.div style={{ opacity: panelOpacity }} className="grid md:grid-cols-2 gap-4">
          <motion.div style={{ x: leftX }}>
            <CodePane label="yours, probably" content={BAD} variant="bad" />
          </motion.div>
          <motion.div style={{ x: rightX }}>
            <CodePane label="DocMint output" content={GOOD} variant="good" />
          </motion.div>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="mt-8 text-sm text-[var(--muted)] max-w-lg"
        >
          A bad README loses contributors before they read a single line of code. 
          DocMint fixes that — automatically, from your actual codebase.
        </motion.p>
      </div>
    </section>
  );
}
