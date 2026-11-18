export type SecretCategory =
  | "EMAIL"
  | "PHONE"
  | "ACCOUNT"
  | "ID_NUMBER"
  | "MONEY"
  | "PERSON"
  | "COMPANY"
  | "DOB"
  | "ADDRESS"
  | "SECRET_KEY"
  | "CUSTOM";

export interface MaskedSecret {
  token: string;
  category: SecretCategory;
  original: string;
  label: string;
}

export interface UncertainDetection {
  value: string;
  reason: string;
  suggestedCategory: SecretCategory;
}

export interface MaskResult {
  maskedText: string;
  secrets: MaskedSecret[];
  vault: Record<string, string>;
  vaultCategories: Record<string, SecretCategory>;
  uncertainDetections: UncertainDetection[];
  bytesProtected: number;
}

export interface MaskOptions {
  /** User-confirmed custom terms or approved uncertain detections to mask locally. */
  customSecrets?: string[];
}

export interface SafeRestoreOptions {
  /**
   * "display": restores all tokens present in this document's vault (single-pass, collision-safe).
   * "outbound_reply": blocks auto-restoration of high-sensitivity categories (bank accounts, IDs,
   * emails, phones, DOB, addresses, money, API keys) to prevent indirect prompt-injection leaks.
   */
  context?: "display" | "outbound_reply";
  /** Optional explicit allowlist of vault tokens permitted for restoration. */
  allowedTokens?: ReadonlySet<string>;
}

export interface SafeRestoreResult {
  text: string;
  restoredTokens: string[];
  blockedTokens: string[];
  unknownTokens: string[];
}

export interface PrivacyGateResult {
  passed: boolean;
  violations: string[];
  rawPiiBytesDetected: number;
}

/**
 * Categories that must NEVER be auto-restored into outbound AI-generated reply drafts
 * (protects against indirect prompt injection attempting to exfiltrate secrets via Copy Reply).
 */
export const RESTRICTED_OUTBOUND_CATEGORIES: ReadonlySet<SecretCategory> =
  new Set<SecretCategory>([
    "ACCOUNT",
    "ID_NUMBER",
    "DOB",
    "ADDRESS",
    "PHONE",
    "EMAIL",
    "MONEY",
    "SECRET_KEY",
  ]);

interface PatternRule {
  category: SecretCategory;
  label: string;
  regex: RegExp;
  groupIndex?: number;
}

const PATTERN_RULES: PatternRule[] = [
  // Layer 1A: API keys & secrets
  {
    category: "SECRET_KEY",
    label: "API Key / Token",
    regex:
      /\b(?:AIza[0-9A-Za-z_-]{30,50}|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{30,})\b/g,
  },
  // Layer 1B: Emails
  {
    category: "EMAIL",
    label: "Email Address",
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  // Layer 1C: Government IDs (SSN, Malaysian MyKad/NRIC, labeled Passport/MRN/Tax ID/Driver's License)
  {
    category: "ID_NUMBER",
    label: "US SSN",
    regex: /\b\d{3}-\d{2}-\d{4}\b/g,
  },
  {
    category: "ID_NUMBER",
    label: "National ID / NRIC",
    regex: /\b\d{6}-\d{2}-\d{4}\b/g,
  },
  {
    category: "ID_NUMBER",
    label: "ID / Passport / MRN",
    regex:
      /(?:(?:Passport(?:\s*No\.?)?|Patient\s*ID|Medical\s*Record(?:\s*No\.?)?|MRN|NRIC|IC(?:\s*No\.?)?|Tax\s*ID|TIN|EIN|Driver'?s?\s*License(?:\s*No\.?)?|National\s*ID|SSN)[ \t]*[:#][ \t]*)([A-Z0-9][A-Z0-9-]{4,20})/gi,
    groupIndex: 1,
  },
  {
    category: "ID_NUMBER",
    label: "Medical Record ID",
    regex: /\bMRN-[A-Z0-9-]{4,16}\b/gi,
  },
  // Layer 1D: Dates of Birth
  {
    category: "DOB",
    label: "Date of Birth",
    regex:
      /(?:(?:DOB|Date\s+of\s+Birth|Birth\s*Date|Born)[ \t]*:[ \t]*)(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+\d{4})/gi,
    groupIndex: 1,
  },
  // Layer 1E: Bank Accounts, IBANs (compact & spaced), Cards (Visa/MC/Amex), Crypto Wallets
  {
    category: "ACCOUNT",
    label: "IBAN (Spaced)",
    regex:
      /\b[A-Z]{2}\d{2}(?:\s+[A-Z0-9]{4}){2,7}(?:\s+[A-Z0-9]{1,4})?\b/g,
  },
  {
    category: "ACCOUNT",
    label: "Bank / Card Number",
    regex:
      /\b(?:IBAN[:\s]*)?(?:[A-Z]{2}\d{2}[A-Z0-9]{10,24}|\d{4}[-\s]\d{4}[-\s]\d{4}[-\s]\d{4}|\d{4}[-\s]\d{6}[-\s]\d{5}|0x[a-fA-F0-9]{40})\b/g,
  },
  {
    category: "ACCOUNT",
    label: "Bank / Routing Number",
    regex:
      /(?:(?:Bank\s+Payout\s+Account|Bank\s+Account|Account\s*(?:No\.?|Number|#)?|Routing\s*(?:No\.?|Number|#)?|SWIFT|BIC)[ \t]*:[ \t]*)([A-Z0-9][A-Z0-9 -]{6,28}[A-Z0-9])/gi,
    groupIndex: 1,
  },
  // Layer 1F: Phone Numbers (international, local, compact E.164, parentheses without space)
  {
    category: "PHONE",
    label: "Phone Number",
    regex:
      /(?:\+\d{1,3}[\s.-]?\(?\d{1,4}\)?[\s.-]\d{3,4}[\s.-]\d{3,4}\b|\(\d{2,4}\)[\s.-]?\d{3,4}[\s.-]\d{3,4}\b|\b\d{3}[-.]\d{3}[-.]\d{4}\b|\+\d{10,15}\b)/g,
  },
  // Layer 1G: Standalone 10-16 digit numeric accounts (after phones/IDs to avoid overlap)
  {
    category: "ACCOUNT",
    label: "Account Number",
    regex: /\b\d{10,16}\b/g,
  },
  // Layer 1H: Monetary Amounts (with or without commas; USD, EUR, GBP, JPY, MYR/RM, SGD, etc.)
  {
    category: "MONEY",
    label: "Sensitive Amount",
    regex:
      /(?:[$€£¥]\s?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?(?:\s*(?:USD|MYR|EUR|GBP|SGD|AUD|CAD|M|K|\/month|\/year|\/hr))?|\b(?:USD|MYR|RM|EUR|GBP|SGD|AUD|CAD)\s?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?(?:\s*(?:M|K|\/month|\/year))?\b)/gi,
  },
  // Layer 1I: Street Addresses
  {
    category: "ADDRESS",
    label: "Street Address",
    regex:
      /\b\d{1,6}[ \t]+[A-Za-z0-9.'-]+(?:[ \t]+[A-Za-z0-9.'-]+){0,4}[ \t]+(?:Street|St\.?|Avenue|Ave\.?|Road|Rd\.?|Boulevard|Blvd\.?|Lane|Ln\.?|Drive|Dr\.?|Way|Court|Ct\.?|Terrace|Place|Pl\.?)(?:,[ \t]*(?:Apt\.?|Suite|Ste\.?|Unit|#)?[ \t]*[A-Za-z0-9.' -]{1,32}){0,3}/gi,
  },
  // Layer 1J: Companies (labeled + standalone corporate suffixes like "Orbit Labs")
  {
    category: "COMPANY",
    label: "Private Company",
    regex:
      /(?:(?:Company|Employer|Buyer|Target|Organization|Vendor|Agency|Startup|Entity|Firm)[ \t]*:[ \t]*)([\p{Lu}][\p{L}0-9&'.-]+(?:[ \t]+[\p{L}0-9&'.-]+){0,5}(?:[ \t]+(?:Inc\.?|LLC|Ltd\.?|Pte\.?[ \t]+Ltd\.?|Sdn\.?[ \t]+Bhd\.?|Corp\.?|Corporation|GmbH|PLC|LLP|Labs|Technologies|Holdings|Systems|Solutions|Group))?)/gu,
    groupIndex: 1,
  },
  {
    category: "COMPANY",
    label: "Private Company",
    regex:
      /\b([A-Z][A-Za-z0-9&'-]+(?:[ \t]+[A-Z][A-Za-z0-9&'-]+){0,3}[ \t]+(?:Inc\.|LLC|Ltd\.|Pte\.?[ \t]+Ltd\.?|Sdn\.?[ \t]+Bhd\.?|Corp\.|GmbH|PLC|LLP|Labs|Technologies|Holdings))\b/g,
    groupIndex: 1,
  },
  // Layer 1K: Person Names (labeled with Title Case, ALL CAPS, initials, hyphens, apostrophes, Unicode)
  {
    category: "PERSON",
    label: "Person Name",
    regex:
      /(?:(?:Contractor|Client|Patient|Employee|Founder|Signed[ \t]+by|Name|Contact|Tenant|Landlord|Beneficiary|Recipient|Director|Doctor|Physician|Witness|Attorney)[ \t]*:[ \t]*)((?:(?:Dr|Mr|Mrs|Ms|Prof)\.?[ \t]+)?[\p{Lu}][\p{L}'-]+(?:[ \t]+(?:[\p{Lu}]\.|[\p{Lu}][\p{L}'-]+)){1,3})/gu,
    groupIndex: 1,
  },
  // Layer 1L: Titled person names in free prose (e.g. "Dr. Maria Garcia", "Mr. O'Connor")
  {
    category: "PERSON",
    label: "Person Name",
    regex:
      /\b((?:Dr|Mr|Mrs|Ms|Prof)\.[ \t]+[\p{Lu}][\p{L}'-]+(?:[ \t]+[\p{Lu}][\p{L}'-]+){0,2})\b/gu,
    groupIndex: 1,
  },
];

const COMMON_NON_PII_PHRASES = new Set<string>([
  "key terms",
  "doctor note",
  "lab observations",
  "fasting blood",
  "blood glucose",
  "ldl cholesterol",
  "vitamin d",
  "liquidated damages",
  "payment split",
  "work restriction",
  "visa renewal",
  "tuition bond",
  "fellowship terms",
  "billing balance",
  "bank proof",
  "proof balance",
  "bank account",
  "bank payout",
  "payout account",
  "proposed deal",
  "deal value",
  "security deposit",
  "terms under",
  "under review",
  "ownership of",
  "non compete",
  "independent software",
  "software contractor",
  "contractor agreement",
  "confidential diagnostic",
  "diagnostic lab",
  "lab summary",
  "mutual non",
  "term preview",
  "international fellowship",
  "visa packet",
  "residential lease",
  "lease addendum",
]);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isTokenPlaceholder(value: string): boolean {
  return /^\[[A-Z_]+_\d+(?:_C\d+)?\]$/.test(value.trim());
}

/**
 * Replaces all occurrences of a known literal secret across text safely (using a callback
 * to avoid JS `$` special replacement interpretation and preserving word boundaries).
 */
function replaceSecondaryOccurrences(
  text: string,
  original: string,
  token: string
): string {
  const escaped = escapeRegex(original);
  const startsWord = /^[\p{L}\p{N}_]/u.test(original);
  const endsWord = /[\p{L}\p{N}_]$/u.test(original);
  const pattern = `${startsWord ? "(?<![\\p{L}\\p{N}_])" : ""}${escaped}${
    endsWord ? "(?![\\p{L}\\p{N}_])" : ""
  }`;
  return text.replace(new RegExp(pattern, "giu"), () => token);
}

/**
 * Layer 2 heuristic detector: identifies uncertain items (URLs, handles, standalone 7-9 digit
 * numbers, or unlabeled capitalized multi-word names) for explicit user review before cloud sync.
 */
function findUncertainDetections(
  maskedText: string,
  alreadyMaskedOriginals: ReadonlySet<string>
): UncertainDetection[] {
  const found = new Map<string, UncertainDetection>();

  const addCandidate = (
    raw: string,
    reason: string,
    suggestedCategory: SecretCategory
  ) => {
    const cleaned = raw.trim().replace(/[.,;:!?)]+$/, "");
    if (cleaned.length < 3) return;
    if (isTokenPlaceholder(cleaned)) return;
    if (cleaned.includes("[") || cleaned.includes("]")) return;
    const lower = cleaned.toLowerCase();
    if (alreadyMaskedOriginals.has(lower)) return;
    if (COMMON_NON_PII_PHRASES.has(lower)) return;
    if (!found.has(lower)) {
      found.set(lower, { value: cleaned, reason, suggestedCategory });
    }
  };

  // URLs / domains that could reveal personal/company identity
  for (const m of maskedText.matchAll(/\b(?:https?:\/\/|www\.)[^\s<>()]+/gi)) {
    addCandidate(
      m[0],
      "URL or domain may identify a person, client, or private company",
      "CUSTOM"
    );
  }

  // Social handles (@username)
  for (const m of maskedText.matchAll(/(?<![A-Za-z0-9._%+-])@[A-Za-z0-9_]{3,30}\b/g)) {
    addCandidate(
      m[0],
      "Handle or username may identify an individual",
      "CUSTOM"
    );
  }

  // Standalone 7-9 digit numbers (potential bank routing, account, or case numbers)
  for (const m of maskedText.matchAll(/\b\d{7,9}\b/g)) {
    addCandidate(
      m[0],
      "Unlabeled 7-9 digit number could be a bank, routing, or reference ID",
      "ACCOUNT"
    );
  }

  // Unlabeled capitalized 2-word phrases in prose (possible person or organization names)
  for (const m of maskedText.matchAll(
    /(?<!^|\n|[.:]\s)\b([A-Z][a-z]{2,18}[ \t]+[A-Z][a-z]{2,18})\b/g
  )) {
    addCandidate(
      m[1],
      "Unlabeled capitalized name — review if this is a private person or organization",
      "PERSON"
    );
  }

  return Array.from(found.values()).slice(0, 12);
}

/**
 * Runs 100% locally in memory to detect and replace private details with collision-safe tokens.
 * Original values stay inside the returned vault and never leave the device.
 */
export function maskSensitiveData(
  input: string,
  options: MaskOptions = {}
): MaskResult {
  let workingText = input;
  const vault: Record<string, string> = {};
  const vaultCategories: Record<string, SecretCategory> = {};
  const valueToToken = new Map<string, string>();
  const secrets: MaskedSecret[] = [];
  const counters: Record<SecretCategory, number> = {
    EMAIL: 0,
    PHONE: 0,
    ACCOUNT: 0,
    ID_NUMBER: 0,
    MONEY: 0,
    PERSON: 0,
    COMPANY: 0,
    DOB: 0,
    ADDRESS: 0,
    SECRET_KEY: 0,
    CUSTOM: 0,
  };

  const generateCollisionSafeToken = (category: SecretCategory): string => {
    counters[category] += 1;
    let candidate = `[${category}_${counters[category]}]`;
    let collisionSuffix = 1;
    // Guarantee the token does not collide with literal text already in the input or vault
    while (
      input.includes(candidate) ||
      workingText.includes(candidate) ||
      candidate in vault
    ) {
      candidate = `[${category}_${counters[category]}_C${collisionSuffix}]`;
      collisionSuffix += 1;
    }
    return candidate;
  };

  const registerValue = (
    rawValue: string,
    category: SecretCategory,
    label: string
  ): string => {
    const trimmed = rawValue.trim();
    if (!trimmed || isTokenPlaceholder(trimmed)) return rawValue;
    const key = trimmed.toLowerCase();
    const existing = valueToToken.get(key);
    if (existing) return existing;

    const token = generateCollisionSafeToken(category);
    valueToToken.set(key, token);
    vault[token] = trimmed;
    vaultCategories[token] = category;
    secrets.push({
      token,
      category,
      original: trimmed,
      label,
    });
    return token;
  };

  // Layer 0: User-approved custom secrets / reviewed uncertain detections (longest first)
  const customTerms = (options.customSecrets ?? [])
    .map((s) => s.trim())
    .filter((s) => s.length >= 2 && !isTokenPlaceholder(s))
    .sort((a, b) => b.length - a.length);

  for (const term of customTerms) {
    if (workingText.toLowerCase().includes(term.toLowerCase())) {
      const token = registerValue(term, "CUSTOM", "User-Marked Secret");
      workingText = replaceSecondaryOccurrences(workingText, term, token);
    }
  }

  // Layer 1: Deterministic high-confidence pattern rules
  for (const rule of PATTERN_RULES) {
    if (rule.groupIndex) {
      workingText = workingText.replace(rule.regex, (fullMatch, captured) => {
        if (!captured || isTokenPlaceholder(captured) || captured.includes("[")) {
          return fullMatch;
        }
        const token = registerValue(captured, rule.category, rule.label);
        const idx = fullMatch.indexOf(captured);
        if (idx === -1) return fullMatch;
        return (
          fullMatch.slice(0, idx) + token + fullMatch.slice(idx + captured.length)
        );
      });
    } else {
      workingText = workingText.replace(rule.regex, (match) => {
        if (isTokenPlaceholder(match) || match.includes("[")) return match;
        return registerValue(match, rule.category, rule.label);
      });
    }
  }

  // Layer 2: Case-insensitive secondary propagation for detected names, companies, and custom terms
  for (const secret of secrets) {
    if (
      secret.category === "PERSON" ||
      secret.category === "COMPANY" ||
      secret.category === "CUSTOM"
    ) {
      workingText = replaceSecondaryOccurrences(
        workingText,
        secret.original,
        secret.token
      );
    }
  }

  // Layer 3: Uncertain detections for human-in-the-loop review
  const alreadyMasked = new Set(secrets.map((s) => s.original.toLowerCase()));
  const uncertainDetections = findUncertainDetections(
    workingText,
    alreadyMasked
  );

  const bytesProtected = secrets.reduce(
    (sum, item) => sum + new TextEncoder().encode(item.original).length,
    0
  );

  return {
    maskedText: workingText,
    secrets,
    vault,
    vaultCategories,
    uncertainDetections,
    bytesProtected,
  };
}

/**
 * Single-pass, collision-safe placeholder restoration.
 * Uses a callback replacer so `$` special replacement sequences (`$$`, `$&`, `$'`)
 * cannot corrupt output and multi-pass vault chaining is impossible.
 */
export function restoreSensitiveData(
  text: string,
  vault: Record<string, string>,
  options: { allowedTokens?: ReadonlySet<string> } = {}
): string {
  const keys = Object.keys(vault).filter(
    (k) => !options.allowedTokens || options.allowedTokens.has(k)
  );
  if (keys.length === 0) return text;

  // Sort longest keys first so prefixes never shadow longer tokens
  const sortedKeys = [...keys].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(sortedKeys.map(escapeRegex).join("|"), "g");
  return text.replace(pattern, (matchedToken) => vault[matchedToken] ?? matchedToken);
}

/**
 * Context-aware safe restoration that protects against cloud-generated or prompt-injected
 * placeholder references (e.g., blocking bank accounts/IDs from auto-restoring in outbound replies).
 */
export function restoreSensitiveDataSafe(
  text: string,
  maskResult: Pick<MaskResult, "vault" | "vaultCategories">,
  options: SafeRestoreOptions = {}
): SafeRestoreResult {
  const context = options.context ?? "display";
  const restoredSet = new Set<string>();
  const blockedSet = new Set<string>();
  const unknownSet = new Set<string>();

  const tokenRegex = /\[[A-Z_]+_\d+(?:_C\d+)?\]/g;
  const output = text.replace(tokenRegex, (matchedToken) => {
    if (!(matchedToken in maskResult.vault)) {
      unknownSet.add(matchedToken);
      return matchedToken;
    }

    if (options.allowedTokens && !options.allowedTokens.has(matchedToken)) {
      blockedSet.add(matchedToken);
      return matchedToken;
    }

    const category = maskResult.vaultCategories[matchedToken];
    if (
      context === "outbound_reply" &&
      category &&
      RESTRICTED_OUTBOUND_CATEGORIES.has(category)
    ) {
      blockedSet.add(matchedToken);
      return matchedToken;
    }

    restoredSet.add(matchedToken);
    return maskResult.vault[matchedToken];
  });

  return {
    text: output,
    restoredTokens: Array.from(restoredSet),
    blockedTokens: Array.from(blockedSet),
    unknownTokens: Array.from(unknownSet),
  };
}

const RESIDUAL_HIGH_RISK_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  {
    label: "email address",
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/,
  },
  { label: "US SSN", regex: /\b\d{3}-\d{2}-\d{4}\b/ },
  { label: "National ID / NRIC", regex: /\b\d{6}-\d{2}-\d{4}\b/ },
  {
    label: "credit card number",
    regex: /\b(?:\d{4}[-\s]\d{4}[-\s]\d{4}[-\s]\d{4}|\d{4}[-\s]\d{6}[-\s]\d{5})\b/,
  },
  {
    label: "IBAN",
    regex:
      /\b(?:[A-Z]{2}\d{2}(?:\s+[A-Z0-9]{4}){2,7}(?:\s+[A-Z0-9]{1,4})?|[A-Z]{2}\d{2}[A-Z0-9]{10,24})\b/,
  },
  {
    label: "API key or token",
    regex: /\b(?:AIza[0-9A-Za-z_-]{30,50}|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{30,})\b/,
  },
];

/**
 * Fail-closed privacy gate executed immediately before any cloud inference call.
 * Violations NEVER include raw secret values so logs and error messages remain leak-free.
 */
export function verifyPrivacyBeforeCloud(params: {
  maskedText: string;
  secrets: MaskedSecret[];
  hasUnredactedImage: boolean;
  targetIsCloud: boolean;
}): PrivacyGateResult {
  const violations: string[] = [];
  let rawPiiBytesDetected = 0;

  if (params.targetIsCloud && params.hasUnredactedImage) {
    violations.push(
      "Cloud upload blocked: original unredacted images cannot be transmitted to Cloud Gemini."
    );
    rawPiiBytesDetected += 1;
  }

  const lowerMasked = params.maskedText.toLowerCase();
  for (const secret of params.secrets) {
    if (secret.original.length >= 3) {
      const lowerOrig = secret.original.toLowerCase();
      if (lowerMasked.includes(lowerOrig)) {
        violations.push(
          `Masked payload still contains a detected ${secret.category} secret (${secret.token}).`
        );
        rawPiiBytesDetected += new TextEncoder().encode(secret.original).length;
      }
    }
  }

  for (const check of RESIDUAL_HIGH_RISK_PATTERNS) {
    const match = params.maskedText.match(check.regex);
    if (match) {
      violations.push(
        `Residual unmasked ${check.label} detected in outbound payload.`
      );
      rawPiiBytesDetected += new TextEncoder().encode(match[0]).length;
    }
  }

  return {
    passed: violations.length === 0,
    violations,
    rawPiiBytesDetected,
  };
}
