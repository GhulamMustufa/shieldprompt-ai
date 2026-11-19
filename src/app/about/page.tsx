import Link from "next/link";
import {
  Sparkles,
  ArrowRight,
  Users,
  Target,
  Code2,
  ChevronDown,
} from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";

export const metadata = {
  title: "About — ShieldPrompt",
  description:
    "Learn about the mission, use cases, and technology behind ShieldPrompt.",
};

export default function AboutPage() {
  return (
    <div className="min-h-dvh bg-[#090d16] text-slate-100 selection:bg-sky-500/30 selection:text-sky-100">
      <PublicNavbar />

      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Product Mission</span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            About ShieldPrompt
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            We believe you should be able to understand complex agreements without
            giving up your private personal, financial, or confidential data.
          </p>
        </div>

        <div className="mt-12 space-y-6">
          {/* Mission */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
                <Target className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-white sm:text-lg">Our Mission</h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Millions of people sign freelance contracts, NDAs, employment letters, and medical forms
              without fully understanding the terms. Most AI tools can summarize these documents, but they
              require uploading your real name, address, bank numbers, and compensation details to remote servers.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              ShieldPrompt solves this by hiding all private details on your device first. Only anonymous,
              masked text is evaluated by AI, giving you clear insights while keeping your private data safe.
            </p>
          </section>

          {/* Who It's For */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                <Users className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-white sm:text-lg">Who ShieldPrompt Is For</h2>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs text-slate-300">
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                <strong className="text-white block mb-1">Freelancers &amp; Contractors</strong>
                Catch delayed payment terms, intellectual property ownership traps, and harsh non-competes.
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                <strong className="text-white block mb-1">Founders &amp; Startups</strong>
                Review partner NDAs, contractor agreements, and terms of service quickly before signing.
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                <strong className="text-white block mb-1">Employees &amp; Job Seekers</strong>
                Understand offer letters, equity vesting clauses, and post-employment restrictions.
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                <strong className="text-white block mb-1">Everyday Documents</strong>
                Summarize medical summaries and service contracts without leaking personal identifiers.
              </div>
            </div>
          </section>

          {/* Hackathon & Technology */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400 ring-1 ring-violet-500/30">
                <Code2 className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-white sm:text-lg">Technology &amp; Hackathon</h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Built for the <strong>Google #BuildHybridAI 2026</strong> hackathon, ShieldPrompt combines
              the official <strong>Firebase AI Logic SDK</strong> with local client-side privacy masking:
            </p>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-300 list-disc list-inside">
              <li><strong>Chrome Gemini Nano:</strong> Fast, $0.00 cloud cost on-device AI.</li>
              <li><strong>Cloud Gemini:</strong> Deep contract risk analysis for masked documents.</li>
              <li><strong>Zero Server Storage:</strong> Your unmasked documents are never stored or tracked.</li>
            </ul>
          </section>
        </div>

        {/* CTA */}
        <div className="mt-12 rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 to-slate-950 p-6 text-center sm:p-8">
          <h3 className="text-xl font-bold text-white">
            Try ShieldPrompt
          </h3>
          <p className="mt-2 text-xs text-slate-300 max-w-md mx-auto">
            Review contracts safely with sample documents or your own text.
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
