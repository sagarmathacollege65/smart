import type {
  NepalRoadSegment,
  PublicToiletPin,
  RoadCondition,
} from '../data/nepalRoads.ts';
import {
  MY_HOME_LOCATION,
  NEPAL_PROVINCES,
  polygonToSvgPoints,
  projectLonLat,
  SVG_HEIGHT,
  SVG_WIDTH,
} from '../utils/nepalGeo.ts';

interface NepalRoadsMapProps {
  roads: NepalRoadSegment[];
  toilets: PublicToiletPin[];
  conditionFilter: 'all' | RoadCondition;
  showToilets: boolean;
  selectedRoadId: string | null;
  selectedToiletId: string | null;
  darkMode?: boolean;
  onSelectRoad: (roadId: string) => void;
  onSelectToilet: (toiletId: string) => void;
}

function getRoadColor(condition: RoadCondition, darkMode: boolean): string {
  if (condition === 'good') return darkMode ? '#22C55E' : '#16A34A';
  if (condition === 'construction') return darkMode ? '#F87171' : '#DC2626';
  return darkMode ? '#C084FC' : '#7C3AED';
}

const CITY_LABELS: { name: string; lon: number; lat: number; dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }[] = [
  { name: 'Dhangadhi', lon: 80.59, lat: 28.70, dx: 0, dy: 16, anchor: 'middle' },
  { name: 'Surkhet', lon: 81.63, lat: 28.60, dx: -8, dy: 3, anchor: 'end' },
  { name: 'Jumla', lon: 82.18, lat: 29.27, dx: 0, dy: -10, anchor: 'middle' },
  { name: 'Pokhara', lon: 83.99, lat: 28.21, dx: 8, dy: -5, anchor: 'start' },
  { name: 'Bharatpur', lon: 84.43, lat: 27.69, dx: 0, dy: 16, anchor: 'middle' },
  { name: 'Kathmandu', lon: 85.32, lat: 27.71, dx: 8, dy: -7, anchor: 'start' },
  { name: 'Hetauda', lon: 85.03, lat: 27.43, dx: -9, dy: 4, anchor: 'end' },
  { name: 'Birgunj', lon: 84.88, lat: 27.01, dx: 0, dy: 16, anchor: 'middle' },
  { name: 'Janakpur', lon: 85.92, lat: 26.73, dx: 0, dy: 16, anchor: 'middle' },
  { name: 'Biratnagar', lon: 87.27, lat: 26.48, dx: 0, dy: 16, anchor: 'middle' },
  { name: 'Birtamode', lon: 87.99, lat: 26.64, dx: 0, dy: -10, anchor: 'middle' },
];

export function NepalRoadsMap({
  roads,
  toilets,
  conditionFilter,
  showToilets,
  selectedRoadId,
  selectedToiletId,
  darkMode = false,
  onSelectRoad,
  onSelectToilet,
}: NepalRoadsMapProps) {
  const labelHalo = darkMode ? '#0B1120' : '#FFFFFF';
  const homePt = projectLonLat(MY_HOME_LOCATION.lon, MY_HOME_LOCATION.lat);

  return (
    <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Nepal Highway &amp; Road Condition Map
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Click any colored highway line to inspect status, or click a square for public toilet details.
          </p>
        </div>

        {/* Road & Toilet Symbol Legend */}
        <ul className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
          <li className="inline-flex items-center gap-1.5">
            <span className="w-5 h-1.5 rounded-full bg-[#16A34A] dark:bg-[#22C55E]" aria-hidden="true" />
            <span>Good Road</span>
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="w-5 h-1.5 rounded-full bg-[#DC2626] dark:bg-[#F87171]" aria-hidden="true" />
            <span>Construction</span>
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="w-5 h-1.5 rounded-full bg-[#7C3AED] dark:bg-[#C084FC]" aria-hidden="true" />
            <span>Traffic</span>
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 bg-[#0EA5E9] border border-white rounded-[2px] shadow-xs" aria-hidden="true" />
            <span>Toilet (■)</span>
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#1E40AF] ring-2 ring-[#1E40AF]/25" aria-hidden="true" />
            <span>My Location</span>
          </li>
        </ul>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] overflow-hidden">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          role="img"
          aria-label="Interactive road map of Nepal showing good roads in green, construction zones in red, traffic zones in purple, and public toilets as square markers"
          className="w-full h-auto block select-none"
        >
          {/* Graticule */}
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
            return (
              <g key={prov.id}>
                <polygon
                  points={polygonToSvgPoints(prov.polygon)}
                  fill={darkMode ? 'rgba(30, 41, 59, 0.55)' : 'rgba(241, 245, 249, 0.92)'}
                  stroke={darkMode ? 'rgba(148, 163, 184, 0.35)' : 'rgba(148, 163, 184, 0.65)'}
                  strokeWidth={1.2}
                  strokeLinejoin="round"
                />
                <text
                  x={center.x}
                  y={center.y - 6}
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

          {/* Road segments (casing + colored inner line + subtle dashed stripe for construction) */}
          {roads.map((road) => {
            const pathData = road.points
              .map(([lon, lat], idx) => {
                const pt = projectLonLat(lon, lat);
                return `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
              })
              .join(' ');
            const isSelected = road.id === selectedRoadId;
            const dimmed = conditionFilter !== 'all' && road.condition !== conditionFilter;
            const color = getRoadColor(road.condition, darkMode);

            return (
              <g
                key={road.id}
                role="button"
                tabIndex={0}
                aria-label={`${road.name} (${road.condition})`}
                onClick={() => onSelectRoad(road.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectRoad(road.id);
                  }
                }}
                opacity={dimmed ? 0.2 : 1}
                className="cursor-pointer focus:outline-none"
              >
                <title>{`${road.name} · ${road.condition.toUpperCase()} (${road.lengthKm} km)`}</title>
                {/* Wide transparent hit area for easy tapping */}
                <path d={pathData} fill="none" stroke="transparent" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
                {/* Road casing */}
                <path
                  d={pathData}
                  fill="none"
                  stroke={darkMode ? '#0B1120' : '#FFFFFF'}
                  strokeWidth={isSelected ? 8.5 : 6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Road condition line (Green / Red / Purple) */}
                <path
                  d={pathData}
                  fill="none"
                  stroke={color}
                  strokeWidth={isSelected ? 5.2 : 3.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Crisp subtle center dash for construction sections */}
                {road.condition === 'construction' && (
                  <path
                    d={pathData}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth={1.1}
                    strokeDasharray="4 5"
                    strokeLinecap="round"
                    strokeOpacity={0.85}
                    className="pointer-events-none"
                  />
                )}
              </g>
            );
          })}

          {/* Public Toilet SQUARE symbols (<rect>) */}
          {showToilets &&
            toilets.map((wc) => {
              const pt = projectLonLat(wc.lonLat[0], wc.lonLat[1]);
              const isSelected = wc.id === selectedToiletId;
              const size = isSelected ? 11 : 8.5;
              return (
                <g
                  key={wc.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Public toilet: ${wc.name} in ${wc.city} (${wc.status})`}
                  onClick={() => onSelectToilet(wc.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectToilet(wc.id);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  <title>{`Toilet: ${wc.name} (${wc.status} · ${wc.feeLabel})`}</title>
                  {isSelected && (
                    <rect
                      x={pt.x - size / 2 - 4}
                      y={pt.y - size / 2 - 4}
                      width={size + 8}
                      height={size + 8}
                      rx={3}
                      fill="#0EA5E9"
                      fillOpacity={0.28}
                      stroke="#0EA5E9"
                      strokeWidth={1.8}
                    />
                  )}
                  <rect
                    x={pt.x - size / 2}
                    y={pt.y - size / 2}
                    width={size}
                    height={size}
                    rx={1.5}
                    fill={wc.status === 'open' ? '#0EA5E9' : '#64748B'}
                    stroke="#FFFFFF"
                    strokeWidth={1.4}
                  />
                </g>
              );
            })}

          {/* City node markers & labels */}
          {CITY_LABELS.map((c) => {
            const pt = projectLonLat(c.lon, c.lat);
            return (
              <g key={c.name} className="pointer-events-none">
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={2.8}
                  fill={darkMode ? '#F8FAFC' : '#0F172A'}
                  stroke={labelHalo}
                  strokeWidth={1.2}
                />
                <text
                  x={pt.x + c.dx}
                  y={pt.y + c.dy}
                  textAnchor={c.anchor}
                  fill={darkMode ? '#E2E8F0' : '#0F172A'}
                  stroke={labelHalo}
                  strokeWidth={3}
                  strokeLinejoin="round"
                  paintOrder="stroke fill"
                  fontSize={9.6}
                  fontWeight={600}
                >
                  {c.name}
                </text>
              </g>
            );
          })}

          {/* My Location: Butwal, Lumbini */}
          <g className="pointer-events-none">
            <circle
              cx={homePt.x}
              cy={homePt.y}
              r={12}
              fill="#1E40AF"
              fillOpacity={0.2}
              stroke="#1E40AF"
              strokeWidth={1.4}
              strokeDasharray="3 2"
            />
            <circle cx={homePt.x} cy={homePt.y} r={5.2} fill="#1E40AF" stroke="#FFFFFF" strokeWidth={1.6} />
            <text
              x={homePt.x}
              y={homePt.y - 16}
              textAnchor="middle"
              fill={darkMode ? '#93C5FD' : '#1E40AF'}
              stroke={labelHalo}
              strokeWidth={3.2}
              strokeLinejoin="round"
              paintOrder="stroke fill"
              fontSize={10.5}
              fontWeight={700}
            >
              Butwal (My Location)
            </text>
          </g>
        </svg>

        <div className="px-3.5 py-2 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-white/90 dark:bg-[#0F172A]/90 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
          <span>
            {roads.length} highway segments · {toilets.length} public toilets (square markers)
          </span>
          <span>Illustrative national road conditions</span>
        </div>
      </div>
    </div>
  );
}
