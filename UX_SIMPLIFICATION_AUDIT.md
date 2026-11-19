# ShieldPrompt — Comprehensive UX & Content Simplification Audit

**Audit Date:** November 19, 2026  
**Project:** ShieldPrompt AI (`#BuildHybridAI 2026`)  
**Auditor Roles:** Principal SaaS UX Designer, UX Researcher, Content Designer, Accessibility Specialist & Senior Frontend Engineer  
**Core Directive:** *"Make everything as simple as possible without removing useful information."*

---

## 1. Discovered Pages, Routes & Component Inventory

The platform comprises **6 primary user routes** and **5 core shared interactive components**:

| Route / Component | File Path | Primary Audience | Main User Goal |
|---|---|---|---|
| **Public Landing Page** (`/`) | [`src/app/page.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx) | First-time visitors, non-technical users, judges | Understand value proposition within 5 seconds and click "Analyze a document". |
| **Analysis Workspace** (`/app/`) | [`src/app/app/page.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/app/page.tsx) | End users reviewing sensitive documents | Upload document &rarr; review masked details &rarr; inspect risks &rarr; copy suggested reply. |
| **Privacy Architecture** (`/privacy/`) | [`src/app/privacy/page.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/privacy/page.tsx) | Security-conscious users, evaluators | Understand why their data cannot leak without reading dense code. |
| **How It Works** (`/how-it-works/`) | [`src/app/how-it-works/page.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/how-it-works/page.tsx) | Curious users, technical evaluators | See how on-device AI + cloud AI collaborate simply. |
| **About Page** (`/about/`) | [`src/app/about/page.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/about/page.tsx) | General audience, journalists, judges | Understand the project mission, target users, and hackathon background. |
| **Pitch Deck** (`/slides.html`) | [`public/slides.html`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/public/slides.html) | Hackathon judges, presentation reviewers | 6-slide executive overview with interactive mode demos. |
| **Public Header** | [`src/components/PublicNavbar.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/components/PublicNavbar.tsx) | All visitors on marketing pages | Fast, frictionless navigation and single primary CTA. |
| **Public Footer** | [`src/components/PublicFooter.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/components/PublicFooter.tsx) | All visitors on marketing pages | Secondary navigation, platform tech stack, legal disclaimers. |
| **FAQ Accordion** | [`src/components/FaqAccordion.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/components/FaqAccordion.tsx) | Undecided visitors needing quick answers | Get rapid, jargon-free answers to 8 common questions. |
| **Firebase Config Modal** | [`src/components/FirebaseConfigDialog.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/components/FirebaseConfigDialog.tsx) | Advanced users / evaluators testing API keys | Connect custom Firebase / Gemini API credentials without confusion. |
| **PWA Install Button** | [`src/components/InstallPwaButton.tsx`](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/components/InstallPwaButton.tsx) | Desktop & mobile web users | Install offline application to home screen / dock with one click. |

---

## 2. In-Depth Usability & Content Audit by Page

### Page 1: Public Landing Page (`/`)
- **Current Issues:**
  1. *Hero text is too long and technical:* The subtitle includes "hybrid inference", "on-device masking", and complex descriptions.
  2. *Hero transformation visual is dense:* Contains 8 different text labels, regex token mentions, and technical explanations inside small boxes.
  3. *Repetitive explanations:* The concept of "in-browser RAM masking" is repeated 7 times across the landing page in different variations.
  4. *Visual clutter in Use Cases:* 4 cards packed with heavy legal terminology ("unilateral termination", "liquidated damages", "tuition bond service lock-ins").
  5. *Dense Privacy section:* 5 horizontal pipeline steps plus 4 long bullet points with duplicate information.
- **Recommended Fixes:**
  - Shorten hero subtitle to 14 words: *"Understand contracts, agreements, and reports with AI — while keeping your private details safely on your device."*
  - Simplify the Hero comparison into a clean, intuitive card comparison (Before: Real document with highlighted name & bank account &rarr; After: Safe document with `[Name]` and `[Bank Account]`).
  - Turn Use Cases into punchy, real-world examples in plain English.
  - Consolidate Privacy highlights into 3 clear cards with minimal text.

---

### Page 2: Application Workspace (`/app/`)
- **Current Issues:**
  1. *Dual competing primary actions in Stage 2:* The user is presented with two large buttons: `Quick Local Summary (Free, On-Device)` and `Deep Safe Audit (Hybrid)`. Non-technical users do not know which to click, causing decision paralysis.
  2. *Intimidating photo upload warning:* *"Cloud image uploads are disabled until verified visual redaction is built. Attached JPEG/PNG files run strictly on-device (Chrome Gemini Nano) and never leave your browser."* This reads like a security bug notice rather than a feature.
  3. *Technical metadata overload on Results (Stage 3):* The top risk banner displays `HIGH RISK (95/100)`, `Live Firebase AI Logic · Cloud (gemini-3.5-flash-lite)`, `11403ms`, `Mode: PREFER_IN_CLOUD`, `Source: in_cloud`, `Streamed 1926 chars` all at once to a casual user.
  4. *Too many borders and nested cards:* Each finding card has high contrast borders, tags, severity pills, explanations, and fixes packed closely together.
  5. *Advanced Settings exposure:* While collapsible, the drawer uses technical enum names like `PREFER_IN_CLOUD` and `ONLY_ON_DEVICE` instead of user-friendly terms like "Automatic (Recommended)" and "On-Device Only (Offline)".
- **Recommended Fixes:**
  - Stage 2: Provide **ONE single, obvious primary action**: `Analyze Document →`. Allow users to toggle "Fast Local" or "Deep Cloud" via a simple, subtle switch or segmented control, defaulting to "Automatic".
  - Stage 1: Replace the scary photo warning with a friendly, reassuring note: *"Photos stay 100% on your device. They are never sent to cloud servers."*
  - Stage 3: Clean up the results header. Show only: Overall Risk Score (e.g. `High Risk · 3 things to check`) and a clean summary. Move latency (`11403ms`), inference source, and character counts into the collapsible developer section.
  - Simplify findings into clean, scannable cards with a clear "Issue" and "Suggested Fix".

---

### Page 3: Privacy Architecture (`/privacy/`)
- **Current Issues:**
  1. Long paragraphs (100–120 words per principle) with dense technical sentences.
  2. Code-level references (`verifyPrivacyBeforeCloud()`, regex propagation) presented as core narrative.
  3. Repetitive statements about RAM memory and zero bytes leaving the computer.
- **Recommended Fixes:**
  - Restructure into 4 scannable trust pillars:
    1. *Hidden on your device* (Names, accounts, and contacts are replaced before anything is sent).
    2. *Safety lock* (If private details cannot be hidden, cloud analysis is stopped automatically).
    3. *Photos never leave your device* (Images are analyzed only on your device, never uploaded).
    4. *Safe reply drafts* (Generated replies will never accidentally expose bank details or IDs).
  - Use short bullet points and move code-level implementation details into an expandable "Technical Specifications" accordion for developers and evaluators.

---

### Page 4: How It Works (`/how-it-works/`)
- **Current Issues:**
  1. Explains low-level SDK architecture (`@firebase/ai@3.1.0`) directly in the consumer explanation.
  2. Five sequential cards each with heavy sentences.
- **Recommended Fixes:**
  - Simplify into 3 easy stages:
    1. *Add your document* (Paste text or drop a file — it stays in your browser).
    2. *Shield private details* (Names, bank numbers, and contacts are swapped with safe placeholders).
    3. *Get insights & reply* (AI finds traps, explains clauses, and drafts a polite response).
  - Add a toggle or expandable section: *"How Hybrid AI Works Under the Hood"* for Chrome Gemini Nano + Cloud Gemini architecture.

---

### Page 5: About Page (`/about/`)
- **Current Issues:**
  1. Text-dense introductory narrative.
  2. Long descriptions of audience types with complex vocabulary.
- **Recommended Fixes:**
  - Punchy, inspiring headline: *"AI should help you understand documents without asking you to give up your privacy."*
  - 4 quick personas with 1-sentence summaries.
  - Clean hackathon badge and tech stack summary in a tidy grid.

---

### Page 6: FAQ Component (`src/components/FaqAccordion.tsx`)
- **Current Issues:**
  1. Answers average 75 words each with heavy technical jargon.
  2. Repeats phrases like *"multi-layer privacy detection pass entirely inside your browser's local RAM"*.
- **Recommended Fixes:**
  - Cut answer lengths by 50% (target 30–40 words per answer).
  - Use active, conversational English that a high school student or non-native speaker can read effortlessly.

---

## 3. Systematic Wording Simplification Guide

Below is the definitive before-and-after wording dictionary implemented across the entire application:

| Context / Location | Before (Complex / Jargon) | After (Simple, Clear & Friendly) | Reason |
|---|---|---|---|
| **Platform Subtitle** | *"Privacy-preserving hybrid AI document analysis"* | *"Understand documents privately with AI"* | Removes technical jargon; focuses on user outcome. |
| **Hero Badge** | *"100% In-RAM Local Masking"* | *"Your details stay private"* | "In-RAM" is meaningless to non-developers. |
| **Primary Upload Action** | *"Protect Details & Continue →"* | *"Review Private Details →"* | Tells the user exactly what will happen on the next screen. |
| **Review Stage Title** | *"Private Vault (Locked in Browser RAM — Never Uploaded)"* | *"Private Details Found (Kept on Your Device)"* | Friendly, clear, avoids developer memory terminology. |
| **Review Actions** | Two buttons: `Quick Local Summary` vs `Deep Safe Audit` | Single button: `Analyze Document →` (with optional mode pill) | Eliminates decision paralysis. |
| **Analysis Mode** | *"Inference Mode"* / *"PREFER_IN_CLOUD"* | *"Processing"* / *"Automatic (Recommended)"* | Normal users don't know what "inference" means. |
| **Offline Mode** | *"InferenceMode.ONLY_ON_DEVICE (Offline Fallback)"* | *"On-Device Only (Works Offline)"* | Clear, actionable benefit. |
| **Findings Section** | *"Potential Contractual Risks & Clause Violations"* | *"Things to Check"* | Less intimidating, easier to scan. |
| **Suggested Response** | *"Ready-to-Send Polite Reply (Restored Locally)"* | *"Suggested Reply"* | Crisp, professional, familiar SaaS convention. |
| **Photo Upload Note** | *"Cloud image uploads disabled until verified visual redaction is built..."* | *"Photos stay on your device and are never uploaded."* | Reassuring instead of defensive. |
| **Network Proof Drawer** | *"Inspect Exact Firebase Network Payload Proof"* | *"View Privacy Details & Network Proof"* | Clearer for both casual users and hackathon judges. |
| **Telemetry Banner** | *"11403ms · Mode: PREFER_IN_CLOUD · Source: in_cloud · Streamed 1926 chars"* | Hidden from main view; visible in collapsible Technical Details | Prevents developer clutter from overwhelming the user. |
| **Empty Upload State** | *"Drop your document here or select a sample preset below to initialize analysis."* | *"Drop a document here or choose an example below."* | Friendly, concise instruction. |
| **Legal Notice** | *"AI-assisted contract and document analysis for educational and informational purposes only..."* | *"ShieldPrompt is an AI assistant, not a lawyer or doctor. Please check important decisions with a professional."* | Human, honest, easy to understand. |

---

## 4. Consistent Terminology Standards

To avoid confusing users with shifting terms, the entire platform must use these standardized terms:

| Concept | Canonical Term | Forbidden Variants (Do Not Alternate) |
|---|---|---|
| The user's input file/text | **Document** | *Agreement, Payload, Text Corpus, Contractual Input* |
| Personal names, emails, banks | **Private details** | *PII, Sensitive Tokens, Secret Entities, In-RAM Data* |
| The safety replacement | **Hidden** | *Redacted, Anonymized, Cloaked, Obfuscated, Vaulted* |
| The AI evaluation | **Analysis** | *Inference, Execution, Model Run, Audit Pipeline* |
| Issues discovered by AI | **Things to check** / **Findings** | *Violations, Risks, Traps, Contract Liabilities* |
| The AI response draft | **Suggested reply** | *Counter-proposal, Safe Reply Draft, Negotiation Output* |
| The computer's AI engine | **On-device AI** | *Gemini Nano Prompt API, Client-side Hardware Model* |
| The Google server AI engine | **Cloud AI** | *Gemini 3.5 Flash-Lite, Remote Vertex Endpoint* |

---

## 5. Visual Hierarchy, Spacing & Layout Audit

### Identified Layout Deficiencies:
1. **Container Widths:** Main content containers on `/app/` and `/` varied inconsistently between `max-w-4xl`, `max-w-5xl`, and `max-w-6xl`. Standardize on `max-w-5xl` for primary reading and `max-w-4xl` for focused workspace stages.
2. **Card Nesting:** In Stage 2 (Review) and Stage 3 (Results), cards were nested up to 4 levels deep (Main background &rarr; Section card &rarr; Finding card &rarr; Fix box). This created heavy borders and visual exhaustion.
3. **Border Overuse:** Every paragraph had a border (`border border-slate-800`). We will rely on background contrast (`bg-slate-900/60` on `bg-[#090d16]`) and whitespace to define structure.
4. **Button Dominance:** Multiple bright blue buttons competed on the same screen (e.g., Quick Summary vs Deep Audit vs Copy Reply). We will establish one clear primary accent (`bg-sky-500`) per screen, with all other actions styled as secondary ghost/subtle buttons (`bg-slate-900 border-slate-800`).
5. **Mobile Viewport Issues:**
   - Sample document selector wrapped awkwardly on small screens (<380px).
   - Side-by-side comparison on mobile forced horizontal scrolling. Needs a clean stacked or tabbed view on mobile.
   - Stepper numbers crowded the title on narrow viewports.

---

## 6. Information Architecture & Progressive Disclosure Model

Information is organized across three clean tiers:

```
┌─────────────────────────────────────────────────────────────┐
│ TIER 1: EVERYDAY USER VIEW (Default, Zero Jargon)          │
│ • Clear stage stepper (1. Upload → 2. Review → 3. Results)  │
│ • Document input (Drop / Paste / 1-click Example)           │
│ • Private details summary (e.g. "6 details hidden")         │
│ • Single primary action: [Analyze Document →]               │
│ • Clear results: Overall summary + Things to Check + Reply  │
└─────────────────────────────────────────────────────────────┘
                               ▲
                               │ Progressive Disclosure (Click to open)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ TIER 2: ADVANCED VIEW (Collapsible, Plain English Controls)  │
│ • AI Processing Preference: Automatic / On-Device / Cloud   │
│ • On-Device AI Status (Ready / Download Offline AI)         │
│ • View side-by-side original vs masked text                │
└─────────────────────────────────────────────────────────────┘
                               ▲
                               │ Progressive Disclosure (Click to inspect)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ TIER 3: DEVELOPER & HACKATHON PROOF (Detailed Telemetry)    │
│ • Exact Firebase Network Wire Payload (0 raw PII verified)  │
│ • Live InferenceSource & execution latency breakdown        │
│ • App Check attestation token & Remote Config overrides     │
│ • Vitest automated verification suite proofs                │
└─────────────────────────────────────────────────────────────┘
```

---

## 7. Audit Conclusion & Approval

The audit proves that ShieldPrompt has exceptional core capabilities (zero-leak privacy, hybrid routing, real Chrome Gemini Nano, live Firebase AI Logic), but was presenting them through developer-focused ergonomics. By executing the simplification plan, the product will retain 100% of its technical power while becoming as easy to use as a consumer note-taking or spell-checking app.
