import assert from 'node:assert/strict';
import test from 'node:test';
import {
  detectNepalCarrier,
  formatNepalPhone,
  isValidOtpFormat,
  maskNepalPhone,
  normalizeNepalPhone,
  validateNepalMobile,
} from './phoneAuth.ts';

test('normalizeNepalPhone strips formatting and optional +977 / 0 prefix', () => {
  assert.equal(normalizeNepalPhone('+977 984-123-4567'), '9841234567');
  assert.equal(normalizeNepalPhone('9779801234567'), '9801234567');
  assert.equal(normalizeNepalPhone('09861234567'), '9861234567');
  assert.equal(normalizeNepalPhone('9841234567'), '9841234567');
});

test('detectNepalCarrier identifies NTC, Ncell, and Smart prefixes', () => {
  assert.equal(detectNepalCarrier('9841234567'), 'Nepal Telecom (NTC)');
  assert.equal(detectNepalCarrier('9761234567'), 'Nepal Telecom (NTC)');
  assert.equal(detectNepalCarrier('9801234567'), 'Ncell');
  assert.equal(detectNepalCarrier('9701234567'), 'Ncell');
  assert.equal(detectNepalCarrier('9611234567'), 'Smart Telecom');
  assert.equal(detectNepalCarrier('9121234567'), null);
});

test('validateNepalMobile enforces valid prefix and exactly 10 digits', () => {
  const ok = validateNepalMobile('+977 9841234567');
  assert.equal(ok.valid, true);
  assert.equal(ok.carrier, 'Nepal Telecom (NTC)');
  assert.equal(ok.formatted, '984-123-4567');

  const short = validateNepalMobile('984123');
  assert.equal(short.valid, false);
  assert.match(short.error ?? '', /6\/10/);

  const badPrefix = validateNepalMobile('9121234567');
  assert.equal(badPrefix.valid, false);
  assert.match(badPrefix.error ?? '', /Unrecognized/);
});

test('formatNepalPhone and maskNepalPhone format cleanly', () => {
  assert.equal(formatNepalPhone('9801234567'), '980-123-4567');
  assert.equal(formatNepalPhone('9801'), '980-1');
  assert.equal(maskNepalPhone('9801234567'), '+977 980-•••-4567');
});

test('isValidOtpFormat checks exactly 6 numeric digits', () => {
  assert.equal(isValidOtpFormat('123456'), true);
  assert.equal(isValidOtpFormat('12345'), false);
  assert.equal(isValidOtpFormat('12a456'), false);
});
