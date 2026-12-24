export interface PiiMaskResult {
  maskedText: string;
  redactedCount: number;
  breakdown: {
    emails: number;
    phones: number;
    accounts: number;
  };
}

/**
 * Masks sensitive PII (emails, phone numbers, and bank account numbers)
 * BEFORE any text or prompt is transmitted to the Gemini API.
 */
export function maskPII(input: string): PiiMaskResult {
  if (!input) {
    return {
      maskedText: "",
      redactedCount: 0,
      breakdown: { emails: 0, phones: 0, accounts: 0 },
    };
  }

  let maskedText = input;
  let emails = 0;
  let phones = 0;
  let accounts = 0;

  // 1. Mask email addresses
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
  maskedText = maskedText.replace(emailRegex, () => {
    emails += 1;
    return "[EMAIL_MASKED]";
  });

  // 2. Mask bank account numbers (contextual labels or 11-18 digit standalone numbers)
  // Avoids matching 15-char alphanumeric GSTINs (which contain letters) or 10-digit phones.
  const labeledAccountRegex =
    /\b(?:a\/c|acct|account|bank\s*ac|ac\s*no\.?|acc\s*no\.?)\s*[:#-]?\s*[A-Z0-9-]{8,20}\b/gi;
  maskedText = maskedText.replace(labeledAccountRegex, (match) => {
    accounts += 1;
    const prefix = match.split(/[:#-\s]+/)[0];
    return `${prefix}: [ACCOUNT_MASKED]`;
  });

  const standaloneAccountRegex = /\b\d{11,18}\b/g;
  maskedText = maskedText.replace(standaloneAccountRegex, () => {
    accounts += 1;
    return "[ACCOUNT_MASKED]";
  });

  // 3. Mask phone numbers (Indian +91/0-prefixed, international, or 10-digit mobile numbers)
  const phoneRegex =
    /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?)?\b[6-9]\d{9}\b|\+\d{1,3}[\s.-]?\d{3,5}[\s.-]?\d{3,5}[\s.-]?\d{2,5}\b/g;
  maskedText = maskedText.replace(phoneRegex, () => {
    phones += 1;
    return "[PHONE_MASKED]";
  });

  return {
    maskedText,
    redactedCount: emails + phones + accounts,
    breakdown: { emails, phones, accounts },
  };
}
