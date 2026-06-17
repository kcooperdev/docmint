"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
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
} from "lucide-react";
import BlockEditor from "@/components/editor/BlockEditor";
import MarkdownPreview from "@/components/editor/MarkdownPreview";
import type { ReadmeSection, Tone } from "@/lib/readme-generator";
import { sectionsToMarkdown } from "@/lib/readme-generator";
import type { RepoAnalysis } from "@/lib/github";

type Step = "input" | "analyzing" | "editing";
type Tab = "editor" | "preview" | "raw";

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

function GenerateContent() {
  const searchParams = useSearchParams();
  const initialUrl = searchParams.get("repo") || "";

  const [step, setStep] = useState<Step>("input");
  const [url, setUrl] = useState(initialUrl);
  const [tab, setTab] = useState<Tab>("editor");
  const [tone, setTone] = useState<Tone>("professional");
  const [showSettings, setShowSettings] = useState(false);

  const [analysis, setAnalysis] = useState<RepoAnalysis | null>(null);
  const [sections, setSections] = useState<ReadmeSection[]>([]);
  const [markdown, setMarkdown] = useState("");
  const [error, setError] = useState("");
  const [loadingMsg, setLoadingMsg] = useState(LOADING_MESSAGES[0]);
  const [copied, setCopied] = useState(false);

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

  // Update markdown when sections change
  useEffect(() => {
    if (sections.length > 0) {
      setMarkdown(sectionsToMarkdown(sections));
    }
  }, [sections]);

  // Auto-start if URL is provided
  useEffect(() => {
    if (initialUrl) {
      handleGenerate(initialUrl);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGenerate = async (repoUrl?: string) => {
    const targetUrl = repoUrl || url;
    if (!targetUrl.trim()) return;

    setError("");
    setStep("analyzing");

    try {
      // Step 1: Analyze repo
      const analyzeRes = await fetch("/api/analyze-repo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl }),
      });

      if (!analyzeRes.ok) {
        const data = await analyzeRes.json();
        throw new Error(data.error || "Failed to analyze repository");
      }

      const { analysis: repoAnalysis } = await analyzeRes.json();
      setAnalysis(repoAnalysis);

      // Step 2: Generate README
      const generateRes = await fetch("/api/generate-readme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysis: repoAnalysis, tone }),
      });

      if (!generateRes.ok) {
        const data = await generateRes.json();
        throw new Error(data.error || "Failed to generate README");
      }

      const { sections: newSections, markdown: newMarkdown } = await generateRes.json();
      setSections(newSections);
      setMarkdown(newMarkdown);
      setStep("editing");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      setError(message);
      setStep("input");
    }
  };

  const handleRegenerate = async () => {
    if (!analysis) return;
    setStep("analyzing");

    try {
      const generateRes = await fetch("/api/generate-readme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysis, tone }),
      });

      const { sections: newSections, markdown: newMarkdown } = await generateRes.json();
      // Preserve locked sections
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

  const handleCopy = async () => {
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "README.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadHtml = () => {
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${analysis?.metadata.name || "README"}</title>
  <style>
    body { font-family: -apple-system, sans-serif; max-width: 900px; margin: 0 auto; padding: 2rem; background: #0d1117; color: #c9d1d9; }
    h1,h2,h3 { color: #f0f6fc; }
    code { background: #161b22; padding: 0.2em 0.4em; border-radius: 4px; color: #79c0ff; }
    pre { background: #161b22; padding: 1rem; border-radius: 8px; overflow-x: auto; }
    a { color: #58a6ff; }
    table { border-collapse: collapse; width: 100%; }
    th, td { padding: 0.5rem 0.75rem; border-bottom: 1px solid #30363d; }
    th { background: #161b22; }
    blockquote { border-left: 3px solid #30363d; padding-left: 1rem; color: #8b949e; }
  </style>
</head>
<body>
  <pre>${markdown}</pre>
</body>
</html>`;
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "README.html";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[var(--background)] flex flex-col">
      {/* Header */}
      <header className="border-b border-[var(--border)] px-4 h-14 flex items-center gap-4 bg-[var(--bg)] flex-shrink-0">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded bg-[var(--accent)] flex items-center justify-center flex-shrink-0">
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
              <path d="M6 1L2 4V8L6 11L10 8V4L6 1Z" fill="black" />
            </svg>
          </div>
          <span className="text-[var(--fg)] font-semibold text-sm tracking-tight hidden sm:block">DocMint</span>
        </Link>

        <div className="h-5 w-px bg-[var(--border)]" />

        {step === "editing" && analysis && (
          <>
            <span className="text-sm text-[var(--muted)] hidden sm:block">
              {analysis.metadata.fullName}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="p-2 rounded-lg text-[var(--muted)] hover:text-white hover:bg-white/5 transition-colors"
                title="Settings"
              >
                <Settings2 size={16} />
              </button>
              <button
                onClick={handleRegenerate}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[var(--muted)] hover:text-[var(--fg)] transition-colors border border-[var(--border)]"
              >
                <RefreshCw size={12} />
                Regenerate
              </button>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[var(--muted)] hover:text-[var(--fg)] transition-colors border border-[var(--border)]"
              >
                {copied ? <CheckCheck size={12} className="text-[var(--accent)]" /> : <Copy size={12} />}
                {copied ? "Copied!" : "Copy"}
              </button>
              <button
                onClick={handleDownload}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-[var(--accent)] text-black font-semibold hover:opacity-90 transition-opacity"
              >
                <Download size={12} />
                Export .md
              </button>
            </div>
          </>
        )}
      </header>

      {/* Settings panel */}
      <AnimatePresence>
        {showSettings && step === "editing" && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-[var(--border)] bg-[var(--surface)]"
          >
            <div className="px-4 py-4 flex flex-wrap items-center gap-4">
              <span className="text-xs text-[var(--muted)] font-medium">Tone:</span>
              {TONES.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setTone(t.value)}
                  className={`flex flex-col items-start px-4 py-2 rounded-lg border text-xs transition-all ${
                    tone === t.value
                      ? "border-[var(--accent)] bg-[var(--accent-dim)] text-[var(--accent)]"
                      : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <span className="font-semibold">{t.label}</span>
                  <span className="opacity-70">{t.description}</span>
                </button>
              ))}
              <div className="ml-auto flex items-center gap-2">
                <button
                  onClick={handleDownloadHtml}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[var(--muted)] hover:text-[var(--fg)] transition-colors border border-[var(--border)]"
                >
                  <FileCode size={12} />
                  Export HTML
                </button>
                <button
                  onClick={() => {
                    setSections([]);
                    setMarkdown("");
                    setAnalysis(null);
                    setStep("input");
                    setUrl("");
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
                >
                  <ChevronLeft size={12} />
                  New Repo
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex-1 flex flex-col">
        <AnimatePresence mode="wait">
          {/* Input step */}
          {step === "input" && (
            <motion.div
              key="input"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex-1 flex items-center justify-center p-4"
            >
              <div className="w-full max-w-xl text-center">
                <div className="w-10 h-10 rounded-lg bg-[var(--accent)] flex items-center justify-center mx-auto mb-8">
                  <svg width="16" height="16" viewBox="0 0 12 12" fill="none">
                    <path d="M6 1L2 4V8L6 11L10 8V4L6 1Z" fill="black" />
                  </svg>
                </div>
                <h1 className="text-3xl font-bold tracking-tight text-[var(--fg)] mb-3">
                  Paste your repo. Get mint docs.
                </h1>
                <p className="text-[var(--muted)] text-sm mb-8">
                  Supports any public GitHub repository. Private repos require a GitHub token.
                </p>

                {error && (
                  <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm mb-6 text-left">
                    <AlertCircle size={16} className="flex-shrink-0" />
                    {error}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="relative">
                    <GithubIcon
                      size={16}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                    />
                    <input
                      type="text"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
                      placeholder="https://github.com/owner/repository"
                      className="w-full pl-10 pr-4 py-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--border-strong)] transition-colors text-sm font-mono"
                    />
                  </div>

                  <button
                    onClick={() => handleGenerate()}
                    disabled={!url.trim()}
                    className="w-full py-3 rounded-lg bg-[var(--accent)] text-black font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Mint My README
                    <ArrowRight size={16} />
                  </button>
                </div>

                <div className="mt-8 grid grid-cols-3 gap-3">
                  {[
                    ["vercel/next.js", "https://github.com/vercel/next.js"],
                    ["tailwindlabs/tailwindcss", "https://github.com/tailwindlabs/tailwindcss"],
                    ["facebook/react", "https://github.com/facebook/react"],
                  ].map(([label, link]) => (
                    <button
                      key={label}
                      onClick={() => setUrl(link)}
                      className="text-xs px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition-all truncate font-mono"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* Analyzing step */}
          {step === "analyzing" && (
            <motion.div
              key="analyzing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex items-center justify-center p-4"
            >
              <div className="text-center">
                <div className="w-10 h-10 rounded-lg bg-[var(--accent)] flex items-center justify-center mx-auto mb-8">
                  <svg width="16" height="16" viewBox="0 0 12 12" fill="none">
                    <path d="M6 1L2 4V8L6 11L10 8V4L6 1Z" fill="black" />
                  </svg>
                </div>
                <Loader2 size={18} className="text-[var(--muted)] animate-spin mx-auto mb-4" />
                <AnimatePresence mode="wait">
                  <motion.p
                    key={loadingMsg}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="text-[var(--muted)] text-lg"
                  >
                    {loadingMsg}
                  </motion.p>
                </AnimatePresence>
                <p className="text-[var(--muted)] text-sm mt-2 opacity-50">This takes about 5-15 seconds</p>
              </div>
            </motion.div>
          )}

          {/* Editing step */}
          {step === "editing" && (
            <motion.div
              key="editing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 flex flex-col lg:flex-row overflow-hidden"
            >
              {/* Left panel: Block Editor */}
              <div className="w-full lg:w-80 xl:w-96 border-b lg:border-b-0 lg:border-r border-[var(--border)] flex flex-col">
                <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wider">Sections</span>
                  <span className="text-xs text-[var(--muted)]">
                    {sections.filter((s) => s.enabled).length}/{sections.length} active
                  </span>
                </div>
                <div className="flex-1 overflow-y-auto p-3">
                  <BlockEditor sections={sections} onChange={setSections} />
                </div>
              </div>

              {/* Right panel: Preview */}
              <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                {/* Tabs */}
                <div className="border-b border-[var(--border)] px-4 flex items-center gap-1 flex-shrink-0">
                  {(["editor", "preview", "raw"] as Tab[]).map((t) => (
                    <button
                      key={t}
                      onClick={() => setTab(t)}
                      className={`px-4 py-3 text-xs font-medium capitalize border-b-2 -mb-px transition-all ${
                        tab === t
                          ? "border-[var(--fg)] text-[var(--fg)]"
                          : "border-transparent text-[var(--muted)] hover:text-[var(--fg)]"
                      }`}
                    >
                      {t === "editor" ? "Visual Preview" : t === "preview" ? "Rendered" : "Raw Markdown"}
                    </button>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                  {tab === "editor" && (
                    <div className="max-w-3xl mx-auto">
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
                        <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
                          <div className="flex gap-1.5">
                            <div className="w-3 h-3 rounded-full bg-red-500/60" />
                            <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
                            <div className="w-3 h-3 rounded-full bg-green-500/60" />
                          </div>
                          <span className="text-xs text-[var(--muted)] font-mono">README.md</span>
                          <div className="ml-auto flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
                            <span className="text-xs text-[var(--muted)]">Live</span>
                          </div>
                        </div>
                        <div className="p-6">
                          <MarkdownPreview content={markdown} />
                        </div>
                      </div>
                    </div>
                  )}

                  {tab === "preview" && (
                    <div className="max-w-3xl mx-auto">
                      <MarkdownPreview content={markdown} />
                    </div>
                  )}

                  {tab === "raw" && (
                    <div className="max-w-3xl mx-auto">
                      <pre className="text-xs font-mono text-[var(--muted)] whitespace-pre-wrap leading-relaxed bg-[var(--surface)] p-6 rounded-xl border border-[var(--border)]">
                        {markdown}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function GeneratePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center">
        <Loader2 size={24} className="text-[var(--mint)] animate-spin" />
      </div>
    }>
      <GenerateContent />
    </Suspense>
  );
}
