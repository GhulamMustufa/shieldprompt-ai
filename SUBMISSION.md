# Devpost Submission Copy — ShieldPrompt (#BuildHybridAI 2026)

## Submission Links (Complete Before Submitting on Devpost)
- **Public GitHub Repository:** `[TBD — Push repository to public GitHub]`
- **Public Working Demo URL:** `[TBD — Deploy to Firebase Hosting after live verification]`
- **Public YouTube Demo Video (< 3 minutes):** `[TBD — Record live Chrome Gemini Nano + Cloud Gemini demo]`
- **Open-Source License:** `LICENSE` (ISC License, included in repository root)

---

## Project Name
**ShieldPrompt**

## Tagline (Under 60 chars)
Zero-leak Hybrid AI document shield with Firebase AI Logic.

## Inspiration
Freelancers, patients, students, and founders routinely want AI to review contracts, medical lab reports, visa agreements, and NDAs — but pasting bank IBANs, SSNs, passport IDs, salaries, or patient numbers directly into a cloud AI service is an unacceptable privacy risk. Pure cloud AI exposes sensitive data and fails offline; pure on-device models protect privacy and run offline at `$0` cloud cost, but aren't available on every device and have tighter reasoning limits. **Firebase AI Logic Hybrid Inference** makes it possible to combine local privacy protection with seamless on-device (`Gemini Nano`) and cloud (`gemini-3.5-flash-lite`) inference in one unified SDK.

## What It Does
ShieldPrompt implements a fail-closed, 3-stage privacy-first hybrid workflow:

1. **Stage 1 — Local Multi-Layer Privacy Vault & Fail-Closed Gate (100% In-Browser RAM):**
   Automatically detects and masks emails, phones, bare SSNs, NRICs, passports/MRNs, DOBs, street addresses, compact & spaced IBANs, payment cards, API keys, multi-currency amounts, companies, and person names locally in browser memory. Flags uncertain items (URLs, `@handles`, unlabeled names, 7–9 digit numbers) for 1-click user review. Before any cloud-capable request is sent, `verifyPrivacyBeforeCloud()` fails closed if any detected secret or unredacted image is present. Cloud image uploads are disabled until verified visual redaction exists (attached JPEG/PNG images stay strictly `ONLY_ON_DEVICE`).
2. **Stage 2 — Genuine Firebase AI Logic Hybrid Inference (All 4 `InferenceMode`s):**
   - `ONLY_ON_DEVICE`: Offline mode, strict On-Device Only mode, and local JPEG/PNG inspection running directly on Chrome Gemini Nano via `@firebase/ai` with JSON Schema `responseConstraint` and explicit `initializeDeviceModel()` download progress.
   - `PREFER_ON_DEVICE`: Quick Local Summary runs locally on Chrome Gemini Nano at `$0.00` cloud cost and falls back cleanly to Cloud Gemini when Nano is unavailable.
   - `PREFER_IN_CLOUD`: Deep Safe Audit sends **only verified masked text** to Cloud Gemini (`gemini-3.5-flash-lite`, configurable via Firebase Remote Config) and falls back to Chrome Gemini Nano if cloud is unreachable.
   - `ONLY_IN_CLOUD`: Strict cloud-only verification mode on verified masked text.
3. **Stage 3 — Collision-Safe Single-Pass Local Restoration & Honest Telemetry:**
   Restores placeholders locally on screen using single-pass callback replacement (immune to `$`-pattern corruption and multi-pass chaining), **blocks auto-restoration of sensitive tokens (`ACCOUNT`, `ID_NUMBER`, `EMAIL`, `PHONE`, `MONEY`, `DOB`, `ADDRESS`, `SECRET_KEY`) in outbound reply drafts** to prevent indirect prompt-injection exfiltration, and displays the exact Firebase `InferenceSource` (`on_device` vs `in_cloud`, clearly separated from non-AI `DEMO_FALLBACK`).

## How We Built It
- **Frontend & PWA:** Next.js 15 + React 19 + TypeScript + Tailwind CSS (static export deployed on Firebase Hosting with strict CSP & anti-clickjacking headers and offline Service Worker).
- **Official Firebase Web SDK (`firebase@13.4.0` / `@firebase/ai@3.1.0`):**
  - `firebase/ai`: `getAI`, `getGenerativeModel`, `GoogleAIBackend`, all 4 `InferenceMode` values, `InferenceSource` telemetry, `GenerativeModel.initializeDeviceModel(onDownloadProgress)`, `Schema.object` cloud JSON schema, `onDeviceParams.promptOptions.responseConstraint` on-device JSON schema, and `generateContentStream`.
  - `firebase/app-check`: `ReCaptchaEnterpriseProvider` with localhost-only debug token gating.
  - `firebase/remote-config`: Dynamic `hybrid_cloud_model` override (skipped offline and in `ONLY_ON_DEVICE`).
- **Automated Security & Hybrid Verification:** 26 Vitest tests covering multi-layer PII masking, collision & chaining safety, indirect prompt-injection reply blocking, fail-closed cloud privacy gates, disabled cloud image uploads, structured output parsing, offline `ONLY_ON_DEVICE`, and all 4 `InferenceMode` paths.

## Architecture Diagram
*(Include the Mermaid diagram or exported PNG from `README.md` showing: Local Privacy Vault -> Fail-Closed Privacy Gate -> Hybrid Policy Router -> Firebase AI Logic SDK (`ONLY_ON_DEVICE` / `PREFER_ON_DEVICE` / `PREFER_IN_CLOUD` / `ONLY_IN_CLOUD`) -> Context-Aware Local Restoration.)*

## Challenges We Ran Into
- **On-Device Structured Output Compatibility:** Cloud Gemini enforces JSON via `inCloudParams.generationConfig.responseSchema`, whereas Chrome Gemini Nano requires a separate standard JSON Schema in `onDeviceParams.promptOptions.responseConstraint` plus defensive parsing for markdown fences or plain-text responses.
- **Preventing Silent Privacy Bypasses:** Ensuring unredacted images can never slip into cloud inference (even when users switch modes) and defeating indirect prompt-injection attacks where a malicious contract tricks a cloud model into echoing `[ACCOUNT_1]` into an outbound reply draft.
- **Honest Hybrid Telemetry:** Ensuring offline mode genuinely calls `firebase/ai` -> Chrome Gemini Nano (never bypassing to heuristics) and clearly separating real `ON_DEVICE` / `IN_CLOUD` inference from non-AI `DEMO_FALLBACK`.

## Accomplishments That We're Proud Of
- Fail-closed privacy architecture backed by 26 adversarial security and Firebase hybrid regression tests.
- Clean support for all four Firebase AI Logic `InferenceMode` values (`ONLY_ON_DEVICE`, `PREFER_ON_DEVICE`, `PREFER_IN_CLOUD`, `ONLY_IN_CLOUD`), real `window.LanguageModel.availability()`, and `initializeDeviceModel()` download progress.
- Zero-leak outbound reply guard that catches and blocks sensitive placeholder exfiltration before clipboard copy.

## What We Learned
- Reading the actual `@firebase/ai` client runtime (`ChromeAdapterImpl` and `callCloudOrDevice`) revealed critical web hybrid nuances — such as defaulting `expectedInputs` to text-only for text tasks and invoking `initializeDeviceModel()` inside a user gesture for first-time Gemini Nano downloads.
- A privacy-preserving AI app must fail closed across every layer (masking, image routing, payload verification, restoration, error diagnostics, and browser storage).

## What's Next
- Add verified on-device visual OCR + `<canvas>` bounding-box redaction (with EXIF stripping) so redacted images can safely opt into Cloud Gemini multimodal analysis.
- Add optional on-device Gemini Nano Named Entity Recognition (`ONLY_ON_DEVICE`) as an additional PII detection layer for unstructured prose.
- Extend to native Android (Gemini Nano via ML Kit GenAI / Firebase AI Logic) and iOS (Apple Foundation Models via Firebase AI Logic).

## Pre-Existing Work Disclosure
All ShieldPrompt application code, tests, UI, PWA configuration, and documentation were created from scratch starting November 18, 2026, strictly within the Google `#BuildHybridAI 2026` submission window (November 11–30, 2026). Standard open-source packages used are listed in `package.json` (`next`, `react`, `firebase`, `lucide-react`, `tailwindcss`, `typescript`, `vitest`).

## Judge Testing Instructions (Desktop Chrome)
1. Enable `chrome://flags/#optimization-guide-on-device-model` (**Enabled BypassPerfRequirement**) and `chrome://flags/#prompt-api-for-gemini-nano` (**Enabled**), then relaunch Desktop Chrome.
2. Open the live demo URL and check the status strip (`Nano: available` or click **Initialize Gemini Nano** if `downloadable`).
3. Paste any custom contract or medical note, review uncertain detections if shown, and test:
   - **Auto Hybrid -> Quick Local Summary** (`PREFER_ON_DEVICE`) -> inspect `Source: on_device` and DevTools Network (0 cloud calls).
   - **Chrome DevTools Network -> Offline** -> reload PWA and run **Quick Local Summary** -> verify genuine offline `ONLY_ON_DEVICE` Gemini Nano execution.
   - **Online -> Deep Safe Audit** (`PREFER_IN_CLOUD`) -> inspect DevTools Network POST payload to confirm `gemini-3.5-flash-lite`, `X-Firebase-AppCheck` header, and **0 raw PII bytes** on the wire.

## Updated < 3-Minute Demo Video Script (2m 25s)
1. **[0:00 – 0:25] Hook:** *"Want AI to audit your contract or medical report without uploading your bank account, SSN, or passport? Meet ShieldPrompt — a fail-closed hybrid privacy shield built with Firebase AI Logic."*
2. **[0:25 – 0:55] Local Privacy Vault & Uncertain Review:** Paste a custom contract/NDA. Show instant local masking in RAM, 1-click uncertain-item masking, and note that raw images are blocked from cloud upload.
3. **[0:55 – 1:30] True Offline Chrome Gemini Nano:** Open Chrome DevTools -> set Network to **Offline**, reload the PWA, and click **Quick Local Summary**. Show live `Mode: ONLY_ON_DEVICE`, `Source: on_device`, `Live Firebase AI Logic · On-Device (Gemini Nano)`, and 0 network requests.
4. **[1:30 – 2:10] Live Cloud Gemini + Network Zero-PII Proof:** Go back Online, click **Deep Safe Audit** (`PREFER_IN_CLOUD`). Open Chrome DevTools -> **Network** -> POST body to show ONLY masked tokens (`[PERSON_1]`, `[ACCOUNT_1]`) sent to `gemini-3.5-flash-lite` with App Check. Show local single-pass restoration and the outbound-reply security shield blocking sensitive tokens.
5. **[2:10 – 2:25] Close:** *"Real privacy on-device, deep reasoning in the cloud, verified zero-leak — powered by Firebase AI Logic. Thank you!"*
