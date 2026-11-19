import Link from "next/link";
import {
  Shield,
  ShieldCheck,
  Cpu,
  Cloud,
  Lock,
  ArrowRight,
  CheckCircle2,
  Check,
  AlertTriangle,
  FileText,
  Sparkles,
  Layers,
  Eye,
  FileCheck,
  Zap,
} from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";
import { FaqAccordion } from "@/components/FaqAccordion";

export const metadata = {
  title: "ShieldPrompt — Your documents. Your privacy. Smarter AI.",
  description:
    "Understand contracts, reports, and important documents with AI — while keeping your private information protected with local masking and hybrid inference.",
};

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-[#090d16] text-slate-100 selection:bg-sky-500/30 selection:text-sky-100">
      {/* SECTION A: NAVIGATION */}
      <PublicNavbar />

      <main>
        {/* SECTION B: HERO */}
        <section className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28">
          {/* Subtle Ambient Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-96 w-[40rem] -translate-x-1/2 rounded-full bg-sky-500/10 blur-3xl"
          />

          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3.5 py-1 text-xs font-semibold text-sky-300">
              <Sparkles className="h-3.5 w-3.5 text-sky-400" />
              <span>Google #BuildHybridAI 2026</span>
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-6xl sm:leading-[1.1]">
              Your documents. <br />
              Your privacy. <span className="text-sky-400">Smarter AI.</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Understand contracts, reports, and important documents with AI —
              while keeping your private details safely on your device.
            </p>

            {/* Hero CTAs */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/app"
                className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-sky-500/25 transition hover:bg-sky-400"
              >
                <span>Analyze a document</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-6 py-3.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 hover:text-white"
              >
                See how it works
              </Link>
            </div>

            {/* 3 Trust Points */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-300 sm:gap-8">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>Private details hidden on your device</span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-sky-400" />
                <span>Clear document insights</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-violet-400" />
                <span>Plain-English advice & reply drafts</span>
              </div>
            </div>

            {/* HERO VISUAL: Privacy Transformation Diagram */}
            <div className="mt-14 rounded-2xl border border-slate-800 bg-slate-950/80 p-4 shadow-2xl sm:p-6">
              <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-rose-500/70" />
                  <div className="h-3 w-3 rounded-full bg-amber-500/70" />
                  <div className="h-3 w-3 rounded-full bg-emerald-500/70" />
                  <span className="ml-2 font-mono text-xs text-slate-400">
                    Sample Freelance Contract
                  </span>
                </div>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-500/25">
                  Private & Secure on Device
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 text-left md:grid-cols-11 md:items-center">
                {/* Left: Original Private Document */}
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 md:col-span-5">
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-300">
                    <span className="flex items-center gap-1.5 text-rose-300">
                      <Lock className="h-3.5 w-3.5" />
                      Original (On Your Device)
                    </span>
                    <span className="text-[10px] text-slate-400">Stays private</span>
                  </div>
                  <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-slate-300">
{`Contractor: Sarah Chen
Email: sarah.chen.dev@gmail.com
Bank Account: MY8291004455889912
Compensation: Apex Nova will pay $12,500/mo.
Invoices paid within 90 days of approval.`}
                  </pre>
                </div>

                {/* Middle: Transformation Indicator */}
                <div className="flex flex-col items-center justify-center py-2 text-center md:col-span-1">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
                    <ArrowRight className="h-5 w-5 rotate-90 md:rotate-0" />
                  </div>
                  <span className="mt-1 text-[10px] font-bold text-sky-300">
                    Protected
                  </span>
                </div>

                {/* Right: Cloaked Version (What AI Sees) */}
                <div className="rounded-xl border border-emerald-500/30 bg-slate-900/70 p-4 md:col-span-5">
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-300">
                    <span className="flex items-center gap-1.5 text-emerald-300">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      What the AI Sees
                    </span>
                    <span className="text-[10px] text-emerald-400">Safe placeholders</span>
                  </div>
                  <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-emerald-300/90">
{`Contractor: [PERSON_1]
Email: [EMAIL_1]
Bank Account: [ACCOUNT_1]
Compensation: [COMPANY_1] will pay [MONEY_1].
Invoices paid within 90 days of approval.`}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION C: HOW IT WORKS */}
        <section
          id="how-it-works"
          className="border-t border-slate-800/80 bg-slate-950/60 py-20"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                Simple Workflow
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Three simple steps. More confidence.
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
                Get clarity on any contract or report without exposing your identity.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {/* Step 1 */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
                  <FileText className="h-6 w-6" />
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-500/20 text-xs font-bold text-sky-300">
                    1
                  </span>
                  <h3 className="text-base font-bold text-white">
                    Add your document
                  </h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Drop a file or paste your text. You can also pick from realistic
                  sample contracts with one click.
                </p>
              </div>

              {/* Step 2 */}
              <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/60 p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-300">
                    2
                  </span>
                  <h3 className="text-base font-bold text-white">
                    Private details are hidden
                  </h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Names, bank accounts, and contact details are hidden on your
                  device before any analysis happens.
                </p>
              </div>

              {/* Step 3 */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400 ring-1 ring-violet-500/30">
                  <Sparkles className="h-6 w-6" />
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-500/20 text-xs font-bold text-violet-300">
                    3
                  </span>
                  <h3 className="text-base font-bold text-white">
                    Understand your document
                  </h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Get plain-English explanations, things to double-check, and a
                  ready-to-send reply draft.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION D: WHY SHIELDPROMPT */}
        <section id="why-shieldprompt" className="py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Core Philosophy
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                AI should help you, not expose your private data.
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
                Standard AI tools make you upload sensitive files directly to cloud
                servers. ShieldPrompt changes that.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
              {/* Benefit 1 */}
              <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                  <Lock className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-white">
                  1. Private by default
                </h3>
                <p className="text-xs leading-relaxed text-slate-300">
                  Your real names, bank accounts, and contact details stay safely on
                  your computer. Only safe placeholders are used.
                </p>
              </div>

              {/* Benefit 2 */}
              <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
                  <Cpu className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-white">
                  2. Deep & smart insights
                </h3>
                <p className="text-xs leading-relaxed text-slate-300">
                  Find unfair clauses, catch hidden traps, and understand tricky
                  wording in clear everyday language.
                </p>
              </div>

              {/* Benefit 3 */}
              <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400 ring-1 ring-violet-500/30">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-white">
                  3. Next steps included
                </h3>
                <p className="text-xs leading-relaxed text-slate-300">
                  Get actionable suggestions and a polite reply draft so you can
                  respond with confidence.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION E: USE CASES */}
        <section id="use-cases" className="border-t border-slate-800/80 bg-slate-950/60 py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                Common Uses
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                One simple tool for documents that matter.
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
                Designed for freelancers, founders, job seekers, and families
                reviewing important documents.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2">
              {/* Card 1 */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">💼</span>
                  <h3 className="text-base font-bold text-white">
                    Freelance & Work Contracts
                  </h3>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-300">
                  Spot 90-day payment delays, weekend IP ownership traps, and harsh
                  non-compete rules before signing.
                </p>
              </div>

              {/* Card 2 */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">🩺</span>
                  <h3 className="text-base font-bold text-white">
                    Medical & Lab Reports
                  </h3>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-300">
                  Translate confusing medical terms into simple explanations and
                  prepare clear questions for your doctor.
                </p>
              </div>

              {/* Card 3 */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">🤝</span>
                  <h3 className="text-base font-bold text-white">
                    NDAs & Business Agreements
                  </h3>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-300">
                  Check confidentiality scope, exclusivity locks, and penalties
                  before agreeing with partners or investors.
                </p>
              </div>

              {/* Card 4 */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">✈️</span>
                  <h3 className="text-base font-bold text-white">
                    Financial & Study Documents
                  </h3>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-300">
                  Review bond penalties, work restrictions, and bank balance
                  requirements without exposing personal IDs.
                </p>
              </div>
            </div>

            <p className="mt-6 text-center text-xs text-slate-400">
              Note: ShieldPrompt is an AI assistant, not a lawyer or doctor. Please check important decisions with a professional.
            </p>
          </div>
        </section>

        {/* SECTION F: PRODUCT PREVIEW */}
        <section className="py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-violet-400">
                Inside the Application
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Experience privacy-preserving AI in action.
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
                A clean, intuitive 3-stage interface built for clarity.
              </p>
            </div>

            <div className="mt-12 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 shadow-2xl">
              <div className="border-b border-slate-800 bg-slate-950 px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                  <div className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                  <div className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                  <span className="ml-2 font-mono text-xs text-slate-400">
                    https://shieldprompt-ai.web.app/app
                  </span>
                </div>
                <Link
                  href="/app"
                  className="rounded-lg bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300 hover:bg-sky-500/25"
                >
                  Open Live App &rarr;
                </Link>
              </div>

              {/* Mock App UI Showcase */}
              <div className="p-6 space-y-6">
                {/* Stepper Preview */}
                <div className="flex items-center justify-between max-w-md mx-auto text-xs font-medium text-slate-400">
                  <span className="text-sky-400 font-bold">1. Upload</span>
                  <span>&rarr;</span>
                  <span className="text-emerald-400 font-bold">2. Review Privacy</span>
                  <span>&rarr;</span>
                  <span className="text-violet-400 font-bold">3. Insights</span>
                </div>

                {/* Sample Result Card */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-300 ring-1 ring-rose-500/35">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      HIGH RISK (95/100)
                    </span>
                    <span className="text-xs text-slate-400">
                      Live Firebase AI Logic · Cloud Gemini (gemini-3.5-flash-lite)
                    </span>
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-white">
                      This contract has extremely unfair terms that could cost you money.
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      Makes you wait 90 days to get paid, takes ownership of personal weekend projects, and restricts employment for 3 years.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2">
                    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                      <div className="flex items-center justify-between text-xs font-semibold text-white">
                        <span>Very Slow Payment</span>
                        <span className="text-rose-400 text-[10px]">HIGH</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        90-day invoice wait period after executive approval.
                      </p>
                      <div className="mt-2 rounded bg-sky-500/10 p-2 text-[11px] text-sky-200">
                        <strong>Smart Fix:</strong> Require net-15 or net-30 terms upon invoice submission.
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                      <div className="flex items-center justify-between text-xs font-semibold text-white">
                        <span>Weekend IP Claim</span>
                        <span className="text-rose-400 text-[10px]">HIGH</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Claims ownership of personal weekend open-source work.
                      </p>
                      <div className="mt-2 rounded bg-sky-500/10 p-2 text-[11px] text-sky-200">
                        <strong>Smart Fix:</strong> Limit ownership strictly to company work during paid hours.
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-center pt-2">
                  <Link
                    href="/app"
                    className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-sky-400 shadow-md shadow-sky-500/20"
                  >
                    <span>Try ShieldPrompt with your document</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION G: PRIVACY EXPLAINED */}
        <section
          id="privacy-explained"
          className="border-t border-slate-800/80 bg-slate-950/60 py-20"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Data Protection
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                See what happens to your information.
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
                Complete transparency. Here is how your information is protected at every step.
              </p>
            </div>

            {/* Pipeline Visual */}
            <div className="mt-12 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-5 md:items-center text-center">
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                  <div className="text-2xl mb-1">📄</div>
                  <div className="text-xs font-bold text-white">Your Document</div>
                  <div className="mt-1 text-[10px] text-slate-400">Stays on your computer</div>
                </div>

                <div className="text-slate-600 font-bold">&rarr;</div>

                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                  <div className="text-2xl mb-1">🔒</div>
                  <div className="text-xs font-bold text-emerald-300">Private Details Hidden</div>
                  <div className="mt-1 text-[10px] text-emerald-400">Replaced with safe labels</div>
                </div>

                <div className="text-slate-600 font-bold">&rarr;</div>

                <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-4">
                  <div className="text-2xl mb-1">☁️</div>
                  <div className="text-xs font-bold text-sky-300">Secure AI Review</div>
                  <div className="mt-1 text-[10px] text-sky-400">Reads only safe labels</div>
                </div>
              </div>

              {/* Truthful Disclosures */}
              <div className="mt-8 space-y-2.5 border-t border-slate-800 pt-6 text-xs text-slate-300">
                <div className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    <strong>Your details stay on your device:</strong> Names, bank accounts, emails, and phone numbers are hidden locally on your computer.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    <strong>AI reads safe labels only:</strong> Cloud AI only sees generic tags like <code className="text-sky-300">[PERSON_1]</code> and <code className="text-sky-300">[ACCOUNT_1]</code>.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    <strong>Photos are never uploaded:</strong> Any attached photos are reviewed strictly on your device and are never sent to cloud servers.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    <strong>Automatic safety stop:</strong> If any private detail cannot be safely hidden, cloud analysis stops immediately.
                  </span>
                </div>
              </div>

              <div className="mt-6 text-center">
                <Link
                  href="/privacy"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300"
                >
                  <span>Learn more about our Privacy Architecture</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION H: FAQ */}
        <section id="faq" className="py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                Questions & Answers
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Frequently Asked Questions
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
                Clear, honest answers about how ShieldPrompt works and how your
                privacy is handled.
              </p>
            </div>

            <div className="mt-12">
              <FaqAccordion />
            </div>
          </div>
        </section>

        {/* SECTION I: FINAL CTA */}
        <section className="border-t border-slate-800/80 bg-gradient-to-b from-slate-950 to-[#090d16] py-20">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Make better decisions about your documents.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-300">
              Start with a document. Let ShieldPrompt help you understand what
              matters while keeping your private information protected.
            </p>
            <div className="mt-8">
              <Link
                href="/app"
                className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-8 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-sky-500/25 transition hover:bg-sky-400"
              >
                <span>Analyze a document</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* SECTION J: FOOTER */}
      <PublicFooter />
    </div>
  );
}
