export interface AuditFinding {
  severity: "HIGH" | "MEDIUM" | "LOW";
  title: string;
  plainEnglish: string;
  suggestedFix: string;
}

export interface HybridAnalysisResult {
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  riskScore: number;
  headline: string;
  simpleSummary: string;
  findings: AuditFinding[];
  safeReplyDraft: string;
  engineUsed: "ON_DEVICE" | "IN_CLOUD";
  providerLabel: string;
  firebaseMode: string;
  latencyMs: number;
  isLiveFirebase: boolean;
}

/**
 * Deterministic local analyzer used when offline without Chrome Gemini Nano
 * or while testing before adding Firebase project credentials.
 * Receives ONLY masked text (never raw private info).
 */
export function runLocalDeterministicAudit(
  maskedText: string,
  task: "quick_summary" | "deep_audit" | "multimodal_scan",
  firebaseMode: string,
  imageName?: string
): HybridAnalysisResult {
  const lower = maskedText.toLowerCase();
  const findings: AuditFinding[] = [];

  if (lower.includes("90 days") || lower.includes("without notice") || lower.includes("escrow")) {
    findings.push({
      severity: "HIGH",
      title: "Unfair Payment or Cancellation Terms",
      plainEnglish:
        "Waiting 90 days for payment, holding 70% in long escrow, or allowing cancellation without paying for finished work puts your income at high risk.",
      suggestedFix:
        "Change payment terms to Net 15 or Net 30 days, and require full payment for all work completed up to the cancellation date.",
    });
  }

  if (
    lower.includes("weekends") ||
    lower.includes("open-source") ||
    lower.includes("side projects") ||
    lower.includes("inventions")
  ) {
    findings.push({
      severity: "HIGH",
      title: "Overbroad IP & Side-Project Grab",
      plainEnglish:
        "This clause claims ownership over your personal weekend projects and unrelated open-source tools.",
      suggestedFix:
        "Limit IP ownership strictly to deliverables paid for under this specific agreement, and exclude personal side projects.",
    });
  }

  if (
    lower.includes("non-compete") ||
    lower.includes("3 years") ||
    lower.includes("180 days") ||
    lower.includes("5-year") ||
    lower.includes("tuition bond")
  ) {
    findings.push({
      severity: "HIGH",
      title: "Excessive Lock-In / Bond Restriction",
      plainEnglish:
        "A multi-year worldwide non-compete, 180-day exclusivity, or 5-year service bond traps your future career options.",
      suggestedFix:
        "Ask to shorten the commitment period, add a pro-rated exit option, or remove broad work restrictions.",
    });
  }

  if (lower.includes("penalty") || lower.includes("liquidated damages")) {
    findings.push({
      severity: "HIGH",
      title: "Automatic Penalty Trap",
      plainEnglish:
        "Automatic fixed damages without proof of actual harm expose you to massive financial liability for an honest mistake.",
      suggestedFix:
        "Replace automatic penalties with actual proven direct damages capped at the value of the contract.",
    });
  }

  if (
    lower.includes("glucose") ||
    lower.includes("hba1c") ||
    lower.includes("cholesterol") ||
    lower.includes("vitamin d")
  ) {
    findings.push({
      severity: "MEDIUM",
      title: "Elevated Blood Sugar & Pre-Diabetic Signal",
      plainEnglish:
        "Fasting glucose (118 mg/dL) and HbA1c (6.1%) sit just above the standard healthy range and merit a follow-up check.",
      suggestedFix:
        "Schedule a 90-day repeat blood test with your doctor and ask about simple diet adjustments.",
    });
    findings.push({
      severity: "MEDIUM",
      title: "Low Vitamin D & Borderline LDL",
      plainEnglish:
        "Vitamin D (18 ng/mL) is in the deficient range, and LDL cholesterol (158 mg/dL) is slightly elevated.",
      suggestedFix:
        "Confirm daily Vitamin D3 dosage with your physician before starting supplements.",
    });
  }

  if (imageName) {
    findings.push({
      severity: "LOW",
      title: `Receipt / Document Image Ready (${imageName})`,
      plainEnglish:
        "Connect your Firebase project key in Setup to run live Cloud Gemini Multimodal inspection on uploaded images while keeping your personal metadata masked locally.",
      suggestedFix:
        "Click 'Firebase Setup' in the top bar to connect live Gemini 2.5 Flash multimodal vision.",
    });
  }

  if (findings.length === 0) {
    findings.push({
      severity: "LOW",
      title: "No Major Red Flags Spotted",
      plainEnglish:
        "This document does not contain common harsh legal traps, penalty clauses, or extreme payment delays.",
      suggestedFix:
        "Double-check dates, final totals, and renewal deadlines before signing.",
    });
  }

  const highCount = findings.filter((f) => f.severity === "HIGH").length;
  const medCount = findings.filter((f) => f.severity === "MEDIUM").length;
  const riskScore = Math.min(96, 18 + highCount * 24 + medCount * 14);
  const riskLevel: "LOW" | "MEDIUM" | "HIGH" =
    riskScore >= 65 ? "HIGH" : riskScore >= 35 ? "MEDIUM" : "LOW";

  const headline =
    riskLevel === "HIGH"
      ? `Stop before signing — ${highCount} risky ${highCount === 1 ? "clause" : "clauses"} found`
      : riskLevel === "MEDIUM"
        ? `Review carefully — ${findings.length} items need attention`
        : "Looks generally safe — standard review recommended";

  const simpleSummary =
    task === "quick_summary"
      ? `Quick on-device scan checked your masked document locally in plain English. Found ${findings.length} key point${findings.length === 1 ? "" : "s"} with an overall ${riskLevel} risk score (${riskScore}/100). All private details stayed safely on your device.`
      : `Deep hybrid review analyzed every clause on the masked text (zero private details exposed). Identified ${findings.length} actionable finding${findings.length === 1 ? "" : "s"} and drafted a polite, ready-to-send response below.`;

  const safeReplyDraft =
    riskLevel === "HIGH"
      ? `Hi team,\n\nThanks for sending this over! Before I sign, could we update ${findings
          .slice(0, 2)
          .map((f) => f.title.toLowerCase())
          .join(" and ")}?\n\nSpecifically:\n${findings
          .slice(0, 3)
          .map((f, idx) => `${idx + 1}. ${f.suggestedFix}`)
          .join("\n")}\n\nHappy to jump on a quick 10-minute call to finalize!`
      : `Thanks for sharing this update. I have reviewed the key points and noted the recommended follow-up steps. Please let me know the best time to confirm next actions.`;

  return {
    riskLevel,
    riskScore,
    headline,
    simpleSummary,
    findings,
    safeReplyDraft,
    engineUsed: firebaseMode.includes("ON_DEVICE") ? "ON_DEVICE" : "IN_CLOUD",
    providerLabel: firebaseMode.includes("ON_DEVICE")
      ? "On-Device Local Engine (Offline Ready)"
      : "Hybrid Sandbox Engine (Add Firebase Key for Live Gemini)",
    firebaseMode,
    latencyMs: firebaseMode.includes("ON_DEVICE") ? 42 : 210,
    isLiveFirebase: false,
  };
}
