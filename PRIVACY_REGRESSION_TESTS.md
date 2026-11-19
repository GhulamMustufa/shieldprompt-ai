# ShieldPrompt — Privacy Regression Tests & Independent Security Re-Audit

**Date:** November 18, 2026  
**Test Suite Execution:** `npm run test` (`vitest run`) -> **2 test files passed, 26/26 tests passed (312ms)**  
**Build Verification:** `npm run build` -> **PASS (exit code 0)**

---

## 1. Automated Privacy & Adversarial Security Test Matrix

| # | Security Property Verified | Test File & Case | Exact Assertion Evidence | Status |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Built-in Sample #1 (Freelance Contract) masking | `shieldprompt.test.ts` | Email, MY IBAN, `$12,500/month`, `Sarah Chen`, `Apex Nova Technologies` absent from `maskedText`; `bytesProtected > 40`. | **PASS** |
| 2 | Built-in Sample #3 (`startup-nda`) `"Orbit Labs"` leak fix | `shieldprompt.test.ts` | `Orbit Labs`, `Meridian Cloud Corp.`, `Amir Rahman`, `amir@orbitlabs.io`, `A55419820`, `$4,800,000 USD`, `$250,000` all absent from `maskedText`. | **PASS** |
| 3 | Adversarial multi-format PII detection | `shieldprompt.test.ts` | Bare SSN (`123-45-6789`, `987-65-4321`), NRIC (`900101-14-5678`), spaced IBAN (`DE89 3704 0044 0532 0130 00`), Amex (`3782-822463-10005`), `(415)555-0199`, `+14155550199`, DOB (`1991-04-15`), street address (`123 Main Street...`), `$500`, `$4500`, `€12,500`, `MYR 25,000`, `$5M`, Google API key (`AIza...`), ALL CAPS `SARAH CHEN`, Unicode `Dr. José García` all masked; `verifyPrivacyBeforeCloud().passed === true`. | **PASS** |
| 4 | Uncertain detection human-in-the-loop review | `shieldprompt.test.ts` | Flags URL (`https://private-portal.acme.internal`), handle (`@founder_alex`), unlabeled name (`Jordan Mercer`), and 8-digit ref (`88442211`); masks all 4 when approved via `customSecrets`. | **PASS** |
| 5 | Lossless local restoration | `shieldprompt.test.ts` | `restoreSensitiveData(maskedText, vault) === original`. | **PASS** |
| 6 | Input placeholder collision immunity | `shieldprompt.test.ts` | Source text containing literal `[PERSON_1]` keeps `[PERSON_1]` untouched; detected `Sarah Chen` receives non-colliding `[PERSON_1_C1]`; lossless round-trip preserved. | **PASS** |
| 7 | JS `$`-pattern injection & multi-pass chaining immunity | `shieldprompt.test.ts` | Vault value `"Alpha $& $$ [ACCOUNT_1] Corp"` restores verbatim without expanding `[ACCOUNT_1]` into real bank account or interpreting `$&`/`$$`. | **PASS** |
| 8 | Cloud prompt-injection exfiltration defense (`safeReplyDraft`) | `shieldprompt.test.ts` | `restoreSensitiveDataSafe(..., { context: "outbound_reply" })` restores `Sarah Chen` (`PERSON`) but **blocks** `[ACCOUNT_1]` & `[EMAIL_1]`, records them in `blockedTokens`, and ignores hallucinated `[ID_NUMBER_99]` (`unknownTokens`). | **PASS** |
| 9 | Fail-closed cloud privacy gate (PII & image) | `shieldprompt.test.ts` | `verifyPrivacyBeforeCloud()` rejects residual email/SSN (without echoing raw secret values in violation strings!) and rejects any unredacted image when `targetIsCloud: true`. | **PASS** |
| 10 | Built-in Sample #2 & #4 (Medical & Visa) masking + SafeCloudPayload | `shieldprompt.test.ts` | `Daniel Tan`, `MRN-8849201`, `Nadia Lim`, `A99214073`, `MY44019922883311`, `$28,500 USD` absent from `maskedText` and serialized `SafeCloudPayload`; `rawPiiBytesDetected === 0`, `unredactedImagesSent === 0`. | **PASS** |
| 11 | Hard router lock on unredacted images | `shieldprompt.test.ts` | Across `auto`, `force_on_device`, `force_cloud`, and `only_in_cloud`, `hasImageAttachment: true` ALWAYS routes to `ONLY_ON_DEVICE` with `cloudImageUploadBlocked: true`. | **PASS** |
| 12 | Fail-closed SDK block on unredacted images | `firebase-hybrid.test.ts` | `executeHybridAnalysis()` with `File("passport.jpg")` on `PREFER_ON_DEVICE`, `PREFER_IN_CLOUD`, and `ONLY_IN_CLOUD` calls `getGenerativeModel` **0 times** and returns `privacyBlocked: true`, `diagnosticError: "PRIVACY_GATE_BLOCKED"`. | **PASS** |
| 13 | Fail-closed SDK block on residual PII leak | `firebase-hybrid.test.ts` | Passing unmasked `sarah@example.com` and `123-45-6789` into `executeHybridAnalysis()` on `PREFER_IN_CLOUD` calls `getGenerativeModel` **0 times**, returns `privacyBlocked: true`, and contains neither secret in the returned object. | **PASS** |

---

## 2. Phase 5 — Independent Security Re-Audit (Leak Vector Verification)

An independent line-by-line inspection and static `grep` audit was performed across `src/`, `public/`, `.env.example`, and `firebase.json` after commits `3b7a83e`, `fa01ada`, and `e1d20dc`:

| Egress / Persistence Channel | Audit Question: Can Original PII Leak? | Evidence & Verification | Verdict |
| :--- | :--- | :--- | :--- |
| **1. Text -> Cloud Inference** | Can detected secrets or high-confidence PII reach Cloud Gemini? | `maskSensitiveData()` runs locally in RAM; `verifyPrivacyBeforeCloud()` executes fail-closed immediately before `getGenerativeModel()` on every cloud-capable mode (`firebase-ai-client.ts:535-566`), checking both detected secrets and residual regexes (email, SSN, NRIC, card, IBAN, API key). Tested in `firebase-hybrid.test.ts` (`getGenerativeModel` called 0 times on violation). *Residual limitation:* Unstructured single-word names or domain-specific confidential facts outside regex/heuristic patterns still depend on user review (`uncertainDetections` / custom masking). | **MITIGATED (FAIL-CLOSED ON DETECTED & STRUCTURED PII)** |
| **2. Images -> Cloud Inference** | Can raw uploaded photos or EXIF metadata reach Cloud Gemini? | Cloud image uploads are **hard-disabled** at three layers: (a) UI restricts to JPEG/PNG and labels On-Device Only; (b) `decideHybridRoute()` forces `ONLY_ON_DEVICE`; (c) `executeHybridAnalysis()` fails closed before `fileToBase64Part()` if `imageFile` is present on any cloud-capable mode, and only attaches `fileToBase64Part()` when `effectiveMode === "ONLY_ON_DEVICE"` (`firebase-ai-client.ts:678`). Verified by automated tests (`mockGetGenerativeModel` called 0 times). | **FIXED** |
| **3. Metadata -> Cloud** | Can original filename or EXIF metadata leak? | `imageFile.name` is never sent to Firebase AI Logic, never stored in `SavedAuditRecord.title` (`page.tsx:266` uses preset title + `"+ Image"`), and never rendered in `local-hybrid-fallback.ts:127`. EXIF never leaves the browser because cloud image upload is disabled. | **FIXED** |
| **4. Logs & Analytics** | Can original PII appear in `console.*` or analytics? | Static `grep` across `src/` confirmed **0 `console.*` calls**, **0 analytics SDKs**, and **0 external `fetch()` calls**. | **FIXED** |
| **5. Error Reporting** | Can raw document text or secrets leak into error messages? | `extractSafeErrorCode()` (`firebase-ai-client.ts:482-511`) extracts only whitelisted error codes / bounded `AIError.code` strings. `verifyPrivacyBeforeCloud()` violation strings cite category/token only — verified by test asserting `leak@secret.com` and `123-45-6789` do not appear in violations or returned result JSON. | **FIXED** |
| **6. Browser `localStorage`** | Can raw originals, vaults, or cross-document secrets leak via `localStorage`? | `rawText`, `maskResult.vault`, and `imageFile` are **never** written to `localStorage`. `localStorage["shieldprompt_offline_history_v1"]` only stores `maskedPreview` when `cloudPrivacyGate.passed` is true (otherwise omits preview), and `viewingHistoryRecord` prevents cross-document vault restoration (`page.tsx:297`). Security headers (CSP, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`) added in `firebase.json`. *Residual limitation:* `localStorage` remains unencrypted on shared devices for the saved masked summaries and optional manual Firebase config. | **MITIGATED** |
| **7. Fallback Paths** | Can fallback paths leak PII or misrepresent execution? | `runLocalDeterministicAudit()` executes 100% locally in browser JS with zero network calls, receives only `safeMaskedText`, and reports `engineUsed: "DEMO_FALLBACK"`, `actualInferenceSource: null`, `isLiveFirebase: false`. | **FIXED** |

---

## 3. Remaining Security Limitations (Disclosed Honestly)

1. **Unstructured Free-Prose Secrets:** Deterministic multi-layer regex + uncertain candidate review dramatically reduces leakage (fixing all 4 built-in presets and 15+ standard PII formats), but arbitrary unstructured sensitive statements (e.g., `"I am undergoing treatment for X"`) still require user awareness or a future on-device NER model pass.
2. **Cloud Visual Redaction Not Yet Implemented:** Because visual OCR + bounding-box redaction is not yet built, cloud image uploads remain disabled by design (fail-closed) rather than risking raw photo leakage.
3. **Live App Check Enforcement Untested:** Client code now guards debug tokens to `localhost` and sets `.env.example` to `false`, but real reCAPTCHA Enterprise attestation cannot be verified until a live Firebase project is provisioned.

