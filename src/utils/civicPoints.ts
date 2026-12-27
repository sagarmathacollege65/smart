export const REPORT_POINTS_PER_SUBMISSION = 10;

export function getCivicRank(points: number): string {
  if (points >= 80) return 'Civic Champion';
  if (points >= 30) return 'Active Reporter';
  return 'New Citizen';
}

export function addReportPoints(currentPoints: number, bonus: number = REPORT_POINTS_PER_SUBMISSION): number {
  const safeCurrent = Math.max(0, Math.floor(currentPoints || 0));
  const safeBonus = Math.max(0, Math.floor(bonus));
  return safeCurrent + safeBonus;
}
