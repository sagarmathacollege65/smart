import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canMunicipalityOfficerTransition,
  canWardOfficerTransition,
  generateTrackingRef,
  mapInfrastructureToPrefill,
  summarizeApplications,
} from './citizenServicesLogic.ts';
import { DEMO_PREVIEW_APPLICATIONS } from '../data/citizenServicesCatalog.ts';

test('generateTrackingRef matches strict Firestore regex pattern', () => {
  const ref = generateTrackingRef(42, 'abc');
  assert.match(ref, /^IN-CS-[0-9]{4}-[A-Z0-9]{4,8}$/);
});

test('summarizeApplications counts total, pending, approved, and rejected accurately', () => {
  const summary = summarizeApplications(DEMO_PREVIEW_APPLICATIONS);
  assert.equal(summary.total, 2);
  assert.equal(summary.approved, 1);
  assert.equal(summary.pending, 1);
  assert.equal(summary.rejected, 0);
  assert.equal(summary.latestStatus, 'approved');
});

test('canWardOfficerTransition allows direct approval only for ward-level services', () => {
  assert.equal(canWardOfficerTransition('submitted', 'approved', false), true);
  assert.equal(canWardOfficerTransition('submitted', 'approved', true), false);
  assert.equal(canWardOfficerTransition('submitted', 'forwarded_to_municipality', true), true);
  assert.equal(canWardOfficerTransition('approved', 'correction_requested', false), false);
});

test('canMunicipalityOfficerTransition only allows decisions on forwarded applications', () => {
  assert.equal(canMunicipalityOfficerTransition('forwarded_to_municipality', 'approved'), true);
  assert.equal(canMunicipalityOfficerTransition('forwarded_to_municipality', 'rejected'), true);
  assert.equal(canMunicipalityOfficerTransition('submitted', 'approved'), false);
});

test('mapInfrastructureToPrefill maps road and toilet reports to grievances category', () => {
  const road = mapInfrastructureToPrefill({
    kind: 'road',
    locationLabel: 'Narayangadh – Butwal Widening Section',
    conditionLabel: 'Construction',
    note: 'Single-lane diversion',
  });
  assert.equal(road.categoryId, 'grievances');
  assert.equal(road.serviceId, 'road_damage');
  assert.equal(road.municipality, 'Butwal Sub-Metropolitan City');

  const toilet = mapInfrastructureToPrefill({
    kind: 'toilet',
    locationLabel: 'Traffic Chowk Public Toilet, Butwal',
    conditionLabel: 'Open',
    note: 'Needs cleaning',
  });
  assert.equal(toilet.serviceId, 'public_infra_complaint');
});
