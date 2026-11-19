# ShieldPrompt — P0 Remediation Sprint Report

**Date:** November 18, 2026  
**Project:** `/Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai`  
**Commits Created (Logical Separation):**
- `3b7a83e` — `fix(privacy): harden multi-layer PII vault, single-pass safe restoration, fail-closed gate, and disable cloud image uploads`
- `fa01ada` — `fix(hybrid-ai): remove offline bypass, wire Chrome Gemini Nano init/schema, update to gemini-3.5-flash-lite, and support all 4 InferenceModes`
- `e1d20dc` — `test: add adversarial PII, vault safety, multimodal block, and Firebase hybrid inference regression suite`

**Verification Commands Run:**
- `npm run test` -> **PASS** (`2 passed`, `26 passed (26)` in `312ms`)
- `npm run build` -> **PASS** (`Compiled successfully`, `Linting and checking validity of types`, `Exporting (2/2)`)

---

## Executive Summary

All **code-level P0 privacy, security, and Firebase Hybrid Inference defects** identified in [AUDIT_REPORT.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/AUDIT_REPORT.md) and [SECURITY_FINDINGS.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/SECURITY_FINDINGS.md) have been remediated with minimal, targeted changes and verified by 26 automated regression tests and a clean production static build.

However, because **live Firebase project provisioning, real Desktop Chrome device execution (Chrome remote debugging + live credentials), and public submission deliverables (GitHub remote, LICENSE, Hosting URL, YouTube video)** remain external blockers, the overall competition status remains **NO-GO** until those operational steps are completed.

---

## Issue-by-Issue Remediation Matrix

### 1. Offline Mode Bypassed Firebase AI Logic (`Finding #1`)
- **Original finding ID:** `AUDIT_REPORT.md #1`
- **Files modified:** [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts)
- **Exact correction:** Removed the `(!options.isOnline && options.firebaseMode === "ONLY_ON_DEVICE")` short-circuit and fake `setTimeout` simulation. `executeHybridAnalysis()` now invokes official `getGenerativeModel(ai, { mode: InferenceMode.ONLY_ON_DEVICE })` directly when offline, skips Remote Config network fetches offline, and can run Chrome Gemini Nano via a dedicated local-only `FirebaseApp` (`shieldprompt-local-on-device`) even before cloud credentials are configured.
- **Tests executed:** `firebase-hybrid.test.ts` — `"does NOT short-circuit offline ONLY_ON_DEVICE — invokes real firebase/ai with responseConstraint and captures ON_DEVICE source"`.
- **Evidence:** `npm run test` verified `mockGetGenerativeModel` called once with `mode: "only_on_device"`, `mockFetchAndActivate` called 0 times, `res.isLiveFirebase === true`, `res.engineUsed === "ON_DEVICE"`, `res.actualInferenceSource === "on_device"`.
- **Remaining limitations:** Verified with mocked `firebase/ai` SDK; live offline execution on Desktop Chrome with Gemini Nano is `BLOCKED` pending manual Chrome run (see [UPDATED_DEVICE_TEST_RESULTS.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/UPDATED_DEVICE_TEST_RESULTS.md)).
- **Status:** `PARTIALLY FIXED` *(Code FIXED & unit-tested; real Desktop Chrome verification BLOCKED)*

---

### 2. On-Device Gemini Nano Crashed `JSON.parse()` (`Finding #2`)
- **Original finding ID:** `AUDIT_REPORT.md #2`
- **Files modified:** [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts)
- **Exact correction:** Added `ON_DEVICE_RESPONSE_CONSTRAINT` JSON Schema to `onDeviceParams.promptOptions.responseConstraint` (verified in installed `@firebase/ai@3.1.0` `ai-public.d.ts:1815-1817`), configured explicit `expectedInputs` / `expectedOutputs`, updated the on-device system prompt with exact JSON keys, and implemented `parseStructuredAuditResponse()` to strip markdown fences, normalize schema fields, and gracefully wrap valid plain-text Nano output instead of throwing into fallback.
- **Tests executed:** `firebase-hybrid.test.ts` — `"parses clean JSON, markdown-fenced JSON, prose-wrapped JSON, and plain-text Nano output safely"` + `"does NOT short-circuit offline ONLY_ON_DEVICE"`.
- **Evidence:** All 5 parsing variants (clean JSON, fenced JSON, prose-wrapped JSON, plain-text Nano wrap, empty/invalid error rejection) passed; `passedHybridParams.onDeviceParams.promptOptions.responseConstraint` strictly equaled `ON_DEVICE_RESPONSE_CONSTRAINT`.
- **Remaining limitations:** Live Chrome Prompt API `responseConstraint` enforcement still requires actual Desktop Chrome confirmation.
- **Status:** `PARTIALLY FIXED` *(Code FIXED & unit-tested; live Chrome verification BLOCKED)*

---

### 3. Unredacted Multimodal Image Upload Bypass (`Finding #3` / `SEC-01`)
- **Original finding ID:** `AUDIT_REPORT.md #3`, `SECURITY_FINDINGS.md SEC-01` (`TM-01`)
- **Files modified:** [src/lib/hybrid-router.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/hybrid-router.ts), [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts), [src/lib/privacy-vault.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/privacy-vault.ts), [src/lib/local-history.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/local-history.ts), [src/app/page.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx)
- **Exact correction:**
  1. Disabled cloud image uploads completely until verified visual redaction exists.
  2. `decideHybridRoute()` locks `hasImageAttachment: true` strictly to `ONLY_ON_DEVICE` across all 4 user preferences (`auto`, `force_on_device`, `force_cloud`, `only_in_cloud`).
  3. `verifyPrivacyBeforeCloud()` and `executeHybridAnalysis()` enforce a fail-closed hard block rejecting any `imageFile` on `PREFER_ON_DEVICE`, `PREFER_IN_CLOUD`, or `ONLY_IN_CLOUD` before `fileToBase64Part()` or `getGenerativeModel()` can run.
  4. Restricted client file input to `image/jpeg,image/png` (Chrome Gemini Nano supported MIME types) and ≤10 MB, revoked object URLs on replacement/unmount, and updated UI & Payload Proof to display accurate `unredactedImagesSent: 0` / `cloudImageUploadBlocked` status.
- **Tests executed:** `shieldprompt.test.ts` (`"NEVER routes attached unredacted images to cloud"`), `firebase-hybrid.test.ts` (`"FAILS CLOSED and blocks Firebase cloud invocation when an unredacted image is passed to a cloud-capable mode"`).
- **Evidence:** `mockGetGenerativeModel` called **0 times** across `PREFER_ON_DEVICE`, `PREFER_IN_CLOUD`, and `ONLY_IN_CLOUD` when `File("passport.jpg")` is attached; `privacyBlocked === true`, `diagnosticError === "PRIVACY_GATE_BLOCKED"`.
- **Remaining limitations:** Visual canvas redaction for future cloud multimodal vision is intentionally deferred; images currently work strictly on-device only.
- **Status:** `FIXED`

---

### 4. No Live Provisioned Firebase Project or Hosted Demo (`Finding #4`)
- **Original finding ID:** `AUDIT_REPORT.md #4`
- **Files modified:** None (requires external Google Cloud / Firebase Console account credentials)
- **Exact correction:** Cannot be provisioned autonomously without user's Firebase/Google Cloud authentication and billing/App Check setup.
- **Tests executed:** N/A
- **Evidence:** No `.env.local` or `.firebaserc` exists in workspace.
- **Remaining limitations:** Must run `npx firebase-tools init ailogic`, register reCAPTCHA Enterprise site key, restrict Web API key by HTTP referrer, and deploy to Firebase Hosting (`firebase deploy --only hosting`).
- **Status:** `BLOCKED`

---

### 5. Deprecated Cloud Model `gemini-2.5-flash` Hardcoded (`Finding #5`)
- **Original finding ID:** `AUDIT_REPORT.md #5`
- **Files modified:** [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts), [.env.example](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/.env.example), [src/components/FirebaseConfigDialog.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/components/FirebaseConfigDialog.tsx), [public/slides.html](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/public/slides.html), [src/lib/local-hybrid-fallback.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/local-hybrid-fallback.ts)
- **Exact correction:** Replaced `gemini-2.5-flash` with `gemini-3.5-flash-lite` (matching installed `@firebase/ai@3.1.0` `DEFAULT_HYBRID_IN_CLOUD_MODEL`), and added `normalizeCloudModelName()` which rejects legacy `gemini-1.*` / `gemini-2.*` strings from stale `localStorage` or Remote Config.
- **Tests executed:** `firebase-hybrid.test.ts` — `"normalizes cloud model names and rejects deprecated gemini-2.5-flash / gemini-2.0-flash"`.
- **Evidence:** Static `grep` confirms zero runtime occurrences of `gemini-2.5-flash` in `src/`, `.env.example`, or `public/slides.html`; unit test verified `normalizeCloudModelName("gemini-2.5-flash") === "gemini-3.5-flash-lite"`.
- **Remaining limitations:** Live API HTTP 200 verification against Google's servers is `BLOCKED` until Firebase credentials are provisioned.
- **Status:** `FIXED` *(Code & config FIXED; live API call verification BLOCKED on credentials)*

---

### 6. Missing `initializeDeviceModel()` & Hardcoded `hasOnDeviceModel: true` (`Findings #6 & #9`)
- **Original finding ID:** `AUDIT_REPORT.md #6`, `AUDIT_REPORT.md #9`
- **Files modified:** [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts), [src/app/page.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx)
- **Exact correction:** Implemented real `checkOnDeviceModelAvailability()` querying `window.LanguageModel.availability()` (replacing hardcoded `hasOnDeviceModel: true`) and `initializeOnDeviceNanoModel(onProgress)` invoking official `model.initializeDeviceModel(onDownloadProgress)` inside a user click handler with live percentage progress UI.
- **Tests executed:** TypeScript compilation (`npm run build`) and SDK contract check against `node_modules/@firebase/ai/dist/esm/index.esm.js:3313-3330`.
- **Evidence:** `page.tsx` renders actual `Nano: {nanoAvailability}` and shows the `Initialize Gemini Nano` button only when `"downloadable"` or `"downloading"`.
- **Remaining limitations:** First-time download progress curve (`0%` -> `100%`) must be verified on real Desktop Chrome (`BLOCKED`).
- **Status:** `PARTIALLY FIXED` *(Code FIXED; real Chrome download verification BLOCKED)*

---

### 7. PII Masking Gaps & Missing User Review (`Finding #7` / `SEC-02`)
- **Original finding ID:** `AUDIT_REPORT.md #7`, `SECURITY_FINDINGS.md SEC-02` (`TM-02`)
- **Files modified:** [src/lib/privacy-vault.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/privacy-vault.ts), [src/app/page.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx)
- **Exact correction:** Implemented 3-layer local PII detection (Layer 0 user-approved custom terms; Layer 1 expanded regexes covering API keys, emails, bare SSN, NRIC, labeled Passport/MRN/Tax ID preserving labels, DOB, compact & spaced IBAN, Visa/MC/Amex cards, crypto wallets, E.164/unspaced phones, non-comma & multi-currency amounts, street addresses, labeled & standalone corporate entities including `"Orbit Labs"`, ALL CAPS/Unicode/hyphenated/titled person names; Layer 2 case-insensitive word-boundary secondary propagation; Layer 3 uncertain candidate detection for URLs, `@handles`, 7–9 digit IDs, and unlabeled capitalized names with 1-click user review in UI) plus fail-closed `verifyPrivacyBeforeCloud()`.
- **Tests executed:** `shieldprompt.test.ts` (10 privacy vault tests) and `firebase-hybrid.test.ts` (`"FAILS CLOSED and blocks cloud invocation if unmasked PII remains in maskedText"`).
- **Evidence:** All 10 privacy tests passed, including `"Orbit Labs"` in Sample #3, bare SSN, spaced IBAN, Amex, `$500`/`$4500`/`€12,500`/`MYR 25,000`, `SARAH CHEN`, `Dr. José García`, API key, DOB, street address, uncertain detections, and fail-closed cloud gate.
- **Remaining limitations:** Regex + heuristic detection cannot guarantee 100% recall on arbitrary unstructured single-word names or free-prose confidential facts without user review or on-device NER.
- **Status:** `FIXED`

---

### 8. Restoration Vault Collision, `$`-Pattern Corruption & Prompt-Injection Exfiltration (`Finding #8` / `SEC-03`)
- **Original finding ID:** `AUDIT_REPORT.md #8`, `SECURITY_FINDINGS.md SEC-03` (`TM-03`, `TM-04`)
- **Files modified:** [src/lib/privacy-vault.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/privacy-vault.ts), [src/app/page.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx)
- **Exact correction:**
  1. Generated collision-checked tokens (`[CATEGORY_N_Ck]`) guaranteed absent from the original document and vault.
  2. Replaced multi-pass `.replace(regex, original)` with single-pass callback replacement (`text.replace(pattern, (m) => vault[m] ?? m)`), eliminating JS `$`-pattern corruption and multi-pass vault chaining.
  3. Added `restoreSensitiveDataSafe()` with `context: "outbound_reply"` wired into `safeReplyDraft` and `handleCopyReply()`, blocking auto-restoration of `ACCOUNT`, `ID_NUMBER`, `DOB`, `ADDRESS`, `PHONE`, `EMAIL`, `MONEY`, and `SECRET_KEY`, ignoring unknown placeholders, and rendering an amber Security Shield warning when restricted placeholders are blocked.
- **Tests executed:** `shieldprompt.test.ts` — collision test, `$&`/`$$`/chaining immunity test, and indirect prompt-injection outbound reply test.
- **Evidence:** All 3 adversarial restoration tests pass (`26/26` green).
- **Remaining limitations:** None for text restoration invariants.
- **Status:** `FIXED`

---

### 9. App Check Debug Token Default & Security Headers (`Finding #10` / `SEC-04`, `SEC-05`)
- **Original finding ID:** `AUDIT_REPORT.md #10`, `SECURITY_FINDINGS.md SEC-04`, `SEC-05` (`TM-05`, `TM-06`)
- **Files modified:** [.env.example](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/.env.example), [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts), [firebase.json](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/firebase.json)
- **Exact correction:** Set `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN=false` in `.env.example`, gated `self.FIREBASE_APPCHECK_DEBUG_TOKEN = true` strictly to `localhost` / `127.0.0.1` / `::1` hostnames, and added CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `Permissions-Policy` headers in `firebase.json`.
- **Tests executed:** Static scan (`grep`) and `npm run build`.
- **Evidence:** `.env.example:12` is `false`; `firebase-ai-client.ts:340-346` enforces `isLocalhostEnvironment()`; `firebase.json:6-30` defines strict security headers.
- **Remaining limitations:** Live App Check enforcement still requires registering a reCAPTCHA Enterprise site key in Firebase Console (`BLOCKED` on live project provisioning).
- **Status:** `PARTIALLY FIXED` *(Code & headers FIXED; live Console enforcement BLOCKED)*

---

### 10. Silent Errors, Stale `FirebaseApp` Singleton, False `IN_CLOUD` Telemetry, `ONLY_IN_CLOUD` Mode, History Cross-Contamination & Offline Slides CDN (`Findings #11–#14`)
- **Original finding ID:** `AUDIT_REPORT.md #11`, `#12`, `#13`, `#14` (`TM-07`, `TM-08`)
- **Files modified:** [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts), [src/lib/hybrid-router.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/hybrid-router.ts), [src/lib/local-hybrid-fallback.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/local-hybrid-fallback.ts), [src/lib/local-history.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/local-history.ts), [src/app/page.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx), [public/slides.html](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/public/slides.html)
- **Exact correction:**
  1. Replaced silent `catch {}` with `extractSafeErrorCode()` (non-PII codes surfaced in `diagnosticError` and UI badge).
  2. Implemented `deleteApp()` re-initialization whenever runtime credentials change in `FirebaseConfigDialog`.
  3. Added explicit `engineUsed: "DEMO_FALLBACK"` and `actualInferenceSource: "on_device" | "in_cloud" | null`, plus separate `demoFallbackScans` counter in `SessionStats`.
  4. Added `"only_in_cloud"` routing preference so all 4 `InferenceMode` values are selectable; wired `onStreamChunk` to live streamed char count; skipped Remote Config fetch offline/`ONLY_ON_DEVICE`.
  5. Added `viewingHistoryRecord` guard so clicking Offline History never applies the current editor's vault to an older record; capped text at 50,000 chars and images at 10 MB.
  6. Removed external `gstatic.com` dev script from `public/slides.html` and inlined offline-safe CSS.
- **Tests executed:** `shieldprompt.test.ts` + `firebase-hybrid.test.ts` (all 4 modes, error surface, honest `DEMO_FALLBACK`, session telemetry separation) + `npm run build` + `grep` confirming zero `gstatic.com` script references in `public/slides.html`.
- **Evidence:** All 26 tests passed; static scan clean; production export built cleanly.
- **Remaining limitations:** Client-side per-minute rate throttling is minimal (server-side App Check + Firebase quota enforcement remains the primary defense once deployed).
- **Status:** `FIXED`

