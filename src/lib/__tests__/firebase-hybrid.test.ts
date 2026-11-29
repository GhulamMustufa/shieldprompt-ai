import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGenerateContentStream = vi.fn();
const mockInitializeDeviceModel = vi.fn();
const mockGetGenerativeModel = vi.fn(() => ({
  generateContentStream: mockGenerateContentStream,
  initializeDeviceModel: mockInitializeDeviceModel,
}));
const mockGetAI = vi.fn(() => ({ __mockAI: true }));
const mockInitializeApp = vi.fn((_config: unknown, name?: string) => ({
  name: name || "[DEFAULT]",
}));
const mockGetApps = vi.fn<() => Array<{ name: string }>>(() => []);
const mockDeleteApp = vi.fn(async () => undefined);
const mockFetchAndActivate = vi.fn(async () => true);
const mockGetValue = vi.fn(() => ({ asString: () => "gemini-3.5-flash-lite" }));

vi.mock("firebase/app", () => ({
  initializeApp: (...args: unknown[]) =>
    mockInitializeApp(args[0], args[1] as string | undefined),
  getApps: () => mockGetApps(),
  deleteApp: () => mockDeleteApp(),
}));

vi.mock("firebase/ai", () => ({
  getAI: () => mockGetAI(),
  getGenerativeModel: (...args: unknown[]) =>
    (mockGetGenerativeModel as (...a: unknown[]) => unknown)(...args),
  GoogleAIBackend: class GoogleAIBackend {},
  InferenceMode: {
    PREFER_ON_DEVICE: "prefer_on_device",
    ONLY_ON_DEVICE: "only_on_device",
    ONLY_IN_CLOUD: "only_in_cloud",
    PREFER_IN_CLOUD: "prefer_in_cloud",
  },
  InferenceSource: {
    ON_DEVICE: "on_device",
    IN_CLOUD: "in_cloud",
  },
  Schema: {
    object: (v: unknown) => v,
    enumString: (v: unknown) => v,
    integer: (v: unknown) => v,
    string: (v: unknown) => v,
    array: (v: unknown) => v,
  },
}));

vi.mock("firebase/app-check", () => ({
  initializeAppCheck: vi.fn(),
  ReCaptchaEnterpriseProvider: class ReCaptchaEnterpriseProvider {},
}));

vi.mock("firebase/remote-config", () => ({
  getRemoteConfig: () => ({ settings: {}, defaultConfig: {} }),
  fetchAndActivate: () => mockFetchAndActivate(),
  getValue: () => mockGetValue(),
}));

import {
  DEFAULT_CLOUD_MODEL,
  ON_DEVICE_RESPONSE_CONSTRAINT,
  executeHybridAnalysis,
  getStoredFirebaseConfig,
  mapInferenceMode,
  normalizeCloudModelName,
  parseStructuredAuditResponse,
} from "../firebase-ai-client";
import { maskSensitiveData } from "../privacy-vault";

function createMockStream(rawText: string, inferenceSource: "on_device" | "in_cloud") {
  return {
    stream: (async function* () {
      yield { text: () => rawText };
    })(),
    response: Promise.resolve({
      text: () => rawText,
      inferenceSource,
    }),
  };
}

const VALID_JSON_RESPONSE = JSON.stringify({
  riskLevel: "HIGH",
  riskScore: 84,
  headline: "Unannounced entry clause detected",
  simpleSummary:
    "The lease allows the landlord to enter without notice and charges a $350 delivery fee.",
  findings: [
    {
      severity: "HIGH",
      title: "Unannounced Landlord Entry",
      plainEnglish: "Landlord can enter at any time without advance notice.",
      suggestedFix: "Require at least 24 hours written notice before entry.",
    },
  ],
  safeReplyDraft:
    "Hi [PERSON_1], could we add a 24-hour notice requirement before signing?",
});

describe("Firebase AI Logic Hybrid Inference Client", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetApps.mockReturnValue([]);
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "AIzaTestKeyForUnitTestsOnly000000000000";
    process.env.NEXT_PUBLIC_GEMINI_KEY = "separate-gemini-api-key-must-not-be-used";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "shieldprompt-test-project";
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = "1:123456:web:testapp";
    delete process.env.NEXT_PUBLIC_FIREBASE_RECAPTCHA_ENTERPRISE_KEY;
  });

  it("uses the Firebase Web API key, not a separate Gemini API key", () => {
    const config = getStoredFirebaseConfig();

    expect(config?.apiKey).toBe("AIzaTestKeyForUnitTestsOnly000000000000");
  });

  it("normalizes cloud model names and rejects deprecated gemini-2.5-flash / gemini-2.0-flash", () => {
    expect(DEFAULT_CLOUD_MODEL).toBe("gemini-3.5-flash-lite");
    expect(normalizeCloudModelName("gemini-2.5-flash")).toBe("gemini-3.5-flash-lite");
    expect(normalizeCloudModelName("gemini-2.0-flash")).toBe("gemini-3.5-flash-lite");
    expect(normalizeCloudModelName("gemini-3.5-flash-lite")).toBe("gemini-3.5-flash-lite");
    expect(normalizeCloudModelName("gemini-3.8-flash")).toBe("gemini-3.8-flash");
  });

  it("maps all four Firebase InferenceMode values accurately", () => {
    expect(mapInferenceMode("ONLY_ON_DEVICE")).toBe("only_on_device");
    expect(mapInferenceMode("PREFER_ON_DEVICE")).toBe("prefer_on_device");
    expect(mapInferenceMode("PREFER_IN_CLOUD")).toBe("prefer_in_cloud");
    expect(mapInferenceMode("ONLY_IN_CLOUD")).toBe("only_in_cloud");
  });

  it("parses clean JSON, markdown-fenced JSON, prose-wrapped JSON, and plain-text Nano output safely", () => {
    const clean = parseStructuredAuditResponse(VALID_JSON_RESPONSE);
    expect(clean.riskLevel).toBe("HIGH");
    expect(clean.riskScore).toBe(84);

    const fenced = parseStructuredAuditResponse(
      "```json\n" + VALID_JSON_RESPONSE + "\n```"
    );
    expect(fenced.headline).toBe("Unannounced entry clause detected");

    const proseWrapped = parseStructuredAuditResponse(
      "Here is the report:\n" + VALID_JSON_RESPONSE + "\nHope this helps!"
    );
    expect(proseWrapped.findings.length).toBe(1);

    const nanoPlainText = parseStructuredAuditResponse(
      "This contract has two major risks: unannounced entry and high delivery fees.",
      { allowPlainTextWrap: true }
    );
    expect(nanoPlainText.simpleSummary).toContain("two major risks");

    expect(() => parseStructuredAuditResponse("")).toThrow("EMPTY_MODEL_RESPONSE");
    expect(() =>
      parseStructuredAuditResponse("not json", { allowPlainTextWrap: false })
    ).toThrow("INVALID_JSON_RESPONSE");
  });

  it("does NOT short-circuit offline ONLY_ON_DEVICE — invokes real firebase/ai with responseConstraint and captures ON_DEVICE source", async () => {
    mockGenerateContentStream.mockResolvedValueOnce(
      createMockStream(VALID_JSON_RESPONSE, "on_device")
    );

    const res = await executeHybridAnalysis({
      maskedText: "Clause 1: Landlord may enter at any hour without advance notice.",
      secrets: [],
      task: "quick_summary",
      firebaseMode: "ONLY_ON_DEVICE",
      isOnline: false,
    });

    expect(mockGetGenerativeModel).toHaveBeenCalledTimes(1);
    const passedHybridParams = (mockGetGenerativeModel.mock.calls[0] as unknown[])[1] as {
      mode: string;
      onDeviceParams: { promptOptions: { responseConstraint: unknown } };
    };
    expect(passedHybridParams.mode).toBe("only_on_device");
    expect(passedHybridParams.onDeviceParams.promptOptions.responseConstraint).toEqual(
      ON_DEVICE_RESPONSE_CONSTRAINT
    );
    // Remote Config must NOT be fetched while offline / ONLY_ON_DEVICE
    expect(mockFetchAndActivate).not.toHaveBeenCalled();

    expect(res.isLiveFirebase).toBe(true);
    expect(res.engineUsed).toBe("ON_DEVICE");
    expect(res.actualInferenceSource).toBe("on_device");
    expect(res.providerLabel).toContain("On-Device (Gemini Nano)");
  });

  it("executes all 4 InferenceModes (PREFER_ON_DEVICE, ONLY_ON_DEVICE, PREFER_IN_CLOUD, ONLY_IN_CLOUD) and captures exact InferenceSource", async () => {
    const scenarios: Array<{
      mode: "PREFER_ON_DEVICE" | "ONLY_ON_DEVICE" | "PREFER_IN_CLOUD" | "ONLY_IN_CLOUD";
      expectedSdkMode: string;
      sdkSource: "on_device" | "in_cloud";
      expectedEngine: "ON_DEVICE" | "IN_CLOUD";
    }> = [
      {
        mode: "PREFER_ON_DEVICE",
        expectedSdkMode: "prefer_on_device",
        sdkSource: "in_cloud", // e.g., Gemini Nano unavailable -> cloud fallback
        expectedEngine: "IN_CLOUD",
      },
      {
        mode: "ONLY_ON_DEVICE",
        expectedSdkMode: "only_on_device",
        sdkSource: "on_device",
        expectedEngine: "ON_DEVICE",
      },
      {
        mode: "PREFER_IN_CLOUD",
        expectedSdkMode: "prefer_in_cloud",
        sdkSource: "on_device", // e.g., Cloud failure -> Nano fallback
        expectedEngine: "ON_DEVICE",
      },
      {
        mode: "ONLY_IN_CLOUD",
        expectedSdkMode: "only_in_cloud",
        sdkSource: "in_cloud",
        expectedEngine: "IN_CLOUD",
      },
    ];

    for (const s of scenarios) {
      mockGetGenerativeModel.mockClear();
      mockGenerateContentStream.mockResolvedValueOnce(
        createMockStream(VALID_JSON_RESPONSE, s.sdkSource)
      );

      const res = await executeHybridAnalysis({
        maskedText: "Clause 1: Standard masked document for [PERSON_1].",
        secrets: [],
        task: "deep_audit",
        firebaseMode: s.mode,
        isOnline: true,
      });

      const params = (mockGetGenerativeModel.mock.calls[0] as unknown[])[1] as {
        mode: string;
      };
      expect(params.mode).toBe(s.expectedSdkMode);
      expect(res.isLiveFirebase).toBe(true);
      expect(res.engineUsed).toBe(s.expectedEngine);
      expect(res.actualInferenceSource).toBe(s.sdkSource);
    }
  });

  it("FAILS CLOSED and blocks Firebase cloud invocation when an unredacted image is passed to a cloud-capable mode", async () => {
    const fakeImage = new File(["raw-passport-bytes"], "passport.jpg", {
      type: "image/jpeg",
    });

    for (const mode of ["PREFER_ON_DEVICE", "PREFER_IN_CLOUD", "ONLY_IN_CLOUD"] as const) {
      mockGetGenerativeModel.mockClear();
      const res = await executeHybridAnalysis({
        maskedText: "Safe masked text",
        secrets: [],
        task: "multimodal_scan",
        firebaseMode: mode,
        isOnline: true,
        imageFile: fakeImage,
      });

      expect(mockGetGenerativeModel).not.toHaveBeenCalled();
      expect(res.privacyBlocked).toBe(true);
      expect(res.isLiveFirebase).toBe(false);
      expect(res.engineUsed).toBe("DEMO_FALLBACK");
      expect(res.diagnosticError).toBe("PRIVACY_GATE_BLOCKED");
    }
  });

  it("FAILS CLOSED and blocks cloud invocation if unmasked PII remains in maskedText", async () => {
    const masked = maskSensitiveData("Contractor: Sarah Chen\nEmail: sarah@example.com");

    const res = await executeHybridAnalysis({
      maskedText: "Accidentally unmasked sarah@example.com and 123-45-6789",
      secrets: masked.secrets,
      task: "deep_audit",
      firebaseMode: "PREFER_IN_CLOUD",
      isOnline: true,
    });

    expect(mockGetGenerativeModel).not.toHaveBeenCalled();
    expect(res.privacyBlocked).toBe(true);
    expect(res.isLiveFirebase).toBe(false);
    expect(JSON.stringify(res)).not.toContain("sarah@example.com");
    expect(JSON.stringify(res)).not.toContain("123-45-6789");
  });

  it("surfaces honest DEMO_FALLBACK with diagnosticError when Gemini Nano is unavailable in ONLY_ON_DEVICE or when cloud fails in ONLY_IN_CLOUD", async () => {
    mockGenerateContentStream.mockRejectedValueOnce({
      code: "ai/api-not-enabled",
      message: "Local LanguageModel API not available",
    });

    const nanoUnavailableRes = await executeHybridAnalysis({
      maskedText: "Clause 1: Test document.",
      secrets: [],
      task: "quick_summary",
      firebaseMode: "ONLY_ON_DEVICE",
      isOnline: true,
    });

    expect(nanoUnavailableRes.isLiveFirebase).toBe(false);
    expect(nanoUnavailableRes.engineUsed).toBe("DEMO_FALLBACK");
    expect(nanoUnavailableRes.actualInferenceSource).toBeNull();
    expect(nanoUnavailableRes.diagnosticError).toBe("ai/api-not-enabled");

    mockGenerateContentStream.mockRejectedValueOnce({
      code: "ai/fetch-error",
      message: "Network request failed",
    });

    const cloudFailRes = await executeHybridAnalysis({
      maskedText: "Clause 1: Test document.",
      secrets: [],
      task: "deep_audit",
      firebaseMode: "ONLY_IN_CLOUD",
      isOnline: true,
    });

    expect(cloudFailRes.isLiveFirebase).toBe(false);
    expect(cloudFailRes.engineUsed).toBe("DEMO_FALLBACK");
    expect(cloudFailRes.actualInferenceSource).toBeNull();
    expect(cloudFailRes.diagnosticError).toBe("ai/fetch-error");
  });
});
