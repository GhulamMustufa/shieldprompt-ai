"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

interface FaqItem {
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    question: "What is ShieldPrompt?",
    answer:
      "ShieldPrompt is a private document assistant. It helps you review contracts, agreements, and reports with AI while keeping your personal, financial, and confidential details protected on your own device.",
  },
  {
    question: "How does it protect my private details?",
    answer:
      "Before your document is analyzed, ShieldPrompt finds names, bank numbers, emails, and amounts entirely on your device. It replaces them with safe tags like [PERSON_1] and [ACCOUNT_1]. Your real details stay on your computer.",
  },
  {
    question: "Does my original document go to cloud AI?",
    answer:
      "No. Your original, unedited document never leaves your computer. If you choose cloud analysis, only the safe version with placeholder tags is sent. If any private detail is still visible, the upload stops automatically.",
  },
  {
    question: "Does ShieldPrompt work without internet?",
    answer:
      "Yes. On supported Chrome browsers, ShieldPrompt runs AI completely on your device with no internet connection. When offline, your documents are analyzed locally at zero cost.",
  },
  {
    question: "What kinds of documents can I check?",
    answer:
      "You can check freelance contracts, non-disclosure agreements (NDAs), employment letters, invoices, and medical summaries. You can paste text, upload files, or test with our sample documents.",
  },
  {
    question: "Does this replace a lawyer?",
    answer:
      "No. ShieldPrompt helps you spot common risks and understand complex wording in simple English. It is an educational tool to help you ask better questions, not official legal advice.",
  },
  {
    question: "Can I see what information was hidden?",
    answer:
      "Yes. You can see every detected name, email, phone number, and account number. You can also view a side-by-side comparison of your original document and the protected version.",
  },
  {
    question: "How does the AI help me?",
    answer:
      "ShieldPrompt highlights unfair clauses, explains tricky terms in plain English, suggests simple fixes, and drafts a polite reply you can send back to negotiate better terms.",
  },
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {FAQS.map((faq, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={faq.question}
            className="rounded-2xl border border-slate-800 bg-slate-900/60 transition"
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 p-5 text-left text-sm font-semibold text-white hover:text-sky-300"
              aria-expanded={isOpen}
            >
              <span>{faq.question}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                  isOpen ? "rotate-180 text-sky-400" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-slate-800/80 px-5 pt-3 pb-5 text-xs leading-relaxed text-slate-300">
                {faq.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
