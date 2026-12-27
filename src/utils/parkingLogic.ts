export const FREE_PARKING_MINUTES = 120; // First 2 hours free
export const HOURLY_RATE_NPR = 10; // NPR 10 per hour after 2 hours

export interface ParkingFeeBreakdown {
  elapsedSeconds: number;
  freeRemainingSeconds: number;
  overtimeSeconds: number;
  billableHours: number;
  totalNpr: number;
  isFree: boolean;
}

/**
 * Computes parking fee strictly per the rule:
 * - First 2 hours (7200 seconds) are free (NPR 0).
 * - After 2 hours, each started hour costs NPR 10.
 */
export function calculateParkingFee(elapsedMs: number): ParkingFeeBreakdown {
  const safeMs = Math.max(0, elapsedMs);
  const elapsedSeconds = Math.floor(safeMs / 1000);
  const freeLimitSeconds = FREE_PARKING_MINUTES * 60;

  if (elapsedSeconds <= freeLimitSeconds) {
    return {
      elapsedSeconds,
      freeRemainingSeconds: freeLimitSeconds - elapsedSeconds,
      overtimeSeconds: 0,
      billableHours: 0,
      totalNpr: 0,
      isFree: true,
    };
  }

  const overtimeSeconds = elapsedSeconds - freeLimitSeconds;
  const billableHours = Math.ceil(overtimeSeconds / 3600);
  return {
    elapsedSeconds,
    freeRemainingSeconds: 0,
    overtimeSeconds,
    billableHours,
    totalNpr: billableHours * HOURLY_RATE_NPR,
    isFree: false,
  };
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export function formatShortDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return `${safe}s`;
}

export function validateNumberPlate(raw: string): { valid: boolean; cleaned: string; error: string | null } {
  const cleaned = raw.trim().replace(/\s+/g, ' ').toUpperCase();
  if (cleaned.length < 4) {
    return {
      valid: false,
      cleaned,
      error: 'Enter your vehicle number plate (e.g., Lu 1 Pa 4521).',
    };
  }
  return { valid: true, cleaned, error: null };
}

export function validateSlotNumber(raw: string): { valid: boolean; cleaned: string; error: string | null } {
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned || cleaned.length > 10) {
    return {
      valid: false,
      cleaned,
      error: 'Enter or select your assigned parking slot number (e.g., B-14).',
    };
  }
  return { valid: true, cleaned, error: null };
}

export function generateParkingQrCode(lotCode: string): string {
  return `IN-PRK::${lotCode}::NP`;
}

export function generateParkingReceiptId(existingCount: number): string {
  return `PRK-2026-${301 + existingCount}`;
}
