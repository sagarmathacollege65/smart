import {
  EMERGENCY_STATIONS,
  type EmergencyServiceType,
  type EmergencyStation,
} from '../data/emergencyServices.ts';

export interface NearestEmergencyResult {
  station: EmergencyStation;
  distanceKm: number;
}

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

export function findNearestEmergencyStation(
  type: EmergencyServiceType,
  lat: number,
  lon: number,
  stations: readonly EmergencyStation[] = EMERGENCY_STATIONS,
): NearestEmergencyResult | null {
  const matches = stations.filter((s) => s.type === type);
  if (matches.length === 0) return null;

  let best = matches[0];
  let bestDist = calculateDistanceKm(lat, lon, best.lat, best.lon);

  for (let i = 1; i < matches.length; i += 1) {
    const d = calculateDistanceKm(lat, lon, matches[i].lat, matches[i].lon);
    if (d < bestDist) {
      best = matches[i];
      bestDist = d;
    }
  }
  return { station: best, distanceKm: bestDist };
}

export function buildDirectionsUrl(
  destLat: number,
  destLon: number,
  originLat?: number,
  originLon?: number,
): string {
  const params = new URLSearchParams({
    api: '1',
    destination: `${destLat},${destLon}`,
    travelmode: 'driving',
  });
  if (typeof originLat === 'number' && typeof originLon === 'number') {
    params.set('origin', `${originLat},${originLon}`);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function buildMapSearchUrl(lat: number, lon: number, label: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lon} (${label})`)}`;
}

export function formatEmergencyShareText(input: {
  lat: number;
  lon: number;
  municipality?: string;
  wardNumber?: string;
  lang: 'en' | 'ne';
}): string {
  const mapUrl = `https://maps.google.com/?q=${input.lat.toFixed(5)},${input.lon.toFixed(5)}`;
  const area = [input.municipality, input.wardNumber].filter(Boolean).join(', ');
  if (input.lang === 'ne') {
    return `आपतकालीन सहायता स्थान: ${area || 'नेपाल'}। GPS: ${input.lat.toFixed(5)}, ${input.lon.toFixed(5)}। नक्सा: ${mapUrl}`;
  }
  return `Emergency location share: ${area || 'Nepal'}. GPS: ${input.lat.toFixed(5)}, ${input.lon.toFixed(5)}. Map: ${mapUrl}`;
}
