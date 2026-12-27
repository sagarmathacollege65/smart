import test from 'node:test';
import assert from 'node:assert/strict';
import { addReportPoints, getCivicRank, REPORT_POINTS_PER_SUBMISSION } from './civicPoints.ts';

test('addReportPoints increments civic points accurately', () => {
  assert.equal(addReportPoints(0), REPORT_POINTS_PER_SUBMISSION);
  assert.equal(addReportPoints(20, 10), 30);
  assert.equal(addReportPoints(-5, 10), 10);
});

test('getCivicRank maps point thresholds cleanly', () => {
  assert.equal(getCivicRank(0), 'New Citizen');
  assert.equal(getCivicRank(29), 'New Citizen');
  assert.equal(getCivicRank(30), 'Active Reporter');
  assert.equal(getCivicRank(80), 'Civic Champion');
});
