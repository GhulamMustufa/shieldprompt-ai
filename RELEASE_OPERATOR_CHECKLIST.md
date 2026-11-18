# ShieldPrompt — Release Operator Checklist

**Prepared:** November 19, 2026  
**Project Directory:** `/Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai`  
**Hackathon Deadline:** November 30, 2026, 2:00 PM PST  
**Current Release Status:** **`NO-GO`** *(Local code, security fixes, 26 tests, production build, and release docs are `VERIFIED`; external Firebase, live Desktop Chrome device tests, deployment, GitHub push, and video remain `PENDING` / `BLOCKED`)*

> **SECRET HYGIENE RULE (MANDATORY):**  
> **NEVER** paste API keys, reCAPTCHA keys, App Check debug tokens, passwords, or `.env.local` contents into chat, screenshots, videos, or git commits. Always edit `.env.local` directly on your own machine (it is already listed in `.gitignore`).

---

## Legend

- **Owner:**
  - **`[MANUAL — YOU]`** = Requires your Google/Firebase/GitHub/YouTube login, browser UI interaction, or explicit approval.
  - **`[AGENT — AFTER UNBLOCK/APPROVAL]`** = Can be executed by the AI release coordinator once you unblock prerequisites and give explicit approval.
- **Status (Evidence-Based Only):**
  - **`VERIFIED`** = Confirmed by real command output or file inspection on disk.
  - **`PENDING`** = Ready to perform right now (no unresolved upstream dependency).
  - **`BLOCKED`** = Cannot run yet because an earlier step has not been completed.

---

## Stage 0 — Already Verified Local Baseline (No Action Needed)

| ID | Owner | Action | Status | Evidence on Disk | Release Gate Satisfied |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **0.1** | `[AGENT]` | Automated privacy, restoration, multimodal-block & Firebase hybrid test suite (`npm run test`) | **`VERIFIED`** | 26/26 tests passed (`210ms`) at commit `c45d22f` | `PRIVACY_REGRESSION_TESTS.md`, `HYBRID_INFERENCE_VERIFICATION.md`, Gate G1 |
| **0.2** | `[AGENT]` | Production static build & TypeScript check (`npm run build`) | **`VERIFIED`** | Compiled in `1.83s`; exported `out/` cleanly (exit 0) | `FINAL_RELEASE_READINESS.md`, Gate G1 |
| **0.3** | `[AGENT]` | Static telemetry/log hygiene & `firebase.json` CSP/security headers | **`VERIFIED`** | 0 `console.*` calls, 0 analytics SDKs, 0 external CDNs, CSP & anti-clickjacking headers in `firebase.json` | `PRIVACY_REGRESSION_TESTS.md`, Gate G4 |
| **0.4** | `[AGENT]` | Local submission files (`LICENSE`, updated `README.md`, `SUBMISSION.md`, architecture diagram, pre-existing disclosure) | **`VERIFIED`** | Committed at `c45d22f`; all 4 original audit reports & 5 remediation reports preserved | `FINAL_RELEASE_READINESS.md`, Gate G6 |

---

## Stage 1 — Live Firebase Project & AI Logic Setup

### Step 1.1 — Sign in to Firebase CLI
- **Owner:** `[MANUAL — YOU]`
- **Status:** **`PENDING`** *(Next immediate action)*
- **Exact command:**
  ```bash
  cd /Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai
  npx firebase-tools@latest login
  ```
- **Expected result:** Browser opens for Google sign-in and terminal prints `Success! Logged in as <your-email>`. Confirm with `npx firebase-tools@latest login:list` (no longer shows `No authorized accounts`).
- **Evidence to capture:** Confirmation from `npx firebase-tools@latest login:list` showing an authorized account (redact email if sharing publicly).
- **Satisfies:** `FINAL_RELEASE_READINESS.md` (Blocker-1), Gate G2.

### Step 1.2 — Create / Select Firebase Project & Provision Firebase AI Logic
- **Owner:** `[MANUAL — YOU]`
- **Status:** **`BLOCKED`** *(Waiting on Step 1.1)*
- **Exact command / console setting:**
  1. Create a Firebase project (or select an existing one) in [Firebase Console](https://console.firebase.google.com/) and register a **Web App** inside **Project Settings -> Your apps -> Add app (`</>`)**.
  2. In terminal, link and initialize Firebase AI Logic (enables the Gemini Developer API on the project):
     ```bash
     cd /Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai
     npx firebase-tools@latest use --add
     npx firebase-tools@latest init ailogic
     ```
- **Expected result:** `.firebaserc` is created linking your project ID, and Gemini Developer API is enabled for Firebase AI Logic (prevents `PERMISSION_DENIED` / `API_NOT_ENABLED`).
- **Evidence to capture:** `.firebaserc` file present (project ID only, no secrets) and terminal output confirming AI Logic initialization succeeded.
- **Satisfies:** `FINAL_RELEASE_READINESS.md` (Blocker-1), `HYBRID_INFERENCE_VERIFICATION.md`, Gate G2.

### Step 1.3 — Publish Firebase Remote Config Parameter (`hybrid_cloud_model`)
- **Owner:** `[MANUAL — YOU]`
- **Status:** **`BLOCKED`** *(Waiting on Step 1.2)*
- **Exact browser setting:**
  1. Open **Firebase Console -> Run -> Remote Config**.
  2. Click **Create configuration** (or **Add parameter**).
  3. Parameter name: `hybrid_cloud_model` | Data type: `String` | Default value: `gemini-3.5-flash-lite`.
  4. Click **Save**, then **Publish changes**.
- **Expected result:** Remote Config publishes version 1+ with `hybrid_cloud_model = "gemini-3.5-flash-lite"`.
- **Evidence to capture:** Screenshot of Remote Config parameter `hybrid_cloud_model` published (crop out any sensitive account info).
- **Satisfies:** `FINAL_RELEASE_READINESS.md` (Section 3 Firebase Config Status), Gate G2.

---

## Stage 2 — Firebase App Check Setup

### Step 2.1 — Enable App Check with reCAPTCHA Enterprise
- **Owner:** `[MANUAL — YOU]`
- **Status:** **`BLOCKED`** *(Waiting on Step 1.2)*
- **Exact browser setting:**
  1. In **Google Cloud Console -> Security -> reCAPTCHA Enterprise**, create a **Website key** (score-based) and add allowed domains: `localhost`, `127.0.0.1`, `<your-project-id>.web.app`, `<your-project-id>.firebaseapp.com`.
  2. In **Firebase Console -> Build/Run -> App Check -> Apps**, click your Web App -> select **reCAPTCHA Enterprise** -> paste your site key -> Save.
  3. Under **App Check -> APIs**, locate **Firebase AI Logic** and click **Enforce** (or enable after confirming Step 2.3 works locally).
- **Expected result:** Web App shows a green **Registered** badge under App Check with reCAPTCHA Enterprise.
- **Evidence to capture:** Screenshot of Firebase Console -> App Check -> APIs showing Firebase AI Logic registered/enforced (blur/hide keys).
- **Satisfies:** `FINAL_RELEASE_READINESS.md` (Section 3), `SECURITY_FINDINGS.md` (`SEC-04`), Gate G2 & G4.

### Step 2.2 — Create Local `.env.local` on Your Machine (Never Share Contents!)
- **Owner:** `[MANUAL — YOU]`
- **Status:** **`BLOCKED`** *(Waiting on Steps 1.2 & 2.1)*
- **Exact command:**
  ```bash
  cd /Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai
  cp .env.example .env.local
  ```
  Open `.env.local` locally in your editor and fill in these keys from **Firebase Console -> Project Settings -> Web App** and **reCAPTCHA Enterprise**:
  - `NEXT_PUBLIC_FIREBASE_API_KEY`
  - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
  - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
  - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
  - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
  - `NEXT_PUBLIC_FIREBASE_APP_ID`
  - `NEXT_PUBLIC_FIREBASE_RECAPTCHA_ENTERPRISE_KEY`
  - Set `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN=true` **ONLY during local `localhost` testing** (you will flip this back to `false` before production build in Stage 7!).
  - Keep `NEXT_PUBLIC_HYBRID_CLOUD_MODEL=gemini-3.5-flash-lite`.
- **Expected result:** `.env.local` exists locally, is ignored by git (`git status` does NOT show `.env.local`), and all required variable names are populated.
- **Evidence to capture:** Run `git check-ignore -v .env.local` (must print `.gitignore:5:.env.local`). **Do NOT print or paste `.env.local` values.**
- **Satisfies:** `FINAL_RELEASE_READINESS.md` (Blocker-1), Gate G2.

### Step 2.3 — Register Localhost App Check Debug Token (For Local Chrome Testing Only)
- **Owner:** `[MANUAL — YOU]`
- **Status:** **`BLOCKED`** *(Waiting on Step 2.2)*
- **Exact command / browser setting:**
  1. Rebuild locally (`npm run build`) and open the local app in Chrome DevTools Console (`http://localhost:3011`).
  2. Trigger one scan so Firebase App Check prints a generated UUID in Chrome Console (`App Check debug token: ...`).
  3. Copy that UUID into **Firebase Console -> App Check -> Apps -> (⋮ menu) -> Manage debug tokens -> Add debug token**, name it `local-dev-mac`, and save.
- **Expected result:** Localhost cloud requests receive HTTP `200` with an `X-Firebase-AppCheck` header instead of `403`.
- **Evidence to capture:** DevTools Network tab showing HTTP `200` on Firebase AI Logic request with `X-Firebase-AppCheck` request header present (blur the token string in screenshots).
- **Satisfies:** `FINAL_RELEASE_READINESS.md` (Section 3), `DEVICE_TEST_PLAN.md`, Gate G2 & G3.

---

## Stage 3 — Google Cloud API Key Restrictions

### Step 3.1 — Restrict Firebase Web API Key by HTTP Referrer & Allowed APIs
- **Owner:** `[MANUAL — YOU]`
- **Status:** **`BLOCKED`** *(Waiting on Step 1.2)*
- **Exact browser setting:**
  1. Open [Google Cloud Console -> APIs & Services -> Credentials](https://console.cloud.google.com/apis/credentials) for your Firebase project.
  2. Click the **Browser key (auto created by Firebase)** matching your Web App.
  3. Under **Application restrictions**, select **Websites (HTTP referrers)** and add:
     - `http://localhost:3001/*`
     - `http://localhost:3011/*`
     - `https://<your-project-id>.web.app/*`
     - `https://<your-project-id>.firebaseapp.com/*`
  4. Under **API restrictions**, select **Restrict key** and allow ONLY:
     - Firebase AI Logic / Generative Language API (`firebasevertexai.googleapis.com` / `generativelanguage.googleapis.com`)
     - Firebase App Check API (`firebaseappcheck.googleapis.com`)
     - Firebase Remote Config API (`firebaseremoteconfig.googleapis.com`)
     - Firebase Installations API (`firebaseinstallations.googleapis.com`)
  5. Click **Save** (takes 1–5 minutes to propagate).
- **Expected result:** API key shows a green checkmark with both Website restrictions and API restrictions active.
- **Evidence to capture:** Screenshot of Credentials page showing green restriction badge (mask the key string itself).
- **Satisfies:** `FINAL_RELEASE_READINESS.md` (Section 3), `SECURITY_FINDINGS.md` (`SEC-06`), Gate G4.

---

## Stage 4 — Desktop Chrome Gemini Nano & Remote Debugging Setup

### Step 4.1 — Enable Chrome Gemini Nano Flags
- **Owner:** `[MANUAL — YOU]`
- **Status:** **`PENDING`** *(Can be done right after or in parallel with Step 1.1)*
- **Exact browser setting:**
  1. Open Desktop Google Chrome (`158.0.8127.18` installed on your Mac).
  2. Navigate to `chrome://flags/#optimization-guide-on-device-model` -> set to **Enabled BypassPerfRequirement**.
  3. Navigate to `chrome://flags/#prompt-api-for-gemini-nano` -> set to **Enabled** (or **Enabled multilingual / multimodal** if shown).
  4. Click **Relaunch**.
  5. Open `chrome://on-device-internals` -> **Model Status** tab to inspect Gemini Nano status.
  6. Open DevTools Console on any tab and run:
     ```js
     await window.LanguageModel?.availability()
     ```
- **Expected result:** Console returns `"available"`, `"downloadable"`, or `"downloading"` (not `"unavailable"` / `undefined`).
- **Evidence to capture:** Screenshot of `chrome://on-device-internals` Model Status tab and Console output of `window.LanguageModel.availability()`.
- **Satisfies:** `DEVICE_TEST_PLAN.md` (Section 2), `UPDATED_DEVICE_TEST_RESULTS.md`, Gate G3.

### Step 4.2 — Enable Chrome Remote Debugging (So Agent Can Execute & Capture All 9 Device Tests)
- **Owner:** `[MANUAL — YOU]`
- **Status:** **`PENDING`** *(Required if you want the agent to run Stage 5 & 6 automatically)*
- **Exact browser setting:**
  1. In Desktop Google Chrome, open `chrome://inspect/#remote-debugging`.
  2. Enable remote debugging (and click **Allow** when Chrome shows the remote debugging confirmation prompt).
  3. Verify the active port file now exists in terminal:
     ```bash
     ls -la "/Users/mac/Library/Application Support/Google/Chrome/DevToolsActivePort"
     ```
- **Expected result:** File `/Users/mac/Library/Application Support/Google/Chrome/DevToolsActivePort` exists (no `ENOENT` error).
- **Evidence to capture:** `ls -la` output showing `DevToolsActivePort` present.
- **Satisfies:** `FINAL_RELEASE_READINESS.md` (Blocker-2), `UPDATED_DEVICE_TEST_RESULTS.md` (Blocker A), Gate G3.

---

## Stage 5 — Rebuild Local App & Execute All 9 Desktop Chrome Device Tests

### Step 5.1 — Rebuild Production Bundle with Live `.env.local` & Start Local Server
- **Owner:** `[AGENT — AFTER UNBLOCK/APPROVAL]` *(or `[MANUAL — YOU]`)*
- **Status:** **`BLOCKED`** *(Waiting on Step 2.2)*
- **Exact command:**
  ```bash
  cd /Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai
  npm run test && npm run build
  python3 -m http.server 3011 --directory out
  ```
- **Expected result:** 26/26 tests pass, `out/` builds cleanly with live public Firebase config, and `http://localhost:3011` serves HTTP 200.
- **Evidence to capture:** Terminal test/build output + HTTP 200 load in Chrome.
- **Satisfies:** `DEVICE_TEST_PLAN.md`, Gate G1 & G3.

### Step 5.2 — Execute All Nine Scenarios in `DEVICE_TEST_PLAN.md`
- **Owner:** `[AGENT — AFTER UNBLOCK/APPROVAL]` *(once Steps 2.2, 2.3, 4.1, 4.2 are done; can also be run manually by you)*
- **Status:** **`BLOCKED`** *(Waiting on Steps 2.2, 2.3, 4.1, 4.2, 5.1)*
- **Anti-Fake Test Input (Required for Every Scenario):** Use the novel custom lease document from [DEVICE_TEST_PLAN.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/DEVICE_TEST_PLAN.md#L44-L53) (`Tenant: Jordan Patel`, `jordan.patel@testmail.org`, `SSN: 123-45-6789`, `$4500`, unannounced entry, `$350` intercom fee).

| Test ID | Action / Browser Setting | Expected Result | Evidence to Capture | Status | Gate Satisfied |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **DT-01** | **Gemini Nano Available:** Chrome with Nano `"available"` -> paste novel lease -> **Auto Hybrid -> Quick Local Summary** (`PREFER_ON_DEVICE`) | `isLiveFirebase: true`, `Source: on_device`, flags unannounced entry & `$350` fee, **0 cloud requests** in Network tab | UI badge screenshot + DevTools Network screenshot (0 cloud calls) + Console log | **`BLOCKED`** | `DEVICE_TEST_PLAN.md` #1, Gate G3 |
| **DT-02** | **Gemini Nano Unavailable:** Chrome profile with `#prompt-api-for-gemini-nano` **Disabled** -> **Auto Hybrid -> Quick Local Summary** (`PREFER_ON_DEVICE`) | UI shows `Nano: unavailable`; falls back cleanly to Cloud (`Source: in_cloud`), HTTP `200`, `gemini-3.5-flash-lite`, **0 raw PII** in POST body | UI screenshot + DevTools Network POST payload screenshot | **`BLOCKED`** | `DEVICE_TEST_PLAN.md` #2, Gate G3 |
| **DT-03** | **First Model Download:** Profile with `availability() === "downloadable"` -> click **Initialize Gemini Nano** -> run `PREFER_ON_DEVICE` during & after download | `model.initializeDeviceModel()` updates progress `0% -> 100%`; falls back to Cloud while downloading; runs `on_device` once `"available"` | Progress screenshot + `chrome://on-device-internals` screenshot + before/after `Source` logs | **`BLOCKED`** | `DEVICE_TEST_PLAN.md` #3, Gate G3 |
| **DT-04** | **Internet Disconnected (True Offline):** DevTools Network -> **Offline** (and disconnect Wi-Fi) -> reload `http://localhost:3011` -> run **Quick Local Summary** & **Deep Safe Audit** -> visit `/slides.html` | PWA loads offline; both scans route `ONLY_ON_DEVICE` to real Gemini Nano (`Source: on_device`); `/slides.html` renders offline with **0 failed external requests** | DevTools Offline screenshot + `Source: on_device` output on novel lease + `/slides.html` screenshot | **`BLOCKED`** | `DEVICE_TEST_PLAN.md` #4, Gate G3 |
| **DT-05** | **Cloud Unavailable (Fallback):** DevTools Network request blocking `*firebasevertexai.googleapis.com*` & `*generativelanguage.googleapis.com*` -> **Auto Hybrid -> Deep Safe Audit** (`PREFER_IN_CLOUD`); also test invalid API key | `PREFER_IN_CLOUD` catches `FETCH_ERROR` and auto-falls back to Nano (`Source: on_device`, `isLiveFirebase: true`); invalid key + Nano off shows explicit diagnostic error & `DEMO_FALLBACK` | Network blocked request screenshot + `Source: on_device` fallback badge + diagnostic error screenshot | **`BLOCKED`** | `DEVICE_TEST_PLAN.md` #5, Gate G3 |
| **DT-06** | **Explicit `PREFER_ON_DEVICE`:** Run **Auto Hybrid -> Quick Local Summary** with Nano `"available"` (6A) and Nano `"unavailable"` (6B) | `Mode: PREFER_ON_DEVICE`; 6A -> `Source: on_device` (0 cloud calls); 6B -> `Source: in_cloud` (masked text only) | Paired screenshots for 6A & 6B showing Mode + Source | **`BLOCKED`** | `DEVICE_TEST_PLAN.md` #6, Gate G3 |
| **DT-07** | **Explicit `ONLY_ON_DEVICE`:** Select **Only On-Device** -> run **Deep Safe Audit** with Nano `"available"` (7A), Nano `"unavailable"` (7B), and with a JPEG/PNG image attached (7C) | `Mode: ONLY_ON_DEVICE`; 7A -> `Source: on_device` (0 network); 7B -> explicit `DEMO_FALLBACK` + error (NO cloud fallback!); 7C -> **0 image bytes sent over network** | Screenshots for 7A, 7B, 7C + DevTools Network showing 0 cloud calls | **`BLOCKED`** | `DEVICE_TEST_PLAN.md` #7, Gate G3 & G4 |
| **DT-08** | **Explicit `PREFER_IN_CLOUD`:** Select **Prefer Cloud** -> run **Deep Safe Audit** online (8A) and with `*googleapis.com*` blocked while Nano is `"available"` (8B) | `Mode: PREFER_IN_CLOUD`; 8A -> `Source: in_cloud` + `X-Firebase-AppCheck` + 0 raw PII; 8B -> auto-fallback to `Source: on_device` | Network headers/body screenshot (8A) + fallback screenshot (8B) | **`BLOCKED`** | `DEVICE_TEST_PLAN.md` #8, Gate G3 |
| **DT-09** | **Explicit `ONLY_IN_CLOUD`:** Select **Only Cloud** -> run **Deep Safe Audit** online (9A) and with `*googleapis.com*` blocked while Nano is `"available"` (9B) | `Mode: ONLY_IN_CLOUD`; 9A -> `Source: in_cloud`; 9B -> fails with `DEMO_FALLBACK` + `ai/fetch-error` (MUST NOT silently fall back to Nano!) | Screenshots for 9A & 9B confirming strict cloud behavior | **`BLOCKED`** | `DEVICE_TEST_PLAN.md` #9, Gate G3 |

---

## Stage 6 — Live Outbound Network & Privacy Wire Inspection

### Step 6.1 — Inspect Real Outbound Payloads in Chrome DevTools
- **Owner:** `[AGENT — AFTER UNBLOCK/APPROVAL]` *(or `[MANUAL — YOU]` during Stage 5)*
- **Status:** **`BLOCKED`** *(Waiting on Stage 5)*
- **Exact browser setting / check:**
  1. In Chrome DevTools -> **Network** (with **Preserve log** checked), filter by `googleapis`.
  2. Click the `streamGenerateContent` POST request from **DT-08 (8A)** and inspect **Headers** and **Payload**.
  3. Search the Payload text (`Cmd+F`) for: `Jordan Patel`, `jordan.patel@testmail.org`, `123-45-6789`, `$4500`, `Orbit Labs`, `Sarah Chen`, `MY8291004455889912`.
  4. Attach a JPEG/PNG image and switch to **Only Cloud** / **Prefer Cloud** -> verify **0** `inlineData` or image upload requests leave the browser.
  5. Check **Application -> Local Storage -> `http://localhost:3011`** (`shieldprompt_offline_history_v1`) and search for the same raw PII strings.
- **Expected result:**
  - `0` matches for any raw PII string in any outbound HTTP request body or `localStorage`.
  - `X-Firebase-AppCheck` header present on cloud requests.
  - `0` outbound image uploads and `0` third-party analytics/telemetry requests.
  - `FINAL_RELEASE_READINESS.md` & `UPDATED_DEVICE_TEST_RESULTS.md` updated with real evidence.
- **Evidence to capture:** Redacted screenshots of DevTools Network Payload (showing only `[PERSON_1]`, `[EMAIL_1]`, `[ID_NUMBER_1]`), Request Headers (confirming `X-Firebase-AppCheck` presence), and `localStorage` inspection.
- **Satisfies:** `FINAL_RELEASE_READINESS.md` (Task 4), `PRIVACY_REGRESSION_TESTS.md`, Gate G4.

---

## Stage 7 — Public Deployment (Firebase Hosting — Requires Explicit Approval)

### Step 7.1 — Flip Debug Token to `false` for Production Build
- **Owner:** `[MANUAL — YOU]`
- **Status:** **`BLOCKED`** *(Waiting on Stages 5 & 6 ALL PASSING)*
- **Exact command / file edit:**
  1. Edit `.env.local` locally and confirm:
     - `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN=false`
     - `NEXT_PUBLIC_HYBRID_CLOUD_MODEL=gemini-3.5-flash-lite`
  2. Link Firebase Hosting if not yet initialized:
     ```bash
     cd /Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai
     npx firebase-tools@latest init hosting
     ```
     *(When prompted: public directory = `out`, configure as single-page app = `No` — keep existing `firebase.json` headers intact!)*
- **Expected result:** `.env.local` has `DEBUG_TOKEN=false` and `.firebaserc` + `firebase.json` are ready without overwriting `firebase.json` security headers (`git diff firebase.json` is empty).
- **Evidence to capture:** `git diff firebase.json` shows no lost security headers.
- **Satisfies:** `FINAL_RELEASE_READINESS.md` (Task 5), Gate G5.

### Step 7.2 — Approve & Deploy to Public Firebase Hosting
- **Owner:** `[MANUAL — YOU]` *(Approval)* -> `[AGENT — AFTER UNBLOCK/APPROVAL]` *(Execution)*
- **Status:** **`BLOCKED`** *(Waiting on Step 7.1 + your explicit approval to deploy)*
- **Exact command:**
  ```bash
  cd /Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai
  npm run test && npm run build
  npx firebase-tools@latest deploy --only hosting
  ```
- **Expected result:** Firebase CLI prints `Deploy complete!` and outputs `Hosting URL: https://<your-project-id>.web.app`.
- **Evidence to capture:** Verified live `https://<your-project-id>.web.app` URL.
- **Satisfies:** `FINAL_RELEASE_READINESS.md` (Blocker-3, Task 5), Gate G5.

### Step 7.3 — Verify Live Public URL (Incognito, Security Headers, Desktop & Mobile)
- **Owner:** `[AGENT — AFTER UNBLOCK/APPROVAL]` *(or `[MANUAL — YOU]`)*
- **Status:** **`BLOCKED`** *(Waiting on Step 7.2)*
- **Exact command / browser check:**
  1. Check HTTP security headers:
     ```bash
     curl -sI https://<your-project-id>.web.app | grep -iE "content-security-policy|x-frame-options|x-content-type-options|referrer-policy|permissions-policy"
     ```
  2. Open `https://<your-project-id>.web.app` in an **Incognito Desktop Chrome** window (without entering any keys manually):
     - Confirm **Deep Safe Audit** returns live Cloud Gemini (`Source: in_cloud`, HTTP `200`, valid reCAPTCHA Enterprise App Check — NOT debug token!).
     - Confirm Desktop layout (`1440x900`) and Mobile layout (`390x844` DevTools device emulation) render cleanly with sticky bottom bar and zero horizontal overflow.
     - Confirm `https://<your-project-id>.web.app/slides.html` renders cleanly.
- **Expected result:** All 5 security headers present; live App Check-protected Cloud Gemini works out-of-the-box in Incognito; desktop & mobile layouts pass.
- **Evidence to capture:** `curl -sI` header output + Desktop & Mobile screenshots of the live deployed URL.
- **Satisfies:** `FINAL_RELEASE_READINESS.md` (Task 5), Gate G5.

---

## Stage 8 — Public GitHub Repository Publishing (Requires Explicit Approval)

### Step 8.1 — Create Empty Public GitHub Repository
- **Owner:** `[MANUAL — YOU]`
- **Status:** **`PENDING`** *(Can be created anytime; do not push until you approve)*
- **Exact browser setting:**
  1. Go to [https://github.com/new](https://github.com/new).
  2. Repository name: e.g. `shieldprompt-hybrid` | Visibility: **Public** | Do **NOT** initialize with README or License (the local repo already has both).
  3. Copy the HTTPS/SSH repository URL.
- **Expected result:** Empty public GitHub repository created.
- **Evidence to capture:** Public GitHub repository URL.
- **Satisfies:** `FINAL_RELEASE_READINESS.md` (Blocker-4, Task 6), Gate G6.

### Step 8.2 — Verify Zero Secrets in Git & Push Public Repository
- **Owner:** `[MANUAL — YOU]` *(Approval)* -> `[AGENT — AFTER UNBLOCK/APPROVAL]` *(Execution)*
- **Status:** **`BLOCKED`** *(Waiting on Step 8.1 + your explicit approval to push)*
- **Exact command:**
  ```bash
  cd /Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai
  git status -s                                     # Confirm .env.local is NOT listed
  git remote add origin <your-public-github-url>
  git push -u origin main
  ```
- **Expected result:** All commits (`3b7a83e`, `fa01ada`, `e1d20dc`, `c23dfe8`, `c45d22f`, etc.) and `LICENSE` appear publicly on GitHub; `.env.local` is absent from GitHub.
- **Evidence to capture:** Public GitHub repo URL loading in an Incognito browser showing `README.md` + `LICENSE`.
- **Satisfies:** `FINAL_RELEASE_READINESS.md` (Blocker-4, Task 6), Gate G6.

---

## Stage 9 — YouTube Demo Video (< 3 Minutes) & Devpost Submission

### Step 9.1 — Record & Upload Live Demo Video (< 3 Minutes)
- **Owner:** `[MANUAL — YOU]`
- **Status:** **`BLOCKED`** *(Waiting on Step 7.3 live deployed URL & Stage 5 passing)*
- **Exact recording plan:** Follow the 2m25s script in [SUBMISSION.md](file:///Users/mac/Desktop/hackathones/active/2026-11-build-hybrid-ai/SUBMISSION.md#L64-L69) against your live hosted URL:
  1. Show local PII masking + uncertain detection review + cloud image upload block.
  2. Show DevTools **Offline** reload + real Chrome Gemini Nano (`Mode: ONLY_ON_DEVICE`, `Source: on_device`).
  3. Show Online **Deep Safe Audit** (`Mode: PREFER_IN_CLOUD`, `Source: in_cloud`, `gemini-3.5-flash-lite`) + DevTools Network POST payload proving **0 raw PII bytes** + local restoration + outbound reply Security Shield.
  4. Upload to YouTube as **Public** or **Unlisted** (confirm duration is strictly **< 3:00** and blur any sensitive browser bookmarks/tokens).
- **Expected result:** Working public YouTube video link under 3 minutes showing genuine hybrid AI execution.
- **Evidence to capture:** Public YouTube URL + verified runtime (< 3:00).
- **Satisfies:** `FINAL_RELEASE_READINESS.md` (Blocker-5, Task 6), Gate G7.

### Step 9.2 — Insert Verified URLs into `README.md` & `SUBMISSION.md`, Push Final Commit, & Submit on Devpost
- **Owner:** `[AGENT — AFTER UNBLOCK/APPROVAL]` *(Update docs & push upon your approval)* + `[MANUAL — YOU]` *(Submit Devpost form)*
- **Status:** **`BLOCKED`** *(Waiting on Steps 7.3, 8.2, 9.1)*
- **Exact action:**
  1. Replace the three `[TBD]` links in `README.md` and `SUBMISSION.md` with your real verified Public Demo URL, Public GitHub URL, and YouTube URL.
  2. Commit and push documentation update to GitHub (with your approval).
  3. Submit the completed entry (including screenshots, architecture diagram, Chrome flags judge instructions, and pre-existing work disclosure) on [buildhybridai.devpost.com](https://buildhybridai.devpost.com/) before **November 30, 2026, 2:00 PM PST**.
- **Expected result:** Devpost confirmation receipt received before deadline.
- **Evidence to capture:** Devpost submission confirmation screenshot.
- **Satisfies:** `FINAL_RELEASE_READINESS.md` (Task 6), Gate G7.

---

## Final Release Gate Table (Required Before Flipping `NO-GO` -> `GO`)

All **7 gates** must show **`VERIFIED`** before ShieldPrompt moves to a genuine **`GO`** decision:

| Gate ID | Release Gate | Must Pass Criteria | Current Status | Blocking Steps |
| :--- | :--- | :--- | :--- | :--- |
| **G1** | **Code, Automated Tests & Static Build** | `npm run test` (26/26) PASS, `npm run build` PASS, zero P0 code defects | **`VERIFIED`** | None |
| **G2** | **Live Firebase, App Check & Remote Config** | `firebase login`, `init ailogic`, `.env.local`, reCAPTCHA Enterprise App Check enforced, `hybrid_cloud_model = gemini-3.5-flash-lite` published | **`BLOCKED`** | Steps 1.1 – 2.3 |
| **G3** | **All 9 Desktop Chrome Device Tests** | `DT-01` through `DT-09` executed on real Desktop Chrome (`158.0.8127.18`) with real `InferenceSource` (`on_device` & `in_cloud`) and novel lease document | **`BLOCKED`** | Steps 4.1 – 5.2 |
| **G4** | **Live Outbound Privacy & API Key Hardening** | DevTools Network proves 0 raw PII in POST body, 0 raw images uploaded, 0 PII telemetry, `X-Firebase-AppCheck` present, Google Cloud API key restricted by HTTP referrer & APIs | **`BLOCKED`** | Steps 3.1 & 6.1 |
| **G5** | **Public Firebase Hosting Deployment** | Built with `DEBUG_TOKEN=false`, deployed to `https://<project-id>.web.app`, Incognito Cloud Gemini + CSP headers + Desktop/Mobile layouts verified | **`BLOCKED`** | Steps 7.1 – 7.3 |
| **G6** | **Public GitHub Repo & Open-Source License** | Public GitHub repository pushed with `LICENSE` (ISC), updated `README.md`, architecture diagram, pre-existing work disclosure, and zero committed secrets | **`BLOCKED`** | Steps 8.1 – 8.2 |
| **G7** | **YouTube Video (< 3 Min) & Devpost Package** | Public YouTube video (< 3:00) showing genuine live hybrid AI + completed Devpost form submitted before Nov 30, 2026, 2:00 PM PST | **`BLOCKED`** | Steps 9.1 – 9.2 |

**Current Overall Decision:** **`NO-GO`** *(1 of 7 gates `VERIFIED`; 6 of 7 gates `BLOCKED` on external prerequisites)*

