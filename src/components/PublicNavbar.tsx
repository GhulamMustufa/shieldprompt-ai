"use client";

import { useState } from "react";
import Link from "next/link";
import { Shield, Menu, X, ArrowRight } from "lucide-react";

export function PublicNavbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="safe-top-header sticky top-0 z-40 border-b border-slate-800/80 bg-[#090d16]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 transition hover:opacity-90"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
            <Shield className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-base font-bold tracking-tight text-white">
              ShieldPrompt
            </span>
            <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-300 ring-1 ring-sky-500/25">
              #BuildHybridAI
            </span>
          </div>
        </Link>

        {/* Center Desktop Navigation */}
        <nav
          aria-label="Public navigation"
          className="hidden md:flex items-center gap-7 text-xs font-medium text-slate-300"
        >
          <Link
            href="/how-it-works"
            className="transition hover:text-white"
          >
            How it works
          </Link>
          <Link
            href="/#why-shieldprompt"
            className="transition hover:text-white"
          >
            Features
          </Link>
          <Link
            href="/#use-cases"
            className="transition hover:text-white"
          >
            Use Cases
          </Link>
          <Link
            href="/privacy"
            className="transition hover:text-white"
          >
            Privacy
          </Link>
          <Link
            href="/about"
            className="transition hover:text-white"
          >
            About
          </Link>
          <Link
            href="/#faq"
            className="transition hover:text-white"
          >
            FAQ
          </Link>
        </nav>

        {/* Desktop Primary Action */}
        <div className="hidden sm:flex items-center gap-3">
          <Link
            href="/app"
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-md shadow-sky-500/20 transition hover:bg-sky-400"
          >
            <span>Analyze a document</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 md:hidden hover:bg-slate-800 hover:text-white"
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="border-b border-slate-800 bg-slate-950 px-4 py-5 md:hidden">
          <nav className="flex flex-col gap-3.5 text-sm font-medium text-slate-300">
            <Link
              href="/how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="transition hover:text-white"
            >
              How it works
            </Link>
            <Link
              href="/#why-shieldprompt"
              onClick={() => setMobileMenuOpen(false)}
              className="transition hover:text-white"
            >
              Features
            </Link>
            <Link
              href="/#use-cases"
              onClick={() => setMobileMenuOpen(false)}
              className="transition hover:text-white"
            >
              Use Cases
            </Link>
            <Link
              href="/privacy"
              onClick={() => setMobileMenuOpen(false)}
              className="transition hover:text-white"
            >
              Privacy
            </Link>
            <Link
              href="/about"
              onClick={() => setMobileMenuOpen(false)}
              className="transition hover:text-white"
            >
              About
            </Link>
            <Link
              href="/#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="transition hover:text-white"
            >
              FAQ
            </Link>

            <div className="pt-3 border-t border-slate-800">
              <Link
                href="/app"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-slate-950"
              >
                <span>Analyze a document</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
