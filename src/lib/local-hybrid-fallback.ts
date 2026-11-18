export interface AuditFinding {
  severity: "HIGH" | "MEDIUM" | "LOW";
  title: string;
  plainEnglish: string;
  suggestedFix: string;
}

export type ExecutionEngine = "ON_DEVICE" | "IN_CLOUD" | "DEMO_FALLBACK";

export interface HybridAnalysisResult {
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  riskScore: number;
  headline: string;
  simpleSummary: string;
  findings: AuditFinding[];
  safeReplyDraft: string;
  /** Honestly distinguishes genuine ON_DEVICE AI, genuine IN_CLOUD AI, and non-AI DEMO_FALLBACK. */
  engineUsed: ExecutionEngine;
  /** Exact Firebase AI Logic `response.inferenceSource` when live AI ran; null for non-AI fallback. */
  actualInferenceSource: "on_device" | "in_cloud" | null;
  providerLabel: string;
  firebaseMode: string;
  latencyMs: number;
  isLiveFirebase: boolean;
  /** Non-sensitive diagnostic code/message when live AI could not execute (never contains raw PII). */
  diagnosticError?: string;
  /** True when the fail-closed privacy gate blocked a cloud request. */
  privacyBlocked?: boolean;
}

/**
 * Deterministic non-AI demo fallback used ONLY when explicitly requested or when neither
 * Chrome Gemini Nano nor live Cloud Firebase AI Logic is available.
 * Never claims to be genuine ON_DEVICE or IN_CLOUD AI inference (`engineUsed: "DEMO_FALLBACK"`).
 */
export function runLocalDeterministicAudit(
  maskedText: string,
  task: "quick_summary" | "deep_audit" | "multimodal_scan",
  firebaseMode: string,
  imageName?: string,
  diagnosticError?: string
): HybridAnalysisResult {
  const lower = maskedText.toLowerCase();
  const findings: AuditFinding[] = [];

  if (
    lower.includes("90 days") ||
    lower.includes("without notice") ||
    lower.includes("escrow")
  ) {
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
        "Fasting glucose and HbA1c values sit above the standard healthy range and merit a follow-up check.",
      suggestedFix:
        "Schedule a 90-day repeat blood test with your doctor and ask about simple diet adjustments.",
    });
    findings.push({
      severity: "MEDIUM",
      title: "Low Vitamin D & Borderline LDL",
      plainEnglish:
        "Vitamin D is in the deficient range, and LDL cholesterol is slightly elevated.",
      suggestedFix:
        "Confirm daily Vitamin D3 dosage with your physician before starting supplements.",
    });
  }

  if (imageName) {
    findings.push({
      severity: "LOW",
      title: "Image Held Strictly On-Device (Cloud Upload Disabled)",
      plainEnglish:
        "To protect your privacy, original unredacted images are never uploaded to Cloud Gemini. Enable Chrome Gemini Nano to inspect JPEG/PNG images locally on-device.",
      suggestedFix:
        "Initialize Chrome Gemini Nano for on-device multimodal analysis, or remove the image to analyze masked text in the cloud.",
    });
  }

  if (findings.length === 0) {
    findings.push({
      severity: "LOW",
      title: "Deterministic Fallback Only (No Live AI Executed)",
      plainEnglish:
        "No live AI model ran for this scan, and no built-in keyword rules matched. Connect Firebase AI Logic or initialize Chrome Gemini Nano for genuine AI clause analysis.",
      suggestedFix:
        "Configure Firebase AI Logic in Setup or enable Chrome Gemini Nano for real generative analysis.",
    });
  }

  const highCount = findings.filter((f) => f.severity === "HIGH").length;
  const medCount = findings.filter((f) => f.severity === "MEDIUM").length;
  const riskScore = Math.min(96, 18 + highCount * 24 + medCount * 14);
  const riskLevel: "LOW" | "MEDIUM" | "HIGH" =
    riskScore >= 65 ? "HIGH" : riskScore >= 35 ? "MEDIUM" : "LOW";

  const headline =
    riskLevel === "HIGH"
      ? `[Demo Fallback] ${highCount} keyword-matched risky ${highCount === 1 ? "clause" : "clauses"} found`
      : riskLevel === "MEDIUM"
        ? `[Demo Fallback] ${findings.length} keyword-matched items need review`
        : "[Demo Fallback] No live AI model ran — connect Firebase or Gemini Nano";

  const simpleSummary =
    task === "quick_summary"
      ? `Non-AI deterministic fallback scanned masked text locally (no LLM executed). Matched ${findings.length} rule${findings.length === 1 ? "" : "s"} (${riskLevel} risk, ${riskScore}/100).`
      : `Non-AI deterministic fallback checked masked text locally (no LLM executed). Matched ${findings.length} rule${findings.length === 1 ? "" : "s"}. Connect Firebase AI Logic or initialize Chrome Gemini Nano for genuine hybrid AI inference.`;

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
    engineUsed: "DEMO_FALLBACK",
    actualInferenceSource: null,
    providerLabel: diagnosticError
      ? `Non-AI Demo Fallback (${diagnosticError})`
      : "Non-AI Demo Fallback (Connect Firebase or Chrome Gemini Nano)",
    firebaseMode,
    latencyMs: 0,
    isLiveFirebase: false,
    diagnosticError,
  };
}
