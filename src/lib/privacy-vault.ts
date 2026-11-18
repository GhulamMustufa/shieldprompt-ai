export type SecretCategory =
  | "EMAIL"
  | "PHONE"
  | "ACCOUNT"
  | "ID_NUMBER"
  | "MONEY"
  | "PERSON"
  | "COMPANY";

export interface MaskedSecret {
  token: string;
  category: SecretCategory;
  original: string;
  label: string;
}

export interface MaskResult {
  maskedText: string;
  secrets: MaskedSecret[];
  vault: Record<string, string>;
  bytesProtected: number;
}

interface PatternRule {
  category: SecretCategory;
  label: string;
  regex: RegExp;
  groupIndex?: number;
}

const PATTERN_RULES: PatternRule[] = [
  {
    category: "EMAIL",
    label: "Email Address",
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    category: "ACCOUNT",
    label: "Bank / Card Number",
    regex:
      /\b(?:IBAN[:\s]*)?(?:[A-Z]{2}\d{2}[A-Z0-9]{10,24}|\d{4}[-\s]\d{4}[-\s]\d{4}[-\s]\d{4}|\d{10,16})\b/g,
  },
  {
    category: "ID_NUMBER",
    label: "ID / Passport / SSN",
    regex:
      /\b(?:SSN[:\s]*\d{3}-\d{2}-\d{4}|(?:Passport|Patient\s*ID|IC|MRN|Tax\s*ID)[:\s#]*[A-Z0-9-]{5,16})\b/gi,
  },
  {
    category: "PHONE",
    label: "Phone Number",
    regex: /(?:\+\d{1,3}[\s-]?)?\(?\d{2,4}\)?[\s.-]\d{3,4}[\s.-]\d{3,4}\b/g,
  },
  {
    category: "MONEY",
    label: "Sensitive Amount",
    regex: /\$\d{1,3}(?:,\d{3})+(?:\.\d{2})?(?:\s*(?:USD|MYR|EUR|M|K|\/month|\/year))?/gi,
  },
  {
    category: "PERSON",
    label: "Person Name",
    regex:
      /(?:(?:Contractor|Client|Patient|Employee|Founder|Signed[ \t]+by|Name|Contact)[ \t]*:[ \t]*)([A-Z][a-z]+(?:[ \t]+[A-Z][a-z]+){1,2})/g,
    groupIndex: 1,
  },
  {
    category: "COMPANY",
    label: "Private Company",
    regex:
      /(?:(?:Company|Employer|Buyer|Target|Organization)[ \t]*:[ \t]*)([A-Z][A-Za-z0-9& \t]+(?:Inc\.|LLC|Ltd\.|Sdn[ \t]+Bhd|Corp\.|Labs|Technologies))/g,
    groupIndex: 1,
  },
];

/**
 * Runs 100% locally in memory to detect and replace private details with safe tokens.
 * Original values stay inside the returned vault and never leave the device.
 */
export function maskSensitiveData(input: string): MaskResult {
  let workingText = input;
  const vault: Record<string, string> = {};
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
  };

  const registerValue = (
    rawValue: string,
    category: SecretCategory,
    label: string
  ): string => {
    const trimmed = rawValue.trim();
    if (!trimmed) return rawValue;
    const existing = valueToToken.get(trimmed);
    if (existing) return existing;

    counters[category] += 1;
    const token = `[${category}_${counters[category]}]`;
    valueToToken.set(trimmed, token);
    vault[token] = trimmed;
    secrets.push({
      token,
      category,
      original: trimmed,
      label,
    });
    return token;
  };

  for (const rule of PATTERN_RULES) {
    if (rule.groupIndex) {
      workingText = workingText.replace(rule.regex, (fullMatch, captured) => {
        if (!captured || captured.startsWith("[")) return fullMatch;
        const token = registerValue(captured, rule.category, rule.label);
        return fullMatch.replace(captured, token);
      });
    } else {
      workingText = workingText.replace(rule.regex, (match) => {
        if (match.startsWith("[")) return match;
        return registerValue(match, rule.category, rule.label);
      });
    }
  }

  // Also replace secondary occurrences of any detected names/companies across the text
  for (const secret of secrets) {
    if (secret.category === "PERSON" || secret.category === "COMPANY") {
      const escaped = secret.original.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      workingText = workingText.replace(new RegExp(escaped, "g"), secret.token);
    }
  }

  const bytesProtected = secrets.reduce(
    (sum, item) => sum + new TextEncoder().encode(item.original).length,
    0
  );

  return {
    maskedText: workingText,
    secrets,
    vault,
    bytesProtected,
  };
}

/**
 * Restores masked placeholders locally on-device for user readability.
 */
export function restoreSensitiveData(
  text: string,
  vault: Record<string, string>
): string {
  let output = text;
  for (const [token, original] of Object.entries(vault)) {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    output = output.replace(new RegExp(escaped, "g"), original);
  }
  return output;
}
