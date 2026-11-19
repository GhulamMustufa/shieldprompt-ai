import Link from "next/link";
import {
  FileText,
  Lock,
  Sparkles,
  ArrowRight,
  Cpu,
  Cloud,
  Layers,
  ChevronDown,
} from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";

export const metadata = {
  title: "How It Works — ShieldPrompt",
  description:
    "See how ShieldPrompt analyzes documents safely in three simple steps.",
};

export default function HowItWorksPage() {
  return (
    <div className="min-h-dvh bg-[#090d16] text-slate-100 selection:bg-sky-500/30 selection:text-sky-100">
      <PublicNavbar />

      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
            <Layers className="h-3.5 w-3.5" />
            <span>Simple 3-Step Process</span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            How ShieldPrompt Works
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Understand any contract or report in three simple steps — with your private details
            safely protected on your device.
          </p>
        </div>

        {/* 3 Clear User Steps */}
        <div className="mt-12 space-y-6">
          {/* Step 1 */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/20 text-xs font-bold text-sky-300">
                1
              </span>
              <div>
                <h2 className="text-base font-bold text-white sm:text-lg">
                  Add your document
                </h2>
                <p className="text-xs text-slate-400">Paste text or upload a file. Nothing is sent to servers yet.</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Paste your contract text, drop a file, or choose from realistic templates like freelance
              agreements, NDAs, or medical summaries. Your document loads only in your browser.
            </p>
          </div>

          {/* Step 2 */}
          <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-xs font-bold text-emerald-300">
                2
              </span>
              <div>
                <h2 className="text-base font-bold text-white sm:text-lg">
                  Private details are hidden
                </h2>
                <p className="text-xs text-slate-400">Names, bank accounts, emails, and amounts are safely masked.</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              ShieldPrompt instantly replaces confidential information with tags like <code className="text-emerald-300">[PERSON_1]</code> and <code className="text-emerald-300">[ACCOUNT_1]</code>.
              You can review everything that was hidden and even compare before-and-after versions.
            </p>
          </div>

          {/* Step 3 */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/20 text-xs font-bold text-sky-300">
                3
              </span>
              <div>
                <h2 className="text-base font-bold text-white sm:text-lg">
                  Understand your document
                </h2>
                <p className="text-xs text-slate-400">Get a plain-English summary, risk warnings, and a ready-to-send reply.</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              AI reviews the safe, masked document. You get clear explanations of unfair clauses, practical
              fixes, and a polite draft to negotiate better terms — with zero confidential data exposed.
            </p>
          </div>
        </div>

        {/* Collapsible Hybrid AI Deep Dive */}
        <div className="mt-10">
          <details className="group rounded-2xl border border-slate-800 bg-slate-900/40 p-5 transition">
            <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-slate-300 hover:text-white">
              <span className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-sky-400" />
                Hybrid AI Engine: On-Device + Cloud (For Developers &amp; Judges)
              </span>
              <ChevronDown className="h-4 w-4 text-slate-400 transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <div className="mt-4 border-t border-slate-800/80 pt-4 text-xs leading-relaxed text-slate-300 space-y-3">
              <p>
                ShieldPrompt uses the official <strong>Firebase AI Logic SDK</strong> (<code className="text-violet-300">@firebase/ai</code>)
                to provide intelligent hybrid routing:
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1">
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-400">
                    <Cpu className="h-3.5 w-3.5" />
                    <span>On-Device (Chrome Gemini Nano)</span>
                  </div>
                  <p className="mt-1 text-slate-400">
                    Runs locally on compatible Chrome browsers. Operates with zero network latency, zero cloud costs, and true offline capability.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                  <div className="flex items-center gap-1.5 font-bold text-sky-400">
                    <Cloud className="h-3.5 w-3.5" />
                    <span>Cloud AI (Gemini 2.5 Flash Lite)</span>
                  </div>
                  <p className="mt-1 text-slate-400">
                    Processes the verified masked document for multi-page agreements, returning high-depth risk audits and negotiation guidance.
                  </p>
                </div>
              </div>
              <p className="pt-2 text-slate-400">
                In addition, our client-side fail-closed privacy gate guarantees that zero raw personal identifiable data leaves the browser.
              </p>
            </div>
          </details>
        </div>

        {/* CTA */}
        <div className="mt-12 rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 to-slate-950 p-6 text-center sm:p-8">
          <h3 className="text-xl font-bold text-white">
            Ready to test your first document?
          </h3>
          <p className="mt-2 text-xs text-slate-300 max-w-md mx-auto">
            Try a sample contract or paste your own document.
          </p>
          <div className="mt-5">
            <Link
              href="/app"
              className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-xs font-bold text-slate-950 shadow-md shadow-sky-500/20 hover:bg-sky-400"
            >
              <span>Try ShieldPrompt Now</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
