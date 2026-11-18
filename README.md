# CloakFlow AI — Zero-Leak Hybrid Document & Contract Shield

Built for **Google #BuildHybridAI 2026** using **Firebase AI Logic Hybrid Inference** (`firebase@13.4.0` / `@firebase/ai@3.1.0`).

> **In one sentence:** CloakFlow AI masks sensitive personal, financial, and medical details locally in browser memory first, enforces a fail-closed privacy gate, and then uses Firebase AI Logic Hybrid Inference (Chrome Gemini Nano + Cloud Gemini `gemini-3.5-flash-lite`) to analyze risks and restore safe labels locally.

---

## Live Links (Release Checklist)

- **Public Demo URL:** `[TBD — Deploy via Firebase Hosting after live verification]`
- **Public GitHub Repository:** `[TBD — Push repository to public GitHub]`
- **Demo Video (< 3 minutes, YouTube):** `[TBD — Record after live Firebase + Chrome Gemini Nano verification]`
- **License:** [ISC License](LICENSE)

---

## Architecture Diagram

```mermaid
flowchart TD
    A["User Private Document (Browser RAM Only)"] --> B["Stage 1: Local Multi-Layer Privacy Vault\n(Regex + Secondary Propagation + User Review)"]
    B --> C{"Fail-Closed Privacy Gate\nverifyPrivacyBeforeCloud()"}
    C -->|"Unmasked PII or Unredacted Image\non Cloud-Capable Mode"| D["HARD BLOCK\n0 Bytes Sent to Cloud"]
    C -->|"Verified Safe Masked Text"| E["Hybrid Policy Router\ndecideHybridRoute()"]
    E -->|"ONLY_ON_DEVICE\n(Offline / On-Device Only / JPEG-PNG)"| F["Firebase AI Logic SDK\nChromeAdapter -> Gemini Nano\n(responseConstraint JSON Schema)"]
    E -->|"PREFER_ON_DEVICE\n(Quick Local Summary)"| G["Firebase AI Logic SDK\nTry Gemini Nano -> Fallback Cloud"]
    E -->|"PREFER_IN_CLOUD\n(Deep Safe Audit)"| H["Firebase AI Logic SDK\nCloud Gemini 3.5 Flash-Lite\n(App Check + Remote Config)\n-> Fallback Gemini Nano"]
    E -->|"ONLY_IN_CLOUD\n(Strict Cloud Mode)"| I["Firebase AI Logic SDK\nCloud Gemini 3.5 Flash-Lite Only"]
    F --> J["Context-Aware Single-Pass Restoration\n(Display vs. Outbound Reply Guard)"]
    G --> J
    H --> J
    I --> J
    J --> K["Honest Telemetry Badge\n(ON_DEVICE | IN_CLOUD | DEMO_FALLBACK)\n+ Actual InferenceSource"]
```

---

## Why Only Hybrid AI Solves This

- **Cloud-only AI** puts bank accounts, IBANs, SSNs, passport numbers, salaries, and patient IDs at risk — and fails completely offline.
- **On-device-only AI** keeps inference local at `$0.00` cloud cost and works offline, but is unavailable on unsupported browsers/mobile web and has narrower reasoning depth on complex agreements.
- **CloakFlow AI combines local deterministic privacy protection with Firebase AI Logic Hybrid Inference:**
  1. **Local Multi-Layer Privacy Vault & Fail-Closed Gate (`src/lib/privacy-vault.ts`):** Runs 100% locally in browser memory (pure TypeScript — zero network calls). Masks emails, phones, SSNs/NRICs, passports/MRNs, DOBs, street addresses, compact & spaced IBANs, payment cards, API keys, multi-currency amounts, companies, and names; flags uncertain candidates (URLs, `@handles`, unlabeled names, 7–9 digit IDs) for 1-click user review; and blocks cloud requests fail-closed if any detected secret or unredacted image remains.
  2. **All Four Official `firebase/ai` `InferenceMode` Values (`src/lib/firebase-ai-client.ts` & `src/lib/hybrid-router.ts`):**
     - `InferenceMode.ONLY_ON_DEVICE`: Offline mode, strict On-Device Only selection, and strictly local JPEG/PNG inspection on Chrome Gemini Nano (`responseConstraint` structured JSON, zero network calls).
     - `InferenceMode.PREFER_ON_DEVICE`: Quick Local Summary tries Chrome Gemini Nano first at `$0.00` cloud cost and falls back cleanly to Cloud Gemini when Nano is unavailable.
     - `InferenceMode.PREFER_IN_CLOUD`: Deep Safe Audit sends **only verified masked text** to Cloud Gemini (`gemini-3.5-flash-lite` by default, dynamically overridable via Firebase Remote Config) and falls back to Gemini Nano if cloud is unreachable.
     - `InferenceMode.ONLY_IN_CLOUD`: Strict cloud-only verification mode on verified masked text (no silent on-device switch).
  3. **Multimodal Privacy Guarantee:** Cloud image uploads are **disabled** until verified visual redaction exists. Attached JPEG/PNG files (≤10 MB) are restricted strictly to `ONLY_ON_DEVICE` and are hard-blocked from ever being encoded or sent to Cloud Gemini.
  4. **Collision-Safe Single-Pass Restoration & Prompt-Injection Guard:** Uses single-pass callback replacement (immune to `$`-pattern corruption and vault chaining), guarantees non-colliding placeholder tokens, and blocks automatic restoration of high-sensitivity categories (`ACCOUNT`, `ID_NUMBER`, `EMAIL`, `PHONE`, `DOB`, `ADDRESS`, `MONEY`, `SECRET_KEY`) inside `safeReplyDraft` to prevent indirect prompt-injection exfiltration.

---

## Firebase Features Used

- **Firebase AI Logic (`firebase/ai`):** `getAI`, `getGenerativeModel`, `GoogleAIBackend`, `InferenceMode` (`ONLY_ON_DEVICE`, `PREFER_ON_DEVICE`, `PREFER_IN_CLOUD`, `ONLY_IN_CLOUD`), `InferenceSource` live capture, `GenerativeModel.initializeDeviceModel(onDownloadProgress)`, `Schema.object` (cloud structured JSON), `onDeviceParams.promptOptions.responseConstraint` (on-device structured JSON), and `generateContentStream`.
- **Firebase App Check (`firebase/app-check`):** `ReCaptchaEnterpriseProvider` with auto-refresh and localhost-only debug token gating (`NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN=false` for production builds).
- **Firebase Remote Config (`firebase/remote-config`):** Dynamically overrides `hybrid_cloud_model` without redeploying (skipped offline and in `ONLY_ON_DEVICE` mode).
- **Firebase Hosting (`firebase.json`):** Static export (`out/`) with strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `Permissions-Policy` headers.

> **Platform Transparency:** On-device Chrome Gemini Nano (`window.LanguageModel`) runs on supported Desktop Chrome environments. Mobile browsers and non-Nano browsers are supported via responsive installable PWA and seamlessly route masked text to Cloud Gemini via `PREFER_ON_DEVICE` / `PREFER_IN_CLOUD`.

---

## Quick Start & Local Verification

```bash
npm install
npm run test     # Runs automated Vitest suite (26 tests across 2 files)
npm run build    # Production Next.js static export build -> out/
npm run dev      # Starts local dev server on http://localhost:3001
```

### Connecting Live Firebase AI Logic

1. Authenticate Firebase CLI and enable Firebase AI Logic on your project:
   ```bash
   npx firebase-tools@latest login
   npx firebase-tools@latest init ailogic
   ```
2. Enable **Firebase App Check** (reCAPTCHA Enterprise) in the Firebase Console and restrict your Web API key by HTTP referrer + required Firebase APIs in Google Cloud Console.
3. Copy `.env.example` to `.env.local` and populate your Firebase Web App config (`NEXT_PUBLIC_HYBRID_CLOUD_MODEL=gemini-3.5-flash-lite`, `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN=false` for production).
4. Or click **"Firebase Setup"** in the top bar for local testing.

### Judge Testing Instructions (Desktop Chrome Gemini Nano)

1. Open Desktop Chrome (v138+) and enable flags at `chrome://flags`:
   - `#optimization-guide-on-device-model` -> **Enabled BypassPerfRequirement**
   - `#prompt-api-for-gemini-nano` -> **Enabled**
2. Relaunch Chrome and open the app. Check the status strip for real `Nano: available` or `Nano: downloadable` (click **Initialize Gemini Nano** to trigger first-time download via `model.initializeDeviceModel()`).
3. Test with a novel document (not just presets), inspect Chrome DevTools -> **Network** to confirm zero raw PII bytes in cloud requests and zero cloud requests in `ONLY_ON_DEVICE` / DevTools **Offline** mode.

---

## Pre-Existing Work & Open-Source Disclosure

- **Original Work:** All CloakFlow AI application source code (`src/`), tests (`src/lib/__tests__/`), PWA manifest/service worker (`public/`), and documentation were written from scratch starting November 18, 2026 (within the official Google `#BuildHybridAI 2026` submission period: November 11–30, 2026). No pre-existing proprietary codebases or templates were reused.
- **Open-Source Dependencies:** Built on Next.js (`15.5.29`), React (`19.3.1`), TypeScript (`5.8.3`), Tailwind CSS (`4.3.5`), Lucide React (`1.74.0`), Firebase Web SDK (`13.4.0` / `@firebase/ai@3.1.0`), and Vitest (`5.1.0`).

---

## Project Structure

- `src/lib/privacy-vault.ts` — Multi-layer local PII detection, uncertain-candidate review, fail-closed `verifyPrivacyBeforeCloud()`, and collision-safe single-pass `restoreSensitiveDataSafe()`.
- `src/lib/hybrid-router.ts` — Pure Hybrid Inference policy engine mapping tasks, connectivity, and privacy invariants to all 4 Firebase `InferenceMode` values.
- `src/lib/firebase-ai-client.ts` — Official `firebase/ai` + `firebase/app-check` + `firebase/remote-config` client with Chrome Gemini Nano availability, `initializeDeviceModel()`, `responseConstraint`, and honest `ON_DEVICE` / `IN_CLOUD` / `DEMO_FALLBACK` reporting.
- `src/lib/local-hybrid-fallback.ts` — Clearly labeled non-AI `DEMO_FALLBACK` engine (never misrepresented as live AI).
- `src/lib/local-history.ts` — Verified payload proof builder and on-device session telemetry.
- `src/lib/__tests__/` — 26 automated privacy, adversarial restoration, multimodal-block, and Firebase hybrid inference regression tests.
- `src/app/page.tsx` — Split-screen privacy workspace, uncertain-detection review, Nano initializer, all-4-mode selector, and live payload proof.
- `public/slides.html` — Offline-capable pitch deck with zero external CDN dependencies.
