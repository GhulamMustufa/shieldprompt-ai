import { describe, expect, it } from "vitest";
import {
  maskSensitiveData,
  restoreSensitiveData,
  restoreSensitiveDataSafe,
  verifyPrivacyBeforeCloud,
} from "../privacy-vault";
import { decideHybridRoute } from "../hybrid-router";
import { runLocalDeterministicAudit } from "../local-hybrid-fallback";
import { SAMPLE_DOCUMENTS } from "../sample-documents";
import { buildSafeCloudPayload, computeSessionStats } from "../local-history";

describe("CloakFlow AI — Multi-Layer On-Device Privacy Vault", () => {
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

  it("masks 'Orbit Labs' and all private fields in built-in Startup Acquisition NDA (Sample #3)", () => {
    const nda = SAMPLE_DOCUMENTS[2].content;
    const result = maskSensitiveData(nda);

    expect(result.maskedText).not.toContain("Meridian Cloud Corp.");
    expect(result.maskedText).not.toContain("Amir Rahman");
    expect(result.maskedText).not.toContain("amir@orbitlabs.io");
    expect(result.maskedText).not.toContain("A55419820");
    expect(result.maskedText).not.toContain("$4,800,000 USD");
    expect(result.maskedText).not.toContain("$250,000");
    expect(result.maskedText).not.toContain("Orbit Labs");
  });

  it("masks bare SSN, NRIC, spaced IBAN, Amex card, DOB, street address, non-comma & multi-currency amounts, API keys, and ALL CAPS / Unicode names", () => {
    const adversarial = [
      "Tenant: SARAH CHEN",
      "Doctor: Dr. José García",
      "SSN: 123-45-6789 and bare 987-65-4321 and NRIC 900101-14-5678",
      "IBAN: DE89 3704 0044 0532 0130 00",
      "Card: 3782-822463-10005",
      "Phone: (415)555-0199 or +14155550199",
      "DOB: 1991-04-15",
      "Address: 123 Main Street, Apt 4B, San Francisco, CA 94105",
      "Fees: $500 deposit, $4500 rent, €12,500 grant, MYR 25,000 bonus, $5M cap",
      "Key: AIzaSyD1234567890abcdefghijklmnopqrstuvwx",
      "Signed by SARAH CHEN in uppercase.",
    ].join("\n");

    const result = maskSensitiveData(adversarial);

    expect(result.maskedText).not.toContain("SARAH CHEN");
    expect(result.maskedText).not.toContain("José García");
    expect(result.maskedText).not.toContain("123-45-6789");
    expect(result.maskedText).not.toContain("987-65-4321");
    expect(result.maskedText).not.toContain("900101-14-5678");
    expect(result.maskedText).not.toContain("DE89 3704 0044 0532 0130 00");
    expect(result.maskedText).not.toContain("3782-822463-10005");
    expect(result.maskedText).not.toContain("(415)555-0199");
    expect(result.maskedText).not.toContain("+14155550199");
    expect(result.maskedText).not.toContain("1991-04-15");
    expect(result.maskedText).not.toContain("123 Main Street");
    expect(result.maskedText).not.toContain("$500");
    expect(result.maskedText).not.toContain("$4500");
    expect(result.maskedText).not.toContain("€12,500");
    expect(result.maskedText).not.toContain("MYR 25,000");
    expect(result.maskedText).not.toContain("$5M");
    expect(result.maskedText).not.toContain("AIzaSyD1234567890");

    const gate = verifyPrivacyBeforeCloud({
      maskedText: result.maskedText,
      secrets: result.secrets,
      hasUnredactedImage: false,
      targetIsCloud: true,
    });
    expect(gate.passed).toBe(true);
    expect(gate.rawPiiBytesDetected).toBe(0);
  });

  it("flags uncertain detections (URLs, handles, unlabeled names, 8-digit IDs) for user review and masks user-approved terms", () => {
    const doc =
      "Please check https://private-portal.acme.internal and ping @founder_alex or Jordan Mercer about ref 88442211.";
    const initial = maskSensitiveData(doc);
    expect(
      initial.uncertainDetections.some((u) =>
        u.value.includes("private-portal.acme.internal")
      )
    ).toBe(true);
    expect(
      initial.uncertainDetections.some((u) => u.value === "@founder_alex")
    ).toBe(true);
    expect(
      initial.uncertainDetections.some((u) => u.value === "88442211")
    ).toBe(true);
    expect(
      initial.uncertainDetections.some((u) => u.value === "Jordan Mercer")
    ).toBe(true);

    const reviewed = maskSensitiveData(doc, {
      customSecrets: [
        "https://private-portal.acme.internal",
        "@founder_alex",
        "Jordan Mercer",
        "88442211",
      ],
    });
    expect(reviewed.maskedText).not.toContain("private-portal.acme.internal");
    expect(reviewed.maskedText).not.toContain("@founder_alex");
    expect(reviewed.maskedText).not.toContain("Jordan Mercer");
    expect(reviewed.maskedText).not.toContain("88442211");
  });

  it("restores all masked placeholders losslessly on-device", () => {
    const original =
      "Contractor: Sarah Chen\nEmail: sarah@example.com\nSalary: $12,500/month";
    const { maskedText, vault } = maskSensitiveData(original);
    expect(maskedText).not.toContain("sarah@example.com");

    const restored = restoreSensitiveData(maskedText, vault);
    expect(restored).toBe(original);
  });

  it("prevents placeholder collisions when source text already contains literal [PERSON_1]", () => {
    const original =
      "Template note: keep literal [PERSON_1] here.\nContractor: Sarah Chen\nEmail: sarah@example.com";
    const result = maskSensitiveData(original);

    // Literal [PERSON_1] must NOT be overwritten by Sarah Chen's token
    expect(result.vault["[PERSON_1]"]).toBeUndefined();
    const personSecret = result.secrets.find((s) => s.original === "Sarah Chen");
    expect(personSecret).toBeDefined();
    expect(personSecret?.token).not.toBe("[PERSON_1]");
    expect(result.maskedText).toContain("literal [PERSON_1] here");

    const restored = restoreSensitiveData(result.maskedText, result.vault);
    expect(restored).toBe(original);
  });

  it("is immune to JS `$` special replacement patterns (`$$`, `$&`, `$'`) and multi-pass vault chaining", () => {
    const vault = {
      "[COMPANY_1]": "Alpha $& $$ [ACCOUNT_1] Corp",
      "[ACCOUNT_1]": "MY8291004455889912",
    };

    // Single-pass restoration must NOT expand [ACCOUNT_1] inside [COMPANY_1]'s value
    // and must NOT interpret $& or $$ as regex replacement backreferences
    const restored = restoreSensitiveData("Pay [COMPANY_1] only.", vault);
    expect(restored).toBe("Pay Alpha $& $$ [ACCOUNT_1] Corp only.");
    expect(restored).not.toContain("MY8291004455889912");
  });

  it("blocks cloud prompt-injection exfiltration by refusing to auto-restore ACCOUNT/ID/EMAIL/PHONE in outbound replies and ignores unknown placeholders", () => {
    const doc = SAMPLE_DOCUMENTS[0].content;
    const masked = maskSensitiveData(doc);
    const personToken = masked.secrets.find((s) => s.category === "PERSON")!.token;
    const accountToken = masked.secrets.find((s) => s.category === "ACCOUNT")!.token;
    const emailToken = masked.secrets.find((s) => s.category === "EMAIL")!.token;

    // Simulated indirect prompt injection where cloud model tries to dump secrets into safeReplyDraft
    const injectedCloudReply = `Hi ${personToken}, please confirm wire to ${accountToken}, email ${emailToken}, and phantom [ID_NUMBER_99].`;

    const safeReply = restoreSensitiveDataSafe(injectedCloudReply, masked, {
      context: "outbound_reply",
    });

    // Person name allowed; bank account & email MUST stay masked; unknown token left untouched
    expect(safeReply.text).toContain("Sarah Chen");
    expect(safeReply.text).not.toContain("MY8291004455889912");
    expect(safeReply.text).not.toContain("sarah.chen.dev@gmail.com");
    expect(safeReply.text).toContain(accountToken);
    expect(safeReply.text).toContain(emailToken);
    expect(safeReply.text).toContain("[ID_NUMBER_99]");
    expect(safeReply.blockedTokens).toContain(accountToken);
    expect(safeReply.blockedTokens).toContain(emailToken);
    expect(safeReply.unknownTokens).toContain("[ID_NUMBER_99]");
  });

  it("fails closed in verifyPrivacyBeforeCloud if raw PII or unredacted image is present", () => {
    const masked = maskSensitiveData(SAMPLE_DOCUMENTS[0].content);

    // 1. Clean masked text passes
    const cleanGate = verifyPrivacyBeforeCloud({
      maskedText: masked.maskedText,
      secrets: masked.secrets,
      hasUnredactedImage: false,
      targetIsCloud: true,
    });
    expect(cleanGate.passed).toBe(true);

    // 2. Unredacted image FAILS CLOSED for cloud
    const imageGate = verifyPrivacyBeforeCloud({
      maskedText: masked.maskedText,
      secrets: masked.secrets,
      hasUnredactedImage: true,
      targetIsCloud: true,
    });
    expect(imageGate.passed).toBe(false);
    expect(imageGate.violations[0]).toContain("Cloud upload blocked");

    // 3. Residual raw email or SSN FAILS CLOSED without echoing raw secret in violations
    const leakGate = verifyPrivacyBeforeCloud({
      maskedText: "Contract with leak@secret.com and 123-45-6789",
      secrets: [],
      hasUnredactedImage: false,
      targetIsCloud: true,
    });
    expect(leakGate.passed).toBe(false);
    expect(leakGate.rawPiiBytesDetected).toBeGreaterThan(0);
    expect(leakGate.violations.join(" ")).not.toContain("leak@secret.com");
    expect(leakGate.violations.join(" ")).not.toContain("123-45-6789");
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
  it("ALWAYS locks raw PII masking to ONLY_ON_DEVICE even when user selects force_cloud or only_in_cloud", () => {
    const decision = decideHybridRoute({
      task: "mask_pii",
      preference: "only_in_cloud",
      isOnline: true,
      hasOnDeviceModel: true,
    });

    expect(decision.firebaseMode).toBe("ONLY_ON_DEVICE");
    expect(decision.expectedTarget).toBe("ON_DEVICE");
    expect(decision.sendsRawPiiToCloud).toBe(false);
    expect(decision.estimatedCloudCostUsd).toBe(0);
  });

  it("NEVER routes attached unredacted images to cloud (locks to ONLY_ON_DEVICE even in force_cloud or auto)", () => {
    for (const pref of ["auto", "force_on_device", "force_cloud", "only_in_cloud"] as const) {
      const decision = decideHybridRoute({
        task: "deep_audit",
        preference: pref,
        isOnline: true,
        hasOnDeviceModel: true,
        hasImageAttachment: true,
      });
      expect(decision.firebaseMode).toBe("ONLY_ON_DEVICE");
      expect(decision.expectedTarget).toBe("ON_DEVICE");
      expect(decision.cloudImageUploadBlocked).toBe(true);
    }
  });

  it("routes all four Firebase InferenceModes accurately (ONLY_ON_DEVICE, PREFER_ON_DEVICE, PREFER_IN_CLOUD, ONLY_IN_CLOUD)", () => {
    expect(
      decideHybridRoute({
        task: "deep_audit",
        preference: "force_on_device",
        isOnline: true,
        hasOnDeviceModel: true,
      }).firebaseMode
    ).toBe("ONLY_ON_DEVICE");

    expect(
      decideHybridRoute({
        task: "quick_summary",
        preference: "auto",
        isOnline: true,
        hasOnDeviceModel: true,
      }).firebaseMode
    ).toBe("PREFER_ON_DEVICE");

    expect(
      decideHybridRoute({
        task: "deep_audit",
        preference: "auto",
        isOnline: true,
        hasOnDeviceModel: true,
      }).firebaseMode
    ).toBe("PREFER_IN_CLOUD");

    expect(
      decideHybridRoute({
        task: "deep_audit",
        preference: "only_in_cloud",
        isOnline: true,
        hasOnDeviceModel: true,
      }).firebaseMode
    ).toBe("ONLY_IN_CLOUD");
  });

  it("falls back to CLOUD cleanly in PREFER_ON_DEVICE when on-device model is unavailable", () => {
    const decision = decideHybridRoute({
      task: "quick_summary",
      preference: "auto",
      isOnline: true,
      hasOnDeviceModel: false,
    });

    expect(decision.firebaseMode).toBe("PREFER_ON_DEVICE");
    expect(decision.expectedTarget).toBe("CLOUD");
  });

  it("automatically stays ONLY_ON_DEVICE when offline for auto hybrid tasks", () => {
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

describe("CloakFlow AI — Honest Deterministic Fallback & Telemetry Stats", () => {
  it("flags high-risk clauses on masked freelance contract and honestly identifies itself as DEMO_FALLBACK", () => {
    const { maskedText } = maskSensitiveData(SAMPLE_DOCUMENTS[0].content);
    const audit = runLocalDeterministicAudit(
      maskedText,
      "deep_audit",
      "PREFER_IN_CLOUD"
    );

    expect(audit.riskLevel).toBe("HIGH");
    expect(audit.riskScore).toBeGreaterThanOrEqual(65);
    expect(audit.findings.length).toBeGreaterThanOrEqual(3);
    expect(audit.engineUsed).toBe("DEMO_FALLBACK");
    expect(audit.actualInferenceSource).toBeNull();
    expect(audit.isLiveFirebase).toBe(false);
  });

  it("masks passport & bank proof in Visa & Scholarship preset and builds verified SafeCloudPayload", () => {
    const visaDoc = SAMPLE_DOCUMENTS[3].content;
    const masked = maskSensitiveData(visaDoc);

    expect(masked.maskedText).not.toContain("Nadia Lim");
    expect(masked.maskedText).not.toContain("A99214073");
    expect(masked.maskedText).not.toContain("MY44019922883311");
    expect(masked.maskedText).not.toContain("$28,500 USD");

    const gate = verifyPrivacyBeforeCloud({
      maskedText: masked.maskedText,
      secrets: masked.secrets,
      hasUnredactedImage: false,
      targetIsCloud: true,
    });

    const payload = buildSafeCloudPayload({
      inferenceMode: "PREFER_IN_CLOUD",
      maskedText: masked.maskedText,
      secretsRedactedLocally: masked.secrets.length,
      hasMultimodalImage: false,
      privacyGatePassed: gate.passed,
      rawPiiBytesDetected: gate.rawPiiBytesDetected,
      privacyViolations: gate.violations,
    });
    const serialized = JSON.stringify(payload);
    expect(payload.privacyGatePassed).toBe(true);
    expect(payload.rawPiiBytesDetected).toBe(0);
    expect(payload.unredactedImagesSent).toBe(0);
    expect(serialized).not.toContain("Nadia Lim");
    expect(serialized).not.toContain("A99214073");
    expect(serialized).not.toContain("MY44019922883311");
  });

  it("separates real ON_DEVICE, IN_CLOUD, and DEMO_FALLBACK counts accurately in session telemetry", () => {
    const demoAudit = runLocalDeterministicAudit(
      "sample",
      "quick_summary",
      "PREFER_ON_DEVICE"
    );
    const liveOnDevice = {
      ...demoAudit,
      engineUsed: "ON_DEVICE" as const,
      actualInferenceSource: "on_device" as const,
      isLiveFirebase: true,
    };
    const liveCloud = {
      ...demoAudit,
      engineUsed: "IN_CLOUD" as const,
      actualInferenceSource: "in_cloud" as const,
      isLiveFirebase: true,
    };

    const stats = computeSessionStats([
      {
        id: "1",
        title: "Doc 1",
        createdAt: "10:00",
        maskedPreview: "...",
        secretsHidden: 4,
        bytesProtected: 60,
        cloudCostSavedUsd: 0.006,
        result: liveOnDevice,
      },
      {
        id: "2",
        title: "Doc 2",
        createdAt: "10:05",
        maskedPreview: "...",
        secretsHidden: 5,
        bytesProtected: 80,
        cloudCostSavedUsd: 0,
        result: liveCloud,
      },
      {
        id: "3",
        title: "Doc 3",
        createdAt: "10:10",
        maskedPreview: "...",
        secretsHidden: 2,
        bytesProtected: 30,
        cloudCostSavedUsd: 0,
        result: demoAudit,
      },
    ]);

    expect(stats.totalScans).toBe(3);
    expect(stats.onDeviceScans).toBe(1);
    expect(stats.cloudScans).toBe(1);
    expect(stats.demoFallbackScans).toBe(1);
    expect(stats.totalSecretsHidden).toBe(11);
    expect(stats.totalBytesProtected).toBe(170);
    expect(stats.totalCloudCostSavedUsd).toBe(0.006);
  });
});
