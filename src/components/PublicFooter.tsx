import Link from "next/link";
import { Shield, Sparkles } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950 py-12 text-slate-400">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Brand & Mission */}
          <div className="space-y-3 md:col-span-1">
            <Link href="/" className="flex items-center gap-2 text-white">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
                <Shield className="h-4 w-4" />
              </div>
              <span className="font-bold tracking-tight">ShieldPrompt</span>
            </Link>
            <p className="text-xs leading-relaxed text-slate-400">
              Your documents. Your privacy. Smarter AI. Detects and shields personal
              data on your device before hybrid analysis.
            </p>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Sparkles className="h-3 w-3 text-sky-400" />
              <span>Built for Google #BuildHybridAI 2026</span>
            </div>
          </div>

          {/* Product Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Product
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/app" className="transition hover:text-white">
                  Document Analysis App
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="transition hover:text-white">
                  How Hybrid AI Works
                </Link>
              </li>
              <li>
                <Link href="/#why-shieldprompt" className="transition hover:text-white">
                  Core Features
                </Link>
              </li>
              <li>
                <Link href="/#use-cases" className="transition hover:text-white">
                  Document Use Cases
                </Link>
              </li>
              <li>
                <a
                  href="/slides.html"
                  target="_blank"
                  rel="noreferrer"
                  className="transition hover:text-white"
                >
                  Interactive Pitch Slides &rarr;
                </a>
              </li>
            </ul>
          </div>

          {/* Privacy & Trust */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Privacy & Trust
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/privacy" className="transition hover:text-white">
                  Privacy Architecture
                </Link>
              </li>
              <li>
                <Link href="/#privacy-explained" className="transition hover:text-white">
                  Data Flow Diagram
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="transition hover:text-white">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <span className="inline-block rounded bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-400 ring-1 ring-emerald-500/25">
                  100% In-RAM Local Masking
                </span>
              </li>
            </ul>
          </div>

          {/* About & Technical */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Platform & Tech
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/about" className="transition hover:text-white">
                  About ShieldPrompt
                </Link>
              </li>
              <li>
                <span className="text-slate-400">Firebase AI Logic SDK</span>
              </li>
              <li>
                <span className="text-slate-400">Chrome Gemini Nano</span>
              </li>
              <li>
                <span className="text-slate-400">Cloud Gemini 3.5 Flash-Lite</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Disclaimer & Copyright */}
        <div className="mt-10 border-t border-slate-900 pt-6 text-[11px] leading-relaxed text-slate-400">
          <p>
            <strong>Disclaimer:</strong> ShieldPrompt provides AI-assisted document
            and contract analysis for educational and informational purposes only. It
            does not provide legal, financial, or medical advice and does not replace
            consultation with qualified professionals.
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span>&copy; {new Date().getFullYear()} ShieldPrompt. All rights reserved.</span>
            <span className="text-slate-400">Privacy-First Hybrid AI Architecture</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
