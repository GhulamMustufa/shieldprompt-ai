import type { HybridAnalysisResult } from "./local-hybrid-fallback";
import type { FirebaseModeName } from "./hybrid-router";

export interface SavedAuditRecord {
  id: string;
  title: string;
  createdAt: string;
  maskedPreview: string;
  secretsHidden: number;
  bytesProtected: number;
  cloudCostSavedUsd: number;
  result: HybridAnalysisResult;
}

export interface SafeCloudPayload {
  sdk: "firebase/ai";
  inferenceMode: FirebaseModeName;
  privacyGatePassed: boolean;
  rawPiiBytesDetected: number;
  unredactedImagesSent: 0;
  cloudImageUploadBlocked: boolean;
  secretsRedactedLocally: number;
  safeMaskedDocument: string;
  privacyViolations: string[];
}

export interface SessionStats {
  totalScans: number;
  onDeviceScans: number;
  cloudScans: number;
  demoFallbackScans: number;
  totalSecretsHidden: number;
  totalBytesProtected: number;
  totalCloudCostSavedUsd: number;
}

const HISTORY_STORAGE_KEY = "shieldprompt_offline_history_v1";
const LEGACY_HISTORY_STORAGE_KEY = "cloakflow_offline_history_v1";
const MAX_RECORDS = 12;

/**
 * Builds the transparent payload proof reflecting actual fail-closed privacy verification results.
 * Never claims zero PII bytes unless privacy verification actually passed.
 */
export function buildSafeCloudPayload(params: {
  inferenceMode: FirebaseModeName;
  maskedText: string;
  secretsRedactedLocally: number;
  hasMultimodalImage: boolean;
  privacyGatePassed: boolean;
  rawPiiBytesDetected: number;
  privacyViolations?: string[];
}): SafeCloudPayload {
  return {
    sdk: "firebase/ai",
    inferenceMode: params.inferenceMode,
    privacyGatePassed: params.privacyGatePassed,
    rawPiiBytesDetected: params.rawPiiBytesDetected,
    unredactedImagesSent: 0,
    cloudImageUploadBlocked: params.hasMultimodalImage,
    secretsRedactedLocally: params.secretsRedactedLocally,
    safeMaskedDocument: params.privacyGatePassed
      ? params.maskedText
      : "[BLOCKED BY FAIL-CLOSED PRIVACY GATE — RESOLVE VIOLATIONS BEFORE CLOUD SYNC]",
    privacyViolations: params.privacyViolations ?? [],
  };
}

export function loadAuditHistory(): SavedAuditRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw =
      window.localStorage.getItem(HISTORY_STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedAuditRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveAuditHistoryRecord(
  record: SavedAuditRecord
): SavedAuditRecord[] {
  const existing = loadAuditHistory();
  const next = [record, ...existing.filter((r) => r.id !== record.id)].slice(
    0,
    MAX_RECORDS
  );
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }
  return next;
}

export function deleteAuditHistoryRecord(id: string): SavedAuditRecord[] {
  const next = loadAuditHistory().filter((r) => r.id !== id);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export function clearAuditHistory(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(HISTORY_STORAGE_KEY);
}

export function computeSessionStats(records: SavedAuditRecord[]): SessionStats {
  return records.reduce<SessionStats>(
    (acc, item) => {
      acc.totalScans += 1;
      if (item.result.engineUsed === "ON_DEVICE") {
        acc.onDeviceScans += 1;
      } else if (item.result.engineUsed === "IN_CLOUD") {
        acc.cloudScans += 1;
      } else {
        acc.demoFallbackScans += 1;
      }
      acc.totalSecretsHidden += item.secretsHidden;
      acc.totalBytesProtected += item.bytesProtected;
      acc.totalCloudCostSavedUsd = Number(
        (acc.totalCloudCostSavedUsd + item.cloudCostSavedUsd).toFixed(4)
      );
      return acc;
    },
    {
      totalScans: 0,
      onDeviceScans: 0,
      cloudScans: 0,
      demoFallbackScans: 0,
      totalSecretsHidden: 0,
      totalBytesProtected: 0,
      totalCloudCostSavedUsd: 0,
    }
  );
}
