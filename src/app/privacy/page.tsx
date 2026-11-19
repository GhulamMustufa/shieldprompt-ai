import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  ArrowRight,
  AlertTriangle,
  ServerOff,
  EyeOff,
  Cpu,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";

export const metadata = {
  title: "Privacy Architecture — ShieldPrompt",
  description:
    "How ShieldPrompt keeps your sensitive personal, financial, and confidential details protected on your device.",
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
            Privacy First. Always.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            You shouldn&apos;t have to surrender your personal data to understand a document.
            Here is how ShieldPrompt keeps your sensitive information safe on your device.
          </p>
        </div>

        {/* 4 Clear Trust Pillars */}
        <div className="mt-12 space-y-6">
          {/* Pillar 1 */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white sm:text-lg">
                  1. Private details stay on your device
                </h2>
                <p className="text-xs text-slate-400">Your real information is never sent to external servers.</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              When you paste or upload a document, ShieldPrompt instantly spots private details — like
              names, bank account numbers, emails, phone numbers, and compensation amounts — entirely
              within your web browser. It swaps them for safe tags like <code className="text-emerald-300">[PERSON_1]</code> and <code className="text-emerald-300">[ACCOUNT_1]</code>.
            </p>
          </section>

          {/* Pillar 2 */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/30">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white sm:text-lg">
                  2. Automatic safety lock before cloud calls
                </h2>
                <p className="text-xs text-slate-400">Zero data leaves if any private detail is still visible.</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Before anything touches cloud AI, an automated security check verifies that no real names,
              accounts, or phone numbers remain. If even one private detail is detected, the cloud request
              stops immediately. Zero private bytes leave your computer.
            </p>
          </section>

          {/* Pillar 3 */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
                <ServerOff className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white sm:text-lg">
                  3. Photos never upload to the cloud
                </h2>
                <p className="text-xs text-slate-400">Attached images are processed strictly on your computer.</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Photos often include faces, signatures, or official stamps that are hard to hide completely.
              For your safety, ShieldPrompt never uploads your document photos to cloud AI. Image review
              runs 100% on-device using Chrome Gemini Nano.
            </p>
          </section>

          {/* Pillar 4 */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400 ring-1 ring-violet-500/30">
                <EyeOff className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white sm:text-lg">
                  4. Safe replies that don&apos;t leak secrets
                </h2>
                <p className="text-xs text-slate-400">Bank accounts and IDs are kept out of generated replies.</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              When the AI generates a suggested negotiation reply, ShieldPrompt restores benign names on
              your screen so it reads naturally, but intentionally leaves out sensitive details like bank
              account numbers and government IDs so you never accidentally paste secrets into an email.
            </p>
          </section>
        </div>

        {/* Collapsible Technical Details for Judges / Developers */}
        <div className="mt-10">
          <details className="group rounded-2xl border border-slate-800 bg-slate-900/40 p-5 transition">
            <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-slate-300 hover:text-white">
              <span className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-sky-400" />
                Technical Specifications &amp; Security Proof (For Judges &amp; Engineers)
              </span>
              <ChevronDown className="h-4 w-4 text-slate-400 transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <div className="mt-4 border-t border-slate-800/80 pt-4 text-xs leading-relaxed text-slate-300 space-y-3">
              <p>
                <strong>In-RAM Masking:</strong> Client-side TypeScript pipeline matches and replaces PII tokens
                (names, IBANs, phone numbers, emails, currency) into deterministic placeholders.
              </p>
              <p>
                <strong>Fail-Closed Privacy Gate:</strong> <code className="text-sky-300">verifyPrivacyBeforeCloud()</code> enforces
                zero raw PII bytes and zero unredacted images before calling the Firebase AI Logic SDK.
              </p>
              <p>
                <strong>Firebase AI Logic:</strong> Uses official <code className="text-violet-300">@firebase/ai</code> SDK with support
                for Chrome Gemini Nano (on-device) and Cloud Gemini (gemini-3.5-flash-lite) with App Check attestation.
              </p>
              <p>
                <strong>Zero Server Storage:</strong> Unmasked document text is never saved to cookies, localStorage, or remote databases.
              </p>
            </div>
          </details>
        </div>

        {/* CTA to App */}
        <div className="mt-12 rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 to-slate-950 p-6 text-center sm:p-8">
          <h3 className="text-xl font-bold text-white">
            See the privacy shield in action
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
