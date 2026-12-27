import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateRecyclingReward,
  classifyAqi,
  estimateVehicleReplacementSavings,
  generateApplicationRef,
} from './moduleLogic.ts';

test('classifyAqi returns expected category bands', () => {
  assert.equal(classifyAqi(42).label, 'Good');
  assert.equal(classifyAqi(88).label, 'Moderate');
  assert.equal(classifyAqi(142).label, 'Sensitive');
  assert.equal(classifyAqi(185).label, 'Unhealthy');
});

test('calculateRecyclingReward computes coins and CO2 saved accurately', () => {
  assert.deepEqual(calculateRecyclingReward('pet_bottle', 10), {
    coins: 50,
    co2Kg: 0.8,
  });
  assert.deepEqual(calculateRecyclingReward('cardboard_kg', 2), {
    coins: 24,
    co2Kg: 0.9,
  });
  assert.deepEqual(calculateRecyclingReward('glass_bottle', -3), {
    coins: 0,
    co2Kg: 0,
  });
});

test('estimateVehicleReplacementSavings calculates monthly and yearly NPR savings', () => {
  assert.deepEqual(estimateVehicleReplacementSavings(20, 6, 1.5), {
    monthlySavings: 2700,
    yearlySavings: 32400,
  });
});

test('generateApplicationRef creates sequential reference IDs', () => {
  assert.equal(generateApplicationRef(0), 'IN-2026-1043');
  assert.equal(generateApplicationRef(2), 'IN-2026-1045');
});
