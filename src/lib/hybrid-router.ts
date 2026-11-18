export type HybridTaskType =
  | "mask_pii"
  | "quick_summary"
  | "deep_audit"
  | "multimodal_scan";

export type UserRoutingPreference = "auto" | "force_on_device" | "force_cloud";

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
  reason: string;
  estimatedCloudCostUsd: number;
  cloudCostSavedUsd: number;
}

/**
 * Pure policy engine choosing the exact Firebase AI Logic InferenceMode.
 * Guarantee: Raw PII masking ALWAYS stays ONLY_ON_DEVICE and NEVER leaves the browser.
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

  // Hard privacy invariant: raw PII masking NEVER touches the cloud.
  if (task === "mask_pii") {
    return {
      task,
      firebaseMode: "ONLY_ON_DEVICE",
      expectedTarget: "ON_DEVICE",
      sendsRawPiiToCloud: false,
      reason:
        "Private details are detected and hidden 100% locally on your device. Nothing private ever touches the internet.",
      estimatedCloudCostUsd: 0,
      cloudCostSavedUsd: 0.004,
    };
  }

  // Offline resilience: automatically route to On-Device when offline
  if (!isOnline) {
    return {
      task,
      firebaseMode: "ONLY_ON_DEVICE",
      expectedTarget: "ON_DEVICE",
      sendsRawPiiToCloud: false,
      reason:
        "You are offline. Firebase AI Logic automatically stays on-device so you can keep working with zero interruption.",
      estimatedCloudCostUsd: 0,
      cloudCostSavedUsd: 0.012,
    };
  }

  // User forced on-device mode
  if (preference === "force_on_device" && !hasImageAttachment) {
    return {
      task,
      firebaseMode: "ONLY_ON_DEVICE",
      expectedTarget: "ON_DEVICE",
      sendsRawPiiToCloud: false,
      reason:
        "On-Device Only mode active. Running locally for zero cloud cost and maximum privacy.",
      estimatedCloudCostUsd: 0,
      cloudCostSavedUsd: 0.012,
    };
  }

  // User forced cloud mode (still receives ONLY masked text!)
  if (preference === "force_cloud") {
    return {
      task,
      firebaseMode: "PREFER_IN_CLOUD",
      expectedTarget: "CLOUD",
      sendsRawPiiToCloud: false,
      reason:
        "Cloud mode selected. Only the safe masked version is sent to Cloud Gemini for maximum depth.",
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
      reason: hasOnDeviceModel
        ? "Fast summary runs locally on Gemini Nano ($0 cost, instant speed) via PREFER_ON_DEVICE."
        : "Browser Gemini Nano not detected — Firebase AI Logic seamlessly falls back to Cloud Gemini on safe masked text.",
      estimatedCloudCostUsd: hasOnDeviceModel ? 0 : 0.003,
      cloudCostSavedUsd: hasOnDeviceModel ? 0.006 : 0,
    };
  }

  // Auto Hybrid mode: Deep Audit or Multimodal Image uses PREFER_IN_CLOUD on masked content
  return {
    task,
    firebaseMode: "PREFER_IN_CLOUD",
    expectedTarget: "CLOUD",
    sendsRawPiiToCloud: false,
    reason:
      task === "multimodal_scan"
        ? "Image & receipt inspection uses Cloud Gemini Multimodal (PREFER_IN_CLOUD) with automatic offline fallback."
        : "Deep risk & negotiation review sends ONLY safe masked text to Cloud Gemini (PREFER_IN_CLOUD), then restores your labels locally.",
    estimatedCloudCostUsd: 0.008,
    cloudCostSavedUsd: 0.004,
  };
}
