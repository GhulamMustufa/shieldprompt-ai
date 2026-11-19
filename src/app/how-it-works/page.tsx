import Link from "next/link";
import {
  Shield,
  ShieldCheck,
  Cpu,
  Cloud,
  ArrowRight,
  Sparkles,
  FileText,
  Lock,
  Layers,
  CheckCircle2,
  Code2,
} from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";

export const metadata = {
  title: "How It Works — ShieldPrompt",
  description:
    "Explore the step-by-step hybrid architecture of ShieldPrompt combining Chrome Gemini Nano and Cloud Gemini via Firebase AI Logic.",
};

export default function HowItWorksPage() {
  return (
    <div className="min-h-dvh bg-[#090d16] text-slate-100 selection:bg-sky-500/30 selection:text-sky-100">
      <PublicNavbar />

      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
            <Layers className="h-3.5 w-3.5" />
            <span>Technical Architecture</span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            How ShieldPrompt Works
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            ShieldPrompt bridges on-device privacy with cloud reasoning depth. Here
            is the step-by-step journey of a document through our hybrid pipeline.
          </p>
        </div>

        {/* 5 Architectural Stages */}
        <div className="mt-12 space-y-8">
          {/* Stage 1 */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/20 text-xs font-bold text-sky-300">
                1
              </span>
              <h2 className="text-lg font-bold text-white">
                Document Ingestion (Browser RAM Only)
              </h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Your document is loaded into browser memory via text paste, drag-and-drop
              upload, or sample selection. It is never stored in persistent cloud
              databases or telemetry streams.
            </p>
          </div>

          {/* Stage 2 */}
          <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-xs font-bold text-emerald-300">
                2
              </span>
              <h2 className="text-lg font-bold text-white">
                Multi-Layer Masking & Human Review
              </h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              A comprehensive regex engine detects personal names, emails,
              phone numbers, government IDs, bank accounts (IBANs), and currency
              values. Secondary propagation ensures that if &ldquo;Sarah Chen&rdquo;
              is identified, all instances across the text receive the exact same
              token (<code className="text-emerald-300">[PERSON_1]</code>). Uncertain terms are surfaced
              for 1-click user review.
            </p>
          </div>

          {/* Stage 3 */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/20 text-xs font-bold text-sky-300">
                3
              </span>
              <h2 className="text-lg font-bold text-white">
                Fail-Closed Privacy Gate
              </h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Before calling any cloud endpoint, <code className="text-sky-300">verifyPrivacyBeforeCloud()</code> verifies
              that zero residual unmasked identifiers or unredacted photos remain.
              If a violation is found, cloud requests are hard-blocked, keeping
              your machine completely sealed.
            </p>
          </div>

          {/* Stage 4 */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/20 text-xs font-bold text-violet-300">
                4
              </span>
              <h2 className="text-lg font-bold text-white">
                Firebase AI Logic Hybrid Inference
              </h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              The official Firebase AI Logic SDK (<code className="text-violet-300">@firebase/ai</code>) routes
              the cloaked text to the optimal engine based on your selected mode:
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                <div className="flex items-center gap-1.5 font-bold text-emerald-400">
                  <Cpu className="h-4 w-4" />
                  <span>On-Device (Chrome Gemini Nano)</span>
                </div>
                <p className="mt-1.5 text-slate-400 leading-relaxed">
                  Processes text locally on supported Chrome hardware with zero
                  cloud latency, zero cloud cost, and true offline capability.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                <div className="flex items-center gap-1.5 font-bold text-sky-400">
                  <Cloud className="h-4 w-4" />
                  <span>Cloud Gemini (3.5 Flash-Lite)</span>
                </div>
                <p className="mt-1.5 text-slate-400 leading-relaxed">
                  Deep multi-page reasoning on cloaked text via Google&apos;s latest
                  high-speed model with App Check attestation and Remote Config overrides.
                </p>
              </div>
            </div>
          </div>

          {/* Stage 5 */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/20 text-xs font-bold text-sky-300">
                5
              </span>
              <h2 className="text-lg font-bold text-white">
                Safe Local Restoration & Negotiation Draft
              </h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Findings and risk scores are delivered in structured JSON. The
              application restores real names locally on your screen so you can
              read comfortably. For the suggested polite reply, an outbound
              prompt-injection guard withholds bank accounts, passport IDs, and
              phone numbers to guarantee zero accidental leakage during copy-paste.
            </p>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-14 rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 to-slate-950 p-6 text-center sm:p-8">
          <h3 className="text-xl font-bold text-white">
            Ready to experience the hybrid workflow?
          </h3>
          <p className="mt-2 text-xs text-slate-300 max-w-md mx-auto">
            Try a contract or medical report in our live demo workspace.
          </p>
          <div className="mt-5">
            <Link
              href="/app"
              className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-xs font-bold text-slate-950 shadow-md shadow-sky-500/20 hover:bg-sky-400"
            >
              <span>Launch ShieldPrompt Workspace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
