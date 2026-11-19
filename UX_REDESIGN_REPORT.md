# ShieldPrompt — UX Redesign Report
**Google #BuildHybridAI 2026**  
**Date:** November 19, 2026  
**Project:** `/Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai`

---

## 1. Executive Summary & Problem Diagnosis

### The Problem with the Previous Interface
The initial interface functioned like an **internal engineer's diagnostic dashboard**. It placed excessive cognitive burden on non-technical users by exposing:
- **Simultaneous Split-Screen Clutter:** Forcing users to look at two competing textboxes (*"Your Private Document"* and *"Safe Masked Version"*) simultaneously.
- **Premature Technical Decisions:** Demanding that users choose between four esoteric modes (`Auto Hybrid`, `Only On-Device`, `Prefer Cloud`, `Only Cloud`) and two separate buttons (`Quick Local Summary` vs `Deep Safe Audit`) before understanding what the platform does.
- **Exposed Internal Mechanics:** Displaying raw token arrows (`[ACCOUNT_1] <- Bank / Card Number`), internal JSON dumps, and diagnostic flags in the primary viewport.

### The Objective
Transform ShieldPrompt into a polished, production-ready SaaS application that any non-technical user can immediately understand around three questions:
1. **What should I upload?**
2. **How is my private information protected?**
3. **What did the AI find, and what should I do next?**

---

## 2. The 3-Stage User Journey

```mermaid
flowchart LR
    A["Stage 1: Upload\n(Understand your doc, drop/paste, 1-click sample)"] --> B["Stage 2: Review Privacy\n(Visual categories, what stays local vs cloud)"]
    B --> C["Stage 3: Insights & Action\n(Risk score, plain-English fixes, safe reply)"]
    C -.-> D["Collapsible Settings & Inspector\n(Advanced modes & Hackathon payload proof)"]
```

### Stage 1: Upload (`What should I upload?`)
- **Clear Hero Headline:** *"Understand your document. Protect your privacy."*
- **Simple Subtitle:** *"Upload or paste any agreement, medical record, or invoice. ShieldPrompt hides your sensitive personal details directly in your browser memory first — cloud AI never sees your real identity."*
- **Dropzone & Paste Editor:**
  - Drag-and-drop zone supporting text files (`.txt`, `.md`, `.pdf`, `.json`, `.csv`) and on-device images (`.png`, `.jpg`).
  - Clean textarea tab with live character counter.
- **1-Click Sample Chips:** Compact selector for realistic agreements (*Freelance Contract*, *Medical Lab Report*, *Startup NDA*, *Visa Application*).
- **Primary Call to Action:** *"Review Privacy & Cloaked Details ➔"* with real-time count of detected secrets.

### Stage 2: Review Privacy (`How is my private information protected?`)
- **Reassuring Shield Banner:** Highlights the exact number of secrets shielded locally in browser RAM (*"These values remain locked in your browser's RAM and will never leave your computer"*).
- **Human-Friendly Categorized Breakdown:** Replaces raw regex dumps with intuitive icon-tagged categories:
  - 👤 **Personal Names:** `Sarah Chen` &rarr; `[PERSON_1]`
  - 💳 **Bank & Financial Details:** `MY8291004455889912` &rarr; `[ACCOUNT_1]`, `$12,500/month` &rarr; `[MONEY_1]`
  - 📧 **Contact Info:** `sarah.chen.dev@gmail.com` &rarr; `[EMAIL_1]`, `+60 12-489-7721` &rarr; `[PHONE_1]`
  - 🏢 **Organizations:** `Apex Nova Technologies` &rarr; `[COMPANY_1]`
- **Human-in-the-Loop Review:** Friendly chips to approve uncertain detections (URLs, `@handles`, unclassified numbers).
- **Document Comparison Preview:** Interactive toggle allowing the user to view either the **Cloaked Version (What AI Sees)** or the **Original Document** without cluttering the screen by default.
- **Primary Call to Action:** *"Run Deep Safe Audit"* or *"Quick Local Summary ($0)"*.

### Stage 3: Insights & Action (`What did the AI find, and what should I do next?`)
- **Risk Gauge Card:** Large visual severity badge (`HIGH RISK (95/100)`, `MEDIUM RISK`, `LOW RISK`) with bold headline and 2-sentence plain-English summary.
- **Restored Names Toggle:** 1-click toggle (`Showing Real Names 👁️` vs `Showing Masked Tokens 🔒`) enabling the user to read findings with familiar real-world names restored locally on their screen.
- **Actionable Findings Grid:** Clean cards detailing:
  - Severity badge
  - Plain-English issue explanation
  - **Smart Fix Box:** Clear, non-technical recommendation on what clause to ask for.
- **Ready-to-Send Polite Reply:**
  - Complete, professionally worded counter-offer draft.
  - 1-click **Copy Reply** button with transient feedback.
  - Outbound privacy guard badge confirming bank accounts and sensitive IDs were strictly withheld to prevent prompt-injection exfiltration.
- **Legal Disclaimer:** Clear statement that ShieldPrompt provides AI-assisted analysis for educational and informational purposes, not formal legal or medical advice.
- **Start Over Action:** 1-click *"Audit Another Document"* button.

---

## 3. Before vs. After Component Architecture

| Component / Feature | Before (Developer Dashboard) | After (SaaS Workflow) |
| :--- | :--- | :--- |
| **Information Architecture** | Flat layout displaying inputs, masked text, 4 modes, 3 banners, findings, and JSON simultaneously. | **3-Stage Sequential Stepper** (`Upload` &rarr; `Review Privacy` &rarr; `Insights & Action`) with smooth back/forward transitions. |
| **Document Input** | Side-by-side textarea consuming 50% width next to raw masked text. | **Unified Input Card** featuring drag-and-drop file upload, paste editor, and compact 1-click sample chips. |
| **Privacy Visualization** | Monospace text box with raw tokens and arrows dumped on screen. | **Categorized Visual Cards** with friendly emojis (👤 Names, 💳 Bank & Money, 📧 Contacts, 🏢 Companies). |
| **Document Comparison** | Forced persistent side-by-side comparison on desktop. | **Progressive Disclosure Toggle** (`Cloaked Version` vs `Original Document`) only when requested. |
| **Inference Mode Selection** | 4 technical Firebase mode buttons exposed prominently to every user. | **Default: Automatic (Recommended)**. Advanced modes moved into a collapsible Settings drawer. |
| **Technical & Hackathon Proof** | Raw payload JSON and diagnostic badges displayed in the center of the main page. | **Collapsible Developer Inspector** at the bottom preserving exact serialized payload proof, live SDK telemetry, and offline history. |
| **Mobile Responsiveness** | Required horizontal scrolling and awkward 2-column mobile toggles. | Fully responsive single-column layout with touch-friendly tap targets and sticky header navigation. |

---

## 4. Technical & Hackathon Preservations

No security, routing, or architectural capabilities were degraded or removed:
1. **Core Libraries Untouched:** [src/lib/privacy-vault.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/privacy-vault.ts), [src/lib/hybrid-router.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/hybrid-router.ts), [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts), and [src/lib/local-history.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/local-history.ts) remain 100% intact.
2. **All 4 Inference Modes Preserved:** `ONLY_ON_DEVICE`, `PREFER_ON_DEVICE`, `PREFER_IN_CLOUD`, and `ONLY_IN_CLOUD` remain fully functional and selectable in the **Advanced Settings** drawer.
3. **Live Hardware Support:** Chrome Gemini Nano initialization (`initializeOnDeviceNanoModel`) with percentage progress, `LanguageModel.availability()` checks, and offline simulation (`Online (Test Offline)`) remain accessible.
4. **Fail-Closed Privacy Gate:** `verifyPrivacyBeforeCloud()` and the prohibition against uploading unredacted images remain strictly enforced.
5. **Exact Payload Proof Preserved:** The exact serialized JSON payload proof (`buildSafeCloudPayload`) is viewable in the **Developer Inspector** drawer for hackathon judging verification.
6. **Telemetry & Honest Reporting:** Real `InferenceSource` (`in_cloud` vs `on_device` vs `DEMO_FALLBACK`) and streaming character counts remain fully reported.

---

## 5. Verification Results

### Automated Test Suite
```bash
npm run test
```
* **Result:** **26/26 tests passed** (415ms) across 2 test files ([src/lib/__tests__/shieldprompt.test.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/__tests__/shieldprompt.test.ts) and [src/lib/__tests__/firebase-hybrid.test.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/__tests__/firebase-hybrid.test.ts)).
* **Coverage:** Multi-layer PII masking, collision safety, single-pass restoration, indirect prompt-injection reply shield, fail-closed cloud privacy gate, multimodal image lock, and all 4 Firebase AI Logic inference modes.

### Production Build
```bash
npm run build
```
* **Result:** Exit code `0`. Static HTML/JS pages exported cleanly to `out/` (First Load JS: 163 kB).
* **Live Local Preview:** Verified serving HTTP 200 on `http://localhost:3011`.

---

## 6. Known Limitations

1. **Desktop Chrome Gemini Nano Prerequisites:** Genuine on-device Chrome Gemini Nano execution requires Desktop Chrome with `#optimization-guide-on-device-model` and `#prompt-api-for-gemini-nano` enabled. Non-Nano environments seamlessly route cloaked text to Cloud Gemini via `Automatic` / `Prefer Cloud`.
2. **On-Device Multimodal Images:** Uploaded photos/images are restricted strictly to `ONLY_ON_DEVICE` Chrome Gemini Nano and cannot be sent to Cloud Gemini until visual on-device OCR redaction is implemented.
