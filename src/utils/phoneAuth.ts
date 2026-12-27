export type NepalCarrier = 'Nepal Telecom (NTC)' | 'Ncell' | 'Smart Telecom';

export interface PhoneValidationResult {
  valid: boolean;
  digits: string;
  formatted: string;
  carrier: NepalCarrier | null;
  error: string | null;
}

const NTC_PREFIXES = new Set(['984', '985', '986', '974', '975', '976']);
const NCELL_PREFIXES = new Set(['980', '981', '982', '970']);
const SMART_PREFIXES = new Set(['961', '962', '988']);

/**
 * Strips non-digits and removes an optional leading country code (+977 / 977)
 * or domestic trunk zero when the caller pastes a full Nepali mobile number.
 */
export function normalizeNepalPhone(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00977') && digits.length >= 15) {
    digits = digits.slice(5);
  } else if (digits.startsWith('977') && digits.length >= 13) {
    digits = digits.slice(3);
  } else if (digits.startsWith('0') && digits.length === 11) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

/**
 * Detects the Nepali mobile operator from the first 3 digits of a 10-digit SIM number.
 */
export function detectNepalCarrier(digits: string): NepalCarrier | null {
  if (digits.length < 3) return null;
  const prefix = digits.slice(0, 3);
  if (NTC_PREFIXES.has(prefix)) return 'Nepal Telecom (NTC)';
  if (NCELL_PREFIXES.has(prefix)) return 'Ncell';
  if (SMART_PREFIXES.has(prefix)) return 'Smart Telecom';
  return null;
}

/**
 * Formats a normalized Nepali mobile number as `984-123-4567`.
 */
export function formatNepalPhone(raw: string): string {
  const digits = normalizeNepalPhone(raw);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
}

/**
 * Masks the middle three digits for display during OTP verification and in the header.
 */
export function maskNepalPhone(digits: string): string {
  const clean = normalizeNepalPhone(digits);
  if (clean.length !== 10) return `+977 ${clean}`;
  return `+977 ${clean.slice(0, 3)}-•••-${clean.slice(6, 10)}`;
}

/**
 * Validates that a Nepali SIM number is 10 digits and uses a recognized operator prefix.
 */
export function validateNepalMobile(raw: string): PhoneValidationResult {
  const digits = normalizeNepalPhone(raw);
  const carrier = detectNepalCarrier(digits);
  const formatted = formatNepalPhone(digits);

  if (digits.length === 0) {
    return {
      valid: false,
      digits,
      formatted,
      carrier: null,
      error: 'Enter your 10-digit Nepali SIM number.',
    };
  }

  if (digits.length >= 3 && !carrier) {
    return {
      valid: false,
      digits,
      formatted,
      carrier: null,
      error: 'Unrecognized Nepali mobile prefix. Use NTC (984/985/986/974/975/976), Ncell (980/981/982/970), or Smart (961/962/988).',
    };
  }

  if (digits.length !== 10) {
    return {
      valid: false,
      digits,
      formatted,
      carrier,
      error: `Enter all 10 digits (${digits.length}/10 entered).`,
    };
  }

  return {
    valid: true,
    digits,
    formatted,
    carrier,
    error: null,
  };
}

export function generateDemoOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function isValidOtpFormat(code: string): boolean {
  return /^\d{6}$/.test(code);
}
