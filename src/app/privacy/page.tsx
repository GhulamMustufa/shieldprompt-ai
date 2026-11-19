import Link from "next/link";
import {
  Shield,
  ShieldCheck,
  Lock,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  ServerOff,
  EyeOff,
  Cpu,
} from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";

export const metadata = {
  title: "Privacy Architecture — ShieldPrompt",
  description:
    "A detailed, transparent breakdown of how ShieldPrompt shields your sensitive personal, financial, and medical information.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-[#090d16] text-slate-100 selection:bg-sky-500/30 selection:text-sky-100">
      <PublicNavbar />

      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Zero-Leak Architecture</span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Privacy Architecture & Security
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            We believe you shouldn&apos;t have to sacrifice your private information
            to benefit from AI. Here is the technical explanation of how ShieldPrompt
            safeguards your documents.
          </p>
        </div>

        {/* Core Principles Grid */}
        <div className="mt-12 space-y-8">
          {/* Principle 1 */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                <Lock className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-white">
                1. 100% In-RAM Local Masking
              </h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              When you paste or upload a document, ShieldPrompt scans it entirely
              inside your browser memory (RAM) using client-side TypeScript.
              Sensitive identifiers — including names, bank accounts (IBANs),
              emails, phone numbers, government IDs, and salaries — are mapped
              to generic placeholders like <code className="text-emerald-300">[PERSON_1]</code> and <code className="text-emerald-300">[ACCOUNT_1]</code>.
              The vault holding the real values stays in your browser and is
              never transmitted.
            </p>
          </section>

          {/* Principle 2 */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/30">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-white">
                2. Fail-Closed Privacy Gate
              </h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Before any cloud AI request is dispatched, our client-side gate
              (<code className="text-sky-300">verifyPrivacyBeforeCloud()</code>) performs an
              exhaustive verification on the masked text. If a single unmasked
              bank account, phone number, email, or unredacted image is detected,
              the request is hard-blocked immediately. Zero bytes leave your machine.
            </p>
          </section>

          {/* Principle 3 */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
                <ServerOff className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-white">
                3. Multimodal Image Privacy Invariant
              </h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Unlike plain text, images often contain embedded faces, stamps,
              or handwritten signatures that regex cannot redact. Because visual
              bounding-box redaction is still in development, ShieldPrompt enforces
              a strict rule: <strong>raw photos are NEVER uploaded to cloud AI</strong>.
              Attached JPEG and PNG files run strictly on-device via Chrome
              Gemini Nano.
            </p>
          </section>

          {/* Principle 4 */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400 ring-1 ring-violet-500/30">
                <EyeOff className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-white">
                4. Outbound Prompt-Injection Exfiltration Shield
              </h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Malicious contracts can attempt prompt injection to trick an AI
              model into echoing secret placeholders in a generated reply.
              ShieldPrompt&apos;s restoration engine safely restores benign names for
              on-screen reading, but <strong>strictly blocks</strong> high-sensitivity
              tokens (bank accounts, passport IDs, phones, emails) from being
              restored into outbound reply drafts.
            </p>
          </section>

          {/* Principle 5 */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30">
                <Cpu className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-white">
                5. Transparent Hybrid Routing
              </h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              ShieldPrompt gives you complete control over which model processes your
              cloaked text:
            </p>
            <ul className="mt-3 space-y-2 text-xs text-slate-300 list-disc list-inside">
              <li>
                <strong>On-Device Only:</strong> Runs strictly on your hardware
                via Chrome Gemini Nano at $0.00 cloud cost, even when offline.
              </li>
              <li>
                <strong>Prefer Cloud:</strong> Sends only cloaked text to Cloud
                Gemini (gemini-3.5-flash-lite) for deep multi-page reasoning,
                with automatic on-device fallback if connectivity is lost.
              </li>
              <li>
                <strong>Automatic (Recommended):</strong> Balances speed,
                availability, and depth automatically.
              </li>
            </ul>
          </section>
        </div>

        {/* CTA to App */}
        <div className="mt-14 rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 to-slate-950 p-6 text-center sm:p-8">
          <h3 className="text-xl font-bold text-white">
            See the privacy shield in action
          </h3>
          <p className="mt-2 text-xs text-slate-300 max-w-md mx-auto">
            Try our interactive demo with sample agreements and inspect the exact
            network payload proof yourself.
          </p>
          <div className="mt-5">
            <Link
              href="/app"
              className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-xs font-bold text-slate-950 shadow-md shadow-sky-500/20 hover:bg-sky-400"
            >
              <span>Open ShieldPrompt App</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
