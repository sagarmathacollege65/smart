import type { BottleDepositCounts, PayoutProviderId } from '../types/modules.ts';
import { validateNepalMobile } from './phoneAuth.ts';

export const BOTTLE_RATES = {
  pet_bottle: { label: 'PET Plastic Bottle', npr: 5, co2Kg: 0.08 },
  glass_bottle: { label: 'Glass Bottle', npr: 8, co2Kg: 0.14 },
  aluminum_can: { label: 'Aluminum Can', npr: 6, co2Kg: 0.11 },
} as const;

export function calculateDepositTotal(counts: BottleDepositCounts): {
  totalBottles: number;
  totalNpr: number;
  co2Kg: number;
} {
  const pet = Math.max(0, Math.floor(counts.pet_bottle || 0));
  const glass = Math.max(0, Math.floor(counts.glass_bottle || 0));
  const can = Math.max(0, Math.floor(counts.aluminum_can || 0));

  const totalBottles = pet + glass + can;
  const totalNpr =
    pet * BOTTLE_RATES.pet_bottle.npr +
    glass * BOTTLE_RATES.glass_bottle.npr +
    can * BOTTLE_RATES.aluminum_can.npr;
  const co2Kg = Number(
    (
      pet * BOTTLE_RATES.pet_bottle.co2Kg +
      glass * BOTTLE_RATES.glass_bottle.co2Kg +
      can * BOTTLE_RATES.aluminum_can.co2Kg
    ).toFixed(2),
  );

  return { totalBottles, totalNpr, co2Kg };
}

export function validatePayoutAccount(
  providerId: PayoutProviderId,
  rawAccount: string,
  bankName?: string,
): { valid: boolean; normalized: string; masked: string; error: string | null } {
  const trimmed = rawAccount.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: '',
      masked: '',
      error: 'Enter your wallet number or bank account number.',
    };
  }

  if (providerId === 'esewa' || providerId === 'khalti' || providerId === 'ime_pay') {
    const check = validateNepalMobile(trimmed);
    if (!check.valid) {
      return {
        valid: false,
        normalized: check.digits,
        masked: '',
        error: check.error ?? 'Enter a valid 10-digit Nepali wallet mobile number.',
      };
    }
    return {
      valid: true,
      normalized: check.digits,
      masked: `${check.digits.slice(0, 3)}-•••-${check.digits.slice(6)}`,
      error: null,
    };
  }

  if (providerId === 'connect_ips' || providerId === 'mobile_banking') {
    if (!bankName?.trim()) {
      return {
        valid: false,
        normalized: '',
        masked: '',
        error: 'Select your bank to continue.',
      };
    }
    const clean = trimmed.replace(/[^a-zA-Z0-9]/g, '');
    if (clean.length < 8 || clean.length > 20) {
      return {
        valid: false,
        normalized: clean,
        masked: '',
        error: 'Enter a valid account number (8–20 digits/characters).',
      };
    }
    const tail = clean.slice(-4);
    return {
      valid: true,
      normalized: clean,
      masked: `${bankName} ••••${tail}`,
      error: null,
    };
  }

  return { valid: false, normalized: '', masked: '', error: 'Select a payout method.' };
}

export function generatePayoutRef(existingCount: number): string {
  return `PAY-2026-${501 + existingCount}`;
}

export function generateMachineQrCode(machineCode: string): string {
  return `IN-RVM::${machineCode}::NP`;
}
