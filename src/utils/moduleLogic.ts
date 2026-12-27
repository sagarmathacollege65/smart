import { RECYCLING_MATERIALS } from '../data/moduleData.ts';
import type { RecyclingMaterialId } from '../types/modules.ts';

export interface AqiCategory {
  label: 'Good' | 'Moderate' | 'Sensitive' | 'Unhealthy';
  badgeClass: string;
  advice: string;
}

export function classifyAqi(aqi: number): AqiCategory {
  if (aqi <= 50) {
    return {
      label: 'Good',
      badgeClass: 'bg-[#0F766E] text-white',
      advice: 'Air quality is comfortable for outdoor commuting and exercise.',
    };
  }
  if (aqi <= 100) {
    return {
      label: 'Moderate',
      badgeClass: 'bg-[#F59E0B] text-[#0F172A]',
      advice: 'Acceptable air quality; unusually sensitive individuals should monitor symptoms.',
    };
  }
  if (aqi <= 150) {
    return {
      label: 'Sensitive',
      badgeClass: 'bg-[#F59E0B] text-[#0F172A]',
      advice: 'Children, older adults, and people with asthma should limit prolonged outdoor exertion.',
    };
  }
  return {
    label: 'Unhealthy',
    badgeClass: 'bg-[#0F172A] text-white',
    advice: 'Reduce outdoor activity and wear a well-fitted mask near busy roadways.',
  };
}

export function calculateRecyclingReward(
  materialId: RecyclingMaterialId,
  quantity: number,
): { coins: number; co2Kg: number } {
  const safeQty = Math.max(0, Math.floor(quantity));
  const mat = RECYCLING_MATERIALS.find((m) => m.id === materialId);
  if (!mat || safeQty === 0) {
    return { coins: 0, co2Kg: 0 };
  }
  return {
    coins: safeQty * mat.coinsPerUnit,
    co2Kg: Number((safeQty * mat.co2SavedKg).toFixed(2)),
  };
}

export function estimateVehicleReplacementSavings(
  dailyKm: number,
  petrolCostPerKm: number,
  evCostPerKm: number,
): { monthlySavings: number; yearlySavings: number } {
  const safeKm = Math.max(0, dailyKm);
  const diff = Math.max(0, petrolCostPerKm - evCostPerKm);
  const monthlySavings = Math.round(safeKm * 30 * diff);
  return { monthlySavings, yearlySavings: monthlySavings * 12 };
}

export function generateApplicationRef(existingCount: number): string {
  return `IN-2026-${1043 + existingCount}`;
}
