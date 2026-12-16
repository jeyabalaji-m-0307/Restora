/**
 * ============================================================================
 * RESTORA INDIA-READY E.164 MOBILE VALIDATOR & COUNTRY CODE NORMALIZER
 * (src/lib/indianPhone.ts)
 * ============================================================================
 * Supports India (+91) 10-digit mobile numbers as default while allowing
 * future international country codes without double-prefix bugs.
 * ============================================================================
 */

export interface CountryCallingCodeOption {
  code: string;
  country: string;
  label: string;
  minDigits: number;
  maxDigits: number;
}

export const COUNTRY_CALLING_CODES: CountryCallingCodeOption[] = [
  { code: '+91', country: 'IN', label: 'India (+91)', minDigits: 10, maxDigits: 10 },
  { code: '+1', country: 'US', label: 'United States / Canada (+1)', minDigits: 10, maxDigits: 10 },
  { code: '+44', country: 'GB', label: 'United Kingdom (+44)', minDigits: 10, maxDigits: 10 },
  { code: '+971', country: 'AE', label: 'UAE (+971)', minDigits: 9, maxDigits: 9 },
  { code: '+65', country: 'SG', label: 'Singapore (+65)', minDigits: 8, maxDigits: 8 },
];

export interface PhoneValidationResult {
  valid: boolean;
  e164: string | null;
  nationalNumber: string;
  error: string | null;
}

/**
 * Splits an existing stored phone number (+919876543210 or 9876543210) into
 * `{ countryCode, nationalNumber }` for pre-filling UI controls cleanly.
 */
export function splitPhoneCountryCode(rawPhone: string | null | undefined): {
  countryCode: string;
  nationalNumber: string;
} {
  const trimmed = (rawPhone ?? '').trim();
  if (!trimmed) return { countryCode: '+91', nationalNumber: '' };

  for (const opt of COUNTRY_CALLING_CODES) {
    if (trimmed.startsWith(opt.code)) {
      return {
        countryCode: opt.code,
        nationalNumber: trimmed.slice(opt.code.length).replace(/[^\d]/g, ''),
      };
    }
  }
  const digits = trimmed.replace(/[^\d]/g, '');
  if (digits.startsWith('91') && digits.length === 12) {
    return { countryCode: '+91', nationalNumber: digits.slice(2) };
  }
  return { countryCode: '+91', nationalNumber: digits };
}

/**
 * Validates and normalizes a mobile number into canonical E.164 format
 * (`+919876543210`). Prevents double `+91` prefixing and rejects letters.
 */
export function normalizeToE164Phone(
  rawInput: string,
  countryCode = '+91'
): PhoneValidationResult {
  const cleanCode = countryCode.startsWith('+') ? countryCode.trim() : `+${countryCode.trim()}`;
  const raw = rawInput.trim();

  if (!raw) {
    return {
      valid: false,
      e164: null,
      nationalNumber: '',
      error: 'Mobile number is required.',
    };
  }

  // Reject any alphabetic characters explicitly
  if (/[a-zA-Z]/.test(raw)) {
    return {
      valid: false,
      e164: null,
      nationalNumber: '',
      error: 'Mobile number must contain digits only (no letters).',
    };
  }

  let digits = raw.replace(/[\s\-()]/g, '');
  if (digits.startsWith('+')) {
    const codeDigits = cleanCode.slice(1);
    if (digits.startsWith(cleanCode)) {
      digits = digits.slice(cleanCode.length);
    } else if (digits.startsWith(`+${codeDigits}`)) {
      digits = digits.slice(codeDigits.length + 1);
    } else {
      // Explicit full international E.164 supplied
      const intl = digits.replace(/[^\d]/g, '');
      if (intl.length >= 8 && intl.length <= 15) {
        return { valid: true, e164: `+${intl}`, nationalNumber: intl, error: null };
      }
      return {
        valid: false,
        e164: null,
        nationalNumber: '',
        error: 'Enter a valid mobile number.',
      };
    }
  }

  digits = digits.replace(/[^\d]/g, '');

  if (cleanCode === '+91') {
    // Strip single leading country prefix or trunk 0 only if user pasted +91/091/0 before 10 digits
    if (digits.startsWith('91') && digits.length === 12) {
      digits = digits.slice(2);
    } else if (digits.startsWith('0') && digits.length === 11) {
      digits = digits.slice(1);
    }

    if (digits.length !== 10) {
      return {
        valid: false,
        e164: null,
        nationalNumber: digits,
        error: 'Indian mobile number must be exactly 10 digits.',
      };
    }

    if (!/^[6-9]\d{9}$/.test(digits)) {
      return {
        valid: false,
        e164: null,
        nationalNumber: digits,
        error: 'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
      };
    }

    return {
      valid: true,
      e164: `+91${digits}`,
      nationalNumber: digits,
      error: null,
    };
  }

  const preset = COUNTRY_CALLING_CODES.find((c) => c.code === cleanCode);
  const minD = preset?.minDigits ?? 7;
  const maxD = preset?.maxDigits ?? 14;
  if (digits.length < minD || digits.length > maxD) {
    return {
      valid: false,
      e164: null,
      nationalNumber: digits,
      error: `Enter a valid ${minD}–${maxD} digit mobile number for ${cleanCode}.`,
    };
  }

  return {
    valid: true,
    e164: `${cleanCode}${digits}`,
    nationalNumber: digits,
    error: null,
  };
}
