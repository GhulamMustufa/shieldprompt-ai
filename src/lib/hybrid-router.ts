export type HybridTaskType =
  | "mask_pii"
  | "quick_summary"
  | "deep_audit"
  | "multimodal_scan";

export type UserRoutingPreference =
  | "auto"
  | "force_on_device"
  | "force_cloud"
  | "only_in_cloud";

export type FirebaseModeName =
  | "ONLY_ON_DEVICE"
  | "PREFER_ON_DEVICE"
  | "PREFER_IN_CLOUD"
  | "ONLY_IN_CLOUD";

export interface RoutingDecision {
  task: HybridTaskType;
  firebaseMode: FirebaseModeName;
  expectedTarget: "ON_DEVICE" | "CLOUD";
  sendsRawPiiToCloud: false;
  cloudImageUploadBlocked: boolean;
  reason: string;
  estimatedCloudCostUsd: number;
  cloudCostSavedUsd: number;
}

/**
 * Pure policy engine choosing the exact Firebase AI Logic InferenceMode.
 * Hard Privacy Invariants:
 * 1. Raw PII masking ALWAYS stays ONLY_ON_DEVICE and NEVER leaves the browser.
 * 2. Original unredacted images are NEVER routed to cloud inference (cloud image uploads
 *    are disabled until verified visual redaction exists).
 */
export function decideHybridRoute(params: {
  task: HybridTaskType;
  preference: UserRoutingPreference;
  isOnline: boolean;
  hasOnDeviceModel: boolean;
  hasImageAttachment?: boolean;
}): RoutingDecision {
  const { task, preference, isOnline, hasOnDeviceModel, hasImageAttachment } =
    params;

  // Hard privacy invariant #1: raw PII masking NEVER touches the cloud.
  if (task === "mask_pii") {
    return {
      task,
      firebaseMode: "ONLY_ON_DEVICE",
      expectedTarget: "ON_DEVICE",
      sendsRawPiiToCloud: false,
      cloudImageUploadBlocked: Boolean(hasImageAttachment),
      reason:
        "Private details are detected and hidden 100% locally in browser memory. Nothing private ever touches the internet.",
      estimatedCloudCostUsd: 0,
      cloudCostSavedUsd: 0.004,
    };
  }

  // Hard privacy invariant #2: original unredacted images are NEVER uploaded to cloud.
  if (hasImageAttachment || task === "multimodal_scan") {
    return {
      task: "multimodal_scan",
      firebaseMode: "ONLY_ON_DEVICE",
      expectedTarget: "ON_DEVICE",
      sendsRawPiiToCloud: false,
      cloudImageUploadBlocked: true,
      reason: hasOnDeviceModel
        ? "Cloud image uploads are disabled for privacy. Attached JPEG/PNG images run strictly ONLY_ON_DEVICE via Chrome Gemini Nano."
        : "Cloud image uploads are disabled until verified visual redaction exists, and on-device Gemini Nano is unavailable. Remove the image to analyze masked text in the cloud.",
      estimatedCloudCostUsd: 0,
      cloudCostSavedUsd: 0.012,
    };
  }

  // User explicitly selected strict ONLY_IN_CLOUD mode (masked text only!)
  if (preference === "only_in_cloud") {
    return {
      task,
      firebaseMode: "ONLY_IN_CLOUD",
      expectedTarget: "CLOUD",
      sendsRawPiiToCloud: false,
      cloudImageUploadBlocked: false,
      reason: isOnline
        ? "Strict Cloud Only mode (ONLY_IN_CLOUD). Sends verified masked text to Cloud Gemini with no on-device fallback."
        : "Strict Cloud Only mode (ONLY_IN_CLOUD) selected while offline. Cloud call will fail without silently switching models.",
      estimatedCloudCostUsd: 0.008,
      cloudCostSavedUsd: 0,
    };
  }

  // Offline resilience: automatically route to ONLY_ON_DEVICE when offline
  if (!isOnline) {
    return {
      task,
      firebaseMode: "ONLY_ON_DEVICE",
      expectedTarget: "ON_DEVICE",
      sendsRawPiiToCloud: false,
      cloudImageUploadBlocked: false,
      reason: hasOnDeviceModel
        ? "Offline detected. Firebase AI Logic routes directly to ONLY_ON_DEVICE (Chrome Gemini Nano) with zero network traffic."
        : "Offline detected and Chrome Gemini Nano is unavailable. Live AI requires either Chrome Gemini Nano or an internet connection.",
      estimatedCloudCostUsd: 0,
      cloudCostSavedUsd: 0.012,
    };
  }

  // User forced on-device mode (strictly honored — never silently upgraded to cloud)
  if (preference === "force_on_device") {
    return {
      task,
      firebaseMode: "ONLY_ON_DEVICE",
      expectedTarget: "ON_DEVICE",
      sendsRawPiiToCloud: false,
      cloudImageUploadBlocked: false,
      reason: hasOnDeviceModel
        ? "On-Device Only mode (ONLY_ON_DEVICE). Running locally on Chrome Gemini Nano at $0.00 cloud cost."
        : "On-Device Only mode (ONLY_ON_DEVICE). Chrome Gemini Nano is not ready yet — initialize the local model or switch to Auto Hybrid.",
      estimatedCloudCostUsd: 0,
      cloudCostSavedUsd: 0.012,
    };
  }

  // User preferred cloud mode (still receives ONLY verified masked text, falls back to Nano on cloud failure)
  if (preference === "force_cloud") {
    return {
      task,
      firebaseMode: "PREFER_IN_CLOUD",
      expectedTarget: "CLOUD",
      sendsRawPiiToCloud: false,
      cloudImageUploadBlocked: false,
      reason:
        "Prefer Cloud mode (PREFER_IN_CLOUD). Sends only verified masked text to Cloud Gemini, with automatic on-device Gemini Nano fallback if cloud is unreachable.",
      estimatedCloudCostUsd: 0.008,
      cloudCostSavedUsd: 0,
    };
  }

  // Auto Hybrid mode: Quick Summary prefers on-device first
  if (task === "quick_summary") {
    return {
      task,
      firebaseMode: "PREFER_ON_DEVICE",
      expectedTarget: hasOnDeviceModel ? "ON_DEVICE" : "CLOUD",
      sendsRawPiiToCloud: false,
      cloudImageUploadBlocked: false,
      reason: hasOnDeviceModel
        ? "Fast summary runs locally on Chrome Gemini Nano ($0 cost) via PREFER_ON_DEVICE."
        : "Chrome Gemini Nano is not available — Firebase AI Logic seamlessly falls back to Cloud Gemini on verified masked text.",
      estimatedCloudCostUsd: hasOnDeviceModel ? 0 : 0.003,
      cloudCostSavedUsd: hasOnDeviceModel ? 0.006 : 0,
    };
  }

  // Auto Hybrid mode: Deep Audit uses PREFER_IN_CLOUD on verified masked text
  return {
    task,
    firebaseMode: "PREFER_IN_CLOUD",
    expectedTarget: "CLOUD",
    sendsRawPiiToCloud: false,
    cloudImageUploadBlocked: false,
    reason:
      "Deep risk & negotiation review sends ONLY verified masked text to Cloud Gemini (PREFER_IN_CLOUD), with on-device Gemini Nano fallback if cloud fails.",
    estimatedCloudCostUsd: 0.008,
    cloudCostSavedUsd: 0.004,
  };
}
