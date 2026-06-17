import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import PainSection from "@/components/landing/PainSection";
import HowItWorks from "@/components/landing/HowItWorks";
import Features from "@/components/landing/Features";
import ParallaxCTA from "@/components/landing/ParallaxCTA";
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-[var(--bg)]">
      <Navbar />
      <Hero />
      <PainSection />
      <HowItWorks />
      <Features />
      <ParallaxCTA />

      <footer className="border-t border-[var(--border)] px-5 py-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-5 h-5 rounded bg-[var(--accent)] flex items-center justify-center flex-shrink-0">
              <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                <path d="M6 1L2 4V8L6 11L10 8V4L6 1Z" fill="black" />
              </svg>
            </div>
            <span className="text-sm font-semibold text-[var(--fg)]">DocMint</span>
          </div>
          <p className="text-xs text-[var(--muted)]">
            &copy; {new Date().getFullYear()} DocMint. MIT License.
          </p>
          <div className="flex gap-5 text-xs text-[var(--muted)]">
            <Link href="/generate" className="hover:text-[var(--fg)] transition-colors">
              App
            </Link>
            <a
              href="https://github.com"
              className="hover:text-[var(--fg)] transition-colors"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
