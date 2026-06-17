"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Link2 as GithubIcon,
  ArrowRight,
  Copy,
  Download,
  FileCode,
  RefreshCw,
  CheckCheck,
  AlertCircle,
  Loader2,
  ChevronLeft,
  Settings2,
  Code2,
  Eye,
  Layers,
} from "lucide-react";
import BlockEditor from "@/components/editor/BlockEditor";
import MarkdownPreview from "@/components/editor/MarkdownPreview";
import type { ReadmeSection, Tone } from "@/lib/readme-generator";
import { sectionsToMarkdown } from "@/lib/readme-generator";
import type { RepoAnalysis } from "@/lib/github";

type Step = "input" | "analyzing" | "editing";

const TONES: { value: Tone; label: string; description: string }[] = [
  { value: "professional", label: "Professional", description: "Clear and authoritative" },
  { value: "friendly", label: "Friendly", description: "Warm and approachable" },
  { value: "minimal", label: "Minimal", description: "Concise and focused" },
  { value: "technical", label: "Technical", description: "Deep technical detail" },
];

const LOADING_MESSAGES = [
  "Cloning the vibe from your repo...",
  "Reading your package.json like a dev detective...",
  "Extracting tech stack intelligence...",
  "Analyzing folder structure...",
  "Identifying API routes and env vars...",
  "Minting your fresh README...",
];

function Divider({ onDrag }: { onDrag: (dx: number) => void }) {
  const dragging = useRef(false);
  const lastX = useRef(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    dragging.current = true;
    lastX.current = e.clientX;

    const onMouseMove = (e: MouseEvent) => {
      if (!dragging.current) return;
      onDrag(e.clientX - lastX.current);
      lastX.current = e.clientX;
    };
    const onMouseUp = () => {
      dragging.current = false;
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  return (
    <div
      onMouseDown={handleMouseDown}
      className="w-1 flex-shrink-0 cursor-col-resize group relative"
    >
      <div className="absolute inset-y-0 -left-1 -right-1 group-hover:bg-[var(--accent)]/20 transition-colors" />
      <div className="w-px h-full bg-[var(--border)] group-hover:bg-[var(--accent)] transition-colors mx-auto" />
    </div>
  );
}

function PanelToggle({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      title={`${active ? "Hide" : "Show"} ${label}`}
      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs transition-all ${
        active
          ? "bg-[var(--surface-2)] text-[var(--fg)] border border-[var(--border-strong)]"
          : "text-[var(--muted)] hover:text-[var(--fg)] border border-transparent"
      }`}
    >
      <Icon size={12} />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

function GenerateContent() {
  const searchParams = useSearchParams();
  const initialUrl = searchParams.get("repo") || "";

  const [step, setStep] = useState<Step>("input");
  const [url, setUrl] = useState(initialUrl);
  const [tone, setTone] = useState<Tone>("professional");
  const [showSettings, setShowSettings] = useState(false);

  // Panel visibility
  const [showBlocks, setShowBlocks] = useState(true);
  const [showRaw, setShowRaw] = useState(true);
  const [showPreview, setShowPreview] = useState(true);

  // Panel widths (px) — preview is flex-1
  const [blocksWidth, setBlocksWidth] = useState(240);
  const [rawWidth, setRawWidth] = useState(480);
  const MIN_W = 140;

  const [analysis, setAnalysis] = useState<RepoAnalysis | null>(null);
  const [sections, setSections] = useState<ReadmeSection[]>([]);
  const [markdown, setMarkdown] = useState("");
  const [rawEdited, setRawEdited] = useState(false); // true if user manually edited raw
  const [error, setError] = useState("");
  const [loadingMsg, setLoadingMsg] = useState(LOADING_MESSAGES[0]);
  const [copied, setCopied] = useState(false);

  // Keep raw in sync with sections unless user manually edited it
  useEffect(() => {
    if (sections.length > 0 && !rawEdited) {
      setMarkdown(sectionsToMarkdown(sections));
    }
  }, [sections, rawEdited]);

  // Cycle loading messages
  useEffect(() => {
    if (step !== "analyzing") return;
    let i = 0;
    const interval = setInterval(() => {
      i = (i + 1) % LOADING_MESSAGES.length;
      setLoadingMsg(LOADING_MESSAGES[i]);
    }, 1800);
    return () => clearInterval(interval);
  }, [step]);

  // Auto-start if URL provided
  useEffect(() => {
    if (initialUrl) handleGenerate(initialUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGenerate = async (repoUrl?: string) => {
    const targetUrl = repoUrl || url;
    if (!targetUrl.trim()) return;

    setError("");
    setRawEdited(false);
    setStep("analyzing");

    try {
      const analyzeRes = await fetch("/api/analyze-repo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl }),
      });
      if (!analyzeRes.ok) {
        const d = await analyzeRes.json();
        throw new Error(d.error || "Failed to analyze repository");
      }
      const { analysis: repoAnalysis } = await analyzeRes.json();
      setAnalysis(repoAnalysis);

      const generateRes = await fetch("/api/generate-readme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysis: repoAnalysis, tone }),
      });
      if (!generateRes.ok) {
        const d = await generateRes.json();
        throw new Error(d.error || "Failed to generate README");
      }
      const { sections: newSections, markdown: newMarkdown } = await generateRes.json();
      setSections(newSections);
      setMarkdown(newMarkdown);
      setStep("editing");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStep("input");
    }
  };

  const handleRegenerate = async () => {
    if (!analysis) return;
    setRawEdited(false);
    setStep("analyzing");
    try {
      const res = await fetch("/api/generate-readme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysis, tone }),
      });
      const { sections: newSections } = await res.json();
      const merged = newSections.map((s: ReadmeSection) => {
        const existing = sections.find((e) => e.id === s.id);
        return existing?.locked ? existing : s;
      });
      setSections(merged);
      setMarkdown(sectionsToMarkdown(merged));
      setStep("editing");
    } catch {
      setStep("editing");
    }
  };

  const handleRawChange = (value: string) => {
    setMarkdown(value);
    setRawEdited(true);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([markdown], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "README.md";
    a.click();
  };

  const handleDownloadHtml = () => {
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{font-family:system-ui,sans-serif;max-width:860px;margin:0 auto;padding:2rem;background:#0d1117;color:#c9d1d9}h1,h2,h3{color:#f0f6fc}code{background:#161b22;padding:.2em .4em;border-radius:4px;color:#79c0ff}pre{background:#161b22;padding:1rem;border-radius:8px;overflow-x:auto}a{color:#58a6ff}table{border-collapse:collapse;width:100%}th,td{padding:.5rem .75rem;border-bottom:1px solid #30363d}th{background:#161b22}blockquote{border-left:3px solid #30363d;padding-left:1rem;color:#8b949e}</style></head><body><pre style="white-space:pre-wrap">${markdown.replace(/</g, "&lt;")}</pre></body></html>`;
    const blob = new Blob([html], { type: "text/html" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "README.html";
    a.click();
  };

  const visiblePanelCount = [showBlocks, showRaw, showPreview].filter(Boolean).length;

  return (
    <div className="h-screen bg-[var(--bg)] flex flex-col overflow-hidden" style={{ fontFamily: "var(--font-sans)" }}>

      {/* Top bar */}
      <header className="border-b border-[var(--border)] h-11 flex items-center gap-3 px-3 flex-shrink-0 bg-[var(--surface)]">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 flex-shrink-0">
          <div className="w-5 h-5 rounded bg-[var(--accent)] flex items-center justify-center">
            <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
              <path d="M6 1L2 4V8L6 11L10 8V4L6 1Z" fill="black" />
            </svg>
          </div>
          <span className="text-xs font-semibold text-[var(--fg)] hidden sm:block">DocMint</span>
        </Link>

        <div className="w-px h-4 bg-[var(--border)]" />

        {/* Repo name */}
        {step === "editing" && analysis && (
          <span className="text-xs text-[var(--muted)] font-mono truncate max-w-[180px]">
            {analysis.metadata.fullName}
          </span>
        )}

        {/* Panel toggles — center */}
        {step === "editing" && (
          <div className="flex items-center gap-1 mx-auto">
            <PanelToggle active={showBlocks} onClick={() => setShowBlocks(v => !v)} icon={Layers} label="Sections" />
            <PanelToggle active={showRaw} onClick={() => setShowRaw(v => !v)} icon={Code2} label="Editor" />
            <PanelToggle active={showPreview} onClick={() => setShowPreview(v => !v)} icon={Eye} label="Preview" />
          </div>
        )}

        {/* Actions */}
        <div className="ml-auto flex items-center gap-1.5">
          {step === "editing" && (
            <>
              <button
                onClick={() => setShowSettings(v => !v)}
                className={`p-1.5 rounded text-[var(--muted)] hover:text-[var(--fg)] transition-colors ${showSettings ? "bg-[var(--surface-2)] text-[var(--fg)]" : ""}`}
                title="Settings"
              >
                <Settings2 size={14} />
              </button>
              <div className="w-px h-4 bg-[var(--border)]" />
              <button
                onClick={handleRegenerate}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs text-[var(--muted)] hover:text-[var(--fg)] transition-colors border border-[var(--border)] hover:border-[var(--border-strong)]"
              >
                <RefreshCw size={11} />
                Regenerate
              </button>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs text-[var(--muted)] hover:text-[var(--fg)] transition-colors border border-[var(--border)]"
              >
                {copied ? <CheckCheck size={11} className="text-[var(--accent)]" /> : <Copy size={11} />}
                {copied ? "Copied" : "Copy"}
              </button>
              <button
                onClick={handleDownload}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs bg-[var(--accent)] text-black font-semibold hover:opacity-90 transition-opacity"
              >
                <Download size={11} />
                .md
              </button>
            </>
          )}
        </div>
      </header>

      {/* Settings drawer */}
      <AnimatePresence>
        {showSettings && step === "editing" && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-[var(--border)] bg-[var(--surface)]"
          >
            <div className="px-4 py-3 flex flex-wrap items-center gap-3">
              <span className="text-xs text-[var(--muted)]">Tone</span>
              <div className="flex gap-1.5">
                {TONES.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => setTone(t.value)}
                    className={`px-3 py-1.5 rounded text-xs transition-colors border ${
                      tone === t.value
                        ? "border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-dim)]"
                        : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="ml-auto flex items-center gap-2">
                <button
                  onClick={handleDownloadHtml}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs text-[var(--muted)] hover:text-[var(--fg)] border border-[var(--border)] transition-colors"
                >
                  <FileCode size={11} />
                  Export HTML
                </button>
                <button
                  onClick={() => { setSections([]); setMarkdown(""); setAnalysis(null); setStep("input"); setUrl(""); }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
                >
                  <ChevronLeft size={11} />
                  New repo
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Body */}
      <div className="flex-1 flex flex-col min-h-0">
        <AnimatePresence mode="wait">

          {/* ── Input ── */}
          {step === "input" && (
            <motion.div
              key="input"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex items-center justify-center p-6"
            >
              <div className="w-full max-w-lg">
                <div className="w-9 h-9 rounded-lg bg-[var(--accent)] flex items-center justify-center mb-6">
                  <svg width="14" height="14" viewBox="0 0 12 12" fill="none">
                    <path d="M6 1L2 4V8L6 11L10 8V4L6 1Z" fill="black" />
                  </svg>
                </div>
                <h1 className="text-2xl font-bold tracking-tight mb-2">Paste your repo.</h1>
                <p className="text-sm text-[var(--muted)] mb-7">
                  Works on any public GitHub repository.
                </p>

                {error && (
                  <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-red-500/8 border border-red-500/20 text-red-400 text-xs mb-5">
                    <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
                    {error}
                  </div>
                )}

                <div className="flex gap-2 mb-4">
                  <div className="relative flex-1">
                    <GithubIcon size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                    <input
                      type="text"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
                      placeholder="https://github.com/owner/repo"
                      className="w-full pl-8 pr-3 py-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--border-strong)] text-sm font-mono transition-colors"
                    />
                  </div>
                  <button
                    onClick={() => handleGenerate()}
                    disabled={!url.trim()}
                    className="px-4 py-2.5 rounded-lg bg-[var(--accent)] text-black font-semibold text-sm flex items-center gap-1.5 hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    Mint
                    <ArrowRight size={13} strokeWidth={2.5} />
                  </button>
                </div>

                <div className="flex gap-2">
                  {[
                    ["vercel/next.js", "https://github.com/vercel/next.js"],
                    ["tailwindlabs/tailwindcss", "https://github.com/tailwindlabs/tailwindcss"],
                    ["facebook/react", "https://github.com/facebook/react"],
                  ].map(([label, link]) => (
                    <button
                      key={label}
                      onClick={() => setUrl(link)}
                      className="flex-1 min-w-0 text-xs px-2.5 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition-all truncate font-mono"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* ── Analyzing ── */}
          {step === "analyzing" && (
            <motion.div
              key="analyzing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex items-center justify-center"
            >
              <div className="text-center">
                <Loader2 size={20} className="text-[var(--accent)] animate-spin mx-auto mb-5" />
                <AnimatePresence mode="wait">
                  <motion.p
                    key={loadingMsg}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="text-sm text-[var(--muted)]"
                  >
                    {loadingMsg}
                  </motion.p>
                </AnimatePresence>
              </div>
            </motion.div>
          )}

          {/* ── Editing — 3-panel layout ── */}
          {step === "editing" && (
            <motion.div
              key="editing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 flex overflow-hidden min-h-0"
            >

              {/* Panel 1 — Sections */}
              <AnimatePresence initial={false}>
                {showBlocks && (
                  <motion.div
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: visiblePanelCount === 1 ? "100%" : blocksWidth, opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    transition={{ duration: 0.18, ease: "easeInOut" }}
                    className="flex-shrink-0 flex flex-col overflow-hidden"
                    style={{ width: visiblePanelCount === 1 ? "100%" : blocksWidth }}
                  >
                    <div className="h-9 border-b border-[var(--border)] flex items-center justify-between px-3 flex-shrink-0 bg-[var(--surface)]">
                      <span className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-widest">Sections</span>
                      <span className="text-[10px] text-[var(--muted)]">
                        {sections.filter((s) => s.enabled).length}/{sections.length}
                      </span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-2">
                      <BlockEditor sections={sections} onChange={setSections} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Divider 1 */}
              {showBlocks && (showRaw || showPreview) && (
                <Divider onDrag={(dx) => setBlocksWidth(w => Math.max(MIN_W, w + dx))} />
              )}

              {/* Panel 2 — Raw editor */}
              <AnimatePresence initial={false}>
                {showRaw && (
                  <motion.div
                    initial={{ opacity: 0, scaleX: 0.97 }}
                    animate={{ opacity: 1, scaleX: 1, width: visiblePanelCount === 1 ? "100%" : rawWidth }}
                    exit={{ opacity: 0, scaleX: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="flex-shrink-0 flex flex-col overflow-hidden min-w-0"
                    style={{ width: !showPreview ? undefined : rawWidth, flex: !showPreview ? 1 : undefined }}
                  >
                    <div className="h-9 border-b border-[var(--border)] flex items-center gap-2 px-3 flex-shrink-0 bg-[var(--surface)]">
                      <div className="flex gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
                        <div className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
                        <div className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
                      </div>
                      <span className="text-[10px] text-[var(--muted)] font-mono">README.md</span>
                      {rawEdited && (
                        <span className="ml-auto text-[10px] text-[var(--muted)] italic">unsaved edits</span>
                      )}
                    </div>
                    <div className="flex flex-1 min-h-0 overflow-hidden relative">
                      <textarea
                        value={markdown}
                        onChange={(e) => handleRawChange(e.target.value)}
                        className="flex-1 bg-[var(--bg)] text-[var(--muted)] text-xs font-mono leading-[1.6rem] pl-12 pr-3 py-3 resize-none focus:outline-none min-w-0 overflow-y-auto"
                        spellCheck={false}
                      />
                      {/* Line numbers — absolute so they scroll with textarea via pointer events */}
                      <div className="absolute left-0 top-0 w-10 bg-[var(--bg)] border-r border-[var(--border)] select-none pointer-events-none py-3 overflow-hidden h-full">
                        {markdown.split("\n").map((_, i) => (
                          <div key={i} className="text-[10px] text-[var(--muted-2)] font-mono text-right pr-2 leading-[1.6rem]">
                            {i + 1}
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Divider 2 */}
              {showRaw && showPreview && (
                <Divider onDrag={(dx) => setRawWidth(w => Math.max(MIN_W, w + dx))} />
              )}

              {/* Panel 3 — Preview */}
              <AnimatePresence initial={false}>
                {showPreview && (
                  <motion.div
                    initial={{ opacity: 0, scaleX: 0.97 }}
                    animate={{ opacity: 1, scaleX: 1 }}
                    exit={{ opacity: 0, scaleX: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="flex-1 flex flex-col overflow-hidden min-w-0"
                  >
                    <div className="h-9 border-b border-[var(--border)] flex items-center gap-2 px-3 flex-shrink-0 bg-[var(--surface)]">
                      <span className="text-[10px] text-[var(--muted)] font-mono">Preview</span>
                      <div className="ml-auto flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
                        <span className="text-[10px] text-[var(--muted)]">Live</span>
                      </div>
                    </div>
                    <div className="flex-1 overflow-y-auto px-7 py-6">
                      <div className="max-w-2xl">
                        <MarkdownPreview content={markdown} />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function GeneratePage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen bg-[var(--bg)] flex items-center justify-center">
          <Loader2 size={18} className="text-[var(--accent)] animate-spin" />
        </div>
      }
    >
      <GenerateContent />
    </Suspense>
  );
}
