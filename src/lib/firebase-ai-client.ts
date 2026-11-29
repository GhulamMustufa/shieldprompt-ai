"use client";

import {
  initializeApp,
  getApps,
  deleteApp,
  type FirebaseApp,
} from "firebase/app";
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  InferenceSource,
  Schema,
  type HybridParams,
  type LanguageModelExpected,
} from "firebase/ai";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
} from "firebase/app-check";
import {
  getRemoteConfig,
  fetchAndActivate,
  getValue,
} from "firebase/remote-config";
import type { FirebaseModeName, HybridTaskType } from "./hybrid-router";
import {
  runLocalDeterministicAudit,
  type AuditFinding,
  type HybridAnalysisResult,
} from "./local-hybrid-fallback";
import {
  verifyPrivacyBeforeCloud,
  type MaskedSecret,
} from "./privacy-vault";

export interface RuntimeFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  recaptchaEnterpriseKey?: string;
  cloudModel?: string;
}

export type OnDeviceAvailability =
  | "available"
  | "downloadable"
  | "downloading"
  | "unavailable";

interface BrowserLanguageModelAPI {
  availability: (options?: {
    expectedInputs?: LanguageModelExpected[];
    expectedOutputs?: LanguageModelExpected[];
  }) => Promise<string>;
}

const STORAGE_KEY = "shieldprompt_firebase_config_v1";
const LEGACY_STORAGE_KEY = "cloakflow_firebase_config_v1";
const CLOUD_APP_NAME = "shieldprompt-live-cloud";
const LOCAL_NANO_APP_NAME = "shieldprompt-local-on-device";

/**
 * Matches `@firebase/ai@3.1.0` DEFAULT_HYBRID_IN_CLOUD_MODEL (`gemini-3.5-flash-lite`),
 * replacing legacy `gemini-2.5-flash` (deprecated on Gemini Developer API Nov 2, 2026).
 */
export const DEFAULT_CLOUD_MODEL = normalizeCloudModelName(
  process.env.NEXT_PUBLIC_HYBRID_CLOUD_MODEL || "gemini-3.5-flash-lite"
);

export const MAX_TEXT_INPUT_CHARS = 50_000;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB safety limit
export const ON_DEVICE_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
]);

let activeConfigSignature: string | null = null;
let appCheckInitializedForSignature: string | null = null;
let cachedRemoteModel: { signature: string; model: string; fetchedAt: number } | null =
  null;

/**
 * Rejects deprecated Gemini 1.x / 2.x model names and malformed strings,
 * ensuring cloud inference targets a currently supported Gemini 3.x+ model.
 */
export function normalizeCloudModelName(rawModel?: string | null): string {
  const trimmed = (rawModel || "").trim();
  if (!trimmed) return "gemini-3.5-flash-lite";
  if (/^gemini-[3-9]\.[0-9]+-[a-z0-9.-]+$/i.test(trimmed)) {
    return trimmed;
  }
  return "gemini-3.5-flash-lite";
}

export function getStoredFirebaseConfig(): RuntimeFirebaseConfig | null {
  // Check env vars first
  const apiKey = process.env.NEXT_PUBLIC_GEMINI_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY;

  if (
    apiKey &&
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID
  ) {
    return {
      apiKey,
      authDomain:
        process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
        `${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}.firebaseapp.com`,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
      recaptchaEnterpriseKey:
        process.env.NEXT_PUBLIC_FIREBASE_RECAPTCHA_ENTERPRISE_KEY,
      cloudModel: DEFAULT_CLOUD_MODEL,
    };
  }

  if (typeof window === "undefined") return null;
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RuntimeFirebaseConfig;
    if (parsed.apiKey && parsed.projectId && parsed.appId) {
      return {
        ...parsed,
        cloudModel: normalizeCloudModelName(parsed.cloudModel),
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function saveFirebaseConfig(config: RuntimeFirebaseConfig | null): void {
  if (typeof window === "undefined") return;
  cachedRemoteModel = null;
  if (!config) {
    window.localStorage.removeItem(STORAGE_KEY);
    return;
  }
  const sanitized: RuntimeFirebaseConfig = {
    ...config,
    cloudModel: normalizeCloudModelName(config.cloudModel),
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
}

export function mapInferenceMode(modeName: FirebaseModeName): InferenceMode {
  switch (modeName) {
    case "ONLY_ON_DEVICE":
      return InferenceMode.ONLY_ON_DEVICE;
    case "PREFER_ON_DEVICE":
      return InferenceMode.PREFER_ON_DEVICE;
    case "PREFER_IN_CLOUD":
      return InferenceMode.PREFER_IN_CLOUD;
    case "ONLY_IN_CLOUD":
      return InferenceMode.ONLY_IN_CLOUD;
  }
}

function getBrowserLanguageModel(): BrowserLanguageModelAPI | null {
  if (typeof window === "undefined") return null;
  const candidate = (
    window as unknown as { LanguageModel?: BrowserLanguageModelAPI }
  ).LanguageModel;
  return candidate && typeof candidate.availability === "function"
    ? candidate
    : null;
}

/**
 * Checks real Chrome Built-in AI (Gemini Nano) availability via `window.LanguageModel.availability()`.
 * Never hardcodes availability.
 */
export async function checkOnDeviceModelAvailability(
  includeImageInput = false
): Promise<OnDeviceAvailability> {
  const lm = getBrowserLanguageModel();
  if (!lm) return "unavailable";
  try {
    const expectedInputs: LanguageModelExpected[] = includeImageInput
      ? [{ type: "text", languages: ["en"] }, { type: "image" }]
      : [{ type: "text", languages: ["en"] }];
    const status = await lm.availability({
      expectedInputs,
      expectedOutputs: [{ type: "text", languages: ["en"] }],
    });
    if (
      status === "available" ||
      status === "downloadable" ||
      status === "downloading"
    ) {
      return status;
    }
    return "unavailable";
  } catch {
    return "unavailable";
  }
}

async function getOrCreateCloudApp(
  config: RuntimeFirebaseConfig
): Promise<FirebaseApp> {
  const signature = [
    config.projectId,
    config.apiKey,
    config.appId,
    config.recaptchaEnterpriseKey || "",
  ].join("|");

  const existing = getApps().find((a) => a.name === CLOUD_APP_NAME);
  if (existing && activeConfigSignature === signature) {
    return existing;
  }

  if (existing) {
    await deleteApp(existing);
    appCheckInitializedForSignature = null;
    cachedRemoteModel = null;
  }

  const app = initializeApp(config, CLOUD_APP_NAME);
  activeConfigSignature = signature;
  return app;
}

function getOrCreateLocalOnlyApp(): FirebaseApp {
  const existing = getApps().find((a) => a.name === LOCAL_NANO_APP_NAME);
  if (existing) return existing;
  // Strictly used ONLY with InferenceMode.ONLY_ON_DEVICE (never calls cloud endpoints)
  return initializeApp(
    {
      apiKey: "local-only-on-device",
      projectId: "local-only-on-device",
      appId: "1:000000000000:web:localonly",
    },
    LOCAL_NANO_APP_NAME
  );
}

/**
 * Triggers first-time Chrome Gemini Nano download through the official Firebase AI Logic
 * `GenerativeModel.initializeDeviceModel(onDownloadProgress)` API.
 * Must be invoked inside a user interaction (click handler) per Chrome Prompt API requirements.
 */
export async function initializeOnDeviceNanoModel(
  onDownloadProgress?: (progress0To1: number) => void,
  includeImageInput = false
): Promise<OnDeviceAvailability> {
  const availabilityBefore =
    await checkOnDeviceModelAvailability(includeImageInput);
  if (availabilityBefore === "unavailable") {
    return "unavailable";
  }

  const config = getStoredFirebaseConfig();
  const app = config
    ? await getOrCreateCloudApp(config)
    : getOrCreateLocalOnlyApp();
  const ai = getAI(app, { backend: new GoogleAIBackend() });

  const expectedInputs: LanguageModelExpected[] = includeImageInput
    ? [{ type: "text", languages: ["en"] }, { type: "image" }]
    : [{ type: "text", languages: ["en"] }];

  const model = getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_ON_DEVICE,
    inCloudParams: { model: DEFAULT_CLOUD_MODEL },
    onDeviceParams: {
      createOptions: {
        expectedInputs,
        expectedOutputs: [{ type: "text", languages: ["en"] }],
      },
    },
  });

  await model.initializeDeviceModel((progress) => {
    if (onDownloadProgress) {
      onDownloadProgress(Math.max(0, Math.min(1, progress)));
    }
  });

  return checkOnDeviceModelAvailability(includeImageInput);
}

async function resolveCloudModelName(
  app: FirebaseApp,
  signature: string,
  fallbackModel: string
): Promise<string> {
  const normalizedFallback = normalizeCloudModelName(fallbackModel);
  const now = Date.now();
  if (
    cachedRemoteModel &&
    cachedRemoteModel.signature === signature &&
    now - cachedRemoteModel.fetchedAt < 300_000
  ) {
    return cachedRemoteModel.model;
  }

  try {
    const remoteConfig = getRemoteConfig(app);
    remoteConfig.settings.minimumFetchIntervalMillis = 3600000;
    remoteConfig.settings.fetchTimeoutMillis = 4000;
    remoteConfig.defaultConfig = {
      hybrid_cloud_model: normalizedFallback,
    };
    await fetchAndActivate(remoteConfig);
    const dynamicModel = getValue(remoteConfig, "hybrid_cloud_model").asString();
    const resolved = normalizeCloudModelName(dynamicModel || normalizedFallback);
    cachedRemoteModel = { signature, model: resolved, fetchedAt: now };
    return resolved;
  } catch {
    return normalizedFallback;
  }
}

function isLocalhostEnvironment(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

function ensureAppCheck(
  app: FirebaseApp,
  config: RuntimeFirebaseConfig,
  signature: string
): void {
  if (appCheckInitializedForSignature === signature || typeof window === "undefined") {
    return;
  }
  if (!config.recaptchaEnterpriseKey) return;
  try {
    // Strictly restrict App Check debug token to localhost development builds only
    if (
      process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN === "true" &&
      isLocalhostEnvironment()
    ) {
      (
        self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }
      ).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(config.recaptchaEnterpriseKey),
      isTokenAutoRefreshEnabled: true,
    });
    appCheckInitializedForSignature = signature;
  } catch {
    // Non-PII warning only; keep token details out of logs
  }
}

async function fileToBase64Part(file: File): Promise<{
  type: "inlineData";
  inlineData: { data: string; mimeType: string };
}> {
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("IMAGE_TOO_LARGE");
  }
  if (!ON_DEVICE_IMAGE_MIME_TYPES.has(file.type)) {
    throw new Error("UNSUPPORTED_ON_DEVICE_IMAGE_MIME");
  }

  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("IMAGE_READ_ERROR"));
    reader.readAsDataURL(file);
  });

  return {
    type: "inlineData",
    inlineData: {
      data,
      mimeType: file.type,
    },
  };
}

const AUDIT_RESPONSE_SCHEMA = Schema.object({
  properties: {
    riskLevel: Schema.enumString({ enum: ["LOW", "MEDIUM", "HIGH"] }),
    riskScore: Schema.integer({
      description: "Risk score from 0 (very safe) to 100 (very risky).",
    }),
    headline: Schema.string({
      description: "Short plain-English verdict in under 12 words.",
    }),
    simpleSummary: Schema.string({
      description: "2-3 easy sentences explaining the document to a non-expert.",
    }),
    findings: Schema.array({
      items: Schema.object({
        properties: {
          severity: Schema.enumString({ enum: ["HIGH", "MEDIUM", "LOW"] }),
          title: Schema.string(),
          plainEnglish: Schema.string(),
          suggestedFix: Schema.string(),
        },
      }),
    }),
    safeReplyDraft: Schema.string({
      description:
        "A short, polite message the user can send back to request safer terms. Never include [ACCOUNT_1] or [ID_NUMBER_1] placeholders.",
    }),
  },
});

/**
 * Standard JSON Schema passed to Chrome Prompt API `promptOptions.responseConstraint`
 * via `@firebase/ai` `OnDeviceParams`, enabling genuine structured JSON from Gemini Nano.
 */
export const ON_DEVICE_RESPONSE_CONSTRAINT = {
  type: "object",
  properties: {
    riskLevel: { type: "string", enum: ["LOW", "MEDIUM", "HIGH"] },
    riskScore: { type: "integer", minimum: 0, maximum: 100 },
    headline: { type: "string" },
    simpleSummary: { type: "string" },
    findings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          severity: { type: "string", enum: ["HIGH", "MEDIUM", "LOW"] },
          title: { type: "string" },
          plainEnglish: { type: "string" },
          suggestedFix: { type: "string" },
        },
        required: ["severity", "title", "plainEnglish", "suggestedFix"],
      },
    },
    safeReplyDraft: { type: "string" },
  },
  required: [
    "riskLevel",
    "riskScore",
    "headline",
    "simpleSummary",
    "findings",
    "safeReplyDraft",
  ],
  additionalProperties: false,
} as const;

export type ParsedAuditPayload = Pick<
  HybridAnalysisResult,
  | "riskLevel"
  | "riskScore"
  | "headline"
  | "simpleSummary"
  | "findings"
  | "safeReplyDraft"
>;

/**
 * Safely parses structured JSON output from both Cloud Gemini (`responseSchema`)
 * and On-Device Chrome Gemini Nano (`responseConstraint`), handling markdown fences
 * and gracefully wrapping valid plain-text on-device output without discarding real AI results.
 */
export function parseStructuredAuditResponse(
  rawText: string,
  options: { allowPlainTextWrap?: boolean } = {}
): ParsedAuditPayload {
  const trimmed = (rawText || "").trim();
  if (!trimmed) {
    throw new Error("EMPTY_MODEL_RESPONSE");
  }

  const normalizeCandidate = (obj: Record<string, unknown>): ParsedAuditPayload => {
    const rawLevel = String(obj.riskLevel || "MEDIUM").toUpperCase();
    const riskLevel: "LOW" | "MEDIUM" | "HIGH" =
      rawLevel === "HIGH" || rawLevel === "LOW" || rawLevel === "MEDIUM"
        ? rawLevel
        : "MEDIUM";

    const numericScore = Number(obj.riskScore);
    const riskScore = Number.isFinite(numericScore)
      ? Math.max(0, Math.min(100, Math.round(numericScore)))
      : riskLevel === "HIGH"
        ? 78
        : riskLevel === "LOW"
          ? 22
          : 50;

    const rawFindings = Array.isArray(obj.findings) ? obj.findings : [];
    const findings: AuditFinding[] = rawFindings
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
      .map((item) => {
        const sev = String(item.severity || "MEDIUM").toUpperCase();
        const severity: "HIGH" | "MEDIUM" | "LOW" =
          sev === "HIGH" || sev === "LOW" || sev === "MEDIUM" ? sev : "MEDIUM";
        return {
          severity,
          title: String(item.title || "Clause Review Point").trim(),
          plainEnglish: String(
            item.plainEnglish || "Review this section carefully before signing."
          ).trim(),
          suggestedFix: String(
            item.suggestedFix || "Request written clarification before proceeding."
          ).trim(),
        };
      });

    const simpleSummary = String(obj.simpleSummary || "").trim();
    const headline = String(obj.headline || "").trim();
    const safeReplyDraft = String(obj.safeReplyDraft || "").trim();

    if (!simpleSummary && !headline && findings.length === 0) {
      throw new Error("INCOMPLETE_STRUCTURED_RESPONSE");
    }

    return {
      riskLevel,
      riskScore,
      headline: headline || `${riskLevel} risk review completed`,
      simpleSummary:
        simpleSummary ||
        "Review the identified points below before agreeing to the terms.",
      findings:
        findings.length > 0
          ? findings
          : [
              {
                severity: riskLevel,
                title: "Summary Assessment",
                plainEnglish: simpleSummary || headline,
                suggestedFix: "Confirm key deadlines, totals, and obligations.",
              },
            ],
      safeReplyDraft:
        safeReplyDraft ||
        "Thank you for sharing this document. Could we clarify the key terms before finalizing?",
    };
  };

  // Attempt 1: strip ```json fences if present
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const candidates = [unfenced];
  const firstBrace = unfenced.indexOf("{");
  const lastBrace = unfenced.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(unfenced.slice(firstBrace, lastBrace + 1));
  }

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return normalizeCandidate(parsed as Record<string, unknown>);
      }
    } catch {
      // Try next extraction candidate
    }
  }

  // Fallback for on-device Gemini Nano if a browser build ignores responseConstraint
  // and returns plain-text analysis: preserve the genuine on-device AI response cleanly.
  if (options.allowPlainTextWrap && trimmed.length >= 20) {
    const firstSentence =
      trimmed.split(/(?<=[.!?])\s+/)[0]?.slice(0, 110) ||
      "On-device summary completed";
    return {
      riskLevel: "MEDIUM",
      riskScore: 50,
      headline: firstSentence,
      simpleSummary: trimmed,
      findings: [
        {
          severity: "MEDIUM",
          title: "On-Device Gemini Nano Analysis",
          plainEnglish: trimmed,
          suggestedFix:
            "Review the on-device assessment above and confirm any unusual terms.",
        },
      ],
      safeReplyDraft:
        "Thank you for sending this over. I have reviewed the key points and would like to clarify a few terms before signing.",
    };
  }

  throw new Error("INVALID_JSON_RESPONSE");
}

function extractSafeErrorCode(error: unknown): string {
  if (error && typeof error === "object") {
    const maybeCode = (error as { code?: unknown }).code;
    if (typeof maybeCode === "string" && maybeCode.trim()) {
      return maybeCode.slice(0, 64);
    }
    const maybeName = (error as { name?: unknown }).name;
    const maybeMsg = (error as { message?: unknown }).message;
    if (typeof maybeMsg === "string") {
      if (maybeMsg.includes("403") || maybeMsg.includes("PERMISSION_DENIED")) {
        return "PERMISSION_DENIED";
      }
      if (maybeMsg.includes("429") || maybeMsg.includes("RESOURCE_EXHAUSTED")) {
        return "RATE_LIMIT_429";
      }
      if (maybeMsg.includes("404") || maybeMsg.includes("NOT_FOUND")) {
        return "MODEL_NOT_FOUND_404";
      }
      if (
        maybeMsg === "IMAGE_TOO_LARGE" ||
        maybeMsg === "UNSUPPORTED_ON_DEVICE_IMAGE_MIME" ||
        maybeMsg === "EMPTY_MODEL_RESPONSE" ||
        maybeMsg === "INVALID_JSON_RESPONSE" ||
        maybeMsg === "MISSING_INFERENCE_SOURCE"
      ) {
        return maybeMsg;
      }
    }
    if (typeof maybeName === "string" && maybeName.trim()) {
      return maybeName.slice(0, 48);
    }
  }
  return "FIREBASE_AI_ERROR";
}

export interface ExecuteHybridOptions {
  maskedText: string;
  secrets?: MaskedSecret[];
  task: Exclude<HybridTaskType, "mask_pii">;
  firebaseMode: FirebaseModeName;
  isOnline: boolean;
  imageFile?: File | null;
  onStreamChunk?: (partialText: string) => void;
}

/**
 * Executes genuine inference through the official Firebase AI Logic Hybrid SDK (`firebase/ai`).
 * - Enforces fail-closed privacy gate before ANY cloud-capable mode.
 * - Hard-blocks original unredacted images from ever touching Cloud Gemini.
 * - NEVER short-circuits offline mode to deterministic fallback; invokes real Chrome Gemini Nano.
 * - Honestly distinguishes ON_DEVICE, IN_CLOUD, and non-AI DEMO_FALLBACK.
 */
export async function executeHybridAnalysis(
  options: ExecuteHybridOptions
): Promise<HybridAnalysisResult> {
  const start = performance.now();
  const safeMaskedText = options.maskedText.slice(0, MAX_TEXT_INPUT_CHARS);
  const mayUseCloud = options.firebaseMode !== "ONLY_ON_DEVICE";

  // 1. Fail-closed privacy verification BEFORE any cloud-capable inference
  if (mayUseCloud) {
    const gate = verifyPrivacyBeforeCloud({
      maskedText: safeMaskedText,
      secrets: options.secrets ?? [],
      hasUnredactedImage: Boolean(options.imageFile),
      targetIsCloud: true,
    });

    if (!gate.passed) {
      return {
        riskLevel: "HIGH",
        riskScore: 100,
        headline: "Blocked by Fail-Closed Privacy Gate",
        simpleSummary:
          "ShieldPrompt stopped this cloud request before any data left your browser because unmasked sensitive data or an unredacted image was detected.",
        findings: gate.violations.map((v) => ({
          severity: "HIGH",
          title: "Cloud Privacy Gate Violation",
          plainEnglish: v,
          suggestedFix:
            "Mask the flagged private item (or remove the unredacted image) before running cloud analysis, or switch to On-Device Only mode.",
        })),
        safeReplyDraft:
          "No outbound reply drafted because the privacy gate blocked cloud transmission.",
        engineUsed: "DEMO_FALLBACK",
        actualInferenceSource: null,
        providerLabel: "Blocked by Privacy Gate (0 Bytes Sent to Cloud)",
        firebaseMode: options.firebaseMode,
        latencyMs: Math.round(performance.now() - start),
        isLiveFirebase: false,
        diagnosticError: "PRIVACY_GATE_BLOCKED",
        privacyBlocked: true,
      };
    }
  }

  const config = getStoredFirebaseConfig();

  // 2. Determine whether Firebase AI Logic can execute:
  //    - If `config` exists: run full Firebase AI Logic across all 4 InferenceModes (including offline ONLY_ON_DEVICE!)
  //    - If `!config`: ONLY_ON_DEVICE (and PREFER_ON_DEVICE when Nano is available) STILL runs genuine
  //      Firebase AI Logic via Chrome Gemini Nano without ever touching cloud endpoints.
  let effectiveMode = options.firebaseMode;
  let useLocalOnlyApp = false;

  if (!config) {
    if (options.firebaseMode === "ONLY_ON_DEVICE") {
      useLocalOnlyApp = true;
    } else if (options.firebaseMode === "PREFER_ON_DEVICE") {
      const nanoStatus = await checkOnDeviceModelAvailability(
        Boolean(options.imageFile)
      );
      if (nanoStatus === "available") {
        effectiveMode = "ONLY_ON_DEVICE";
        useLocalOnlyApp = true;
      } else {
        const fallback = runLocalDeterministicAudit(
          safeMaskedText,
          options.task,
          options.firebaseMode,
          options.imageFile?.name,
          "NO_FIREBASE_CONFIG"
        );
        return {
          ...fallback,
          latencyMs: Math.round(performance.now() - start),
        };
      }
    } else {
      const fallback = runLocalDeterministicAudit(
        safeMaskedText,
        options.task,
        options.firebaseMode,
        options.imageFile?.name,
        "NO_FIREBASE_CONFIG"
      );
      return {
        ...fallback,
        latencyMs: Math.round(performance.now() - start),
      };
    }
  }

  try {
    let app: FirebaseApp;
    let cloudModelName = DEFAULT_CLOUD_MODEL;

    if (useLocalOnlyApp || !config) {
      app = getOrCreateLocalOnlyApp();
    } else {
      app = await getOrCreateCloudApp(config);
      const signature = activeConfigSignature || "";
      ensureAppCheck(app, config, signature);

      // Skip Remote Config network fetch when offline or strictly on-device
      if (options.isOnline && effectiveMode !== "ONLY_ON_DEVICE") {
        cloudModelName = await resolveCloudModelName(
          app,
          signature,
          config.cloudModel || DEFAULT_CLOUD_MODEL
        );
      } else {
        cloudModelName = normalizeCloudModelName(
          config.cloudModel || DEFAULT_CLOUD_MODEL
        );
      }
    }

    const ai = getAI(app, { backend: new GoogleAIBackend() });

    const expectedInputs: LanguageModelExpected[] = options.imageFile
      ? [{ type: "text", languages: ["en"] }, { type: "image" }]
      : [{ type: "text", languages: ["en"] }];

    const hybridParams: HybridParams = {
      mode: mapInferenceMode(effectiveMode),
      inCloudParams: {
        model: cloudModelName,
        systemInstruction:
          "You are ShieldPrompt. Explain risks in simple, everyday English. Keep masked tokens like [PERSON_1] unchanged so the client can restore them locally. Never echo sensitive tokens like [ACCOUNT_1] or [ID_NUMBER_1] inside safeReplyDraft.",
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: AUDIT_RESPONSE_SCHEMA,
        },
      },
      onDeviceParams: {
        createOptions: {
          expectedInputs,
          expectedOutputs: [{ type: "text", languages: ["en"] }],
          initialPrompts: [
            {
              role: "system",
              content: [
                {
                  type: "text",
                  value:
                    'You are ShieldPrompt. Return ONLY valid JSON with keys: riskLevel ("LOW"|"MEDIUM"|"HIGH"), riskScore (0-100), headline, simpleSummary, findings (array of {severity, title, plainEnglish, suggestedFix}), safeReplyDraft. Keep [TOKEN_1] placeholders unchanged and never put [ACCOUNT_1] or [ID_NUMBER_1] in safeReplyDraft.',
                },
              ],
            },
          ],
        },
        promptOptions: {
          responseConstraint: ON_DEVICE_RESPONSE_CONSTRAINT,
        },
      },
    };

    const model = getGenerativeModel(ai, hybridParams);

    const promptText =
      options.task === "quick_summary"
        ? `Summarize this masked document in easy everyday English and return the JSON risk report. Keep all [TOKEN_1] placeholders intact.\n\nDOCUMENT:\n${safeMaskedText}`
        : `Perform a thorough clause-by-clause audit of this masked document in simple everyday English. Identify unfair traps, hidden costs, or legal/health follow-ups, and draft a polite reply without inserting account or ID placeholders. Keep all [TOKEN_1] placeholders intact.\n\nDOCUMENT:\n${safeMaskedText}`;

    // Hard safeguard: images are ONLY attached when effectiveMode is strictly ONLY_ON_DEVICE
    const contentInput =
      options.imageFile && effectiveMode === "ONLY_ON_DEVICE"
        ? [promptText, await fileToBase64Part(options.imageFile)]
        : promptText;

    let accumulated = "";
    const streamResult = await model.generateContentStream(contentInput);
    for await (const chunk of streamResult.stream) {
      const piece = chunk.text();
      if (piece) {
        accumulated += piece;
        if (options.onStreamChunk) {
          options.onStreamChunk(accumulated);
        }
      }
    }

    const finalResponse = await streamResult.response;
    const rawText = finalResponse.text() || accumulated;
    const source = finalResponse.inferenceSource;

    if (
      source !== InferenceSource.ON_DEVICE &&
      source !== InferenceSource.IN_CLOUD
    ) {
      throw new Error("MISSING_INFERENCE_SOURCE");
    }

    const ranOnDevice = source === InferenceSource.ON_DEVICE;
    const parsed = parseStructuredAuditResponse(rawText, {
      allowPlainTextWrap: ranOnDevice,
    });

    return {
      ...parsed,
      engineUsed: ranOnDevice ? "ON_DEVICE" : "IN_CLOUD",
      actualInferenceSource: ranOnDevice ? "on_device" : "in_cloud",
      providerLabel: ranOnDevice
        ? "Live Firebase AI Logic · On-Device (Gemini Nano)"
        : `Live Firebase AI Logic · Cloud (${cloudModelName})`,
      firebaseMode: effectiveMode,
      latencyMs: Math.round(performance.now() - start),
      isLiveFirebase: true,
    };
  } catch (err) {
    const safeCode = extractSafeErrorCode(err);
    const fallback = runLocalDeterministicAudit(
      safeMaskedText,
      options.task,
      options.firebaseMode,
      options.imageFile?.name,
      safeCode
    );
    return {
      ...fallback,
      latencyMs: Math.round(performance.now() - start),
    };
  }
}
