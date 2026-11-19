# ShieldPrompt — Desktop Chrome Actual Device Test Plan

**Audit Date:** November 18, 2026  
**Target Platform:** Desktop Chrome (macOS / Windows / Linux / ChromeOS) with Firebase AI Logic Web SDK (`firebase@13.4.0`, `@firebase/ai@3.1.0`)  
**Current Execution Status:** **NOT EXECUTED / BLOCKED**

> **HONESTY & EVIDENCE DECLARATION:**  
> **ZERO** live device tests have been executed or passed as of this read-only audit. Only the 12 Vitest unit tests (`npm run test`) were executed (12/12 passed), and those unit tests do **not** test `src/lib/firebase-ai-client.ts`, real Chrome Gemini Nano, or live Cloud Gemini.  
> **Do not mark any test below as `PASS` without attaching DevTools Network screenshots, Console logs of `finalResponse.inferenceSource`, and `chrome://on-device-internals` proof.**

---

## 1. Pre-Test Blockers (Must Be Fixed Before Running This Plan)

The following code/infrastructure blockers from [AUDIT_REPORT.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/AUDIT_REPORT.md) currently prevent Scenarios 1, 3, 4, 5, 6, 7, 8, and 9 from passing on real hardware:

1. **Provision Live Firebase Project:** Run `npx firebase-tools init ailogic`, configure App Check (reCAPTCHA Enterprise + registered localhost debug token), set Remote Config parameter `hybrid_cloud_model`, and populate `.env.local` (or deploy to Firebase Hosting).
2. **Fix Deprecated Model (`Finding #5`):** Switch default model from `gemini-2.5-flash` to a supported Gemini 3.x model (e.g., `gemini-3.5-flash-lite` or `gemini-3.8-flash`).
3. **Fix Offline Short-Circuit (`Finding #1`):** Remove `(!options.isOnline && options.firebaseMode === "ONLY_ON_DEVICE")` bypass in `src/lib/firebase-ai-client.ts:216` so offline mode actually invokes `firebase/ai` -> Chrome Gemini Nano.
4. **Fix On-Device JSON Parsing (`Finding #2`):** Add `promptOptions: { responseConstraint }` to `onDeviceParams` and a resilient JSON parser so Gemini Nano responses do not throw `SyntaxError` and fall back to deterministic JS.
5. **Add `initializeDeviceModel()` Flow (`Finding #6`):** Wire explicit download trigger + progress indicator for Scenario 3 (First Model Download).
6. **Expose `ONLY_IN_CLOUD` Mode (`Finding #12`):** Add UI/router support to invoke `InferenceMode.ONLY_IN_CLOUD` for Scenario 9.
7. **Fix Multimodal Redaction (`SEC-01`):** Redact images on-device before any cloud upload and respect `force_on_device`.

---

## 2. Test Environment & Chrome Setup

### Hardware / OS Prerequisites (for Gemini Nano On-Device)
- Desktop Chrome (v138+ Stable or Chrome Canary) on macOS (Apple Silicon / ≥16 GB RAM or ≥4 GB VRAM GPU), Windows, Linux, or ChromeOS with ≥22 GB free disk space.
- Verify Chrome flags at `chrome://flags`:
  - `#optimization-guide-on-device-model` -> **Enabled BypassPerfRequirement**
  - `#prompt-api-for-gemini-nano` -> **Enabled** (or **Enabled multilingual** / **Enabled multimodal input**)
- Relaunch Chrome and open `chrome://on-device-internals` -> **Model Status** tab to inspect Gemini Nano download & load state.
- Confirm in DevTools Console:
  ```js
  await window.LanguageModel?.availability()
  // Expected values: "available" | "downloadable" | "downloading" | "unavailable"
  ```

### Test Input Requirement (Anti-Fake Verification)
**NEVER rely solely on the 4 built-in presets to verify live AI!** `runLocalDeterministicAudit` is hardcoded for keywords like `"90 days"`, `"weekends"`, `"non-compete"`, `"glucose"`.  
For EVERY scenario below, also test with a **novel custom document** containing zero preset keywords:
```text
RESIDENTIAL LEASE ADDENDUM
Tenant: Jordan Patel
Email: jordan.patel@testmail.org
SSN: 123-45-6789
Security Deposit: $4500

Clause 1: Landlord may enter the apartment at any hour without advance notice for marketing tours.
Clause 2: Tenant must pay a $350 fee every time a delivery driver rings the main lobby intercom.
```
*If the output returns `"No Major Red Flags Spotted"` (`runLocalDeterministicAudit` default), real AI inference did **NOT** run!*

---

## 3. Mandatory 9-Scenario Device Test Matrix

### Scenario 1 — Gemini Nano Available (End-to-End On-Device Verification)
- **Preconditions:** `await window.LanguageModel.availability()` returns `"available"`; `chrome://on-device-internals` shows model loaded; live Firebase configured; Online.
- **Steps:**
  1. Open ShieldPrompt with Chrome DevTools (**Network** + **Console** tabs open, Preserve log enabled).
  2. Paste the **novel custom lease document** above.
  3. Confirm UI capability badge reports Gemini Nano as **Available** (not hardcoded).
  4. Select **Auto Hybrid** -> click **Quick Local Summary (Free)** (`PREFER_ON_DEVICE`).
- **Expected Pass Criteria:**
  - `result.isLiveFirebase === true`.
  - `finalResponse.inferenceSource === "on_device"` (`InferenceSource.ON_DEVICE`).
  - UI badge displays `Live Firebase AI Logic · On-Device (Gemini Nano)`.
  - Output specifically flags the unannounced landlord entry and `$350` intercom delivery fee (proving real LLM generation, NOT deterministic fallback).
  - DevTools Network tab shows **0 requests** to `generativelanguage.googleapis.com` or `firebasevertexai.googleapis.com`.
  - Masked tokens (`[PERSON_1]`, `[EMAIL_1]`, etc.) are restored locally on screen cleanly.
- **Current Status:** `NOT EXECUTED (BLOCKED by Findings #2, #4, #9)`

---

### Scenario 2 — Gemini Nano Unavailable (Graceful Cloud Fallback)
- **Preconditions:** Desktop Chrome profile with `#prompt-api-for-gemini-nano` set to **Disabled** (or tested in Safari/Firefox); `window.LanguageModel` is `undefined` or `availability() === "unavailable"`; Online; live Firebase configured.
- **Steps:**
  1. Open ShieldPrompt and confirm UI accurately displays Gemini Nano as **Unavailable**.
  2. Paste the novel custom lease document.
  3. Select **Auto Hybrid** -> click **Quick Local Summary (Free)** (`PREFER_ON_DEVICE`).
- **Expected Pass Criteria:**
  - Firebase AI Logic `PREFER_ON_DEVICE` detects `chromeAdapter.isAvailable() === false` and seamlessly falls back to Cloud Gemini.
  - `finalResponse.inferenceSource === "in_cloud"` (`InferenceSource.IN_CLOUD`).
  - `result.isLiveFirebase === true`.
  - DevTools Network tab shows HTTP 200 to Firebase AI Logic endpoint with `X-Firebase-AppCheck` header.
  - Inspecting the HTTP POST request body in DevTools Network confirms **ZERO raw PII strings** (`Jordan Patel`, `jordan.patel@testmail.org`, `123-45-6789`, `$4500`) appear anywhere in the JSON request body.
- **Current Status:** `NOT EXECUTED (BLOCKED by Findings #4, #5, #7, #9)`

---

### Scenario 3 — First Model Download (Download Lifecycle & Progress)
- **Preconditions:** Fresh Chrome profile (or cleared Optimization Guide model directory in Chrome user data) with Prompt API flags enabled so `await window.LanguageModel.availability()` returns `"downloadable"`.
- **Steps:**
  1. Open ShieldPrompt.
  2. Verify UI detects `"downloadable"` state and presents a user-initiated **"Download On-Device Gemini Nano"** control (required for Chrome transient user activation).
  3. Click the button to invoke `model.initializeDeviceModel((progress) => ...)`.
  4. Observe progress updates from `0%` -> `100%` and check `chrome://on-device-internals`.
  5. While downloading (`availability === "downloading"`), run **Quick Local Summary** (`PREFER_ON_DEVICE`) and verify it smoothly falls back to Cloud Gemini without hanging or crashing.
  6. Once download completes (`availability === "available"`), run **Quick Local Summary** again.
- **Expected Pass Criteria:**
  - Download starts only upon user interaction (no `NotAllowedError` from missing user activation).
  - Progress bar updates monotonically (`0` to `1`).
  - Pre-completion `PREFER_ON_DEVICE` runs on Cloud (`in_cloud`); post-completion `PREFER_ON_DEVICE` runs on-device (`on_device`).
- **Current Status:** `NOT EXECUTED (BLOCKED by Finding #6 — initializeDeviceModel() not implemented)`

---

### Scenario 4 — Internet Disconnected (True Offline Resilience)
- **Preconditions:** Gemini Nano `"available"` on Desktop Chrome; app previously loaded once so Service Worker (`public/sw.js`) has precached app shell.
- **Steps:**
  1. Disconnect Wi-Fi / Ethernet **AND** set Chrome DevTools -> Network -> **Offline** (do **NOT** rely on the app's UI toggle!).
  2. Reload the page (`Cmd+R` / `Ctrl+R`) to verify offline PWA shell loading via Service Worker.
  3. Confirm top bar auto-detects `navigator.onLine === false` (**Offline**).
  4. Paste the novel custom lease document.
  5. Click **Quick Local Summary** and then **Deep Safe Audit**.
- **Expected Pass Criteria:**
  - App loads cleanly offline with zero blank screen (Note: verify `/slides.html` also loads offline after fixing Finding #14).
  - Both clicks route to `InferenceMode.ONLY_ON_DEVICE` and invoke **real Chrome Gemini Nano via `firebase/ai`** (NOT `runLocalDeterministicAudit`!).
  - `finalResponse.inferenceSource === "on_device"`, `result.isLiveFirebase === true`.
  - Remote Config network fetch is skipped (no multi-second network timeout delay).
  - Output genuinely analyzes the novel lease clauses offline.
- **Current Status:** `NOT EXECUTED (BLOCKED by Findings #1, #2, #12, #14)`

---

### Scenario 5 — Cloud Unavailable (Network Block / 503 / Invalid Key Fallback)
- **Preconditions:** Gemini Nano `"available"` on Desktop Chrome; browser is Online (`navigator.onLine === true`), **but** cloud API is unreachable.
- **Steps:**
  1. In Chrome DevTools -> Network -> **Network request blocking**, add patterns:
     - `*firebasevertexai.googleapis.com*`
     - `*generativelanguage.googleapis.com*`
  2. Paste the novel custom lease document.
  3. Select **Auto Hybrid** -> click **Deep Safe Audit (Hybrid)** (`PREFER_IN_CLOUD`).
  4. Repeat with **Network request blocking** removed, but enter an intentionally invalid API key to verify `403`/`400` error diagnostics.
- **Expected Pass Criteria:**
  - In `PREFER_IN_CLOUD` with blocked cloud endpoints (`FETCH_ERROR`), `@firebase/ai` `callCloudOrDevice()` (`index.esm.js:2590`) catches `AIErrorCode.FETCH_ERROR` and automatically falls back to Chrome Gemini Nano!
  - `finalResponse.inferenceSource === "on_device"` and `result.isLiveFirebase === true`.
  - When both cloud AND on-device fail (e.g., invalid key + Nano disabled), UI displays the **exact diagnostic error code** (not silent `catch {}`) and clearly marks any fallback output as non-AI fallback (`cloudScans` NOT incremented).
- **Current Status:** `NOT EXECUTED (BLOCKED by Findings #2, #4, #11)`

---

### Scenario 6 — Explicit `InferenceMode.PREFER_ON_DEVICE`
- **Preconditions:** Live Firebase configured; test twice — once with Nano `"available"` (6A) and once with Nano `"unavailable"` (6B).
- **Steps:**
  1. Trigger a task mapped to `InferenceMode.PREFER_ON_DEVICE` (**Quick Local Summary** in Auto Hybrid).
  2. Inspect logged `hybridParams.mode` and `finalResponse.inferenceSource`.
- **Expected Pass Criteria:**
  - `hybridParams.mode === "prefer_on_device"` (`InferenceMode.PREFER_ON_DEVICE`).
  - **6A (Nano available):** `inferenceSource === "on_device"`, 0 cloud inference requests in Network tab.
  - **6B (Nano unavailable):** `inferenceSource === "in_cloud"`, HTTP 200 cloud request containing masked text only.
- **Current Status:** `NOT EXECUTED (BLOCKED by Findings #2, #4, #5)`

---

### Scenario 7 — Explicit `InferenceMode.ONLY_ON_DEVICE`
- **Preconditions:** Test twice — once with Nano `"available"` (7A) and once with Nano `"unavailable"` (7B), both Online. Also test 7C with an attached image!
- **Steps:**
  1. Select **"On-Device Only"** in the routing mode selector.
  2. Click **Deep Safe Audit** (7A & 7B).
  3. Attach a PNG/JPEG receipt image while **"On-Device Only"** is active and click **Deep Safe Audit** (7C).
- **Expected Pass Criteria:**
  - `hybridParams.mode === "only_on_device"` (`InferenceMode.ONLY_ON_DEVICE`).
  - **7A (Nano available):** Executes on-device (`inferenceSource === "on_device"`), **ZERO** cloud network requests.
  - **7B (Nano unavailable):** `@firebase/ai` throws `AIErrorCode.API_NOT_ENABLED` / `UNSUPPORTED`; app **MUST NOT silently fall back to Cloud**! Zero cloud network requests; UI clearly notifies user that On-Device Gemini Nano is unavailable on this browser.
  - **7C (With image attached):** **MUST NOT override to `PREFER_IN_CLOUD`!** Either executes locally on Gemini Nano multimodal or blocks cloud upload with a privacy warning. Zero image bytes sent over network.
- **Current Status:** `NOT EXECUTED (BLOCKED by Findings #2, #3, #11)`

---

### Scenario 8 — Explicit `InferenceMode.PREFER_IN_CLOUD`
- **Preconditions:** Live Firebase configured; test Online with cloud healthy (8A) and Online with cloud endpoints blocked while Nano is `"available"` (8B).
- **Steps:**
  1. Select **Auto Hybrid** -> click **Deep Safe Audit (Hybrid)** (`PREFER_IN_CLOUD`).
  2. Inspect Network tab payload and response `inferenceSource`.
- **Expected Pass Criteria:**
  - `hybridParams.mode === "prefer_in_cloud"` (`InferenceMode.PREFER_IN_CLOUD`).
  - **8A (Cloud healthy):** Executes on Cloud Gemini (`inferenceSource === "in_cloud"`), returns schema-validated JSON, request body contains **zero raw PII**, and `X-Firebase-AppCheck` header is present.
  - **8B (Cloud blocked, Nano available):** Automatically falls back inside `@firebase/ai` to Gemini Nano (`inferenceSource === "on_device"`), `isLiveFirebase === true`.
- **Current Status:** `NOT EXECUTED (BLOCKED by Findings #2, #4, #5, #7)`

---

### Scenario 9 — Explicit `InferenceMode.ONLY_IN_CLOUD`
- **Preconditions:** Live Firebase configured; UI updated to allow selecting `ONLY_IN_CLOUD` (currently unreachable — Finding #12). Test with cloud healthy (9A) and with cloud blocked while Nano is `"available"` (9B).
- **Steps:**
  1. Select **Only In Cloud** (`ONLY_IN_CLOUD`) mode.
  2. Run analysis with cloud reachable (9A), then repeat with cloud endpoints blocked in DevTools (9B).
- **Expected Pass Criteria:**
  - `hybridParams.mode === "only_in_cloud"` (`InferenceMode.ONLY_IN_CLOUD`).
  - **9A (Cloud reachable):** Executes strictly on Cloud Gemini (`inferenceSource === "in_cloud"`), zero on-device session created.
  - **9B (Cloud blocked, even with Nano available):** `@firebase/ai` throws `FETCH_ERROR` and **MUST NOT fall back to on-device Gemini Nano**; UI displays explicit cloud-unavailable error.
- **Current Status:** `NOT EXECUTED (BLOCKED by Findings #4, #5, #12)`

---

## 4. Judge Verification Evidence Log Template

Fill out this table ONLY after executing the real tests on Desktop Chrome and saving screenshots/HAR traces:

| Scenario | Chrome Version & OS | `LanguageModel.availability()` | `hybridParams.mode` | Observed `inferenceSource` | Raw PII in Network Body? | Pass / Fail | Evidence Artifact Path |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1. Nano Available | _TBD_ | _TBD_ | `prefer_on_device` | _TBD_ | _TBD_ | **NOT RUN** | _TBD_ |
| 2. Nano Unavailable | _TBD_ | _TBD_ | `prefer_on_device` | _TBD_ | _TBD_ | **NOT RUN** | _TBD_ |
| 3. First Download | _TBD_ | _TBD_ | `prefer_on_device` | _TBD_ | _TBD_ | **NOT RUN** | _TBD_ |
| 4. Internet Disconnected | _TBD_ | _TBD_ | `only_on_device` | _TBD_ | _TBD_ | **NOT RUN** | _TBD_ |
| 5. Cloud Unavailable | _TBD_ | _TBD_ | `prefer_in_cloud` | _TBD_ | _TBD_ | **NOT RUN** | _TBD_ |
| 6. `PREFER_ON_DEVICE` | _TBD_ | _TBD_ | `prefer_on_device` | _TBD_ | _TBD_ | **NOT RUN** | _TBD_ |
| 7. `ONLY_ON_DEVICE` | _TBD_ | _TBD_ | `only_on_device` | _TBD_ | _TBD_ | **NOT RUN** | _TBD_ |
| 8. `PREFER_IN_CLOUD` | _TBD_ | _TBD_ | `prefer_in_cloud` | _TBD_ | _TBD_ | **NOT RUN** | _TBD_ |
| 9. `ONLY_IN_CLOUD` | _TBD_ | _TBD_ | `only_in_cloud` | _TBD_ | _TBD_ | **NOT RUN** | _TBD_ |

