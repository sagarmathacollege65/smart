import type { ParkingLot } from '../data/parkingData.ts';
import {
  MY_HOME_LOCATION,
  NEPAL_PROVINCES,
  polygonToSvgPoints,
  projectLonLat,
  SVG_HEIGHT,
  SVG_WIDTH,
} from '../utils/nepalGeo.ts';

interface NepalParkingMapProps {
  lots: ParkingLot[];
  selectedLotId: string;
  cityFilter: string;
  darkMode?: boolean;
  onSelectLot: (lotId: string) => void;
}

function getLotColor(lot: ParkingLot): string {
  if (lot.isHomeHub) return '#1E40AF';
  if (lot.status === 'open') return '#0F766E';
  if (lot.status === 'filling') return '#D97706';
  return '#64748B';
}

export function NepalParkingMap({
  lots,
  selectedLotId,
  cityFilter,
  darkMode = false,
  onSelectLot,
}: NepalParkingMapProps) {
  const labelHalo = darkMode ? '#0B1120' : '#FFFFFF';
  const selectedLot = lots.find((l) => l.id === selectedLotId) ?? lots[0];
  const homePt = projectLonLat(MY_HOME_LOCATION.lon, MY_HOME_LOCATION.lat);

  // Deduplicate label text per city so dense clusters (e.g., 3 Butwal lots, 2 Kathmandu lots) stay crisp.
  const labeledCities = new Set<string>();
  const labelCityKeys: { lot: ParkingLot; showLabel: boolean }[] = lots.map((lot) => {
    const show = !labeledCities.has(lot.city);
    if (show) labeledCities.add(lot.city);
    return { lot, showLabel: show };
  });

  return (
    <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Nepal Smart Parking Map
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Click any parking pin or select from {lots.length} parking areas below to start QR check-in.
          </p>
        </div>

        <ul className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
          <li className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#1E40AF] ring-2 ring-[#1E40AF]/25" aria-hidden="true" />
            <span>My Location (Butwal)</span>
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#0F766E]" aria-hidden="true" />
            <span>Open</span>
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#D97706]" aria-hidden="true" />
            <span>Filling</span>
          </li>
        </ul>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] overflow-hidden">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          role="img"
          aria-label="Interactive Nepal smart parking map with parking locations across Nepal and Butwal in Lumbini marked as My Location"
          className="w-full h-auto block select-none"
        >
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

          {NEPAL_PROVINCES.map((prov) => {
            const center = projectLonLat(prov.center[0], prov.center[1]);
            const isActiveProv = selectedLot?.provinceId === prov.id;
            return (
              <g key={prov.id}>
                <polygon
                  points={polygonToSvgPoints(prov.polygon)}
                  fill={
                    isActiveProv
                      ? darkMode
                        ? 'rgba(30, 64, 175, 0.24)'
                        : 'rgba(30, 64, 175, 0.09)'
                      : darkMode
                        ? 'rgba(226, 232, 240, 0.08)'
                        : 'rgba(241, 245, 249, 0.90)'
                  }
                  stroke={
                    isActiveProv
                      ? darkMode
                        ? 'rgba(96, 165, 250, 0.65)'
                        : 'rgba(30, 64, 175, 0.45)'
                      : darkMode
                        ? 'rgba(148, 163, 184, 0.35)'
                        : 'rgba(148, 163, 184, 0.65)'
                  }
                  strokeWidth={isActiveProv ? 2 : 1.2}
                  strokeLinejoin="round"
                />
                <text
                  x={center.x}
                  y={center.y - 4}
                  textAnchor="middle"
                  className="pointer-events-none"
                  fill={darkMode ? '#CBD5E1' : '#475569'}
                  stroke={labelHalo}
                  strokeWidth={3}
                  strokeLinejoin="round"
                  paintOrder="stroke fill"
                  fontSize={11.5}
                  fontWeight={600}
                  opacity={0.78}
                >
                  {prov.name}
                </text>
              </g>
            );
          })}

          {/* Home halo at Butwal */}
          <circle
            cx={homePt.x}
            cy={homePt.y}
            r={16}
            fill="#1E40AF"
            fillOpacity={0.12}
            stroke="#1E40AF"
            strokeWidth={1.3}
            strokeDasharray="3 2"
            className="pointer-events-none"
          />

          {/* Parking pins */}
          {labelCityKeys.map(({ lot, showLabel }) => {
            const pt = projectLonLat(lot.lonLat[0], lot.lonLat[1]);
            const isSelected = lot.id === selectedLotId;
            const dimmed = cityFilter !== 'All' && lot.city !== cityFilter;
            const color = getLotColor(lot);

            // Careful non-overlapping label positions for dense clusters
            const hideForTightCluster =
              lot.city === 'Bhairahawa' || lot.city === 'Bhaktapur';
            const labelCfg: { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' } =
              lot.city === 'Kathmandu'
                ? { dx: 11, dy: -4, anchor: 'start' }
                : lot.city === 'Lalitpur'
                  ? { dx: 0, dy: 21, anchor: 'middle' }
                  : lot.city === 'Pokhara'
                    ? { dx: 11, dy: 3, anchor: 'start' }
                    : lot.city === 'Bharatpur'
                      ? { dx: -9, dy: -9, anchor: 'end' }
                      : lot.city === 'Butwal'
                        ? { dx: 0, dy: -21, anchor: 'middle' }
                        : lot.city === 'Lumbini'
                          ? { dx: -9, dy: 16, anchor: 'end' }
                          : { dx: 0, dy: 17, anchor: 'middle' };

            return (
              <g
                key={lot.id}
                role="button"
                tabIndex={0}
                aria-label={`${lot.name} (${lot.city}), ${lot.availableSlots} free slots`}
                onClick={() => onSelectLot(lot.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectLot(lot.id);
                  }
                }}
                opacity={dimmed ? 0.35 : 1}
                className="cursor-pointer focus:outline-none"
              >
                {isSelected && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={12}
                    fill={color}
                    fillOpacity={0.22}
                    stroke={color}
                    strokeWidth={2}
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 6.8 : lot.isHomeHub ? 6 : 5.2}
                  fill={color}
                  stroke="#FFFFFF"
                  strokeWidth={1.6}
                />
                {showLabel && !hideForTightCluster && (
                  <text
                    x={pt.x + labelCfg.dx}
                    y={pt.y + labelCfg.dy}
                    textAnchor={labelCfg.anchor}
                    fill={
                      lot.city === 'Butwal'
                        ? darkMode
                          ? '#93C5FD'
                          : '#1E40AF'
                        : darkMode
                          ? '#F1F5F9'
                          : '#0F172A'
                    }
                    stroke={labelHalo}
                    strokeWidth={3.5}
                    strokeLinejoin="round"
                    paintOrder="stroke fill"
                    fontSize={lot.city === 'Butwal' ? 11 : 10.2}
                    fontWeight={lot.city === 'Butwal' || isSelected ? 700 : 600}
                  >
                    {lot.city === 'Butwal' ? 'Butwal (My Location)' : lot.city}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        <div className="px-3.5 py-2 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-white/90 dark:bg-[#0F172A]/90 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
          <span>
            Selected: <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{selectedLot?.name}</strong> ({selectedLot?.city})
          </span>
          <span>First 2 hrs free · Then NPR 10 / hr</span>
        </div>
      </div>
    </div>
  );
}
