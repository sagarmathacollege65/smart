import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDepositTotal,
  generateMachineQrCode,
  generatePayoutRef,
  validatePayoutAccount,
} from './bottleLogic.ts';

test('calculateDepositTotal computes total bottles, NPR, and CO2 avoided', () => {
  const res = calculateDepositTotal({ pet_bottle: 4, glass_bottle: 2, aluminum_can: 3 });
  assert.equal(res.totalBottles, 9);
  assert.equal(res.totalNpr, 4 * 5 + 2 * 8 + 3 * 6);
  assert.equal(res.co2Kg, Number((4 * 0.08 + 2 * 0.14 + 3 * 0.11).toFixed(2)));
});

test('validatePayoutAccount validates eSewa/Khalti/IME Pay mobile numbers', () => {
  assert.equal(validatePayoutAccount('esewa', '9841234567').valid, true);
  assert.equal(validatePayoutAccount('khalti', '9801234567').valid, true);
  assert.equal(validatePayoutAccount('ime_pay', '12345').valid, false);
});

test('validatePayoutAccount requires bank selection and 8-20 char account for banking', () => {
  assert.equal(validatePayoutAccount('connect_ips', '012345678901', '').valid, false);
  const ok = validatePayoutAccount('mobile_banking', '04500123456789', 'Nabil Bank');
  assert.equal(ok.valid, true);
  assert.equal(ok.masked, 'Nabil Bank ••••6789');
});

test('generatePayoutRef and generateMachineQrCode produce deterministic identifiers', () => {
  assert.equal(generatePayoutRef(0), 'PAY-2026-501');
  assert.equal(generatePayoutRef(3), 'PAY-2026-504');
  assert.equal(generateMachineQrCode('RVM-BTW-01'), 'IN-RVM::RVM-BTW-01::NP');
});
