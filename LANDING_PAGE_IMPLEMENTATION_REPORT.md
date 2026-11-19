# ShieldPrompt — Public Landing Page & SaaS Product Experience Report

**Date:** November 19, 2026  
**Project:** ShieldPrompt (Google `#BuildHybridAI 2026` Submission)  
**Status:** **COMPLETE & PRODUCTION-VERIFIED (26/26 Tests Passing, Next.js Static Export Clean)**  

---

## 1. Executive Summary & Brand Positioning

- **Canonical Product Name:** **ShieldPrompt**
- **Core Positioning:** *"Your documents. Your privacy. Smarter AI."*
- **Value Proposition:** ShieldPrompt empowers users (freelancers, startup founders, engineers, employees, and patients) to understand complex documents, contracts, and reports using privacy-preserving hybrid AI. Sensitive personal, financial, and medical details are masked directly in browser memory (RAM) before any cloud analysis occurs. Users receive plain-language summaries, risk detection, actionable clause improvements, and ready-to-use polite counter-proposals.

The project has been transformed from a single-page technical dashboard into a dual-experience production SaaS application:
1. **Public Marketing & Trust Experience (`/`, `/privacy`, `/how-it-works`, `/about`):** A conversion-focused, minimalist, high-trust SaaS web presence explaining how hybrid AI protects private documents.
2. **Dedicated Document Analysis Workspace (`/app`):** An intuitive 3-stage progressive workflow (`Upload` &rarr; `Review Privacy` &rarr; `Insights & Action`) that shields non-technical users from intimidating AI knobs while preserving full technical auditability for hackathon evaluators.

---

## 2. Route & Architecture Breakdown

All routes are statically exported with Next.js 15 (`output: "export"`, `trailingSlash: true`) and run offline as a Progressive Web App (PWA):

| Route | Purpose | Key Content & Interactive Elements |
|---|---|---|
| `/` | **Public Landing Page** | Hero with privacy transformation diagram, 3-step workflow, core differentiators, 4 real-world personas, product preview, privacy architecture breakdown, 8-question FAQ accordion, final CTA, and comprehensive footer. |
| `/app/` | **Document Workspace** | 3-stage progressive disclosure workspace (Upload, Review Privacy, Insights & Action). Includes 1-click sample contracts/medical records, masking preview, quick local summary, deep hybrid audit, restored copy drafts, and developer telemetry proof. |
| `/privacy/` | **Privacy Architecture** | Exhaustive technical transparency on the 5 core privacy invariants: 100% in-RAM masking, fail-closed privacy gate, on-device image invariants, outbound exfiltration protection, and transparent routing. |
| `/how-it-works/` | **Hybrid AI Workflow** | Step-by-step breakdown of how client-side TypeScript, Chrome Gemini Nano, and Cloud Gemini (3.5 Flash-Lite via `@firebase/ai`) collaborate securely. |
| `/about/` | **Product & Mission** | Mission statement, target audience use cases, Google `#BuildHybridAI 2026` competition context, and technical stack details. |
| `/slides.html` | **Interactive Pitch Deck** | Standalone 6-slide presentation deck with interactive mode simulations and direct workspace launch CTA. |

---

## 3. Section-by-Section Landing Page Implementation

### Section A — Navigation (`PublicNavbar.tsx`)
- **Logo:** Shield icon + "ShieldPrompt" with `#BuildHybridAI` badge, linking to `/`.
- **Navigation Links:** `How it works` (`/how-it-works`), `Features` (`/#why-shieldprompt`), `Use Cases` (`/#use-cases`), `Privacy` (`/privacy`), `About` (`/about`), and `FAQ` (`/#faq`).
- **Primary CTA:** "Analyze a document" &rarr; navigates directly to `/app/`.
- **Mobile Responsive Menu:** Clean hamburger drawer with accessible keyboard toggle and full navigation links.
- **Truthful UX:** No fake sign-in or non-existent authentication buttons.

### Section B — Hero Section
- **Headline:** *"Your documents. Your privacy. Smarter AI."*
- **Supporting Text:** *"Understand contracts, reports, and important documents with AI — while keeping your private information protected with on-device masking and hybrid inference."*
- **CTAs:** Primary: *"Analyze a document"* (`/app/`) | Secondary: *"See how it works"* (`/#how-it-works`).
- **Core Value Highlights:**
  1. *Private information hidden locally*
  2. *AI-powered document insights*
  3. *Simple explanations & suggested improvements*
- **Privacy Transformation Visual:**
  - **Left (Original Document):** Shows realistic example text with highlighted sensitive tokens (`Sarah Chen`, `MY8291004455889912`, `$12,500/month`).
  - **Middle (On-Device Privacy Engine):** Visual indicator showing deterministic client-side replacement occurring inside browser RAM.
  - **Right (Masked for Cloud AI):** Shows the cloaked text sent to Cloud Gemini with generic placeholders (`[PERSON_1]`, `[ACCOUNT_1]`, `[MONEY_1]`).

### Section C — How It Works (3 Simple Steps)
1. **Upload your document:** Drop a file or paste text directly.
2. **Protect your information:** ShieldPrompt detects private details and masks them on your device before cloud transmission.
3. **Understand your document:** Receive plain-language summaries, severity-rated risks, and ready-to-send counter-proposals.

### Section D — Why ShieldPrompt (Core Differentiators)
- **Local Privacy First:** Bank accounts, salaries, and names never reach cloud servers raw.
- **Hybrid Intelligence:** Small on-device models for fast local tasks; cloud Gemini for complex multi-page reasoning.
- **Works Offline:** If your internet disconnects, local Chrome Gemini Nano continues working smoothly.
- **Actionable Advice:** Not just summaries — specific clause improvements and polite negotiation replies.

### Section E — Use Cases (Target Audiences)
1. **Freelancers & Contractors:** Catch 90-day payment delays, unilateral termination clauses, and weekend IP traps.
2. **Founders & Small Businesses:** Review NDAs, non-competes, and partnership terms before legal signing.
3. **Employees & Job Seekers:** Understand equity vesting schedules, non-solicitation clauses, and employment contracts.
4. **Patients & Families:** Clarify lab jargon and organize questions for doctors without leaking health IDs or personal names.

### Section F — Product Preview
- High-fidelity visual preview of the `/app/` workspace in action.
- Demonstrates the 3-stage flow, risk severity badges (`HIGH`, `MEDIUM`, `LOW`), smart fix suggestions, and the 1-click "Copy Polite Reply" button.

### Section G — Privacy Architecture Explained
- In-depth architectural explanation of:
  - *100% In-RAM Local Masking*
  - *Cloud Receives Only Cloaked Text*
  - *Original Photos Never Uploaded (strictly on-device Chrome Gemini Nano)*
  - *Fail-Closed Security Gate (`verifyPrivacyBeforeCloud`)*
- Direct links to the full `/privacy` and `/how-it-works` pages.

### Section H — Frequently Asked Questions (`FaqAccordion.tsx`)
Interactive, accessible accordion answering all 8 key user questions truthfully:
1. *What is ShieldPrompt?*
2. *Does my private document get sent to the cloud?*
3. *What happens to my sensitive details like names and bank accounts?*
4. *Can I use ShieldPrompt offline?*
5. *Is ShieldPrompt a replacement for a lawyer or doctor?*
6. *What types of documents can I analyze?*
7. *How does the hybrid AI engine decide between on-device and cloud?*
8. *Can photos or scanned documents be analyzed?*

### Section I — Final Conversion CTA
- *"Ready to understand your documents with privacy?"*
- Clear primary button: *"Start Analyzing Free"* (`/app/`) with no credit card or account creation required.

### Section J — Footer (`PublicFooter.tsx`)
- Brand mission and `#BuildHybridAI` hackathon attribution.
- Product, Privacy & Trust, and Platform & Tech navigation links.
- Mandatory Informational Legal & Medical Disclaimer:
  > *"Disclaimer: ShieldPrompt provides AI-assisted document and contract analysis for educational and informational purposes only. It does not provide legal, financial, or medical advice and does not replace consultation with qualified professionals."*

---

## 4. Application Workspace Migration (`/app/`)

The core application was migrated from `/` to `/app/` with clean SaaS ergonomics:
- **Navigation Bar:** Displays the ShieldPrompt shield logo, "Workspace" badge, "← Home" link (`/`), "Install App" (PWA button), and pitch deck link.
- **Stage 1 (Upload):** Large drop zone, file input (.txt, .md, .json, .csv, .pdf), paste textarea, 1-click sample document pills (Freelance Contract, Mutual NDA, Medical Report, Employment Agreement), and on-device photo attachment.
- **Stage 2 (Review Privacy):** Summary of detected sensitive items grouped by category (names, financial, contact, medical), interactive token inspection, optional side-by-side original vs masked preview, and transparent explanation of what stays local.
- **Stage 3 (Results & Insights):**
  - High-level executive summary and overall risk score (0–100).
  - Risk finding cards with severity indicator (`HIGH` / `MEDIUM` / `LOW`), plain English explanation, and "Smart Fix" suggestion.
  - "Ready-to-Send Polite Reply" with client-side name restoration and 1-click clipboard copy.
  - Informational disclaimer distinguishing AI analysis from professional legal counsel.
- **Simplified Technical Controls:**
  - Default routing mode is **"Automatic (Recommended)"**.
  - Advanced modes (`Prefer Cloud`, `Prefer On-Device`, `Only Cloud`, `Only On-Device`) are tucked into a clean, collapsible "Advanced Settings" drawer.
  - Live hardware Gemini Nano status, App Check, Remote Config overrides, and exact wire payload proof (`buildSafeCloudPayload`) are tucked into an expandable "Developer & Hackathon Verification Proof" section.

---

## 5. Security & Privacy Guarantees

ShieldPrompt upholds strict deterministic security invariants:
1. **100% In-RAM Local Masking:** Raw personal data is detected and cloaked in browser memory via deterministic regex and secondary token propagation.
2. **Fail-Closed Privacy Gate:** If a residual unmasked phone, email, IBAN, or unredacted image is detected, `verifyPrivacyBeforeCloud()` halts the request before a single byte leaves the machine.
3. **Outbound Prompt-Injection Exfiltration Guard:** The restoration engine restores safe party names for on-screen reading, but strictly withholds high-sensitivity tokens (bank accounts, passport IDs, phone numbers) from outbound reply drafts.
4. **Multimodal Image Protection:** Because visual pixel redaction is not deterministic, raw images are strictly restricted to local Chrome Gemini Nano and are hard-blocked from cloud transmission.

---

## 6. Verification & Automated Test Outcomes

### Automated Vitest Suite (`npm run test`)
```
✓ src/lib/__tests__/firebase-hybrid.test.ts (8 tests) 11ms
✓ src/lib/__tests__/shieldprompt.test.ts (18 tests) 24ms

Test Files  2 passed (2)
     Tests  26 passed (26)
  Duration  264ms
```
- **Privacy Vault Tests:** Verified email, phone, IBAN, currency, and name masking; verified deterministic token propagation; verified fail-closed gate blocks residual secrets.
- **Hybrid Router Tests:** Verified routing decisions across all four `InferenceMode`s; verified offline fallback triggers when disconnected; verified image inputs force on-device routing.
- **Exfiltration Protection Tests:** Verified high-sensitivity tokens are withheld from `safeReplyDraft`.

### Next.js Production Build (`npm run build`)
- Static export completed cleanly (`output: "export"`, `trailingSlash: true`).
- Exported routes:
  - `out/index.html` (`/`) &rarr; 87.5 kB
  - `out/app/index.html` (`/app/`) &rarr; 24.9 kB
  - `out/privacy/index.html` (`/privacy/`) &rarr; 40.5 kB
  - `out/how-it-works/index.html` (`/how-it-works/`) &rarr; 37.4 kB
  - `out/about/index.html` (`/about/`) &rarr; 36.4 kB

### HTTP Status & Serving Verification
```bash
curl -s -I http://localhost:3011/            # HTTP/1.0 200 OK
curl -s -I http://localhost:3011/app/        # HTTP/1.0 200 OK
curl -s -I http://localhost:3011/privacy/    # HTTP/1.0 200 OK
curl -s -I http://localhost:3011/how-it-works/ # HTTP/1.0 200 OK
curl -s -I http://localhost:3011/about/      # HTTP/1.0 200 OK
```

---

## 7. Truthful Standards & Hackathon Compliance

1. **Zero Hallucinated Metrics:** No fabricated user counts ("10,000+ happy lawyers"), fake corporate logos, or unverified compliance badges.
2. **No Dead Links:** Every button and anchor in the navigation and footer points to an active route or section.
3. **Genuine Live AI Backend:** Firebase AI Logic client connects to live Gemini Developer API using the official SDK (`firebase@13.4.0`), with transparent `InferenceSource` telemetry reporting.
4. **Responsible AI Disclaimers:** Every page prominently displays clear disclaimers that ShieldPrompt provides educational assistance, not formal legal, financial, or medical advice.
