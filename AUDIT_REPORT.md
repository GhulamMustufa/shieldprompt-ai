# ShieldPrompt — Comprehensive Engineering & Hackathon Audit Report

**Audit Date:** November 18, 2026  
**Project Directory:** `/Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai`  
**Target Competition:** Google `#BuildHybridAI 2026` (Submission Deadline: November 30, 2026, 2:00 PM PST; Judging: December 9–16, 2026)  
**Installed Firebase SDK:** `firebase@13.4.0` (`@firebase/ai@3.1.0`)  
**Audit Mode:** Read-Only Static & Runtime-Contract Code Audit (no source code modified)

---

## Executive Verdict

**NOT READY FOR GOOGLE HACKATHON JUDGING (NO-GO).**

While ShieldPrompt has a clean Next.js 15 / React 19 UI, a well-structured PWA shell, and genuinely imports the official `firebase/ai` (`@firebase/ai@3.1.0`), `firebase/app-check`, and `firebase/remote-config` SDKs, **real hybrid inference is currently non-functional or bypassed across almost every critical path a Google judge will test**:

1. **Zero live Firebase configuration** exists in the workspace or public demo, causing every run to execute a hardcoded keyword-matching script (`runLocalDeterministicAudit`) with artificial `setTimeout` delays (`180ms` / `320ms`).
2. **Offline mode hard-bypasses Firebase AI Logic** (`src/lib/firebase-ai-client.ts:216`), meaning Chrome Gemini Nano is **never invoked offline** even when Firebase is configured and Gemini Nano is downloaded.
3. **On-device Gemini Nano output crashes `JSON.parse()`** (`src/lib/firebase-ai-client.ts:301`) because `onDeviceParams` omits `promptOptions.responseConstraint`, causing real on-device runs to silently fall back to hardcoded heuristics inside an empty `catch {}`.
4. **Cloud fallback defaults to deprecated `gemini-2.5-flash`**, which was restricted/deprecated on the Gemini Developer API on **November 2, 2026** (new Firebase projects fail) and auto-reroutes on **December 1, 2026** — whereas the installed `@firebase/ai@3.1.0` SDK itself defaults to `gemini-3.5-flash-lite`.
5. **Multimodal image uploads transmit 100% raw, unredacted images (plus EXIF metadata) straight to Cloud Gemini** while the UI falsely displays **"0 bytes sent raw"** and **"Stays 100% on your device"**.
6. **App Check is optional and broken for production builds** if `.env.example` (`NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN=true`) is copied verbatim.

---

## 1. Firebase Hybrid Inference Audit

### 1.1 Verification Matrix (`src/lib/firebase-ai-client.ts` & `src/lib/hybrid-router.ts`)

| Verification Check | Status | Audit Verdict & Evidence |
| :--- | :--- | :--- |
| Firebase AI Logic genuinely imported & invoked | **PARTIAL / BYPASSED** | `src/lib/firebase-ai-client.ts:4-12` genuinely imports `getAI`, `getGenerativeModel`, `GoogleAIBackend`, `InferenceMode`, `InferenceSource`, `Schema`, `HybridParams` from `firebase/ai`. However, line 216 bypasses the SDK entirely whenever `!config` OR `(!options.isOnline && options.firebaseMode === "ONLY_ON_DEVICE")`. Stage 1 (`mask_pii`) never calls Firebase AI Logic at all. |
| `InferenceMode` values correctly configured | **PARTIAL** | `mapInferenceMode()` (`firebase-ai-client.ts:90-101`) correctly maps all 4 SDK enum values (`ONLY_ON_DEVICE`, `PREFER_ON_DEVICE`, `PREFER_IN_CLOUD`, `ONLY_IN_CLOUD`). However, `hybrid-router.ts` **never emits `ONLY_IN_CLOUD`** (even `"force_cloud"` maps to `"PREFER_IN_CLOUD"` at line 85), and `"force_on_device"` silently downgrades to `"PREFER_IN_CLOUD"` when an image is attached (`hybrid-router.ts:68`). |
| Chrome Gemini Nano genuinely supported | **BROKEN IN PRACTICE** | `@firebase/ai@3.1.0` uses `window.LanguageModel` via `ChromeAdapterImpl`. ShieldPrompt fails to support it end-to-end because: (a) `model.initializeDeviceModel()` is never called to download Gemini Nano; (b) `hasOnDeviceModel: true` is hardcoded (`page.tsx:107,147`) instead of checking `window.LanguageModel?.availability()`; (c) `onDeviceParams` lacks `promptOptions.responseConstraint`, so Gemini Nano text output fails `JSON.parse()` at line 301; (d) offline mode short-circuits before calling the SDK. |
| Cloud Gemini works using real Firebase credentials | **UNVERIFIED / AT RISK** | No `.env.local`, `.firebaserc`, or deployed live Firebase project exists in this repo. Even when credentials are supplied via `FirebaseConfigDialog`, new projects targeting hardcoded `gemini-2.5-flash` face Nov 2, 2026 deprecation errors, and updating keys in the dialog reuses the stale `getApp()` singleton (`firebase-ai-client.ts:235`). |
| `inferenceSource` correctly captured | **PARTIAL** | On live SDK success, `finalResponse.inferenceSource` (`firebase-ai-client.ts:306`) is legitimately populated by `@firebase/ai@3.1.0` (`processStream` -> `createEnhancedContentResponse`). However, if `inferenceSource` is `undefined`, it silently defaults to `"IN_CLOUD"`, and the deterministic fallback falsely reports `engineUsed: "IN_CLOUD"` for `PREFER_IN_CLOUD` (`local-hybrid-fallback.ts:173`) despite zero cloud traffic. |
| Local/cloud fallback works | **BROKEN FOR ON-DEVICE FALLBACK** | In `@firebase/ai@3.1.0` (`callCloudOrDevice`), `PREFER_ON_DEVICE` falls back to cloud when Nano is unavailable, and `PREFER_IN_CLOUD` falls back to Nano on `FETCH_ERROR` / `ERROR` / `API_NOT_ENABLED`. However, if `PREFER_IN_CLOUD` falls back to Nano, Nano output crashes `JSON.parse()` at line 301. And when the user is offline, `hybrid-router.ts:54` switches to `ONLY_ON_DEVICE`, which `firebase-ai-client.ts:216` intercepts and routes to deterministic JS instead of Nano! |
| Selected cloud model valid and supported | **FAIL (DEPRECATED)** | Hardcoded `"gemini-2.5-flash"` (`firebase-ai-client.ts:41`, `.env.example:14`, `FirebaseConfigDialog.tsx:29,39,112,228`). Deprecated on Gemini Developer API on Nov 2, 2026 (auto-rerouted Dec 1, 2026). Installed `@firebase/ai@3.1.0` (`index.esm.js:36`) specifies `DEFAULT_HYBRID_IN_CLOUD_MODEL = 'gemini-3.5-flash-lite'`. |

---

### 1.2 Real Firebase AI Logic Inference vs. Deterministic Demo Fallback

Judges must be able to immediately distinguish genuine LLM inference from scripted demo output. Currently, ShieldPrompt blurs this boundary severely:

| Execution Path | Trigger Condition | Actual Code Executed | Real AI Inference? | What UI Claims |
| :--- | :--- | :--- | :--- | :--- |
| **1. Default / No Config** | No `.env.local` and no `localStorage` config | `firebase-ai-client.ts:216-232` -> `setTimeout(180/320ms)` -> `runLocalDeterministicAudit()` (`if (lower.includes("90 days"))`) | **NO** (Hardcoded keyword rules tailored to the 4 presets) | Shows Cloud icon (`engineUsed: "IN_CLOUD"`), increments `Cloud` scan counter, shows `"Hybrid Sandbox Engine"` badge |
| **2. Offline Mode (Even WITH Live Firebase + Gemini Nano!)** | `!options.isOnline` (real offline OR UI toggle) | `hybrid-router.ts:54` emits `ONLY_ON_DEVICE` -> **`firebase-ai-client.ts:216` short-circuits BEFORE `getGenerativeModel()`** -> `runLocalDeterministicAudit()` | **NO** (Never invokes Chrome Gemini Nano!) | Shows `"On-Device Local Engine (Offline Ready)"` and `"Firebase Mode: ONLY_ON_DEVICE"` |
| **3. Live Firebase + Gemini Nano (`PREFER_ON_DEVICE` / `ONLY_ON_DEVICE`)** | Firebase configured + Chrome Nano `"available"` + Online | `model.generateContentStream()` calls `ChromeAdapterImpl.generateContentStream()` -> Nano returns prose/markdown -> **`JSON.parse(rawText)` throws** -> `catch` runs `runLocalDeterministicAudit()` | **CRASHES -> FALLS BACK TO NO** | Shows `"Resilient Local Fallback (Verify Firebase AI Logic setup)"` with zero error diagnostics |
| **4. Live Firebase + Cloud (`PREFER_IN_CLOUD` or `PREFER_ON_DEVICE` cloud fallback)** | Firebase configured + Online + valid non-deprecated model + valid App Check (if enforced) | `model.generateContentStream()` calls `generateContentStreamOnCloud()` with `AUDIT_RESPONSE_SCHEMA` -> parses JSON -> reads `finalResponse.inferenceSource` | **YES** (Genuine Cloud Gemini only — fails if model is deprecated `gemini-2.5-flash` on new project) | Shows `"Live Firebase AI Logic · Cloud (<model>)"` |
| **5. Stage 1 Privacy Masking (`mask_pii`)** | Every keystroke in `rawText` | `src/app/page.tsx:99` -> `maskSensitiveData(rawText)` (7 synchronous JS regexes) | **NO** (Pure regex; never touches `firebase/ai`) | README / Slides / Submission claim **`InferenceMode.ONLY_ON_DEVICE`** |

---

## 2. Competition-Risk-Ranked Findings Registry

Findings are ranked from **highest competition disqualification / judging penalty risk** to lowest. Security-specific deep dives (Threat Model, PII Vault, Multimodal, Storage) are cross-referenced and expanded in [SECURITY_FINDINGS.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/SECURITY_FINDINGS.md).

---

### Finding #1 — Offline Mode Bypasses Firebase AI Logic & Never Runs Chrome Gemini Nano
- **Severity:** CRITICAL (Competition Risk #1)
- **Affected file:** [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L216-L232)
- **Exact problem:** When `options.isOnline` is `false`, `decideHybridRoute` returns `firebaseMode: "ONLY_ON_DEVICE"` (`hybrid-router.ts:54-65`). Line 216 of `firebase-ai-client.ts` then executes `if (!config || (!options.isOnline && options.firebaseMode === "ONLY_ON_DEVICE"))`, immediately short-circuiting to `runLocalDeterministicAudit` with a fake `setTimeout(180ms)` instead of invoking `getGenerativeModel(ai, { mode: InferenceMode.ONLY_ON_DEVICE })`. Consequently, genuine offline Gemini Nano inference via Firebase AI Logic is **dead code**.
- **Evidence:**
  ```ts
  // src/lib/firebase-ai-client.ts:216-224
  if (!config || (!options.isOnline && options.firebaseMode === "ONLY_ON_DEVICE")) {
    const simulatedDelay = options.firebaseMode.includes("ON_DEVICE") ? 180 : 320;
    await new Promise((r) => setTimeout(r, simulatedDelay));
    const localResult = runLocalDeterministicAudit(...);
  ```
- **Recommended correction:** Remove `(!options.isOnline && options.firebaseMode === "ONLY_ON_DEVICE")` from the short-circuit condition. When offline (or in `ONLY_ON_DEVICE`), skip `resolveCloudModelName()` (Remote Config network fetch) and directly invoke `getGenerativeModel(ai, hybridParams)` so `@firebase/ai` routes through `ChromeAdapterImpl` to local Gemini Nano. Only fall back to a clearly labeled non-AI emergency mode if `ChromeAdapterImpl` throws `API_NOT_ENABLED` / `UNSUPPORTED`, and allow on-device Nano execution even before cloud credentials are entered (note: `initializeApp` only needs minimal config or a public demo Firebase config).
- **How to verify the fix:** Open Desktop Chrome with Gemini Nano downloaded (`chrome://on-device-internals` shows model loaded), enable DevTools Network -> **Offline**, click **Quick Local Summary**, and verify in Console/DevTools that `model.generateContentStream()` executes, `finalResponse.inferenceSource === "on_device"`, zero network requests succeed, and the output is genuine generative text for a novel custom contract (not containing preset keywords like `"90 days"`).

---

### Finding #2 — On-Device Gemini Nano Crashes `JSON.parse()` Because `responseConstraint` Is Missing
- **Severity:** CRITICAL (Competition Risk #2)
- **Affected file:** [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L257-L304)
- **Exact problem:** `inCloudParams.generationConfig` enforces JSON output via `responseMimeType: "application/json"` and `responseSchema: AUDIT_RESPONSE_SCHEMA`, but `onDeviceParams` (`lines 257-272`) provides **no `promptOptions.responseConstraint`** JSON Schema and **no JSON schema instructions** in the system prompt. Chrome's Prompt API (`session.promptStreaming(contents, this.onDeviceParams.promptOptions)` in `@firebase/ai/dist/esm/index.esm.js:1037`) returns free-form prose or markdown-fenced JSON, which unconditionally throws `SyntaxError` on `JSON.parse(rawText)` at line 301 and silently triggers the deterministic fallback in the `catch` block (line 319).
- **Evidence:**
  ```ts
  // src/lib/firebase-ai-client.ts:257-272 (no promptOptions.responseConstraint!)
  onDeviceParams: {
    createOptions: {
      initialPrompts: [{ role: "system", content: [{ type: "text", value: "You are ShieldPrompt..." }] }],
    },
  }
  // Line 301: unprotected JSON.parse()
  const parsed = JSON.parse(rawText) as ...;
  ```
  Verified in installed `@firebase/ai@3.1.0` (`node_modules/@firebase/ai/dist/ai-public.d.ts:1815-1817`): `OnDeviceParams.promptOptions` natively supports `responseConstraint?: object` (standard JSON Schema).
- **Recommended correction:**
  1. Add `promptOptions: { responseConstraint: AUDIT_JSON_SCHEMA_PLAIN_OBJECT }` to `onDeviceParams` matching the exact structure of `AUDIT_RESPONSE_SCHEMA` (using standard JSON Schema `{ type: "object", properties: {...}, required: [...] }`).
  2. Add a defensive JSON parser helper that strips markdown code fences (````json ... ````), extracts the JSON object, validates required fields/types, and gracefully adapts plain-text on-device responses into a valid `HybridAnalysisResult` (preserving `isLiveFirebase: true` and `engineUsed: "ON_DEVICE"`) rather than discarding genuine Gemini Nano output!
- **How to verify the fix:** Run `ONLY_ON_DEVICE` in Desktop Chrome with Gemini Nano available on a completely novel document (e.g., an apartment lease with unusual clauses). Verify `finalResponse.inferenceSource === "on_device"`, `isLiveFirebase === true`, no `SyntaxError` thrown, and the rendered findings reflect the actual lease text.

---

### Finding #3 — Raw Unredacted Images Uploaded Directly to Cloud Gemini While UI Claims "0 Bytes Sent Raw"
- **Severity:** CRITICAL (Competition Risk #3)
- **Affected files:**
  - [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L140-L164), [L282-L288](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L282-L288)
  - [src/lib/hybrid-router.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/hybrid-router.ts#L68), [L111-L122](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/hybrid-router.ts#L111-L122)
  - [src/app/page.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L121-L127), [L151-L157](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L151-L157), [L333-L336](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L333-L336), [L702](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L702)
  - [src/lib/local-history.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/local-history.ts#L18), [L49](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/local-history.ts#L49)
- **Exact problem:** Attached photos/receipts undergo **zero redaction and zero EXIF stripping**. `fileToBase64Part` encodes the original `File` verbatim and sends it to Cloud Gemini via `PREFER_IN_CLOUD` — even if the user selected `"On-Device Only"` (`hybrid-router.ts:68` bypasses `force_on_device` when `hasImageAttachment` is true!). Simultaneously, the UI displays `"Private Data Leaked: 0 bytes sent raw"` and the Payload Proof hardcodes `rawPiiBytesSent: 0`.
- **Evidence:** `firebase-ai-client.ts:282-284`: `const contentInput = options.imageFile ? [promptText, await fileToBase64Part(options.imageFile)] : promptText;` and `local-history.ts:49`: `rawPiiBytesSent: 0`.
- **Recommended correction:** Implement an on-device canvas pipeline that (1) strips EXIF metadata via `<canvas>` re-encoding, (2) runs local OCR/redaction or interactive blur/box redaction before cloud upload (or routes JPEG/PNG images to `ONLY_ON_DEVICE` Gemini Nano multimodal when `force_on_device` is selected, since `ChromeAdapterImpl.SUPPORTED_MIME_TYPES` supports `image/jpeg` and `image/png`), and (3) truthfully reports image redaction status in the Payload Proof rather than hardcoding `rawPiiBytesSent: 0`.
- **How to verify the fix:** Attach a test image containing visible text PII and EXIF GPS tags. Inspect the outgoing HTTPS `streamGenerateContent` payload in Chrome DevTools -> Network: decode the base64 `inlineData.data`, confirm EXIF metadata is stripped, confirm PII regions are redacted (or confirm zero cloud request occurs when On-Device Only / unredacted block is active).

---

### Finding #4 — No Live Provisioned Firebase Project or Public Demo (App Runs Deterministic Fallback Out-of-the-Box)
- **Severity:** CRITICAL (Competition Risk #4)
- **Affected files:** [.env.example](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/.env.example), [firebase.json](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/firebase.json), [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L45-L79), [README.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/README.md)
- **Exact problem:** No `.firebaserc`, no provisioned Firebase AI Logic project (`npx firebase-tools init ailogic`), no deployed Firebase Hosting URL, and no live public Firebase web config exist. Any judge opening the demo immediately hits deterministic regex heuristics (`isLiveFirebase: false`) unless they manually create their own Firebase project and paste API keys into the modal.
- **Evidence:** `ls -la` confirms no `.env.local` and no `.firebaserc`; `git remote -v` is empty; `README.md` and `SUBMISSION.md` contain no live URL.
- **Recommended correction:** Provision a dedicated Firebase project (`npx firebase-tools init ailogic`), enable App Check (reCAPTCHA Enterprise), restrict the Web API key by HTTP referrer + required APIs in Google Cloud Console, configure production env vars for the deployed Firebase Hosting build, and deploy to `https://<project-id>.web.app`. Clearly badge Demo Fallback vs. Live Firebase AI Logic so judges never confuse the two.
- **How to verify the fix:** Open the deployed public URL in an incognito Desktop Chrome window without entering any keys. Click **Deep Safe Audit** and verify a real HTTP 200 request to `firebasevertexai.googleapis.com` / `generativelanguage.googleapis.com` with an `X-Firebase-AppCheck` header and `isLiveFirebase === true`.

---

### Finding #5 — Hardcoded Deprecated Cloud Model (`gemini-2.5-flash`) Fails on New Projects & Retires Dec 1, 2026
- **Severity:** CRITICAL (Competition Risk #5)
- **Affected files:**
  - [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L41)
  - [.env.example](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/.env.example#L14)
  - [src/components/FirebaseConfigDialog.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/components/FirebaseConfigDialog.tsx#L29), [L39](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/components/FirebaseConfigDialog.tsx#L39), [L112](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/components/FirebaseConfigDialog.tsx#L112), [L228](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/components/FirebaseConfigDialog.tsx#L228)
  - [README.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/README.md#L16), [SUBMISSION.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/SUBMISSION.md#L17), [public/slides.html](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/public/slides.html#L66), [src/lib/local-hybrid-fallback.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/local-hybrid-fallback.ts#L122)
- **Exact problem:** `gemini-2.5-flash` was formally deprecated on the Gemini Developer API on **November 2, 2026** (new projects without historical usage are blocked) and is scheduled to auto-reroute to `gemini-3.5-flash-lite` on **December 1, 2026** (8 days before #BuildHybridAI judging). Meanwhile, `@firebase/ai@3.1.0` (`node_modules/@firebase/ai/dist/esm/index.esm.js:36`) already defines `DEFAULT_HYBRID_IN_CLOUD_MODEL = 'gemini-3.5-flash-lite'`.
- **Evidence:** `firebase-ai-client.ts:41`: `process.env.NEXT_PUBLIC_HYBRID_CLOUD_MODEL || "gemini-2.5-flash";` vs. `node_modules/@firebase/ai/dist/esm/index.esm.js:36`: `const DEFAULT_HYBRID_IN_CLOUD_MODEL = 'gemini-3.5-flash-lite';`.
- **Recommended correction:** Update the default model across code, `.env.example`, Remote Config defaults, and docs to a currently supported Gemini 3.x model (e.g., `gemini-3.5-flash-lite` for fast hybrid fallback or `gemini-3.8-flash` for deep audits, verified against [Firebase AI Logic Models](https://firebase.google.com/docs/ai-logic/models)).
- **How to verify the fix:** Provision a brand-new Firebase project, invoke `executeHybridAnalysis` in `PREFER_IN_CLOUD` mode, and confirm HTTP 200 response from the Gemini Developer API with the new model string in the request URL and response badge.

---

### Finding #6 — `model.initializeDeviceModel()` Is Never Called (First Gemini Nano Download Never Triggers)
- **Severity:** HIGH (Competition Risk #6)
- **Affected file:** [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L275-L289), [src/app/page.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx)
- **Exact problem:** In `@firebase/ai@3.1.0` (`index.esm.js:1000-1003, 3313-3330`), when Chrome reports `availability === "downloadable"`, `PREFER_ON_DEVICE` immediately falls back to cloud **without starting the download**, and `ONLY_ON_DEVICE` expects `model.initializeDeviceModel(onDownloadProgress)` to have been called inside a user gesture. Because ShieldPrompt never calls `initializeDeviceModel()`, judges on a fresh Chrome profile will never download Gemini Nano through the app and will see zero download progress feedback.
- **Evidence:** Zero occurrences of `initializeDeviceModel` across the entire `src/` directory. Confirmed required in `node_modules/@firebase/ai/dist/esm/index.esm.js:3290-3330`.
- **Recommended correction:** Expose an explicit user-triggered **"Download / Initialize On-Device Gemini Nano"** button (and trigger `model.initializeDeviceModel((progress) => ...)` on click inside a user gesture) showing live `0%–100%` progress when `LanguageModel.availability()` returns `"downloadable"` or `"downloading"`.
- **How to verify the fix:** On a Chrome profile with flags enabled and model not yet downloaded (`availability === "downloadable"`), click the initialize button, verify progress updates from `0` to `1`, and confirm subsequent `PREFER_ON_DEVICE` calls execute with `inferenceSource === "on_device"`.

---

### Finding #7 — Major PII Masking Gaps Allow Raw PII to Leak to Cloud (Including in Built-In Sample #3)
- **Severity:** HIGH (Competition Risk #7)
- **Affected file:** [src/lib/privacy-vault.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/privacy-vault.ts#L31-L73)
- **Exact problem:** The 7 hardcoded regex rules miss common real-world PII: unlabeled person names, ALL CAPS names, hyphenated/Unicode names, company names without exact 5 labels (even **`"Orbit Labs"` in ShieldPrompt's own `startup-nda` sample leaks unmasked!**), currency amounts without commas or non-USD symbols (`$500`, `$5000`, `€12,500`, `MYR 15,000`), bare SSNs (`123-45-6789`), spaced IBANs (`DE89 3704 ...`), 8–9 digit bank/routing numbers, street addresses, dates of birth, and personal URLs. (See full breakdown in [SECURITY_FINDINGS.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/SECURITY_FINDINGS.md).)
- **Evidence:** In `src/lib/sample-documents.ts:63`, `"Orbit Labs"` is not matched by `PATTERN_RULES` (`privacy-vault.ts:70`) and appears verbatim in `maskResult.maskedText`. In `privacy-vault.ts:57`, `(?:\,\d{3})+` mandates a comma, so `$500` and `$12500` pass through unmasked.
- **Recommended correction:** Expand deterministic regexes (bare SSN, spaced IBAN, non-comma/multi-currency amounts, DOB, street addresses, national IDs, API keys), add optional **real on-device Gemini Nano (`ONLY_ON_DEVICE`) NER pass** for unstructured person/company/address detection when Nano is available, and let users click/highlight any custom term to add it to the local vault before clicking Cloud Audit.
- **How to verify the fix:** Add Vitest regression tests covering `"Orbit Labs"`, bare SSN `123-45-6789`, `$500`, `$12500`, `€9,000`, spaced IBAN `DE89 3704 0044 0532 0130 00`, `DOB: 1990-05-14`, `123 Main St, San Francisco, CA 94105`, and `SARAH CHEN`; assert none appear in `maskedText`.

---

### Finding #8 — Restoration Vault Vulnerable to Collision, Chained Replacement, `$`-Pattern Corruption & Cloud Prompt-Injection Exfiltration
- **Severity:** HIGH (Competition Risk #8)
- **Affected files:** [src/lib/privacy-vault.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/privacy-vault.ts#L105), [L156-L166](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/privacy-vault.ts#L156-L166), [src/app/page.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L191-L196)
- **Exact problem:**
  1. `output.replace(regex, original)` passes a raw string as replacement, so `$&`, `$'`, `` $` ``, `$$` in secret values corrupt restored text.
  2. Multi-pass sequential replacement allows second-order chaining if one secret contains another token string (e.g., `[ACCOUNT_1]`).
  3. Predictable `[PERSON_1]` placeholders collide with literal `[PERSON_1]` strings already present in input documents (`privacy-vault.ts:120,126`).
  4. Cloud responses (or indirect prompt injections inside malicious contracts) can emit `[ACCOUNT_1]` or `[ID_NUMBER_1]` inside `safeReplyDraft`, and `page.tsx:191-196` blindly restores and copies the user's real bank account/passport into an outgoing reply.
- **Evidence:** `privacy-vault.ts:161-164`: `for (const [token, original] of Object.entries(vault)) { ... output = output.replace(new RegExp(escaped, "g"), original); }`.
- **Recommended correction:** Use a collision-free per-session nonce token format (or verify absence in input before assigning), perform **single-pass** token restoration with a replacer function (`text.replace(combinedTokenRegex, (tok) => vault[tok] ?? tok)`), and enforce a **category restoration policy** that blocks automatic un-masking of `ACCOUNT` and `ID_NUMBER` inside `safeReplyDraft` (highlighting any model-injected sensitive tokens with a warning before copy).
- **How to verify the fix:** Add unit tests with (a) literal `[PERSON_1]` in source input, (b) secret containing `$&` and `$$`, (c) secret containing `[ACCOUNT_1]`, and (d) simulated cloud response injecting `[ACCOUNT_1]` into `safeReplyDraft`; verify zero corruption, zero chaining, and blocked auto-restoration of sensitive credentials in outbound replies.

---

### Finding #9 — Misleading Claims About Stage 1 Using `InferenceMode.ONLY_ON_DEVICE` & Hardcoded `hasOnDeviceModel: true`
- **Severity:** HIGH (Competition Risk #9)
- **Affected files:** [src/app/page.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L99), [L107](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L107), [L147](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L147), [README.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/README.md#L14), [SUBMISSION.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/SUBMISSION.md#L14), [public/slides.html](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/public/slides.html#L96-L100)
- **Exact problem:** Documentation and slides present Stage 1 PII masking as running on Firebase AI Logic `InferenceMode.ONLY_ON_DEVICE`, whereas `page.tsx:99` only runs synchronous regex `maskSensitiveData(rawText)` and never invokes `firebase/ai`. Additionally, `page.tsx:107` and `147` hardcode `hasOnDeviceModel: true`, falsely telling Safari/Firefox/non-Nano Chrome users that Gemini Nano is detected and will run locally.
- **Evidence:** `page.tsx:107`: `hasOnDeviceModel: true,`; `firebase-ai-client.ts:197`: `task: Exclude<HybridTaskType, "mask_pii">`.
- **Recommended correction:** Query actual Chrome built-in AI availability (`(window as any).LanguageModel?.availability()`) on mount and reflect real status (`available`, `downloadable`, `downloading`, `unavailable`) in the UI and `decideHybridRoute()`. Either (a) add a genuine optional `ONLY_ON_DEVICE` Gemini Nano PII-extraction pass for Stage 1, or (b) accurately describe Stage 1 as deterministic local regex vaulting + Stage 2/3 as Firebase AI Logic Hybrid Inference.
- **How to verify the fix:** Open the app in Firefox or Chrome with Prompt API disabled; confirm the UI accurately shows `Gemini Nano: Unavailable (Cloud fallback active)` and `expectedTarget: "CLOUD"` instead of claiming Nano is present.

---

### Finding #10 — App Check Optional by Default & Production-Breaking Debug Token Default in `.env.example`
- **Severity:** HIGH (Competition Risk #10)
- **Affected files:** [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L121-L138), [.env.example](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/.env.example#L11), [src/components/FirebaseConfigDialog.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/components/FirebaseConfigDialog.tsx#L237)
- **Exact problem:** App Check is silently skipped when `recaptchaEnterpriseKey` is empty (`firebase-ai-client.ts:123`), exposing API quota if un-enforced or causing silent `403` failures if enforced. Furthermore, `.env.example:11` sets `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN=true`; if copied into a production build, `window.FIREBASE_APPCHECK_DEBUG_TOKEN = true` overrides reCAPTCHA Enterprise for every visitor and causes **100% of external judges to fail App Check attestation**.
- **Evidence:** `.env.example:11`: `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN=true`; `firebase-ai-client.ts:125`: `if (process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN === "true")`.
- **Recommended correction:** Default `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN=false` in `.env.example`, gate debug token activation strictly to `process.env.NODE_ENV === "development"` (or `localhost` hostname check), surface App Check status in the UI, and configure reCAPTCHA Enterprise for the hosted production domain.
- **How to verify the fix:** Run `npm run build`, inspect built JS chunks in `out/_next/static/` to verify `FIREBASE_APPCHECK_DEBUG_TOKEN` is never enabled on production hosts, and verify real reCAPTCHA Enterprise `X-Firebase-AppCheck` tokens succeed against enforced Firebase AI Logic.

---

### Finding #11 — Silent Error Swallowing, Stale `FirebaseApp` Singleton & False `IN_CLOUD` Telemetry on Local Fallback
- **Severity:** HIGH (Competition Risk #11)
- **Affected files:** [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L43), [L235](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L235), [L319-L331](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L319-L331), [src/lib/local-hybrid-fallback.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/local-hybrid-fallback.ts#L173), [src/lib/local-history.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/local-history.ts#L107-L111)
- **Exact problem:**
  1. `catch {}` at `firebase-ai-client.ts:319` discards every Firebase/SDK/network error without logging or surfacing an error reason.
  2. `getApps().length ? getApp() : initializeApp(config)` (`line 235`) ignores updated credentials entered in `FirebaseConfigDialog` until a full page reload, and `appCheckInitialized` (`line 43`) is never reset.
  3. `runLocalDeterministicAudit` sets `engineUsed: firebaseMode.includes("ON_DEVICE") ? "ON_DEVICE" : "IN_CLOUD"` (`local-hybrid-fallback.ts:173`), causing offline/demo fallback runs to falsely display `"Cloud"` and increment `sessionStats.cloudScans`.
- **Evidence:** `local-hybrid-fallback.ts:173`: `engineUsed: firebaseMode.includes("ON_DEVICE") ? "ON_DEVICE" : "IN_CLOUD", ... isLiveFirebase: false`.
- **Recommended correction:** Capture and expose `fallbackReason` / structured error codes (`error.code`, `error.message`) in UI diagnostics and `console.warn`; key/delete-and-reinitialize `FirebaseApp` (via `deleteApp(getApp())`) when `saveFirebaseConfig` changes credentials; and distinguish `"LOCAL_FALLBACK"` from `"IN_CLOUD"` / `"ON_DEVICE"` in telemetry stats so demo runs never inflate Cloud AI metrics.
- **How to verify the fix:** Enter an invalid API key in `FirebaseConfigDialog`, run Deep Audit -> verify exact Firebase error code displays cleanly and `cloudScans` stays `0`; then enter valid credentials without refreshing -> verify live inference succeeds immediately.

---

### Finding #12 — `ONLY_IN_CLOUD` Mode Unreachable, Remote Config Blocks On-Device Calls & Streaming Not Wired to UI
- **Severity:** MEDIUM (Competition Risk #12)
- **Affected files:** [src/lib/hybrid-router.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/hybrid-router.ts#L82-L93), [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L103-L119), [L238-L241](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L238-L241), [src/app/page.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L151-L157)
- **Exact problem:**
  1. `decideHybridRoute` never returns `ONLY_IN_CLOUD` (`force_cloud` returns `PREFER_IN_CLOUD`), making `InferenceMode.ONLY_IN_CLOUD` unreachable via UI.
  2. `resolveCloudModelName()` awaits a Remote Config network call (`fetchAndActivate`) on **every scan** before creating the model — even for `ONLY_ON_DEVICE` or offline runs, adding unnecessary latency.
  3. `page.tsx:151` never passes `onStreamChunk` to `executeHybridAnalysis()`, negating the perceived latency benefit of `generateContentStream()`.
- **Evidence:** `hybrid-router.ts:85` returns `"PREFER_IN_CLOUD"`; `firebase-ai-client.ts:238` runs `await resolveCloudModelName(...)` unconditionally before `getGenerativeModel()`; `page.tsx:151-157` omits `onStreamChunk`.
- **Recommended correction:** Skip Remote Config fetch when `!options.isOnline` or `firebaseMode === "ONLY_ON_DEVICE"` (and cache the resolved model in memory with a short timeout); expose an explicit `ONLY_IN_CLOUD` testing option (or map `force_cloud` cleanly when user chooses strict cloud); wire `onStreamChunk` to a subtle live progress indicator in the UI.
- **How to verify the fix:** Measure latency of `ONLY_ON_DEVICE` with Network throttled to Offline -> confirm zero Remote Config fetch attempts and immediate model execution; verify all 4 `InferenceMode` enum values are selectable and testable.

---

### Finding #13 — Cross-Document Vault Contamination in Local History & Unvalidated Input/File Sizes
- **Severity:** MEDIUM (Competition Risk #13)
- **Affected files:** [src/app/page.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L121-L127), [L191-L192](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L191-L192), [L785](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L785)
- **Exact problem:**
  1. Clicking any saved item in Offline Vault History (`page.tsx:785`) calls `setResult(item.result)`, which renders through `formatOutput` using the **currently active document's `maskResult.vault`**, substituting the wrong person's/company's PII into an older report.
  2. Neither `rawText` nor `imageFile` enforces size limits (Firebase AI Logic rejects inline media >20 MB with HTTP 413), and `URL.createObjectURL(file)` (`page.tsx:125`) is never revoked on replacement or unmount.
- **Evidence:** `page.tsx:785`: `onClick={() => setResult(item.result)}` while `page.tsx:192` unconditionally uses `maskResult.vault`.
- **Recommended correction:** Disable restoration (`showRestoredNames = false`) when inspecting a historical record whose vault is no longer in RAM (showing safe masked tokens only), cap text length (e.g., 50,000 chars) and image size (e.g., 10 MB pre-compression), and revoke previous object URLs cleanly.
- **How to verify the fix:** Scan Freelance Contract (Sarah Chen), switch to Medical Report (Daniel Tan), click the Freelance Contract history card -> confirm `"Daniel Tan"` is NOT substituted into Sarah Chen's historical audit.

---

### Finding #14 — External Dev CDN Script in `public/slides.html` Breaks Offline PWA Guarantee
- **Severity:** LOW (Competition Risk #14)
- **Affected file:** [public/slides.html](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/public/slides.html#L7)
- **Exact problem:** `public/slides.html` loads `<script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>`, which fails offline (even though `public/sw.js:9` precaches `/slides.html` for offline use) and references an external dev/internal asset URL.
- **Evidence:** `public/slides.html:7`: `<script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>`.
- **Recommended correction:** Inline the minimal required CSS styles directly into `public/slides.html` (or convert slides into a Next.js route bundled with Tailwind CSS) so slides render identically offline with zero external script dependencies.
- **How to verify the fix:** Turn off network in DevTools, navigate to `/slides.html`, and verify full styling renders with 0 failed network requests in the Console/Network tab.

---

## 3. Existing Automated Test Suite Assessment

Ran `npm run test` (read-only verification):
- **Result:** `12 passed (12)` in `168ms` (`src/lib/__tests__/shieldprompt.test.ts`).
- **Critical Coverage Blind Spot:** `src/lib/firebase-ai-client.ts` has **0% automated test coverage**. None of the tests exercise `executeHybridAnalysis()`, `mapInferenceMode()`, `resolveCloudModelName()`, `ensureAppCheck()`, `fileToBase64Part()`, JSON parsing of on-device responses, or adversarial PII/restoration edge cases.
- **Documentation Mismatch:** `README.md:32` states `(10 tests)` while the suite actually contains `12 tests`.

---

## 4. Summary of Related Audit Documents

- [SECURITY_FINDINGS.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/SECURITY_FINDINGS.md) — Full STRIDE Threat Model, Privacy Vault deep dive, Multimodal exposure trace, Browser Storage & Firebase Security audit.
- [DEVICE_TEST_PLAN.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/DEVICE_TEST_PLAN.md) — 9-scenario Desktop Chrome verification plan with exact Chrome flags, DevTools proof checks, and evidence log (current status: **NOT EXECUTED / BLOCKED**).
- [HACKATHON_READINESS.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/HACKATHON_READINESS.md) — Official Google `#BuildHybridAI 2026` rule compliance checklist, Devpost gap analysis, and prioritized remediation roadmap.

