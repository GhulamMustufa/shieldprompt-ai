# CloakFlow AI — Google #BuildHybridAI 2026 Hackathon Readiness Assessment

**Audit Date:** November 18, 2026  
**Submission Deadline:** November 30, 2026, 2:00 PM PST (**12 days remaining**)  
**Judging Period:** December 9–16, 2026  
**Overall Readiness Verdict:** **NO-GO (NOT READY FOR JUDGING YET)**

---

## 1. Official #BuildHybridAI 2026 Compliance Matrix

| Requirement | Status | Exact Current State & Evidence | Required Action Before Submission |
| :--- | :--- | :--- | :--- |
| **1. Firebase AI Logic Runtime Use** | **FAIL (BLOCKER)** | Code imports `firebase/ai@3.1.0`, **but** (a) no live Firebase project is connected; (b) offline mode bypasses `firebase/ai` completely (`firebase-ai-client.ts:216`); (c) on-device Gemini Nano crashes `JSON.parse()` due to missing `responseConstraint` (`firebase-ai-client.ts:301`); (d) hardcoded `gemini-2.5-flash` is deprecated as of Nov 2, 2026; (e) Stage 1 `mask_pii` never calls `firebase/ai`. | Fix Findings #1, #2, #4, #5, #6, #9 in [AUDIT_REPORT.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/AUDIT_REPORT.md) and execute all 9 scenarios in [DEVICE_TEST_PLAN.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/DEVICE_TEST_PLAN.md). |
| **2. Eligible Platform** | **PASS (WITH CAVEAT)** | Web app targeting Desktop Chrome with Gemini Nano via Firebase AI Logic JS SDK — an officially eligible platform alongside Android and iOS. *Caveat:* `public/slides.html:149` and `SUBMISSION.md:21` imply cross-platform PWA hybrid support on Android/iOS, whereas Chrome's Web Prompt API (`window.LanguageModel`) runs on-device on Desktop Chrome only (mobile browsers fall back to cloud). | State transparently in `README.md` / Devpost that on-device Gemini Nano runs on Desktop Chrome while mobile PWA browsers seamlessly fall back to Cloud Gemini via `PREFER_ON_DEVICE`. |
| **3. Public GitHub Repository & Open-Source License** | **FAIL (BLOCKER)** | `git remote -v` returns **empty** (local-only repository). No `LICENSE` file exists in the repository root (`package.json` only has `"license": "ISC"`). | Add a `LICENSE` file (MIT or Apache-2.0), push the repo to a **public GitHub repository**, and verify clean clone + `npm install && npm run build && npm test`. |
| **4. Public Working Demo** | **FAIL (BLOCKER)** | `firebase.json` is configured for Firebase Hosting (`out/`), **but** no `.firebaserc`, no live deployment URL, and no live App Check-protected Firebase credentials are embedded in the hosted build. Judges would only hit deterministic demo fallback! | Provision Firebase project (`npx firebase-tools init ailogic`), configure App Check (reCAPTCHA Enterprise) + HTTP Referrer API key restrictions, deploy to Firebase Hosting (`firebase deploy --only hosting`), and verify live hybrid inference works out-of-the-box with zero judge setup. |
| **5. YouTube Demo Video (< 3 Minutes)** | **NOT STARTED (BLOCKER)** | `SUBMISSION.md:28-33` contains a 2m10s draft script, but no recorded YouTube video exists. **Script Risk:** Currently scripts clicking the fake UI `"Online (Test Offline)"` toggle rather than real offline + live Gemini Nano execution, and names deprecated `gemini-2.5-flash`. | Record a live (< 3:00, ideally 2:15–2:45) YouTube video showing: (1) real Chrome Gemini Nano running offline (`inferenceSource: ON_DEVICE`), (2) real Cloud Gemini (`gemini-3.5-flash-lite` / `gemini-3.8-flash`) running on masked text (`inferenceSource: IN_CLOUD`), (3) DevTools Network proof showing zero raw PII in the actual HTTP POST payload, and (4) redacted multimodal workflow. Upload as Public/Unlisted on YouTube. |
| **6. Pre-Existing Work Disclosure** | **INCOMPLETE** | `git log` shows 3 commits all authored Nov 18, 2026 (within the Nov 11–30 competition window), indicating a new project. However, neither `README.md` nor `SUBMISSION.md` explicitly discloses new vs. pre-existing code or third-party dependencies. | Add an explicit **Pre-Existing Work & Open-Source Disclosure** section to `README.md` and the Devpost submission form confirming brand-new code written during the hackathon window and listing OSS packages used. |
| **7. Complete Devpost Materials** | **INCOMPLETE (BLOCKER)** | `SUBMISSION.md` is missing: Public GitHub URL, Public Live Demo URL, YouTube Video URL, Judge Testing Instructions (Chrome flags for Gemini Nano), Architecture Diagram, Screenshots, Challenges / Accomplishments / What We Learned / What's Next, and contains inaccurate technical claims (`gemini-2.5-flash`, Stage 1 `ONLY_ON_DEVICE`, unredacted image privacy, `"10 tests"` in `README.md:32`). | Complete all Devpost form sections, attach 4–6 clean screenshots + architecture diagram, add clear Chrome Gemini Nano setup instructions for judges, and align all claims 100% with actual verified behavior. |

---

## 2. Judging Criteria Risk Forecast (Current vs. Post-Remediation)

Google `#BuildHybridAI 2026` evaluates submissions across four pillars:

| Judging Pillar | Current Score Risk | Why Current Build Loses Points | Target After P0/P1 Fixes |
| :--- | :--- | :--- | :--- |
| **1. Technological Implementation** | **CRITICAL RISK (2/10)** | Judges inspecting DevTools Network & `chrome://on-device-internals` will immediately catch: (a) deterministic fallback instead of real Firebase AI Logic, (b) offline bypass never invoking Gemini Nano, (c) broken Nano JSON parsing, (d) deprecated `gemini-2.5-flash`, (e) missing `initializeDeviceModel()`, (f) App Check optional/misconfigured. | **9/10** — Live `firebase/ai` hybrid inference verified on all 4 `InferenceMode`s, real `inferenceSource`, real Nano download progress, App Check enforced, Remote Config dynamic model swap. |
| **2. Design** | **MODERATE (7/10)** | Strong visual polish, dark split-screen UI, PWA installability, mobile bottom bar — **undermined** by deceptive `"0 bytes sent raw"` badge during raw image upload, false `"Cloud"` counts on demo runs, cross-contaminated history restoration, and broken offline slides CDN script. | **9/10** — Honest live telemetry (`ON_DEVICE` vs `IN_CLOUD` vs `LOCAL_FALLBACK`), visual image redaction canvas, real Nano availability badge, fully offline slides. |
| **3. Potential Impact** | **HIGH RISK (5/10)** | Compelling real-world privacy value proposition (contracts, medical labs, NDAs), **severely undermined** by critical privacy failures (raw unredacted photos uploaded to cloud; `"Orbit Labs"`, addresses, DOBs, bare SSNs, `$500` leaking to cloud; prompt-injection vault exfiltration in `safeReplyDraft`). | **9/10** — Verified zero-leak pipeline (expanded regex + optional on-device Nano NER + on-device image redaction/OCR + safe reply restoration guardrails). |
| **4. Quality of the Idea** | **STRONG (8.5/10)** | "Privacy-preserving hybrid split (redact on-device -> deep reason in cloud -> re-hydrate locally)" is one of the strongest, most natural justifications for why **neither cloud-only nor on-device-only AI is sufficient**. | **9.5/10** — If Stage 1 or multimodal OCR also leverages real on-device Gemini Nano (`ONLY_ON_DEVICE`), the hybrid story becomes truly airtight and prize-competitive. |

---

## 3. Prioritized Remediation Roadmap (Ranked by Competition Risk)

With **12 days** until the November 30, 2026 deadline, CloakFlow AI can be transformed from **NO-GO** into a **strong prize contender** by executing these steps in strict priority order:

### P0 — Mandatory Launch Blockers (Do First — Prevents Disqualification)
1. **Provision Live Firebase Project & Hosting** (`AUDIT_REPORT.md` #4, #5, #10):
   - Create Firebase project -> run `npx firebase-tools init ailogic`.
   - Enable App Check with reCAPTCHA Enterprise (and register local debug token for dev only; set `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN=false` in `.env.example` and guard to `localhost`).
   - Restrict Web API key in Google Cloud Console (HTTP referrers + required APIs only).
   - Update default model from deprecated `gemini-2.5-flash` to `gemini-3.5-flash-lite` (or `gemini-3.8-flash`) everywhere + set `hybrid_cloud_model` in Firebase Remote Config.
2. **Make Real Chrome Gemini Nano Work End-to-End** (`AUDIT_REPORT.md` #1, #2, #6, #9):
   - Remove the offline short-circuit in `src/lib/firebase-ai-client.ts:216` so offline `ONLY_ON_DEVICE` actually invokes `firebase/ai` -> Gemini Nano.
   - Add `promptOptions: { responseConstraint }` JSON Schema to `onDeviceParams` + defensive markdown-stripping JSON parser so Nano never crashes `JSON.parse()`.
   - Add `model.initializeDeviceModel(onDownloadProgress)` button/flow + real `window.LanguageModel?.availability()` detection (replace hardcoded `hasOnDeviceModel: true`).
3. **Eliminate Unredacted Multimodal Image Leak** (`SECURITY_FINDINGS.md` SEC-01):
   - Never bypass `force_on_device` when an image is attached (`hybrid-router.ts:68`).
   - Either route images through on-device Gemini Nano (`ONLY_ON_DEVICE`) to extract text locally before masking, **or** add `<canvas>` EXIF stripping + visual black-box redaction before any cloud upload, and make Payload Proof 100% truthful.
4. **Fix Critical PII Vault Leaks & Restoration Security** (`SECURITY_FINDINGS.md` SEC-02, SEC-03):
   - Expand `PATTERN_RULES` (fix `"Orbit Labs"`, bare SSNs, spaced IBANs, non-comma & multi-currency amounts, DOBs, addresses, case-insensitive secondary replacement).
   - Switch `restoreSensitiveData()` to single-pass callback replacement (`() => vault[match]`), prevent input token collisions, and block auto-restoration of `ACCOUNT`/`ID_NUMBER` inside `safeReplyDraft`.

### P1 — High-Impact Polish & Judge Proof (Days 4–7)
5. **Diagnostics, Telemetry Honesty & Full `InferenceMode` Support** (`AUDIT_REPORT.md` #11, #12, #13):
   - Surface real Firebase error codes instead of empty `catch {}`.
   - Fix stale `getApp()` singleton when credentials change in `FirebaseConfigDialog`.
   - Never count deterministic fallback as `IN_CLOUD` in session stats; skip Remote Config network fetch when offline/`ONLY_ON_DEVICE`; expose `ONLY_IN_CLOUD`; fix cross-document vault restoration bug in Offline History; add input/file size limits and CSP headers in `firebase.json`.
6. **Execute & Document All 9 Desktop Chrome Device Tests** (`DEVICE_TEST_PLAN.md`):
   - Run every scenario on real Desktop Chrome with a novel custom document; capture screenshots & Network payload proof.
7. **Fix Offline Slides & Expand Unit Tests** (`AUDIT_REPORT.md` #14):
   - Remove external `gstatic.com` script from `public/slides.html`; add Vitest tests for `firebase-ai-client.ts` (mocked SDK) and all PII/vault edge cases.

### P2 — Final Submission Packaging (Days 8–10)
8. **GitHub & Licensing:** Add `LICENSE` file (Apache-2.0 or MIT), push to public GitHub repo, verify fresh clone works cleanly.
9. **Deploy Public Demo:** `npm run build && npx firebase deploy --only hosting`; verify live demo in incognito Chrome without manual key entry.
10. **Record <3-Minute YouTube Video & Finalize Devpost:** Show real on-device Nano offline, real Cloud Gemini online, DevTools Network zero-PII proof, and complete all Devpost text fields + pre-existing work disclosure + judge testing instructions.

---

## 4. Final Go / No-Go Summary

| Dimension | Current Verdict |
| :--- | :--- |
| **Core Idea & Product UX** | **STRONG** — Clear, practical hybrid AI use case with polished UI. |
| **Real Firebase Hybrid Inference** | **FAIL** — Offline bypass, broken Nano JSON parsing, missing model download flow, deprecated `gemini-2.5-flash`, no live project. |
| **Privacy & Multimodal Security** | **FAIL** — Raw unredacted images uploaded to cloud, PII regex gaps (even in Sample #3), vault restoration & prompt-injection flaws. |
| **Submission & Devpost Completeness** | **FAIL** — No public GitHub repo, no `LICENSE`, no deployed live demo, no YouTube video, incomplete Devpost copy. |
| **OVERALL HACKATHON READINESS** | **NO-GO — Do NOT submit in current state. Execute P0–P2 fixes and run full Desktop Chrome verification first.** |

