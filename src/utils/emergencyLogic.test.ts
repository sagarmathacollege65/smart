import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getDistrictsForProvince,
  getMunicipalitiesForDistrict,
  getWardsForMunicipality,
} from '../data/nepalLocations.ts';
import {
  buildDirectionsUrl,
  calculateDistanceKm,
  findNearestEmergencyStation,
  formatEmergencyShareText,
} from './emergencyLogic.ts';

test('dependent Nepal location dropdown helpers cascade Province -> District -> Municipality -> Wards', () => {
  const lumbiniDistricts = getDistrictsForProvince('Lumbini Province');
  assert.ok(lumbiniDistricts.some((d) => d.name === 'Rupandehi'));

  const rupandehiMunis = getMunicipalitiesForDistrict('Lumbini Province', 'Rupandehi');
  assert.ok(rupandehiMunis.some((m) => m.name === 'Butwal Sub-Metropolitan City'));

  const butwalWards = getWardsForMunicipality(
    'Lumbini Province',
    'Rupandehi',
    'Butwal Sub-Metropolitan City',
  );
  assert.equal(butwalWards.length, 19);
  assert.equal(butwalWards[0], 'Ward 1');
  assert.equal(butwalWards[18], 'Ward 19');

  const ktmWards = getWardsForMunicipality(
    'Bagmati Province',
    'Kathmandu',
    'Kathmandu Metropolitan City',
  );
  assert.equal(ktmWards.length, 32);
});

test('calculateDistanceKm returns 0 for identical coords and accurate km between Butwal and Kathmandu', () => {
  assert.equal(calculateDistanceKm(27.7, 83.45, 27.7, 83.45), 0);
  const km = calculateDistanceKm(27.7006, 83.4484, 27.7172, 85.324);
  assert.ok(km > 175 && km < 195);
});

test('findNearestEmergencyStation selects closest Police, Ambulance, and Fire station with verified national numbers', () => {
  const police = findNearestEmergencyStation('police', 27.7006, 83.4484);
  const ambulance = findNearestEmergencyStation('ambulance', 27.7006, 83.4484);
  const fire = findNearestEmergencyStation('fire', 27.7006, 83.4484);

  assert.equal(police?.station.municipality, 'Butwal Sub-Metropolitan City');
  assert.equal(police?.station.phone, '100');
  assert.equal(ambulance?.station.phone, '102');
  assert.equal(fire?.station.phone, '101');
  assert.ok((police?.distanceKm ?? 99) < 5);
});

test('buildDirectionsUrl and formatEmergencyShareText generate valid links in EN and NE', () => {
  const url = buildDirectionsUrl(27.7019, 83.4614, 27.7006, 83.4484);
  assert.ok(url.includes('destination=27.7019%2C83.4614'));
  assert.ok(url.includes('origin=27.7006%2C83.4484'));

  const neText = formatEmergencyShareText({
    lat: 27.7006,
    lon: 83.4484,
    municipality: 'Butwal Sub-Metropolitan City',
    wardNumber: 'Ward 11',
    lang: 'ne',
  });
  assert.ok(neText.includes('आपतकालीन सहायता स्थान'));
  assert.ok(neText.includes('maps.google.com'));
});
