# CloakFlow AI — Zero-Leak Hybrid Document & Contract Shield

Built for **Google #BuildHybridAI 2026** using **Firebase AI Logic Hybrid Inference**.

> **In one sentence:** CloakFlow AI lets you analyze private contracts, medical reports, and NDAs with powerful Cloud Gemini **without ever leaking your private personal details**.

---

## Why Only Hybrid AI Solves This

- **Cloud-only AI** puts sensitive bank accounts, passport IDs, salaries, and patient names at risk — and stops working offline.
- **On-device-only AI** is private and free, but struggles with deep legal/financial audits or heavy receipt images.
- **CloakFlow AI combines both** using the official `firebase/ai` Hybrid Inference SDK:
  1. **`InferenceMode.ONLY_ON_DEVICE`**: Detects and masks private data locally inside the browser (`[PERSON_1]`, `[ACCOUNT_1]`, `[MONEY_1]`). Raw secrets never leave your device.
  2. **`InferenceMode.PREFER_ON_DEVICE`**: Runs quick summaries and offline triage locally at \$0.00 cloud cost, falling back to Cloud Gemini automatically if needed.
  3. **`InferenceMode.PREFER_IN_CLOUD`**: Sends **only the safe masked document** (plus optional receipt/contract images) to **Cloud Gemini (`gemini-2.5-flash`)** for deep clause-by-clause red flags and polite counter-offers, then restores your real names locally on-device.

---

## Firebase Features Used

- **Firebase AI Logic (`firebase/ai`)**: `getAI`, `getGenerativeModel`, `GoogleAIBackend`, `InferenceMode` (`ONLY_ON_DEVICE`, `PREFER_ON_DEVICE`, `PREFER_IN_CLOUD`), `InferenceSource` live telemetry, `Schema.object` structured JSON output, multimodal image input, and `generateContentStream`.
- **Firebase App Check (`firebase/app-check`)**: Protects Gemini API quota via reCAPTCHA Enterprise & local debug token support.
- **Firebase Remote Config (`firebase/remote-config`)**: Dynamically updates `hybrid_cloud_model` without redeploying the web app.

---

## Quick Start

```bash
npm install
npm run test     # Runs automated Vitest suite (10 tests)
npm run build    # Production build verification
npm run dev      # Starts app on http://localhost:3001
```

### Connecting Live Firebase AI Logic (Optional — Demo Works Immediately)

1. Create a Firebase project and run:
   ```bash
   npx firebase-tools init ailogic
   ```
2. Copy `.env.example` to `.env.local` and fill your Firebase Web App keys — **or** click **"Firebase Setup"** directly in the top bar of the running app.

---

## Project Structure

- `src/lib/privacy-vault.ts` — 100% local PII detection, masking, and reversible restoration vault.
- `src/lib/hybrid-router.ts` — Pure Hybrid Inference policy engine mapping tasks + connectivity to Firebase `InferenceMode`.
- `src/lib/firebase-ai-client.ts` — Official `firebase/ai` + `firebase/app-check` + `firebase/remote-config` hybrid client.
- `src/app/page.tsx` — Clean split-screen workspace with real-time Offline Mode simulator, live engine telemetry, and multimodal image upload.
- `public/slides.html` — Interactive HTML pitch deck for judges.
