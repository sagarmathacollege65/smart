import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateParkingFee,
  formatDuration,
  generateParkingQrCode,
  validateNumberPlate,
  validateSlotNumber,
} from './parkingLogic.ts';

test('calculateParkingFee keeps first 2 hours completely free', () => {
  const start = calculateParkingFee(0);
  assert.equal(start.isFree, true);
  assert.equal(start.totalNpr, 0);
  assert.equal(start.freeRemainingSeconds, 7200);

  const exactTwoHrs = calculateParkingFee(120 * 60 * 1000);
  assert.equal(exactTwoHrs.isFree, true);
  assert.equal(exactTwoHrs.totalNpr, 0);
  assert.equal(exactTwoHrs.freeRemainingSeconds, 0);
});

test('calculateParkingFee charges NPR 10 per started hour after 2 hours', () => {
  const twoHrsOneMin = calculateParkingFee(121 * 60 * 1000);
  assert.equal(twoHrsOneMin.isFree, false);
  assert.equal(twoHrsOneMin.billableHours, 1);
  assert.equal(twoHrsOneMin.totalNpr, 10);

  const threeHrsExact = calculateParkingFee(180 * 60 * 1000);
  assert.equal(threeHrsExact.billableHours, 1);
  assert.equal(threeHrsExact.totalNpr, 10);

  const threeHrsTwoMin = calculateParkingFee(182 * 60 * 1000);
  assert.equal(threeHrsTwoMin.billableHours, 2);
  assert.equal(threeHrsTwoMin.totalNpr, 20);
});

test('formatDuration outputs HH:MM:SS cleanly', () => {
  assert.equal(formatDuration(0), '00:00:00');
  assert.equal(formatDuration(7200), '02:00:00');
  assert.equal(formatDuration(3665), '01:01:05');
});

test('plate, slot validation, and QR code formatting work properly', () => {
  assert.equal(validateNumberPlate('Lu 1 Pa 4521').valid, true);
  assert.equal(validateNumberPlate('ab').valid, false);
  assert.equal(validateSlotNumber('b-14').cleaned, 'B-14');
  assert.equal(validateSlotNumber('').valid, false);
  assert.equal(generateParkingQrCode('PK-BTW-01'), 'IN-PRK::PK-BTW-01::NP');
});
