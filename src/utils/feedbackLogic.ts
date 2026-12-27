import type {
  CitizenFeedback,
  CityId,
  FeedbackCategory,
  FeedbackStatus,
} from '../types/civic.ts';

export interface FeedbackSummary {
  total: number;
  resolved: number;
  pending: number;
  inProgress: number;
  resolutionRatePct: number;
}

export interface FeedbackFilter {
  cityId: CityId | 'all';
  status: FeedbackStatus | 'all';
  category: FeedbackCategory | 'all';
}

export function summarizeFeedback(items: readonly CitizenFeedback[]): FeedbackSummary {
  const total = items.length;
  const resolved = items.filter((item) => item.status === 'resolved').length;
  const pending = items.filter((item) => item.status === 'pending').length;
  const inProgress = items.filter((item) => item.status === 'in_progress').length;
  const resolutionRatePct = total > 0 ? Math.round((resolved / total) * 100) : 0;

  return { total, resolved, pending, inProgress, resolutionRatePct };
}

export function filterFeedback(
  items: readonly CitizenFeedback[],
  filter: FeedbackFilter,
): CitizenFeedback[] {
  return items
    .filter((item) => {
      if (filter.cityId !== 'all' && item.cityId !== filter.cityId) return false;
      if (filter.status !== 'all' && item.status !== filter.status) return false;
      if (filter.category !== 'all' && item.category !== filter.category) return false;
      return true;
    })
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function formatReportCount(count: number): string {
  return `${count} total ${count === 1 ? 'report' : 'reports'}`;
}

export function validateNewFeedback(input: {
  title: string;
  details: string;
  reporterName: string;
}): { valid: true } | { valid: false; message: string } {
  if (input.title.trim().length < 5) {
    return { valid: false, message: 'Please enter a short headline (at least 5 characters).' };
  }
  if (input.details.trim().length < 12) {
    return { valid: false, message: 'Please add a brief description (at least 12 characters).' };
  }
  if (input.reporterName.trim().length < 2) {
    return { valid: false, message: 'Please enter your name or display label.' };
  }
  return { valid: true };
}
