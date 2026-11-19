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
      "ShieldPrompt is a privacy-first hybrid document analysis platform. It helps freelancers, founders, patients, and professionals review contracts, agreements, and reports with AI without exposing sensitive personal, financial, or medical details.",
  },
  {
    question: "How does it protect my private information?",
    answer:
      "Before your document is evaluated by any cloud AI model, ShieldPrompt runs a multi-layer privacy detection pass entirely inside your browser's local RAM. Names, bank accounts, emails, phone numbers, salaries, and addresses are replaced with generic placeholders like [PERSON_1] and [ACCOUNT_1]. The original sensitive values are kept in a local browser vault and are never sent to external servers.",
  },
  {
    question: "Does my original document go to cloud AI?",
    answer:
      "No. Your raw, unmasked document never touches cloud AI servers. Only the cloaked document containing anonymous placeholders is transmitted when cloud-assisted analysis is selected. If unmasked PII or an unredacted image is detected, our fail-closed privacy gate immediately halts cloud transmission.",
  },
  {
    question: "Does ShieldPrompt work offline?",
    answer:
      "Yes. On supported Desktop Chrome browsers with Chrome Gemini Nano enabled, ShieldPrompt runs true on-device inference using the Firebase AI Logic SDK with zero network requests. If on-device Gemini Nano is not available or not yet downloaded on your device, ShieldPrompt clearly indicates this status and provides safe cloud-assisted analysis when you are connected.",
  },
  {
    question: "What types of documents can I analyze?",
    answer:
      "You can upload or paste freelance contracts, non-disclosure agreements (NDAs), employment contracts, medical lab summaries, visa applications, invoices, and general agreements. You can also attach JPEG and PNG images for strictly on-device inspection via Gemini Nano (cloud uploads of raw images are disabled for privacy).",
  },
  {
    question: "Is ShieldPrompt a replacement for a lawyer?",
    answer:
      "No. ShieldPrompt is designed as a document comprehension and risk identification assistant for educational and informational purposes. It highlights potentially unfair clauses and suggests discussion points, but it does not provide formal legal, medical, or financial counsel.",
  },
  {
    question: "Can I see which information was hidden?",
    answer:
      "Yes! ShieldPrompt gives you complete visibility. You can inspect the exact list of shielded details grouped by category (Names, Banking, Contact, Companies), review uncertain items, and toggle a side-by-side comparison between your original text and the cloaked version that AI sees.",
  },
  {
    question: "How does AI process my document?",
    answer:
      "ShieldPrompt uses Firebase AI Logic Hybrid Inference. It evaluates the cloaked document against key legal or contractual risks, generates plain-English explanations of complex clauses, suggests actionable contract fixes, and drafts a polite, professionally worded response — all while ensuring sensitive tokens are shielded from exfiltration.",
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
