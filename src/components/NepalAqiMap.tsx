import type { MouseEvent } from 'react';
import {
  formatCoords,
  getPollutionBand,
  MY_HOME_LOCATION,
  NEPAL_CITY_PINS,
  NEPAL_PROVINCES,
  polygonToSvgPoints,
  projectLonLat,
  SVG_HEIGHT,
  SVG_WIDTH,
  unprojectSvgPoint,
  type LocatedReading,
  type PollutionBand,
} from '../utils/nepalGeo.ts';

interface NepalAqiMapProps {
  selected: LocatedReading;
  darkMode?: boolean;
  onMapClick: (lat: number, lon: number, provinceId?: string) => void;
}

function getProvinceFill(band: PollutionBand, darkMode: boolean): string {
  if (band === 'polluted') {
    return darkMode ? 'rgba(239, 68, 68, 0.30)' : 'rgba(220, 38, 38, 0.22)';
  }
  if (band === 'normal') {
    return darkMode ? 'rgba(226, 232, 240, 0.16)' : 'rgba(241, 245, 249, 0.92)';
  }
  return darkMode ? 'rgba(34, 197, 94, 0.26)' : 'rgba(22, 163, 74, 0.20)';
}

function getProvinceStroke(band: PollutionBand, darkMode: boolean): string {
  if (band === 'polluted') {
    return darkMode ? 'rgba(248, 113, 113, 0.65)' : 'rgba(185, 28, 28, 0.45)';
  }
  if (band === 'normal') {
    return darkMode ? 'rgba(148, 163, 184, 0.48)' : 'rgba(148, 163, 184, 0.68)';
  }
  return darkMode ? 'rgba(74, 222, 128, 0.58)' : 'rgba(21, 128, 61, 0.45)';
}

function getMarkerColor(band: PollutionBand): string {
  if (band === 'polluted') return '#DC2626';
  if (band === 'normal') return '#64748B';
  return '#15803D';
}

export function NepalAqiMap({ selected, darkMode = false, onMapClick }: NepalAqiMapProps) {
  function handleSvgClick(e: MouseEvent<SVGSVGElement>, provinceId?: string) {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((e.clientX - rect.left) / rect.width) * SVG_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * SVG_HEIGHT;
    const coords = unprojectSvgPoint(x, y);
    onMapClick(coords.lat, coords.lon, provinceId);
  }

  const selectedPt = projectLonLat(selected.lon, selected.lat);
  const homePt = projectLonLat(MY_HOME_LOCATION.lon, MY_HOME_LOCATION.lat);
  const activePinColor = getMarkerColor(selected.band);

  return (
    <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Nepal Air Quality Map
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Click anywhere on the map to locate coordinates, AQI, and pollution details.
          </p>
        </div>

        {/* Clean faded legend */}
        <ul className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
          <li className="inline-flex items-center gap-1.5">
            <span
              className="w-3.5 h-3.5 rounded-sm border"
              style={{
                backgroundColor: getProvinceFill('polluted', darkMode),
                borderColor: getProvinceStroke('polluted', darkMode),
              }}
              aria-hidden="true"
            />
            <span>Polluted (101+)</span>
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span
              className="w-3.5 h-3.5 rounded-sm border"
              style={{
                backgroundColor: getProvinceFill('normal', darkMode),
                borderColor: getProvinceStroke('normal', darkMode),
              }}
              aria-hidden="true"
            />
            <span>Normal (51–100)</span>
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span
              className="w-3.5 h-3.5 rounded-sm border"
              style={{
                backgroundColor: getProvinceFill('good', darkMode),
                borderColor: getProvinceStroke('good', darkMode),
              }}
              aria-hidden="true"
            />
            <span>Good (0–50)</span>
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span
              className="w-3 h-3 rounded-full bg-[#1E40AF] ring-2 ring-[#1E40AF]/25"
              aria-hidden="true"
            />
            <span>My Location (Butwal)</span>
          </li>
        </ul>
      </div>

      {/* Interactive SVG Map of Nepal */}
      <div className="relative rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] overflow-hidden">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          role="img"
          aria-label="Interactive air quality map of Nepal showing polluted zones in faded red, normal zones in faded light, and good zones in faded green"
          onClick={(e) => handleSvgClick(e)}
          className="w-full h-auto block cursor-crosshair select-none"
        >
          {/* Subtle geographic graticule lines */}
          {[115, 230, 345].map((y) => (
            <line
              key={`lat-${y}`}
              x1={0}
              y1={y}
              x2={SVG_WIDTH}
              y2={y}
              stroke={darkMode ? '#1E293B' : '#E2E8F0'}
              strokeWidth={1}
              strokeDasharray="4 6"
            />
          ))}
          {[180, 360, 540, 720].map((x) => (
            <line
              key={`lon-${x}`}
              x1={x}
              y1={0}
              x2={x}
              y2={SVG_HEIGHT}
              stroke={darkMode ? '#1E293B' : '#E2E8F0'}
              strokeWidth={1}
              strokeDasharray="4 6"
            />
          ))}

          {/* 7 Province polygons colored with faded pollution bands */}
          {NEPAL_PROVINCES.map((prov) => {
            const band = getPollutionBand(prov.aqi);
            const isSelectedProv = selected.provinceName === prov.name;
            const center = projectLonLat(prov.center[0], prov.center[1]);
            const labelHalo = darkMode ? '#0B1120' : '#FFFFFF';
            return (
              <g key={prov.id}>
                <polygon
                  points={polygonToSvgPoints(prov.polygon)}
                  fill={getProvinceFill(band, darkMode)}
                  stroke={getProvinceStroke(band, darkMode)}
                  strokeWidth={isSelectedProv ? 2.4 : 1.3}
                  strokeLinejoin="round"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSvgClick(e.currentTarget.ownerSVGElement ? ({
                      ...e,
                      currentTarget: e.currentTarget.ownerSVGElement,
                    } as unknown as MouseEvent<SVGSVGElement>) : (e as unknown as MouseEvent<SVGSVGElement>), prov.id);
                  }}
                />
                <text
                  x={center.x}
                  y={center.y - 4}
                  textAnchor="middle"
                  className="pointer-events-none"
                  fill={darkMode ? '#CBD5E1' : '#334155'}
                  stroke={labelHalo}
                  strokeWidth={3}
                  strokeLinejoin="round"
                  paintOrder="stroke fill"
                  fontSize={12}
                  fontWeight={600}
                  opacity={0.85}
                >
                  {prov.name}
                </text>
              </g>
            );
          })}

          {/* Major city reference dots */}
          {NEPAL_CITY_PINS.map((city) => {
            const pt = projectLonLat(city.lonLat[0], city.lonLat[1]);
            const band = getPollutionBand(city.aqi);
            const labelHalo = darkMode ? '#0B1120' : '#FFFFFF';
            const isHome = city.id === MY_HOME_LOCATION.id;
            const labelCfg: { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' } =
              city.id === 'kathmandu'
                ? { dx: 11, dy: -2, anchor: 'start' }
                : city.id === 'lalitpur'
                  ? { dx: 0, dy: 20, anchor: 'middle' }
                  : city.id === 'pokhara'
                    ? { dx: 10, dy: 3, anchor: 'start' }
                    : city.id === 'butwal'
                      ? { dx: 0, dy: -19, anchor: 'middle' }
                      : city.id === 'lumbini'
                        ? { dx: -8, dy: 16, anchor: 'end' }
                        : { dx: 0, dy: 16, anchor: 'middle' };
            return (
              <g
                key={city.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onMapClick(city.lonLat[1], city.lonLat[0], city.provinceId);
                }}
                className="cursor-pointer"
              >
                {isHome && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={11}
                    fill="#1E40AF"
                    fillOpacity={0.18}
                    stroke="#1E40AF"
                    strokeWidth={1.5}
                    strokeDasharray="3 2"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHome ? 6 : 5.5}
                  fill={isHome ? '#1E40AF' : getMarkerColor(band)}
                  fillOpacity={isHome ? 1 : 0.78}
                  stroke="#FFFFFF"
                  strokeWidth={1.7}
                />
                <text
                  x={pt.x + labelCfg.dx}
                  y={pt.y + labelCfg.dy}
                  textAnchor={labelCfg.anchor}
                  fill={isHome ? (darkMode ? '#93C5FD' : '#1E40AF') : darkMode ? '#F1F5F9' : '#0F172A'}
                  stroke={labelHalo}
                  strokeWidth={3.5}
                  strokeLinejoin="round"
                  paintOrder="stroke fill"
                  fontSize={isHome ? 11 : 10.5}
                  fontWeight={isHome ? 700 : 600}
                >
                  {isHome ? 'Butwal (My Location)' : city.name}
                </text>
              </g>
            );
          })}

          {/* Subtle persistent home ring reference when another spot is selected */}
          {Math.hypot(selectedPt.x - homePt.x, selectedPt.y - homePt.y) > 4 && (
            <circle
              cx={homePt.x}
              cy={homePt.y}
              r={15}
              fill="none"
              stroke={darkMode ? '#60A5FA' : '#1E40AF'}
              strokeWidth={1}
              strokeOpacity={0.45}
              className="pointer-events-none"
            />
          )}

          {/* Active crosshair pin for clicked / GPS location */}
          <g className="pointer-events-none">
            <circle
              cx={selectedPt.x}
              cy={selectedPt.y}
              r={14}
              fill={activePinColor}
              fillOpacity={0.18}
              stroke={activePinColor}
              strokeWidth={1.5}
            />
            <circle
              cx={selectedPt.x}
              cy={selectedPt.y}
              r={6}
              fill={activePinColor}
              stroke="#FFFFFF"
              strokeWidth={2}
            />
          </g>
        </svg>

        <div className="px-3.5 py-2 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-white/90 dark:bg-[#0F172A]/90 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
          <span>
            Selected: <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{selected.nearestPlace}</strong> ({formatCoords(selected.lat, selected.lon)})
          </span>
          <span>My Location pinned at Butwal, Lumbini · Illustrative demo AQI</span>
        </div>
      </div>
    </div>
  );
}
