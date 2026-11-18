import { describe, expect, it } from "vitest";
import { maskSensitiveData, restoreSensitiveData } from "../privacy-vault";
import { decideHybridRoute } from "../hybrid-router";
import { runLocalDeterministicAudit } from "../local-hybrid-fallback";
import { SAMPLE_DOCUMENTS } from "../sample-documents";
import { buildSafeCloudPayload, computeSessionStats } from "../local-history";

describe("CloakFlow AI — On-Device Privacy Vault", () => {
  it("masks emails, phones, bank accounts, salaries, names, and companies locally", () => {
    const doc = SAMPLE_DOCUMENTS[0].content;
    const result = maskSensitiveData(doc);

    expect(result.maskedText).not.toContain("sarah.chen.dev@gmail.com");
    expect(result.maskedText).not.toContain("MY8291004455889912");
    expect(result.maskedText).not.toContain("$12,500/month");
    expect(result.maskedText).not.toContain("Sarah Chen");
    expect(result.maskedText).not.toContain("Apex Nova Technologies");
    expect(result.secrets.length).toBeGreaterThanOrEqual(5);
    expect(result.bytesProtected).toBeGreaterThan(40);
  });

  it("restores all masked placeholders losslessly on-device", () => {
    const original =
      "Contractor: Sarah Chen\nEmail: sarah@example.com\nSalary: $12,500/month";
    const { maskedText, vault } = maskSensitiveData(original);
    expect(maskedText).not.toContain("sarah@example.com");

    const restored = restoreSensitiveData(maskedText, vault);
    expect(restored).toBe(original);
  });

  it("masks patient medical IDs and contact details in health reports", () => {
    const medical = SAMPLE_DOCUMENTS[1].content;
    const { maskedText, secrets } = maskSensitiveData(medical);

    expect(maskedText).not.toContain("Daniel Tan");
    expect(maskedText).not.toContain("MRN-8849201");
    expect(maskedText).not.toContain("daniel.tan88@outlook.com");
    expect(secrets.some((s) => s.category === "ID_NUMBER")).toBe(true);
  });
});

describe("CloakFlow AI — Firebase AI Logic Hybrid Router", () => {
  it("ALWAYS locks raw PII masking to ONLY_ON_DEVICE even when user selects force_cloud", () => {
    const decision = decideHybridRoute({
      task: "mask_pii",
      preference: "force_cloud",
      isOnline: true,
      hasOnDeviceModel: true,
    });

    expect(decision.firebaseMode).toBe("ONLY_ON_DEVICE");
    expect(decision.expectedTarget).toBe("ON_DEVICE");
    expect(decision.sendsRawPiiToCloud).toBe(false);
    expect(decision.estimatedCloudCostUsd).toBe(0);
  });

  it("routes quick_summary to PREFER_ON_DEVICE in auto hybrid mode", () => {
    const decision = decideHybridRoute({
      task: "quick_summary",
      preference: "auto",
      isOnline: true,
      hasOnDeviceModel: true,
    });

    expect(decision.firebaseMode).toBe("PREFER_ON_DEVICE");
    expect(decision.expectedTarget).toBe("ON_DEVICE");
    expect(decision.cloudCostSavedUsd).toBeGreaterThan(0);
  });

  it("falls back to CLOUD cleanly when on-device model is unavailable", () => {
    const decision = decideHybridRoute({
      task: "quick_summary",
      preference: "auto",
      isOnline: true,
      hasOnDeviceModel: false,
    });

    expect(decision.firebaseMode).toBe("PREFER_ON_DEVICE");
    expect(decision.expectedTarget).toBe("CLOUD");
  });

  it("routes deep_audit to PREFER_IN_CLOUD on masked text when online", () => {
    const decision = decideHybridRoute({
      task: "deep_audit",
      preference: "auto",
      isOnline: true,
      hasOnDeviceModel: true,
    });

    expect(decision.firebaseMode).toBe("PREFER_IN_CLOUD");
    expect(decision.expectedTarget).toBe("CLOUD");
    expect(decision.sendsRawPiiToCloud).toBe(false);
  });

  it("automatically stays ONLY_ON_DEVICE when offline for every task", () => {
    const decision = decideHybridRoute({
      task: "deep_audit",
      preference: "auto",
      isOnline: false,
      hasOnDeviceModel: true,
    });

    expect(decision.firebaseMode).toBe("ONLY_ON_DEVICE");
    expect(decision.expectedTarget).toBe("ON_DEVICE");
  });
});

describe("CloakFlow AI — Deterministic Local Audit Fallback", () => {
  it("flags high-risk clauses on masked freelance contract without needing raw PII", () => {
    const { maskedText } = maskSensitiveData(SAMPLE_DOCUMENTS[0].content);
    const audit = runLocalDeterministicAudit(
      maskedText,
      "deep_audit",
      "PREFER_IN_CLOUD"
    );

    expect(audit.riskLevel).toBe("HIGH");
    expect(audit.riskScore).toBeGreaterThanOrEqual(65);
    expect(audit.findings.length).toBeGreaterThanOrEqual(3);
    expect(audit.safeReplyDraft).toContain("Hi team");
  });

  it("detects medical lab warning ranges cleanly", () => {
    const { maskedText } = maskSensitiveData(SAMPLE_DOCUMENTS[1].content);
    const audit = runLocalDeterministicAudit(
      maskedText,
      "quick_summary",
      "PREFER_ON_DEVICE"
    );

    expect(audit.findings.length).toBeGreaterThanOrEqual(2);
    expect(audit.engineUsed).toBe("ON_DEVICE");
  });

  it("masks passport & bank proof in Visa & Scholarship preset and guarantees zero raw PII in cloud payload", () => {
    const visaDoc = SAMPLE_DOCUMENTS[3].content;
    const masked = maskSensitiveData(visaDoc);

    expect(masked.maskedText).not.toContain("Nadia Lim");
    expect(masked.maskedText).not.toContain("A99214073");
    expect(masked.maskedText).not.toContain("MY44019922883311");
    expect(masked.maskedText).not.toContain("$28,500 USD");

    const payload = buildSafeCloudPayload({
      inferenceMode: "PREFER_IN_CLOUD",
      maskedText: masked.maskedText,
      secretsRedactedLocally: masked.secrets.length,
      hasMultimodalImage: false,
    });
    const serialized = JSON.stringify(payload);
    expect(payload.rawPiiBytesSent).toBe(0);
    expect(serialized).not.toContain("Nadia Lim");
    expect(serialized).not.toContain("A99214073");
    expect(serialized).not.toContain("MY44019922883311");
  });

  it("computes accurate offline session telemetry stats", () => {
    const onDeviceAudit = runLocalDeterministicAudit(
      "sample",
      "quick_summary",
      "PREFER_ON_DEVICE"
    );
    const cloudAudit = runLocalDeterministicAudit(
      "sample 90 days",
      "deep_audit",
      "PREFER_IN_CLOUD"
    );

    const stats = computeSessionStats([
      {
        id: "1",
        title: "Doc 1",
        createdAt: "10:00",
        maskedPreview: "...",
        secretsHidden: 4,
        bytesProtected: 60,
        cloudCostSavedUsd: 0.006,
        result: onDeviceAudit,
      },
      {
        id: "2",
        title: "Doc 2",
        createdAt: "10:05",
        maskedPreview: "...",
        secretsHidden: 5,
        bytesProtected: 80,
        cloudCostSavedUsd: 0.004,
        result: cloudAudit,
      },
    ]);

    expect(stats.totalScans).toBe(2);
    expect(stats.onDeviceScans).toBe(1);
    expect(stats.cloudScans).toBe(1);
    expect(stats.totalSecretsHidden).toBe(9);
    expect(stats.totalBytesProtected).toBe(140);
    expect(stats.totalCloudCostSavedUsd).toBe(0.01);
  });
});
