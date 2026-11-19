import Link from "next/link";
import {
  Shield,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Users,
  Target,
  Code2,
  FileCheck,
} from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";

export const metadata = {
  title: "About — ShieldPrompt",
  description:
    "Learn about the mission, creators, and technology behind ShieldPrompt — built for Google #BuildHybridAI 2026.",
};

export default function AboutPage() {
  return (
    <div className="min-h-dvh bg-[#090d16] text-slate-100 selection:bg-sky-500/30 selection:text-sky-100">
      <PublicNavbar />

      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Product Information</span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            About ShieldPrompt
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            ShieldPrompt was designed with a single conviction: artificial intelligence
            should empower people to understand complex documents without forcing them
            to surrender their private personal, financial, or medical data.
          </p>
        </div>

        <div className="mt-12 space-y-8">
          {/* Mission */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
                <Target className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-white">Our Mission</h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Every day, millions of people sign freelance agreements, NDAs,
              employment contracts, and medical intake forms without fully understanding
              the risks. Traditional AI tools offer quick summaries, but at an unacceptable
              cost: pasting your home address, salary, bank account number, or patient ID
              into third-party cloud prompts.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              ShieldPrompt proves that privacy and intelligence are not mutually exclusive.
              By running deterministic multi-layer privacy masking inside your browser RAM
              and routing only anonymous placeholders through Firebase AI Logic, you get
              deep, actionable insights with verifiable zero-leak protection.
            </p>
          </section>

          {/* Target Audience */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                <Users className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-white">Who ShieldPrompt Is Built For</h2>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs text-slate-300">
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                <strong className="text-white block mb-1">Freelancers & Contractors</strong>
                Catch 90-day payment delays, unilateral termination traps, and overreaching weekend intellectual property claims.
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                <strong className="text-white block mb-1">Founders & Small Businesses</strong>
                Review acquisition NDAs, investor exclusivity periods, and harsh liquidated damages before signing.
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                <strong className="text-white block mb-1">Employees & Students</strong>
                Understand non-compete clauses, visa conditions, and tuition bond service lock-ins in plain English.
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                <strong className="text-white block mb-1">Patients & Families</strong>
                Decipher medical terminology and organize informed questions for doctors without leaking health IDs or names.
              </div>
            </div>
          </section>

          {/* Technology Stack */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400 ring-1 ring-violet-500/30">
                <Code2 className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-white">Technology Stack & Hackathon</h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Built for the <strong>Google #BuildHybridAI 2026</strong> competition,
              ShieldPrompt leverages the official <strong>Firebase AI Logic SDK</strong> (<code className="text-violet-300">firebase@13.4.0</code> / <code className="text-violet-300">@firebase/ai@3.1.0</code>).
              It demonstrates genuine hybrid AI across all four official inference modes:
            </p>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-300 list-disc list-inside">
              <li><strong>Chrome Gemini Nano:</strong> Local, low-latency, $0.00 cloud cost on-device AI.</li>
              <li><strong>Cloud Gemini 3.5 Flash-Lite:</strong> Comprehensive multi-page reasoning in the cloud.</li>
              <li><strong>Firebase App Check & Remote Config:</strong> Enterprise-grade attestation and live model configuration.</li>
              <li><strong>Next.js 15 + React 19 + Tailwind CSS:</strong> High-speed, responsive, accessible web application.</li>
            </ul>
          </section>
        </div>

        {/* CTA */}
        <div className="mt-14 rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 to-slate-950 p-6 text-center sm:p-8">
          <h3 className="text-xl font-bold text-white">
            Experience ShieldPrompt Today
          </h3>
          <p className="mt-2 text-xs text-slate-300 max-w-md mx-auto">
            Test our live workspace with realistic contracts or paste your own document.
          </p>
          <div className="mt-5">
            <Link
              href="/app"
              className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-xs font-bold text-slate-950 shadow-md shadow-sky-500/20 hover:bg-sky-400"
            >
              <span>Launch Document Analyzer</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
