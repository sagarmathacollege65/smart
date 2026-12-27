import assert from 'node:assert/strict';
import test from 'node:test';
import {
  filterFeedback,
  formatReportCount,
  summarizeFeedback,
  validateNewFeedback,
} from './feedbackLogic.ts';
import type { CitizenFeedback } from '../types/civic.ts';

const SAMPLE: CitizenFeedback[] = [
  {
    id: '1',
    cityId: 'kathmandu',
    category: 'transit',
    title: 'Bus ETA update needed',
    details: 'Evening bus stop board freezes after rain.',
    reporterName: 'Asha',
    status: 'pending',
    votes: 10,
    createdAt: '2026-12-26T10:00:00.000Z',
  },
  {
    id: '2',
    cityId: 'pokhara',
    category: 'lighting',
    title: 'Solar lamp fixed',
    details: 'Streetlight replaced along ward path.',
    reporterName: 'Dipak',
    status: 'resolved',
    votes: 5,
    createdAt: '2026-12-26T12:00:00.000Z',
  },
  {
    id: '3',
    cityId: 'kathmandu',
    category: 'digital_services',
    title: 'Tax receipt font fix',
    details: 'PDF receipt formatting needs clean Unicode support.',
    reporterName: 'Mira',
    status: 'in_progress',
    votes: 7,
    createdAt: '2026-12-26T11:00:00.000Z',
  },
];

test('summarizeFeedback computes counts and resolution percentage', () => {
  assert.deepEqual(summarizeFeedback(SAMPLE), {
    total: 3,
    resolved: 1,
    pending: 1,
    inProgress: 1,
    resolutionRatePct: 33,
  });
  assert.equal(summarizeFeedback([]).resolutionRatePct, 0);
});

test('filterFeedback filters by city, status, category and sorts newest first', () => {
  const ktm = filterFeedback(SAMPLE, { cityId: 'kathmandu', status: 'all', category: 'all' });
  assert.equal(ktm.length, 2);
  assert.equal(ktm[0].id, '3');

  const resolvedOnly = filterFeedback(SAMPLE, {
    cityId: 'all',
    status: 'resolved',
    category: 'lighting',
  });
  assert.deepEqual(
    resolvedOnly.map((i) => i.id),
    ['2'],
  );
});

test('formatReportCount handles singular and plural grammar', () => {
  assert.equal(formatReportCount(1), '1 total report');
  assert.equal(formatReportCount(0), '0 total reports');
  assert.equal(formatReportCount(4), '4 total reports');
});

test('validateNewFeedback enforces minimum lengths', () => {
  assert.equal(
    validateNewFeedback({ title: 'Hi', details: 'Too short', reporterName: 'A' }).valid,
    false,
  );
  assert.equal(
    validateNewFeedback({
      title: 'Fix crosswalk lamp',
      details: 'The crosswalk lamp at Ward 3 junction has been out for two nights.',
      reporterName: 'Sujan',
    }).valid,
    true,
  );
});
