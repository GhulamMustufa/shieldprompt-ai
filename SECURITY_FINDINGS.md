# ShieldPrompt — Privacy, Multimodal & Firebase Security Findings

**Audit Date:** November 18, 2026  
**Scope:** `src/lib/privacy-vault.ts`, `src/lib/firebase-ai-client.ts`, `src/lib/hybrid-router.ts`, `src/lib/local-history.ts`, `src/app/page.tsx`, `src/components/FirebaseConfigDialog.tsx`, `public/sw.js`, `public/slides.html`, `firebase.json`, `.env.example`

---

## 1. Outbound Network Surface Inventory

Every network call in the entire repository was audited:

| # | Call Site | Destination | Payload Sent | Contains Raw PII / Sensitive Data? |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `src/lib/firebase-ai-client.ts:288` (`model.generateContentStream`) | Firebase AI Logic / Gemini Developer API (`firebasevertexai.googleapis.com` / `generativelanguage.googleapis.com`) | `promptText` (includes `options.maskedText`) + **raw base64 `options.imageFile`** (if attached) | **YES — CRITICAL:** (a) Attached images + EXIF metadata are sent 100% unredacted; (b) Text PII missed by narrow regexes in `privacy-vault.ts` (including `"Orbit Labs"` in Sample #3) leaks in plaintext. |
| 2 | `src/lib/firebase-ai-client.ts:113` (`fetchAndActivate`) | Firebase Remote Config (`firebaseremoteconfig.googleapis.com`) | Firebase App ID, API key, Installation ID | **NO** document content or user PII. |
| 3 | `src/lib/firebase-ai-client.ts:130` (`initializeAppCheck`) | Firebase App Check & Google reCAPTCHA Enterprise | Site key, attestation token | **NO** document content or user PII. |
| 4 | `public/slides.html:7` | `https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js` | Standard HTTP GET (Referer header) | **NO** document content, but breaks offline mode and introduces external script execution. |
| 5 | `src/components/ServiceWorkerRegister.tsx:12` / `public/sw.js` | Same-origin only (`url.origin === self.location.origin`) | GET static assets | **NO** third-party egress; non-GET requests are ignored. |
| 6 | Telemetry / Analytics | **None found** | N/A | **PASS:** No Google Analytics, Firebase Analytics, Sentry, or custom telemetry endpoints exist. Original document data is never sent to telemetry. |

---

## 2. Threat Model (Severity-Ranked)

| Threat ID | Category | Threat Scenario | Attack Vector / Trigger | Impact | Severity | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TM-01** | Information Disclosure (Multimodal) | Unredacted receipt, ID, contract, or medical lab photo (plus EXIF GPS/device metadata) uploaded to Cloud Gemini | User attaches any photo and runs scan (even when `"On-Device Only"` is selected!) | Direct leakage of raw images, faces, signatures, account numbers, GPS location while UI promises `"0 bytes sent raw"` | **CRITICAL** | **VULNERABLE** |
| **TM-02** | Information Disclosure (PII Bypass) | Common PII formats bypass the 7 narrow regexes in `privacy-vault.ts` and reach Cloud Gemini | Unlabeled names, ALL CAPS names, addresses, DOBs, bare SSNs, spaced IBANs, non-comma amounts (`$500`, `$5000`, `€10,000`), companies (`Orbit Labs`) | Raw PII silently transmitted to cloud LLM and persisted in `localStorage` history | **CRITICAL** | **VULNERABLE** |
| **TM-03** | Tampering / Indirect Prompt Injection (Vault Exfiltration) | Malicious contract/document instructs Cloud Gemini to echo `[ACCOUNT_1]` or `[ID_NUMBER_1]` in `safeReplyDraft`; client auto-restores raw secrets | Attacker sends crafted PDF/contract text; user clicks **"Copy Reply"** and sends email | User unknowingly sends their own bank account, passport, or SSN to an external party | **HIGH** | **VULNERABLE** |
| **TM-04** | Tampering / Integrity (Vault Collision & `$`-Replacement) | Pre-existing `[PERSON_1]` text, chained tokens inside secrets, or `$&`/`$$` sequences in secrets corrupt or hijack `restoreSensitiveData()` | Crafted input containing `[ACCOUNT_1]` inside a `Company:` field or `$&` in secret text | Secret disclosure into unexpected fields or corrupted legal/financial outputs | **HIGH** | **VULNERABLE** |
| **TM-05** | Quota Abuse / Denial of Wallet (App Check) | Firebase AI Logic invoked without App Check, or production build ships `FIREBASE_APPCHECK_DEBUG_TOKEN=true` from `.env.example` | Scripted abuse of exposed Web API key OR broken production attestation for all real users | Unauthorized API billing/quota exhaustion or total production outage (`403`) | **HIGH** | **VULNERABLE** |
| **TM-06** | Information Disclosure (Browser Storage & XSS) | Plaintext Firebase config (`shieldprompt_firebase_config_v1`) and 12 unencrypted audit records (`shieldprompt_offline_history_v1`) stored indefinitely in `localStorage` with no CSP header | Shared device inspection, malicious extension, or XSS without CSP | Persistent exposure of unmasked PII snippets, contract findings, and user's Firebase keys | **MEDIUM** | **VULNERABLE** |
| **TM-07** | Data Integrity / Cross-Document Leakage | Clicking an older audit record in Offline History restores tokens using the *currently open* document's vault | User scans Doc A, loads Doc B, clicks Doc A in History | Doc B's private names/secrets are rendered inside Doc A's audit card | **MEDIUM** | **VULNERABLE** |
| **TM-08** | Denial of Service / Resource Exhaustion | No size cap on pasted text (`rawText`), uploaded image (`imageFile`), or scan rate | Pasting multi-MB text (regex backtracking / token exhaustion) or uploading >20 MB photo (HTTP 413 / tab OOM) | Browser freeze, memory exhaustion, or quota exhaustion | **MEDIUM** | **VULNERABLE** |

---

## 3. Detailed Security Findings (Ranked by Competition & Security Risk)

### SEC-01 — Multimodal Image Upload Completely Bypasses Redaction & Violates `"On-Device Only"` Policy
- **Severity:** CRITICAL
- **Affected files:**
  - [src/app/page.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L121-L127), [L151-L157](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L151-L157), [L333-L336](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L333-L336), [L432](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L432), [L702](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L702)
  - [src/lib/hybrid-router.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/hybrid-router.ts#L68), [L111-L122](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/hybrid-router.ts#L111-L122)
  - [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L140-L164), [L282-L288](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L282-L288)
  - [src/lib/local-history.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/local-history.ts#L18), [L49](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/local-history.ts#L49)
- **Exact problem:**
  1. **Exact Upload Path:** `handleFileChange()` (`page.tsx:121`) -> `setImageFile(file)` -> `runAnalysis()` (`page.tsx:151`) -> `decideHybridRoute()` (`hybrid-router.ts:68,113`) forces `PREFER_IN_CLOUD` (even when `preference === "force_on_device"`!) -> `fileToBase64Part(options.imageFile)` (`firebase-ai-client.ts:140-164`) reads raw bytes via `FileReader.readAsDataURL(file)` -> `model.generateContentStream([promptText, inlineDataPart])` (`firebase-ai-client.ts:288`) transmits the **entire original image** directly to Cloud Gemini.
  2. **Privacy Exposure:** Every pixel of the user's receipt, passport, bank statement, or medical lab photo — **plus embedded EXIF metadata** (GPS coordinates, camera model, timestamps) — leaves the device completely unredacted.
  3. **Deceptive Proof UI:** Despite sending a raw image to the cloud, `page.tsx:336` still displays `"0 bytes sent raw"`, `page.tsx:432` says `"Stays 100% on your device"`, and `local-history.ts:49` hardcodes `rawPiiBytesSent: 0` in the Network Payload Proof JSON while omitting the base64 image data.
- **Evidence:**
  ```ts
  // src/lib/hybrid-router.ts:68 — overrides user's force_on_device choice when image attached!
  if (preference === "force_on_device" && !hasImageAttachment) { ... }
  // falls through to line 113: firebaseMode: "PREFER_IN_CLOUD"

  // src/lib/firebase-ai-client.ts:282-284 — uploads raw unredacted file!
  const contentInput = options.imageFile
    ? [promptText, await fileToBase64Part(options.imageFile)]
    : promptText;
  ```
- **Recommended correction:**
  1. **Option A (Strongest Hybrid Privacy Architecture):** Run **on-device image processing first** using Chrome Gemini Nano multimodal (`ONLY_ON_DEVICE` — `@firebase/ai@3.1.0` `ChromeAdapterImpl.SUPPORTED_MIME_TYPES` supports `image/jpeg` and `image/png`) to transcribe/extract text locally, pass the extracted text through `maskSensitiveData()`, and send **ONLY the masked text** to Cloud Gemini! Zero image bytes ever leave the device.
  2. **Option B (Visual Canvas Redaction for Cloud Vision):** If cloud vision is needed, re-encode the image on an offscreen `<canvas>` (stripping EXIF metadata and resizing to ≤2048px), provide an interactive click-and-drag black-box redaction canvas (and/or local Tesseract.js OCR auto-redaction of detected PII bounding boxes), require explicit user confirmation before uploading the redacted image, and update the Network Payload Proof to accurately reflect `"Redacted image attached (EXIF stripped)"` or `"Unredacted image blocked from cloud"`.
  3. **Respect `force_on_device`:** Never silently override `"On-Device Only"` to `"PREFER_IN_CLOUD"` when an image is attached.
- **How to verify the fix:** Attach a JPEG containing EXIF GPS tags and visible account numbers. (a) In `On-Device Only` mode, verify in DevTools Network tab that **0 cloud requests** are made. (b) In Cloud mode, verify the uploaded base64 payload has no EXIF tags (check with `exiftool` or binary header check) and that PII regions are redacted (or that only masked extracted text was uploaded).

---

### SEC-02 — `privacy-vault.ts` Fails to Mask Common PII Identifiers (Raw PII Reaches Cloud)
- **Severity:** CRITICAL
- **Affected files:** [src/lib/privacy-vault.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/privacy-vault.ts#L31-L73), [src/lib/sample-documents.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/sample-documents.ts#L63)
- **Exact problem:** `PATTERN_RULES` in `privacy-vault.ts` only covers 7 narrow patterns tailored heavily to the 4 built-in presets, leaving glaring PII bypasses:
  - **Company Names (`line 70`):** Requires one of 5 exact prefixes (`Company:`, `Employer:`, `Buyer:`, `Target:`, `Organization:`) AND one of 7 suffixes (`Inc.`, `LLC`, `Ltd.`, `Sdn Bhd`, `Corp.`, `Labs`, `Technologies`). Even ShieldPrompt's own Sample #3 (`startup-nda`, line 63) leaks **`"Orbit Labs"`** unmasked to Cloud Gemini!
  - **Person Names (`line 63`):** Requires one of 8 prefixes AND ASCII Title Case (`[A-Z][a-z]+`). Misses unlabeled names (`"Agreement with Sarah Chen"`), ALL CAPS (`SARAH CHEN`), middle initials (`John A. Doe`), hyphenated/apostrophe names (`O'Connor`, `Jean-Luc`), titles (`Dr. Daniel Tan`), and non-ASCII names.
  - **Monetary Amounts (`line 57`):** `(?:,\d{3})+` requires at least one comma and `$`. Misses `$500`, `$999.99`, `$12500/month`, `€12,500`, `£8,500`, `MYR 25,000`, `RM 10,000`, `$5M`, `$250K`.
  - **Government IDs / SSNs (`line 47`):** Misses bare SSN (`123-45-6789` without `"SSN"` prefix), Malaysian NRIC (`900101-14-5678`), EIN (`12-3456789`), Driver's License, and replaces the structural label itself (`Patient ID: MRN-8849201` -> `[ID_NUMBER_1]`).
  - **Bank / Card Numbers (`line 41`):** Misses IBANs formatted with spaces (`DE89 3704 0044 0532 0130 00`), 8–9 digit account/routing numbers, 15-digit Amex cards (`3782-822463-10005`), crypto addresses, and API keys (`sk-...`, `AIza...`).
  - **Phone Numbers (`line 52`):** Misses `(415)555-0199` (no space after `)`) and compact E.164 numbers (`+14155550199`).
  - **Missing Categories Entirely:** Street addresses & ZIP/postal codes, Dates of Birth (DOB), IP addresses, personal URLs/handles.
  - **Secondary Replacement Bug (`line 133-138`):** Runs case-sensitively without word boundaries (`new RegExp(escaped, "g")`), missing uppercase occurrences like `SARAH CHEN` in signature blocks.
- **Evidence:**
  - `privacy-vault.ts:57`: `/\$\d{1,3}(?:,\d{3})+(?:\.\d{2})?(?:\s*(?:USD|MYR|EUR|M|K|\/month|\/year))?/gi` -> fails on `$500`, `$12500`, `€12,500`.
  - `sample-documents.ts:63`: `1. Exclusivity: Orbit Labs agrees not to talk...` -> `"Orbit Labs"` passes through `maskSensitiveData()` completely unredacted!
- **Recommended correction:**
  1. Broaden `PATTERN_RULES` to cover bare SSNs, spaced IBANs, 8–9 digit labeled account/routing numbers, Amex/Visa/Mastercard formats, non-comma & multi-currency amounts (`$`, `€`, `£`, `RM`, `MYR`, `USD`, `SGD`, `EUR`, `GBP`), DOB patterns, street addresses, national IDs, and API keys/secrets.
  2. Preserve field labels (capture only the ID value via `groupIndex`) so Cloud Gemini retains document structure without leaking values.
  3. Use case-insensitive word-boundary matching (`\b...\b` with `gi`) for secondary name/company replacement.
  4. Add an optional **on-device Gemini Nano NER pass (`ONLY_ON_DEVICE`)** plus a manual "Add Custom Secret to Mask" pill input so users can redact domain-specific entities (like `"Orbit Labs"` or project codenames).
- **How to verify the fix:** Add automated Vitest tests with all edge cases listed above (including `SAMPLE_DOCUMENTS[2]` asserting `maskedText` does not contain `"Orbit Labs"`), and verify `npm run test` passes 100%.

---

### SEC-03 — Restoration Vault Collision, `$`-Replacement Corruption & Cloud-Controlled Exfiltration
- **Severity:** HIGH
- **Affected files:** [src/lib/privacy-vault.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/privacy-vault.ts#L105), [L120](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/privacy-vault.ts#L120), [L126](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/privacy-vault.ts#L126), [L156-L166](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/privacy-vault.ts#L156-L166), [src/app/page.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L191-L199)
- **Exact problem:**
  1. **Special `$` Replacement Injection:** `output.replace(new RegExp(escaped, "g"), original)` (`privacy-vault.ts:163`) uses a raw string replacement. If `original` contains `$$`, `$&`, `` $` ``, or `$'`, JavaScript interprets them as replacement directives, corrupting restored secrets.
  2. **Multi-Pass Chaining Vulnerability:** Because `restoreSensitiveData()` iterates sequentially over `Object.entries(vault)`, if Secret A's value contains `[ACCOUNT_1]` (e.g., crafted text in a third-party contract), restoring Secret A injects `[ACCOUNT_1]`, which a subsequent loop iteration replaces with the user's real bank account!
  3. **Input Placeholder Collision:** If the user's source text already contains literal `[PERSON_1]`, `privacy-vault.ts:120,126` skips it, yet `registerValue` still generates `[PERSON_1]` for the first detected person; on restoration, the literal `[PERSON_1]` is overwritten with real PII.
  4. **Cloud Response / Indirect Prompt Injection Manipulation:** A malicious contract can inject instructions telling Cloud Gemini to embed `[ACCOUNT_1]`, `[ID_NUMBER_1]`, or `[PHONE_1]` into `safeReplyDraft`. Because `formatOutput()` (`page.tsx:191-196`) blindly restores **all** vault entries into `safeReplyDraft` and `handleCopyReply()` copies the restored output to clipboard, a cloud-generated response can trick the user into exfiltrating their own sensitive IDs/bank numbers!
- **Evidence:**
  ```ts
  // src/lib/privacy-vault.ts:161-164
  for (const [token, original] of Object.entries(vault)) {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    output = output.replace(new RegExp(escaped, "g"), original);
  }
  ```
- **Recommended correction:**
  1. Generate collision-checked per-session sentinel tokens (e.g., verify the generated token does not exist anywhere in `input`, or include a short random per-session tag like `[PERSON_1#7f3a]`).
  2. Rewrite `restoreSensitiveData()` as a **single-pass** regex replacement using a function callback:
     ```ts
     const pattern = new RegExp(keys.map(escapeRegex).join("|"), "g");
     return text.replace(pattern, (match) => vault[match] ?? match);
     ```
     This eliminates both `$`-pattern injection and multi-pass chaining in one stroke.
  3. Enforce a **safe restoration allowlist** for `safeReplyDraft`: only auto-restore `PERSON` and `COMPANY` (optional), and **NEVER auto-restore `ACCOUNT`, `ID_NUMBER`, `EMAIL`, `PHONE`, or `MONEY` into outbound reply drafts** without an explicit warning banner showing which sensitive tokens the AI attempted to include.
- **How to verify the fix:** Write Vitest tests for: (1) secret containing `$$` and `$&`, (2) secret containing `[ACCOUNT_1]`, (3) input already containing literal `[PERSON_1]`, and (4) `safeReplyDraft` containing `[ACCOUNT_1]` — verify zero corruption, zero chaining, zero collision, and blocked auto-restoration of `ACCOUNT`/`ID_NUMBER` in reply drafts.

---

### SEC-04 — Firebase App Check Bypassable & Production-Breaking Debug Token Default
- **Severity:** HIGH
- **Affected files:** [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L121-L138), [.env.example](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/.env.example#L10-L11), [src/components/FirebaseConfigDialog.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/components/FirebaseConfigDialog.tsx#L237)
- **Exact problem:**
  1. `ensureAppCheck()` (`firebase-ai-client.ts:123`) returns early when `recaptchaEnterpriseKey` is missing, allowing unauthenticated quota usage (or causing silent `403` failures when App Check is enforced in Firebase Console).
  2. `.env.example:11` defaults `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN=true`. If used during `next build`, every production visitor gets `window.FIREBASE_APPCHECK_DEBUG_TOKEN = true`, which switches the SDK from reCAPTCHA Enterprise to an unregistered debug token and **locks out 100% of real users/judges**.
  3. Empty `catch {}` (`line 135`) hides App Check initialization failures.
- **Evidence:** `.env.example:11`: `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN=true`; `firebase-ai-client.ts:123`: `if (!config.recaptchaEnterpriseKey) return;`.
- **Recommended correction:** Set `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN=false` in `.env.example`; only enable debug tokens when `window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"`; require reCAPTCHA Enterprise key for hosted production builds; log and surface App Check state clearly in the UI.
- **How to verify the fix:** Deploy to Firebase Hosting with App Check enforced on Firebase AI Logic; verify legitimate browser requests include a valid `X-Firebase-AppCheck` header and return HTTP 200, while direct `curl` requests without an App Check token return HTTP 403.

---

### SEC-05 — Unencrypted Browser Storage of Audit History (Containing Unmasked PII) & Firebase Config + Missing CSP Headers
- **Severity:** MEDIUM
- **Affected files:** [src/lib/local-history.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/local-history.ts#L33), [L78](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/local-history.ts#L78), [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L39), [L87](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L87), [firebase.json](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/firebase.json)
- **Exact problem:**
  1. `localStorage["shieldprompt_offline_history_v1"]` persists `maskedPreview` and full AI `result` objects indefinitely on disk. Because of SEC-02, any unmasked PII (e.g., `"Orbit Labs"`, addresses, DOBs, unlabeled names) is written to persistent storage, along with AI-summarized legal/medical details.
  2. `firebase.json` configures **zero HTTP security headers** (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`), leaving `localStorage` and the in-memory PII vault exposed to clickjacking or XSS if any script injection occurs.
  3. Note: Raw `maskResult.vault` and `rawText` are **NOT** written to `localStorage` (confirmed in `page.tsx` and `local-history.ts`), which is a good design choice — however, `maskedPreview` + `result` still inherit SEC-02 leaks, and clicking history items cross-contaminates vaults (see Finding #13 in `AUDIT_REPORT.md`).
- **Evidence:** `local-history.ts:78`: `window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));`; `firebase.json:5-15` only sets `Cache-Control` on `/sw.js`.
- **Recommended correction:** Add strict security headers in `firebase.json` (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`), offer an opt-in / ephemeral **"Incognito Session (Don't Save History)"** toggle (or use `sessionStorage` by default), and remove `maskedPreview` from persistent storage or truncate strictly after fixing SEC-02.
- **How to verify the fix:** Inspect HTTP response headers on the hosted Firebase URL via `curl -I` or Chrome DevTools -> Network -> Response Headers to confirm CSP and anti-clickjacking headers; verify `localStorage` contains zero raw PII strings after scanning all 4 presets + custom documents.

---

### SEC-06 — Missing Rate Limits, Input Size Bounds & API Key Restriction Documentation
- **Severity:** MEDIUM
- **Affected files:** [src/app/page.tsx](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L121-L127), [L437-L444](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/app/page.tsx#L437-L444), [src/lib/firebase-ai-client.ts](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L140-L164), [L319-L331](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/src/lib/firebase-ai-client.ts#L319-L331)
- **Exact problem:**
  1. No max character limit on `rawText` (risk of regex lag, excessive Gemini token spend, or payload rejection).
  2. No max byte size or MIME validation on `imageFile` (Firebase AI Logic inline data rejects payloads >20 MB with HTTP 413; non-JPEG/PNG images fail Chrome Gemini Nano's `SUPPORTED_MIME_TYPES`).
  3. No client-side rate limiting / cooldown or explicit HTTP `429 RESOURCE_EXHAUSTED` handling (all errors are silently swallowed at line 319).
  4. No documented or verified Google Cloud Console **HTTP Referrer + API restrictions** on the Firebase Web API key.
- **Evidence:** `page.tsx:437` `<textarea>` has no `maxLength`; `page.tsx:121` accepts arbitrary file sizes; `firebase-ai-client.ts:319` catches all errors silently.
- **Recommended correction:** Enforce `maxLength={50000}` on text input, enforce ≤10 MB image size limit + MIME check (`image/jpeg`, `image/png`, `image/webp`), add per-minute client cooldown + explicit `429` error UX, and configure Google Cloud Console API key restrictions (HTTP Referrers limited to `<project-id>.web.app/*` and `localhost:3001/*`; APIs limited to Firebase AI Logic, App Check, Remote Config, Installations).
- **How to verify the fix:** Attempt to attach a 25 MB file -> confirm immediate client validation message with zero network call; simulate HTTP 429 in DevTools -> confirm clear rate-limit UI notice rather than silent fallback; verify API key restrictions in Google Cloud Console Credentials tab.

---

### SEC-07 — Production Credential Hygiene Check (PASS)
- **Severity:** INFO / PASS
- **Affected files:** `.gitignore`, `.env.example`, full git history (`3fdf0df`, `922480c`, `770debd`)
- **Finding:** Verified zero hardcoded API keys, service account JSONs, or `.env.local` files exist in the working tree or commit history. `.gitignore` correctly excludes `.env` and `.env.local`. Maintain this hygiene when provisioning the live Firebase project (only public client-side `NEXT_PUBLIC_FIREBASE_*` identifiers belong in client builds, protected by App Check and HTTP referrer restrictions — never commit private service accounts or server secrets).

