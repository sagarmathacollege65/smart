import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampToNepal,
  formatCoords,
  getPollutionBand,
  projectLonLat,
  sampleNepalLocation,
  unprojectSvgPoint,
} from './nepalGeo.ts';

test('projectLonLat and unprojectSvgPoint round-trip accurately', () => {
  const pt = projectLonLat(85.32, 27.71);
  const back = unprojectSvgPoint(pt.x, pt.y);
  assert.ok(Math.abs(back.lon - 85.32) < 0.02);
  assert.ok(Math.abs(back.lat - 27.71) < 0.02);
});

test('getPollutionBand maps polluted (>100), normal (51-100), and good (<=50)', () => {
  assert.equal(getPollutionBand(142), 'polluted');
  assert.equal(getPollutionBand(84), 'normal');
  assert.equal(getPollutionBand(44), 'good');
});

test('sampleNepalLocation returns realistic interpolated AQI near Kathmandu and Pokhara', () => {
  const ktm = sampleNepalLocation(27.71, 85.32, 'map_click');
  assert.equal(ktm.nearestPlace, 'Kathmandu');
  assert.equal(ktm.band, 'polluted');
  assert.ok(ktm.aqi > 110);

  const pkr = sampleNepalLocation(28.21, 83.99, 'map_click');
  assert.equal(pkr.nearestPlace, 'Pokhara');
  assert.equal(pkr.band, 'good');
  assert.ok(pkr.aqi <= 50);
});

test('clampToNepal safely detects outside coordinates and formats labels', () => {
  const outside = clampToNepal(37.77, -122.41);
  assert.equal(outside.insideNepal, false);
  assert.equal(formatCoords(27.71, 85.32), '27.71°N, 85.32°E');
});
