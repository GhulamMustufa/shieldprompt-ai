# ShieldPrompt — UX & Content Simplification Implementation Plan

**Date:** November 19, 2026  
**Status:** **READY FOR EXECUTION**  
**Strategy Document:** Follows [`UX_SIMPLIFICATION_AUDIT.md`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/UX_SIMPLIFICATION_AUDIT.md)

---

## Priority Framework (P0 / P1 / P2)

### P0 — Core Workflow, Primary Actions & Privacy Clarity (Highest Impact)
These items directly determine whether a user can complete their task without confusion or hesitation.

1. **P0-1: Streamline Stage 2 Primary Action in [`src/app/app/page.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/app/page.tsx)**
   - *Problem:* Dual competing action buttons (`Quick Local Summary` vs `Deep Safe Audit`) cause decision fatigue.
   - *Fix:* Replace with **one single, obvious primary action**: `Analyze Document →`.
   - *Subtle Choice:* Provide an inline segmented pill ("Automatic (Recommended)", "Fast Local Only", "Deep Cloud Analysis") defaulting to Automatic.
2. **P0-2: Rewrite Jargon & Reassure in Stage 1 Upload**
   - *Problem:* Photo upload box has a defensive security warning about missing visual redaction.
   - *Fix:* Replace with friendly, confident copy: *"Photos stay 100% on your device. They are never sent to cloud servers."*
   - Change button from *"Protect Details & Continue →"* to *"Review Private Details →"*.
3. **P0-3: Declutter Stage 3 Results Header**
   - *Problem:* Shows raw latency (`11403ms`), mode enum, streaming byte counts, and inference source in the main header.
   - *Fix:* Show only the human-friendly outcome: e.g., `High Risk · 3 things to check` + 1-sentence summary.
   - Move all telemetry (latency, model name, streaming count, wire payload) into the collapsible "Developer & Hackathon Proof" drawer.
4. **P0-4: Guarantee Zero Regressions to Security & AI Invariants**
   - Retain `privacy-vault.ts`, `hybrid-router.ts`, `firebase-ai-client.ts`, `local-hybrid-fallback.ts`.
   - Preserve all 4 Firebase `InferenceMode`s, live Gemini Nano Prompt API, Cloud Gemini, and the fail-closed privacy gate.

---

### P1 — Text-Heavy Pages, Information Density & Inconsistent Language (High Impact)
These items reduce reading fatigue and make the entire platform effortless to scan.

1. **P1-1: Public Landing Page Simplification ([`src/app/page.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx))**
   - Shorten Hero headline & subtitle (cut technical terms like "hybrid inference").
   - Redesign Hero visual comparison card so it can be scanned in 2 seconds.
   - Shorten the "Three simple steps" text.
   - Rewrite the 4 Use Case cards with simple, conversational English.
   - Consolidate Privacy Section into 3 high-contrast, clean cards.
2. **P1-2: FAQ Accordion Rewriting ([`src/components/FaqAccordion.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/components/FaqAccordion.tsx))**
   - Cut every FAQ answer from ~80 words down to ~35 words.
   - Use direct, conversational, jargon-free English.
3. **P1-3: Privacy Architecture Page Refresh ([`src/app/privacy/page.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/privacy/page.tsx))**
   - Transform dense paragraphs into 4 clear, well-spaced trust pillars.
   - Move code snippets and regex specifications into an expandable "Technical Architecture Details" drawer.
4. **P1-4: How It Works Page Simplification ([`src/app/how-it-works/page.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/how-it-works/page.tsx))**
   - Turn 5 complex engineering stages into 3 intuitive user steps:
     1. Add your document.
     2. Private details are hidden locally.
     3. Get clear explanations & a suggested reply.
   - Keep advanced hybrid engine mechanics in a collapsible section.
5. **P1-5: About Page Simplification ([`src/app/about/page.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/about/page.tsx))**
   - Trim long paragraphs into clean, scannable statements.
   - Make the 4 audience personas crisp and relatable.

---

### P2 — Secondary Visual Polish, Layout Breathing Room & Mobile Ergonomics (Refinement)
These items elevate the feel to a calm, modern, world-class SaaS application.

1. **P2-1: Spacing & Border Reduction across [`src/app/app/page.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/app/page.tsx)**
   - Reduce nested borders: let subtle background contrast (`bg-slate-900/40` vs `bg-slate-950`) provide visual grouping.
   - Increase breathing room between stages and card groups (from `mt-4` to `mt-6` / `gap-4` to `gap-6`).
   - Clean up finding cards with clear "Issue" and "How to fix" sections.
2. **P2-2: Mobile Responsive Ergonomics**
   - Check sample selector pills on mobile (ensure horizontal scroll or 2x2 grid without wrapping cutoffs).
   - Ensure the side-by-side document comparison renders cleanly in tabs ("Original" vs "Safe Masked") on viewports `< 768px`.
   - Ensure all touch targets are at least 44x44px.
3. **P2-3: Pitch Deck Alignment ([`public/slides.html`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/public/slides.html))**
   - Keep interactive mode simulation clear and concise.
   - Verify all links and copy reflect the simplified language system.

---

## Sequential Implementation Roadmap

```
Step 1: P0 Workflow Simplification in /app/page.tsx
  ├─ Consolidate dual buttons into single "Analyze Document →" action
  ├─ Rephrase Stage 1 photo warning & upload instructions
  └─ Declutter Stage 3 header (move telemetry to collapsible drawer)

Step 2: P1 Marketing & Content Simplification
  ├─ Rewrite Landing Page (src/app/page.tsx)
  ├─ Rewrite FAQ Accordion (src/components/FaqAccordion.tsx)
  ├─ Rewrite Privacy Page (src/app/privacy/page.tsx)
  ├─ Rewrite How It Works (src/app/how-it-works/page.tsx)
  └─ Rewrite About Page (src/app/about/page.tsx)

Step 3: P2 Visual Polish, Mobile Layouts & Dialogs
  ├─ Polish FirebaseConfigDialog.tsx (simplified instructions)
  ├─ Optimize mobile responsive behavior & card padding
  └─ Update Pitch Deck (public/slides.html) if needed

Step 4: Comprehensive Validation
  ├─ Run Vitest suite: verify 26/26 tests pass
  ├─ Run Next.js build: verify static export succeeds for all routes
  ├─ Verify HTTP 200 OK across all routes
  └─ Author UX_SIMPLIFICATION_IMPLEMENTATION_REPORT.md
```
