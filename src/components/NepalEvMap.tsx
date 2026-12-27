import { useState } from 'react';
import { BatteryCharging, CheckCircle2, MapPin, Zap } from 'lucide-react';
import {
  EV_HIGHWAY_LINKS,
  type NationalEvCharger,
} from '../data/evChargers.ts';
import {
  MY_HOME_LOCATION,
  NEPAL_PROVINCES,
  polygonToSvgPoints,
  projectLonLat,
  SVG_HEIGHT,
  SVG_WIDTH,
} from '../utils/nepalGeo.ts';

interface NepalEvMapProps {
  chargers: NationalEvCharger[];
  selectedId: string;
  provinceFilter: string;
  darkMode?: boolean;
  onSelectCharger: (id: string) => void;
}

const MAJOR_LABELS = new Set([
  'Butwal',
  'Kathmandu',
  'Pokhara',
  'Bharatpur',
  'Birgunj',
  'Janakpur',
  'Biratnagar',
  'Birtamode',
  'Nepalgunj',
  'Surkhet',
  'Jumla',
  'Dhangadhi',
  'Mahendranagar',
]);

export function NepalEvMap({
  chargers,
  selectedId,
  provinceFilter,
  darkMode = false,
  onSelectCharger,
}: NepalEvMapProps) {
  const [reservedId, setReservedId] = useState<string | null>(null);

  const labelHalo = darkMode ? '#0B1120' : '#FFFFFF';
  const selected = chargers.find((c) => c.id === selectedId) ?? chargers[0];
  const homePt = projectLonLat(MY_HOME_LOCATION.lon, MY_HOME_LOCATION.lat);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Full Nepal Blue-Dot EV Map */}
      <div className="xl:col-span-8 bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Nepal EV Charging Network Map
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {chargers.length} clickable charging points across all 7 provinces &amp; major highways.
            </p>
          </div>

          <ul className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
            <li className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#2563EB] ring-2 ring-[#2563EB]/25" aria-hidden="true" />
              <span>EV Station ({chargers.length})</span>
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#1E40AF] ring-2 ring-[#1E40AF]/30 border border-white" aria-hidden="true" />
              <span>My Location (Butwal)</span>
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#F59E0B]" aria-hidden="true" />
              <span>Busy</span>
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] overflow-hidden">
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            role="img"
            aria-label={`Interactive Nepal EV charging map with ${chargers.length} blue station markers across all seven provinces`}
            className="w-full h-auto block select-none"
          >
            {/* Subtle graticule */}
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

            {/* 7 Provinces */}
            {NEPAL_PROVINCES.map((prov) => {
              const center = projectLonLat(prov.center[0], prov.center[1]);
              const isActive =
                provinceFilter === prov.id ||
                (provinceFilter === 'all' && selected?.provinceId === prov.id);
              return (
                <g key={prov.id}>
                  <polygon
                    points={polygonToSvgPoints(prov.polygon)}
                    fill={
                      isActive
                        ? darkMode
                          ? 'rgba(37, 99, 235, 0.22)'
                          : 'rgba(37, 99, 235, 0.08)'
                        : darkMode
                          ? 'rgba(226, 232, 240, 0.06)'
                          : 'rgba(241, 245, 249, 0.88)'
                    }
                    stroke={
                      isActive
                        ? darkMode
                          ? 'rgba(96, 165, 250, 0.65)'
                          : 'rgba(37, 99, 235, 0.42)'
                        : darkMode
                          ? 'rgba(148, 163, 184, 0.32)'
                          : 'rgba(148, 163, 184, 0.62)'
                    }
                    strokeWidth={isActive ? 1.9 : 1.1}
                    strokeLinejoin="round"
                  />
                  <text
                    x={center.x}
                    y={center.y - 4}
                    textAnchor="middle"
                    className="pointer-events-none"
                    fill={darkMode ? '#94A3B8' : '#64748B'}
                    stroke={labelHalo}
                    strokeWidth={2.5}
                    strokeLinejoin="round"
                    paintOrder="stroke fill"
                    fontSize={11}
                    fontWeight={600}
                    opacity={0.72}
                  >
                    {prov.name}
                  </text>
                </g>
              );
            })}

            {/* Subtle blue EV highway corridor network lines */}
            {EV_HIGHWAY_LINKS.map(([a, b], idx) => {
              const p1 = projectLonLat(a[0], a[1]);
              const p2 = projectLonLat(b[0], b[1]);
              return (
                <line
                  key={`link-${idx}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={darkMode ? '#3B82F6' : '#2563EB'}
                  strokeWidth={1.3}
                  strokeOpacity={darkMode ? 0.38 : 0.32}
                  strokeDasharray="3 4"
                  className="pointer-events-none"
                />
              );
            })}

            {/* Home dashed halo around Butwal */}
            <circle
              cx={homePt.x}
              cy={homePt.y}
              r={15}
              fill="#1E40AF"
              fillOpacity={0.14}
              stroke="#1E40AF"
              strokeWidth={1.3}
              strokeDasharray="3 2"
              className="pointer-events-none"
            />

            {/* 29 Blue EV Charger Dots */}
            {chargers.map((station) => {
              const pt = projectLonLat(station.lonLat[0], station.lonLat[1]);
              const isSelected = station.id === selectedId;
              const dimmed =
                provinceFilter !== 'all' && station.provinceId !== provinceFilter;
              const dotColor =
                station.status === 'busy' && !station.isHomeHub
                  ? '#F59E0B'
                  : station.isHomeHub
                    ? '#1E40AF'
                    : '#2563EB';
              const showLabel =
                MAJOR_LABELS.has(station.city) || isSelected;

              const labelCfg: { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' } =
                station.city === 'Butwal'
                  ? { dx: 0, dy: -20, anchor: 'middle' }
                  : station.city === 'Kathmandu'
                    ? { dx: 10, dy: -5, anchor: 'start' }
                    : station.city === 'Pokhara'
                      ? { dx: 10, dy: 2, anchor: 'start' }
                      : station.city === 'Bharatpur'
                        ? { dx: -8, dy: -8, anchor: 'end' }
                        : station.city === 'Janakpur'
                          ? { dx: 0, dy: 16, anchor: 'middle' }
                          : station.city === 'Biratnagar'
                            ? { dx: -6, dy: 16, anchor: 'end' }
                            : station.city === 'Birtamode'
                              ? { dx: 0, dy: -9, anchor: 'middle' }
                              : station.city === 'Mahendranagar'
                                ? { dx: 4, dy: -9, anchor: 'start' }
                                : { dx: 0, dy: 15, anchor: 'middle' };

              return (
                <g
                  key={station.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${station.name}, ${station.city}, ${station.powerKw} kW, ${station.availablePorts} of ${station.totalPorts} ports free`}
                  onClick={() => onSelectCharger(station.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectCharger(station.id);
                    }
                  }}
                  opacity={dimmed ? 0.25 : 1}
                  className="cursor-pointer focus:outline-none"
                >
                  <title>
                    {station.name} ({station.powerKw} kW · {station.availablePorts}/{station.totalPorts} free)
                  </title>
                  {/* Soft blue glow ring for all EV dots, stronger when selected */}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 13 : 8}
                    fill={dotColor}
                    fillOpacity={isSelected ? 0.28 : 0.14}
                    stroke={isSelected ? dotColor : 'none'}
                    strokeWidth={isSelected ? 1.8 : 0}
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 6.5 : station.isHomeHub ? 6 : 4.8}
                    fill={dotColor}
                    stroke="#FFFFFF"
                    strokeWidth={isSelected ? 2 : 1.5}
                  />
                  {showLabel && (
                    <text
                      x={pt.x + labelCfg.dx}
                      y={pt.y + labelCfg.dy}
                      textAnchor={labelCfg.anchor}
                      fill={
                        station.isHomeHub
                          ? darkMode
                            ? '#93C5FD'
                            : '#1E40AF'
                          : darkMode
                            ? '#F1F5F9'
                            : '#0F172A'
                      }
                      stroke={labelHalo}
                      strokeWidth={3.2}
                      strokeLinejoin="round"
                      paintOrder="stroke fill"
                      fontSize={station.isHomeHub ? 10.8 : 9.8}
                      fontWeight={station.isHomeHub || isSelected ? 700 : 600}
                    >
                      {station.isHomeHub ? 'Butwal (My Location)' : station.city}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          <div className="px-3.5 py-2 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-white/90 dark:bg-[#0F172A]/90 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
            <span>
              Selected: <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{selected.name}</strong> ({selected.city})
            </span>
            <span>{chargers.length} demo EV stations connected along national highways</span>
          </div>
        </div>
      </div>

      {/* Selected Station Detail Card */}
      <aside className="xl:col-span-4 bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#1E40AF] dark:text-[#60A5FA]">
              {selected.provinceName} Province
              {selected.isHomeHub ? ' · My Location' : ''}
            </p>
            <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
              {selected.name}
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] flex items-start gap-1">
              <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{selected.address}</span>
            </p>
          </div>
          <span
            className={`px-2.5 py-1 rounded-md text-xs font-bold whitespace-nowrap ${
              selected.status === 'available'
                ? 'bg-[#0F766E] text-white'
                : 'bg-[#F59E0B] text-[#0F172A]'
            }`}
          >
            {selected.status === 'available' ? 'Available' : 'Busy'}
          </span>
        </div>

        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div className="bg-[#F8FAFC] dark:bg-[#1E293B]/60 rounded-lg p-3 border border-[#E2E8F0] dark:border-[#334155]">
            <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Ports free</dt>
            <dd className="text-xl font-extrabold font-mono text-[#0F172A] dark:text-[#F8FAFC]">
              {selected.availablePorts}/{selected.totalPorts}
            </dd>
          </div>
          <div className="bg-[#F8FAFC] dark:bg-[#1E293B]/60 rounded-lg p-3 border border-[#E2E8F0] dark:border-[#334155]">
            <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Output</dt>
            <dd className="text-xl font-extrabold font-mono text-[#1E40AF] dark:text-[#60A5FA] flex items-center gap-1">
              <Zap className="w-4 h-4" aria-hidden="true" />
              <span>{selected.powerKw} kW</span>
            </dd>
          </div>
          <div className="bg-[#F8FAFC] dark:bg-[#1E293B]/60 rounded-lg p-3 border border-[#E2E8F0] dark:border-[#334155]">
            <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Connector</dt>
            <dd className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{selected.connector}</dd>
          </div>
          <div className="bg-[#F8FAFC] dark:bg-[#1E293B]/60 rounded-lg p-3 border border-[#E2E8F0] dark:border-[#334155]">
            <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Tariff (est.)</dt>
            <dd className="font-bold font-mono text-[#0F766E] dark:text-[#2DD4BF]">
              NPR {selected.pricePerKwh}/kWh
            </dd>
          </div>
        </dl>

        <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
          Corridor: <strong className="text-[#0F172A] dark:text-[#E2E8F0]">{selected.corridor}</strong>
        </p>

        {reservedId === selected.id ? (
          <div
            role="status"
            className="rounded-xl bg-[#CCFBF1] dark:bg-[#134E4A] border border-[#0F766E] px-3.5 py-3 text-xs font-semibold text-[#0F172A] dark:text-[#F0FDFA] flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4] shrink-0" aria-hidden="true" />
            <span>Demo port reserved at {selected.city} for 30 minutes.</span>
          </div>
        ) : (
          <button
            type="button"
            disabled={selected.availablePorts === 0}
            onClick={() => setReservedId(selected.id)}
            className="w-full min-h-[48px] px-4 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:bg-[#94A3B8] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <BatteryCharging className="w-4 h-4" aria-hidden="true" />
            <span>Reserve Charging Port (Demo)</span>
          </button>
        )}
      </aside>
    </div>
  );
}
