export type LonLat = [number, number]; // [longitude, latitude]

export type PollutionBand = 'good' | 'normal' | 'polluted';

export interface NepalProvince {
  id: string;
  name: string;
  hubName: string;
  center: LonLat;
  aqi: number;
  pm25: number;
  pm10: number;
  humidity: number;
  windKmh: number;
  polygon: LonLat[];
}

export interface LocatedReading {
  lat: number;
  lon: number;
  provinceName: string;
  nearestPlace: string;
  aqi: number;
  pm25: number;
  pm10: number;
  humidity: number;
  windKmh: number;
  band: PollutionBand;
  source: 'gps' | 'map_click' | 'station';
}

export const NEPAL_BOUNDS = {
  minLon: 79.8,
  maxLon: 88.45,
  minLat: 26.15,
  maxLat: 30.65,
} as const;

export const SVG_WIDTH = 900;
export const SVG_HEIGHT = 460;

/**
 * Simplified 7-province polygons for Nepal using real [longitude, latitude]
 * coordinates so borders connect seamlessly with Nepal's east-west silhouette.
 */
export const NEPAL_PROVINCES: NepalProvince[] = [
  {
    id: 'sudurpashchim',
    name: 'Sudurpashchim',
    hubName: 'Dhangadhi',
    center: [80.72, 29.22],
    aqi: 66,
    pm25: 22,
    pm10: 46,
    humidity: 54,
    windKmh: 12,
    polygon: [
      [80.06, 30.18],
      [81.12, 30.22],
      [81.32, 29.38],
      [81.15, 28.48],
      [80.22, 28.62],
      [80.06, 28.92],
    ],
  },
  {
    id: 'karnali',
    name: 'Karnali',
    hubName: 'Surkhet / Jumla',
    center: [82.18, 29.34],
    aqi: 32,
    pm25: 9,
    pm10: 21,
    humidity: 60,
    windKmh: 15,
    polygon: [
      [81.12, 30.22],
      [81.55, 30.44],
      [82.45, 29.88],
      [83.18, 29.40],
      [83.02, 28.62],
      [82.05, 28.42],
      [81.15, 28.48],
      [81.32, 29.38],
    ],
  },
  {
    id: 'lumbini',
    name: 'Lumbini',
    hubName: 'Butwal / Lumbini',
    center: [82.62, 27.96],
    aqi: 84,
    pm25: 29,
    pm10: 59,
    humidity: 52,
    windKmh: 11,
    polygon: [
      [81.15, 28.48],
      [82.05, 28.42],
      [83.02, 28.62],
      [83.95, 28.05],
      [83.92, 27.32],
      [83.35, 27.45],
      [82.48, 27.72],
      [81.62, 27.95],
      [81.02, 28.28],
    ],
  },
  {
    id: 'gandaki',
    name: 'Gandaki',
    hubName: 'Pokhara',
    center: [84.08, 28.56],
    aqi: 44,
    pm25: 12,
    pm10: 28,
    humidity: 64,
    windKmh: 14,
    polygon: [
      [83.18, 29.40],
      [83.95, 29.32],
      [84.72, 28.72],
      [84.95, 28.02],
      [83.95, 28.05],
      [83.02, 28.62],
    ],
  },
  {
    id: 'bagmati',
    name: 'Bagmati',
    hubName: 'Kathmandu Valley',
    center: [85.62, 28.10],
    aqi: 142,
    pm25: 52,
    pm10: 94,
    humidity: 48,
    windKmh: 9,
    polygon: [
      [84.72, 28.72],
      [85.55, 28.35],
      [86.25, 28.18],
      [86.28, 27.25],
      [85.45, 27.18],
      [84.42, 27.36],
      [83.92, 27.32],
      [83.95, 28.05],
      [84.95, 28.02],
    ],
  },
  {
    id: 'madhesh',
    name: 'Madhesh',
    hubName: 'Birgunj / Janakpur',
    center: [85.62, 26.92],
    aqi: 124,
    pm25: 44,
    pm10: 81,
    humidity: 50,
    windKmh: 10,
    polygon: [
      [84.42, 27.36],
      [85.45, 27.18],
      [86.28, 27.25],
      [86.98, 26.92],
      [86.92, 26.52],
      [85.85, 26.72],
      [84.88, 27.01],
    ],
  },
  {
    id: 'koshi',
    name: 'Koshi',
    hubName: 'Biratnagar / Dharan',
    center: [87.25, 27.22],
    aqi: 88,
    pm25: 30,
    pm10: 61,
    humidity: 58,
    windKmh: 13,
    polygon: [
      [86.25, 28.18],
      [86.92, 27.98],
      [87.55, 27.82],
      [88.12, 27.78],
      [88.20, 27.25],
      [88.18, 26.68],
      [88.02, 26.36],
      [87.28, 26.42],
      [86.92, 26.52],
      [86.98, 26.92],
      [86.28, 27.25],
    ],
  },
];

export const MY_HOME_LOCATION = {
  id: 'butwal',
  name: 'Butwal, Lumbini',
  shortName: 'Butwal (My Location)',
  provinceId: 'lumbini',
  lat: 27.70,
  lon: 83.45,
} as const;

export const NEPAL_CITY_PINS: {
  id: string;
  name: string;
  provinceId: string;
  lonLat: LonLat;
  aqi: number;
  pm25: number;
  pm10: number;
}[] = [
  { id: 'kathmandu', name: 'Kathmandu', provinceId: 'bagmati', lonLat: [85.32, 27.71], aqi: 146, pm25: 55, pm10: 98 },
  { id: 'lalitpur', name: 'Lalitpur', provinceId: 'bagmati', lonLat: [85.32, 27.62], aqi: 128, pm25: 46, pm10: 84 },
  { id: 'pokhara', name: 'Pokhara', provinceId: 'gandaki', lonLat: [83.99, 28.21], aqi: 44, pm25: 12, pm10: 28 },
  { id: 'butwal', name: 'Butwal', provinceId: 'lumbini', lonLat: [83.45, 27.70], aqi: 86, pm25: 30, pm10: 60 },
  { id: 'birgunj', name: 'Birgunj', provinceId: 'madhesh', lonLat: [84.88, 27.01], aqi: 134, pm25: 49, pm10: 89 },
  { id: 'biratnagar', name: 'Biratnagar', provinceId: 'koshi', lonLat: [87.27, 26.48], aqi: 91, pm25: 31, pm10: 63 },
  { id: 'lumbini', name: 'Lumbini', provinceId: 'lumbini', lonLat: [83.28, 27.49], aqi: 78, pm25: 26, pm10: 54 },
  { id: 'jumla', name: 'Jumla', provinceId: 'karnali', lonLat: [82.18, 29.27], aqi: 29, pm25: 8, pm10: 19 },
  { id: 'dhangadhi', name: 'Dhangadhi', provinceId: 'sudurpashchim', lonLat: [80.59, 28.70], aqi: 68, pm25: 23, pm10: 47 },
];

export function projectLonLat(lon: number, lat: number): { x: number; y: number } {
  const x =
    ((lon - NEPAL_BOUNDS.minLon) / (NEPAL_BOUNDS.maxLon - NEPAL_BOUNDS.minLon)) *
    SVG_WIDTH;
  const y =
    ((NEPAL_BOUNDS.maxLat - lat) / (NEPAL_BOUNDS.maxLat - NEPAL_BOUNDS.minLat)) *
    SVG_HEIGHT;
  return { x, y };
}

export function unprojectSvgPoint(x: number, y: number): { lon: number; lat: number } {
  const lon =
    NEPAL_BOUNDS.minLon +
    (Math.max(0, Math.min(SVG_WIDTH, x)) / SVG_WIDTH) *
      (NEPAL_BOUNDS.maxLon - NEPAL_BOUNDS.minLon);
  const lat =
    NEPAL_BOUNDS.maxLat -
    (Math.max(0, Math.min(SVG_HEIGHT, y)) / SVG_HEIGHT) *
      (NEPAL_BOUNDS.maxLat - NEPAL_BOUNDS.minLat);
  return { lon: Number(lon.toFixed(4)), lat: Number(lat.toFixed(4)) };
}

export function polygonToSvgPoints(polygon: LonLat[]): string {
  return polygon
    .map(([lon, lat]) => {
      const pt = projectLonLat(lon, lat);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');
}

export function getPollutionBand(aqi: number): PollutionBand {
  if (aqi <= 50) return 'good';
  if (aqi <= 100) return 'normal';
  return 'polluted';
}

export function getBandLabel(band: PollutionBand): string {
  if (band === 'good') return 'Good';
  if (band === 'normal') return 'Normal';
  return 'Polluted';
}

/**
 * Clamp any lat/lon (e.g., user browsing from outside Nepal) cleanly inside
 * Nepal's geographic extent so we can always display a valid Nepal reference point.
 */
export function clampToNepal(lat: number, lon: number): { lat: number; lon: number; insideNepal: boolean } {
  const insideNepal =
    lat >= NEPAL_BOUNDS.minLat &&
    lat <= NEPAL_BOUNDS.maxLat &&
    lon >= NEPAL_BOUNDS.minLon &&
    lon <= NEPAL_BOUNDS.maxLon;

  return {
    lat: Number(Math.max(NEPAL_BOUNDS.minLat + 0.15, Math.min(NEPAL_BOUNDS.maxLat - 0.15, lat)).toFixed(4)),
    lon: Number(Math.max(NEPAL_BOUNDS.minLon + 0.2, Math.min(NEPAL_BOUNDS.maxLon - 0.2, lon)).toFixed(4)),
    insideNepal,
  };
}

/**
 * Computes interpolated AQI, PM2.5, PM10, humidity, wind, and nearest province/city
 * for ANY clicked or GPS coordinate on the Nepal map.
 */
export function sampleNepalLocation(
  lat: number,
  lon: number,
  source: LocatedReading['source'],
  preferredProvinceId?: string,
): LocatedReading {
  const clamped = clampToNepal(lat, lon);

  // Pick nearest province center (or explicit province if clicked directly on polygon).
  let nearestProvince = NEPAL_PROVINCES[0];
  let bestProvDist = Infinity;
  for (const prov of NEPAL_PROVINCES) {
    if (preferredProvinceId && prov.id === preferredProvinceId) {
      nearestProvince = prov;
      break;
    }
    const d = Math.hypot(clamped.lon - prov.center[0], clamped.lat - prov.center[1]);
    if (d < bestProvDist) {
      bestProvDist = d;
      nearestProvince = prov;
    }
  }

  // Pick nearest named city hub.
  let nearestCity = NEPAL_CITY_PINS[0];
  let bestCityDist = Infinity;
  for (const city of NEPAL_CITY_PINS) {
    const d = Math.hypot(clamped.lon - city.lonLat[0], clamped.lat - city.lonLat[1]);
    if (d < bestCityDist) {
      bestCityDist = d;
      nearestCity = city;
    }
  }

  // Inverse-distance weighted interpolation across all city pins for smooth values anywhere clicked.
  let wSum = 0;
  let aqiSum = 0;
  let pm25Sum = 0;
  let pm10Sum = 0;
  for (const pin of NEPAL_CITY_PINS) {
    const dist = Math.hypot(clamped.lon - pin.lonLat[0], clamped.lat - pin.lonLat[1]);
    const w = 1 / Math.pow(Math.max(0.08, dist), 2);
    wSum += w;
    aqiSum += pin.aqi * w;
    pm25Sum += pin.pm25 * w;
    pm10Sum += pin.pm10 * w;
  }

  const aqi = Math.round(aqiSum / wSum);
  const pm25 = Math.round(pm25Sum / wSum);
  const pm10 = Math.round(pm10Sum / wSum);

  return {
    lat: clamped.lat,
    lon: clamped.lon,
    provinceName: nearestProvince.name,
    nearestPlace:
      bestCityDist < 0.35 ? nearestCity.name : `Near ${nearestCity.name} (${nearestProvince.name})`,
    aqi,
    pm25,
    pm10,
    humidity: nearestProvince.humidity,
    windKmh: nearestProvince.windKmh,
    band: getPollutionBand(aqi),
    source,
  };
}

export function formatCoords(lat: number, lon: number): string {
  return `${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E`;
}
