"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

const STEPS = [
  {
    n: "01",
    title: "Paste a GitHub URL",
    body: "Any public repo. DocMint fetches the file tree, package files, Dockerfiles, env examples, and workflow configs — everything that tells the real story of your project.",
  },
  {
    n: "02",
    title: "AI reads the actual code",
    body: "Not just the package.json. The model understands what your project does, what commands it exposes, what routes it has, and what stack it runs on.",
  },
  {
    n: "03",
    title: "Edit in the block editor",
    body: "Drag sections around, rewrite inline, lock blocks you've perfected so AI doesn't touch them. Live markdown preview as you go.",
  },
  {
    n: "04",
    title: "Export and ship",
    body: "Download as README.md, copy to clipboard, or export as HTML. One click to commit directly to GitHub via the optional App integration.",
  },
];

export default function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end end"],
  });

  const lineScaleY = useTransform(scrollYProgress, [0.05, 0.85], [0, 1]);

  return (
    <section id="how" ref={ref} className="py-28 px-5 border-t border-[var(--border)]">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-16"
        >
          <p className="text-xs text-[var(--muted)] font-mono uppercase tracking-widest mb-4">
            How it works
          </p>
          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight text-[var(--fg)]">
            Four steps to
            <br />
            mint-condition docs.
          </h2>
        </motion.div>

        <div className="relative pl-px">
          {/* Animated vertical rule */}
          <div className="absolute left-[19px] top-0 bottom-0 w-px bg-[var(--border)] hidden md:block">
            <motion.div
              style={{ scaleY: lineScaleY, originY: 0 }}
              className="w-full h-full bg-[var(--accent)]"
            />
          </div>

          <div className="space-y-14">
            {STEPS.map((step, i) => (
              <motion.div
                key={step.n}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.45, delay: i * 0.06 }}
                className="flex gap-10 md:gap-14"
              >
                {/* Step dot */}
                <div className="hidden md:flex flex-col items-center flex-shrink-0">
                  <div className="w-10 h-10 rounded-full bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-mono text-[var(--muted)]">{step.n}</span>
                  </div>
                </div>

                {/* Content */}
                <div className="pt-1.5 flex-1">
                  <p className="text-xs font-mono text-[var(--muted)] mb-1 md:hidden">{step.n}</p>
                  <h3 className="text-lg font-semibold text-[var(--fg)] mb-2">{step.title}</h3>
                  <p className="text-[var(--muted)] text-sm leading-relaxed max-w-lg">{step.body}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
