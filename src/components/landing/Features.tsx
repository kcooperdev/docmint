"use client";

import { motion } from "framer-motion";

const FEATURES = [
  {
    title: "Drag-and-drop sections",
    body: "Reorder any README block. Add, remove, or rearrange — the preview updates live.",
    span: "col-span-1 md:col-span-2",
  },
  {
    title: "Section locking",
    body: "Pin sections you've written by hand. AI won't overwrite them on regeneration.",
    span: "col-span-1",
  },
  {
    title: "Tone control",
    body: "Professional, friendly, minimal, or deeply technical. Same repo, four very different READMEs.",
    span: "col-span-1",
  },
  {
    title: "Live markdown preview",
    body: "Edit a block, see the rendered result instantly. No modal, no save button.",
    span: "col-span-1",
  },
  {
    title: "Multi-format export",
    body: "Download .md, export .html, or copy raw markdown to the clipboard.",
    span: "col-span-1",
  },
  {
    title: "Tech stack detection",
    body: "Reads package.json, Pipfile, go.mod, Cargo.toml, Dockerfiles, and CI workflows to build an accurate picture.",
    span: "col-span-1 md:col-span-2",
  },
  {
    title: "GitHub App (coming)",
    body: "Connect your repo. Push a commit. Get updated docs automatically — respecting locked sections.",
    span: "col-span-1",
  },
];

export default function Features() {
  return (
    <section id="features" className="py-28 px-5 border-t border-[var(--border)]">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-14"
        >
          <p className="text-xs text-[var(--muted)] font-mono uppercase tracking-widest mb-4">
            Features
          </p>
          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight text-[var(--fg)]">
            Everything you need.
            <br />
            Nothing you don&apos;t.
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-px bg-[var(--border)] border border-[var(--border)] rounded-xl overflow-hidden">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.4, delay: (i % 3) * 0.06 }}
              className={`bg-[var(--bg)] p-7 hover:bg-[var(--surface)] transition-colors duration-150 ${f.span}`}
            >
              <h3 className="font-semibold text-[var(--fg)] mb-2 text-sm">{f.title}</h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">{f.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
