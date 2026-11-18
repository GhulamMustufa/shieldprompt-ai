# Devpost Submission Copy — CloakFlow AI (#BuildHybridAI 2026)

## Project Name
**CloakFlow AI**

## Tagline (Under 60 chars)
Zero-leak Hybrid AI document shield with Firebase AI Logic.

## Inspiration
Millions of freelancers, patients, and startup founders want AI to check contracts, medical lab results, and NDAs — but pasting bank accounts, passport numbers, or private salaries straight into a cloud AI tool is a massive privacy risk. Pure on-device models protect privacy, while cloud models provide deep reasoning. **Firebase AI Logic Hybrid Inference** finally lets one clean app combine the best of both worlds.

## What It Does
CloakFlow AI is a 3-stage Hybrid Privacy Shield:
1. **Stage 1 — On-Device Privacy Shield (`ONLY_ON_DEVICE`)**: Automatically detects and hides names, emails, phone numbers, bank/IBAN accounts, passport/medical IDs, and private amounts right inside the browser. Raw secrets stay in local browser RAM and never touch the network.
2. **Stage 2 — Smart Hybrid Analysis (`PREFER_ON_DEVICE` & `PREFER_IN_CLOUD`)**:
   - **Quick Local Summary** runs on-device via `PREFER_ON_DEVICE` for instant speed, \$0 cloud cost, and full **offline support**.
   - **Deep Safe Audit & Multimodal Image Scan** sends **only the safe masked version** to Cloud Gemini (`gemini-2.5-flash`) via `PREFER_IN_CLOUD` to catch unfair legal traps and draft polite negotiation replies.
3. **Stage 3 — Local Re-Hydration & Live Telemetry**: Restores your real names locally on your screen while showing the exact Firebase `InferenceSource` (`ON_DEVICE` vs `IN_CLOUD`), latency, and bytes of private data blocked from leaving the device.

## How We Built It
- **Next.js 15 + React 19 + TypeScript + Tailwind CSS** (installable cross-platform PWA).
- **Official Firebase Web SDK (`firebase@latest`)**:
  - `firebase/ai` (`getAI`, `getGenerativeModel`, `GoogleAIBackend`, `InferenceMode`, `InferenceSource`, `Schema.object`, `generateContentStream`).
  - `firebase/app-check` (`ReCaptchaEnterpriseProvider` + debug token support).
  - `firebase/remote-config` (dynamic `hybrid_cloud_model` configuration).
- **Vitest** automated test suite verifying PII masking invariants, lossless local restoration, offline auto-routing, and hybrid fallback rules.

## 2-Minute Demo Video Script (Word-for-Word)
1. **[0:00 - 0:25] Hook**: *"Have you ever wanted AI to review your job contract or medical report — but stopped because it had your bank number and passport inside? Meet CloakFlow AI, built with Firebase AI Logic Hybrid Inference."*
2. **[0:25 - 0:55] Show On-Device Privacy Shield**: Click **"Freelance Contract"**. Point to the right panel: *"Watch what happened instantly on my device: Sarah Chen, her email, her bank IBAN, and her \$12,500 salary turned into safe tokens like `[ACCOUNT_1]`. Zero private bytes ever leave my browser."*
3. **[0:55 - 1:25] Show Offline Resilience**: Click **"Online (Test Offline)"** in the top bar so it switches to **Offline Mode Active**. Click **"Quick Local Summary (Free)"**. *"Even with zero internet connection, Firebase Hybrid Inference switches automatically to On-Device mode and finishes the summary in milliseconds at \$0 cost."*
4. **[1:25 - 1:55] Show Deep Safe Audit + Local Restoration**: Switch back to Online, click **"Deep Safe Audit (Hybrid)"**. *"Now only the safe masked document goes to Cloud Gemini 2.5 Flash via `PREFER_IN_CLOUD`. It catches the 90-day payment trap, weekend IP grab, and 3-year non-compete, drafts a polite counter-offer, and restores our real names locally on screen."*
5. **[1:55 - 2:10] Close**: *"CloakFlow AI — real privacy on-device, deep power in the cloud, powered by Firebase AI Logic. Thank you!"*
