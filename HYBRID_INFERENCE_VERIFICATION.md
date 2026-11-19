# ShieldPrompt — Firebase AI Logic Hybrid Inference Verification

**Date:** November 18, 2026  
**Installed SDK Verified Directly:** `firebase@13.4.0` / `@firebase/ai@3.1.0` (`node_modules/@firebase/ai/dist/ai-public.d.ts` & `dist/esm/index.esm.js`)  
**Modified Files:**
- [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts)
- [src/lib/hybrid-router.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/hybrid-router.ts)
- [src/lib/local-hybrid-fallback.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/local-hybrid-fallback.ts)
- [src/components/FirebaseConfigDialog.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/components/FirebaseConfigDialog.tsx)
- [src/app/page.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx)
- [.env.example](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/.env.example)

---

## 1. SDK Contract Verification Against Installed `@firebase/ai@3.1.0`

Every Firebase AI Logic call in `src/lib/firebase-ai-client.ts` was verified against the installed SDK source before modifying code:

| SDK Feature | Installed `@firebase/ai@3.1.0` Proof | ShieldPrompt Implementation | Status |
| :--- | :--- | :--- | :--- |
| `InferenceMode` enum (all 4 modes) | `ai-public.d.ts:1649-1654`: `PREFER_ON_DEVICE`, `ONLY_ON_DEVICE`, `ONLY_IN_CLOUD`, `PREFER_IN_CLOUD` | `mapInferenceMode()` + UI selector (`Auto Hybrid`, `Only On-Device`, `Prefer Cloud`, `Only Cloud`) exercise all 4 modes. | **FIXED** (unit-tested) |
| `InferenceSource` capture | `index.esm.js:2379` (`processStream` -> `createEnhancedContentResponse(resp, inferenceSource)`) | `finalResponse.inferenceSource` strictly validated against `InferenceSource.ON_DEVICE` / `InferenceSource.IN_CLOUD`; missing source throws `MISSING_INFERENCE_SOURCE` instead of guessing. | **FIXED** (unit-tested) |
| Chrome Gemini Nano availability | `index.esm.js:980,1226`: `window.LanguageModel.availability(createOptions)` | `checkOnDeviceModelAvailability()` queries real `window.LanguageModel.availability()` with explicit `expectedInputs` / `expectedOutputs`; hardcoded `hasOnDeviceModel: true` removed. | **FIXED** (live Chrome verification pending) |
| First-time Nano download | `index.esm.js:3313-3330`: `GenerativeModel.initializeDeviceModel(onDownloadProgress)` | `initializeOnDeviceNanoModel(onProgress)` calls `model.initializeDeviceModel(...)` inside user click handler; progress percentage rendered in UI. | **FIXED** (live Chrome download pending) |
| Structured output on-device | `ai-public.d.ts:1815-1817`, `index.esm.js:1037`: `onDeviceParams.promptOptions.responseConstraint` passed to `session.promptStreaming()` | `ON_DEVICE_RESPONSE_CONSTRAINT` standard JSON Schema configured in `onDeviceParams.promptOptions`; `parseStructuredAuditResponse()` handles JSON, markdown fences, prose-wrapped JSON, and plain-text Nano wrap. | **FIXED** (unit-tested; live Chrome pending) |
| Supported default cloud model | `index.esm.js:36`: `DEFAULT_HYBRID_IN_CLOUD_MODEL = 'gemini-3.5-flash-lite'` | `DEFAULT_CLOUD_MODEL = "gemini-3.5-flash-lite"`; `normalizeCloudModelName()` automatically upgrades deprecated `gemini-2.5-flash` / `gemini-2.0-flash` strings. | **FIXED** (live cloud call pending credentials) |
| Offline `ONLY_ON_DEVICE` execution | `index.esm.js:2569-2576`: `ONLY_ON_DEVICE` calls `chromeAdapter` only, never `inCloudCall()` | Removed offline bypass; skips Remote Config fetch offline; invokes `getGenerativeModel(ai, { mode: InferenceMode.ONLY_ON_DEVICE })` directly (even via local-only named `FirebaseApp` if cloud keys aren't set yet). | **FIXED** (unit-tested; live Chrome pending) |
| App lifecycle on credential update | `firebase/app` `deleteApp()` verified via Node ESM check | `getOrCreateCloudApp()` detects config signature change, calls `await deleteApp(existing)`, and resets App Check & Remote Config cache. | **FIXED** |
| Honest execution distinction | N/A (app-level integrity) | `ExecutionEngine = "ON_DEVICE" | "IN_CLOUD" | "DEMO_FALLBACK"`, `actualInferenceSource: "on_device" | "in_cloud" | null`, separate `demoFallbackScans` counter, `diagnosticError` surfaced cleanly. | **FIXED** (unit-tested) |

---

## 2. Automated Hybrid Inference Verification Results (`firebase-hybrid.test.ts`)

All **8 tests** in [src/lib/__tests__/firebase-hybrid.test.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/__tests__/firebase-hybrid.test.ts) passed (`npm run test`):

1. **Model Normalization:** `DEFAULT_CLOUD_MODEL === "gemini-3.5-flash-lite"`; deprecated `gemini-2.5-flash` & `gemini-2.0-flash` upgraded automatically; valid `gemini-3.8-flash` preserved.
2. **All 4 `InferenceMode` Mappings:** `ONLY_ON_DEVICE`, `PREFER_ON_DEVICE`, `PREFER_IN_CLOUD`, `ONLY_IN_CLOUD` map to exact SDK enum values.
3. **Structured Output Parser:** Clean JSON, markdown-fenced ````json ... ````, prose-wrapped JSON, plain-text Nano wrap, and empty/invalid error rejection all verified.
4. **Offline `ONLY_ON_DEVICE` (No Short-Circuit):** Verified `getGenerativeModel` invoked with `mode: "only_on_device"` and `ON_DEVICE_RESPONSE_CONSTRAINT`; Remote Config `fetchAndActivate` called **0 times**; captured `engineUsed: "ON_DEVICE"` and `actualInferenceSource: "on_device"`.
5. **All 4 Hybrid Modes + Fallback Telemetry:** Verified `PREFER_ON_DEVICE` -> `in_cloud` (Nano unavailable), `ONLY_ON_DEVICE` -> `on_device`, `PREFER_IN_CLOUD` -> `on_device` (cloud failure fallback), and `ONLY_IN_CLOUD` -> `in_cloud`.
6. **Fail-Closed Image Block:** Verified `getGenerativeModel` called **0 times** when `File("passport.jpg")` is passed to `PREFER_ON_DEVICE`, `PREFER_IN_CLOUD`, or `ONLY_IN_CLOUD`.
7. **Fail-Closed Residual PII Block:** Verified `getGenerativeModel` called **0 times** when unmasked email/SSN remains in `maskedText`.
8. **Honest Failure Handling:** Verified `ai/api-not-enabled` (`ONLY_ON_DEVICE` with Nano unavailable) and `ai/fetch-error` (`ONLY_IN_CLOUD` with cloud unreachable) both return `engineUsed: "DEMO_FALLBACK"`, `actualInferenceSource: null`, `isLiveFirebase: false`, and exact `diagnosticError` code without swallowing errors or mislabeling fallback as AI.

---

## 3. Remaining Limitations & Blockers

- **Mocked vs. Live Execution:** The 8 tests above verify the TypeScript integration contract against mocked `firebase/ai` modules. **End-to-end live execution against real Chrome Gemini Nano and a real Firebase AI Logic project has NOT yet been verified** (see [UPDATED_DEVICE_TEST_RESULTS.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/UPDATED_DEVICE_TEST_RESULTS.md)).
- **Status Summary:** Hybrid inference codebase is **FIXED** at the unit/build level, and **BLOCKED** at the live hardware/cloud verification level.

