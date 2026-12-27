import { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Construction,
  TrafficCone,
} from 'lucide-react';
import {
  NEPAL_ROAD_SEGMENTS,
  PUBLIC_TOILET_PINS,
  type RoadCondition,
} from '../data/nepalRoads.ts';
import { GovernanceProjects } from './GovernanceProjects.tsx';
import { NepalRoadsMap } from './NepalRoadsMap.tsx';

export interface RoadReportDraft {
  kind: 'road' | 'toilet';
  locationLabel: string;
  roadName: string;
  conditionLabel: string;
  note: string;
}

interface InfrastructureViewProps {
  darkMode?: boolean;
  onReportRoadIssue?: (draft: RoadReportDraft) => void;
}

function getConditionMeta(condition: RoadCondition): {
  label: string;
  badgeClass: string;
  icon: typeof CheckCircle2;
} {
  if (condition === 'good') {
    return {
      label: 'Good Road',
      badgeClass: 'bg-[#16A34A] text-white',
      icon: CheckCircle2,
    };
  }
  if (condition === 'construction') {
    return {
      label: 'Construction',
      badgeClass: 'bg-[#DC2626] text-white',
      icon: Construction,
    };
  }
  return {
    label: 'Heavy Traffic',
    badgeClass: 'bg-[#7C3AED] text-white',
    icon: TrafficCone,
  };
}

export function InfrastructureView({
  darkMode = false,
  onReportRoadIssue,
}: InfrastructureViewProps) {
  const [conditionFilter, setConditionFilter] = useState<'all' | RoadCondition>('all');
  const [showToilets, setShowToilets] = useState(true);
  const [selectedRoadId, setSelectedRoadId] = useState<string>('mh-butwal-const');
  const [selectedToiletId, setSelectedToiletId] = useState<string | null>(null);

  const selectedRoad =
    NEPAL_ROAD_SEGMENTS.find((r) => r.id === selectedRoadId) ?? NEPAL_ROAD_SEGMENTS[0];
  const selectedToilet = selectedToiletId
    ? PUBLIC_TOILET_PINS.find((t) => t.id === selectedToiletId) ?? null
    : null;

  const roadMeta = getConditionMeta(selectedRoad.condition);
  const RoadIcon = roadMeta.icon;

  function handleReportClick() {
    if (!onReportRoadIssue) return;
    if (selectedToilet) {
      onReportRoadIssue({
        kind: 'toilet',
        locationLabel: `${selectedToilet.name}, ${selectedToilet.city}`,
        roadName: selectedToilet.name,
        conditionLabel: `Public Toilet (${selectedToilet.status})`,
        note: `Reporting public toilet condition at ${selectedToilet.name} (${selectedToilet.city}). Status shown: ${selectedToilet.status}.`,
      });
      return;
    }
    onReportRoadIssue({
      kind: 'road',
      locationLabel: `${selectedRoad.name} (${selectedRoad.region})`,
      roadName: selectedRoad.name,
      conditionLabel: roadMeta.label,
      note: `Reporting ${roadMeta.label.toLowerCase()} issue on ${selectedRoad.highway}: ${selectedRoad.name}. ${selectedRoad.note}`,
    });
  }

  return (
    <div>
      <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1E40AF] dark:text-[#60A5FA]">
              Infrastructure · National Roads, Traffic &amp; Toilets
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Nepal roads, construction &amp; traffic map
            </h1>
            <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
              Good roads in green, construction in red, traffic in purple, and public toilets shown as squares. Report issues with a photo to earn Citizen Points.
            </p>
          </div>

          <button
            type="button"
            onClick={handleReportClick}
            className="h-11 px-4 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <Camera className="w-4 h-4" aria-hidden="true" />
            <span>Report Issue</span>
          </button>
        </div>

        {/* Condition filter chips + Public Toilets toggle */}
        <div className="flex flex-wrap gap-2">
          {([
            { id: 'all' as const, label: 'All Roads' },
            { id: 'good' as const, label: 'Good (Green)' },
            { id: 'construction' as const, label: 'Construction (Red)' },
            { id: 'traffic' as const, label: 'Traffic (Purple)' },
          ]).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setConditionFilter(item.id);
                setSelectedToiletId(null);
              }}
              className={`h-9 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                conditionFilter === item.id
                  ? item.id === 'good'
                    ? 'bg-[#16A34A] text-white border-[#16A34A]'
                    : item.id === 'construction'
                      ? 'bg-[#DC2626] text-white border-[#DC2626]'
                      : item.id === 'traffic'
                        ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                        : 'bg-[#1E40AF] text-white border-[#1E40AF]'
                  : 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#E2E8F0] border-[#CBD5E1] dark:border-[#334155]'
              }`}
            >
              {item.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setShowToilets((prev) => !prev)}
            className={`h-9 px-3 rounded-lg text-xs font-semibold border cursor-pointer inline-flex items-center gap-1.5 ${
              showToilets
                ? 'bg-[#0EA5E9] text-white border-[#0EA5E9]'
                : 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#E2E8F0] border-[#CBD5E1] dark:border-[#334155]'
            }`}
          >
            <span className="w-2.5 h-2.5 bg-current rounded-[2px]" aria-hidden="true" />
            <span>Public Toilets ({PUBLIC_TOILET_PINS.length})</span>
          </button>
        </div>

        {/* Map + Selected Road / Toilet Card */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-8">
            <NepalRoadsMap
              roads={NEPAL_ROAD_SEGMENTS}
              toilets={PUBLIC_TOILET_PINS}
              conditionFilter={conditionFilter}
              showToilets={showToilets}
              selectedRoadId={selectedToilet ? null : selectedRoadId}
              selectedToiletId={selectedToiletId}
              darkMode={darkMode}
              onSelectRoad={(id) => {
                setSelectedRoadId(id);
                setSelectedToiletId(null);
              }}
              onSelectToilet={(id) => setSelectedToiletId(id)}
            />
          </div>

          <aside className="xl:col-span-4 bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 space-y-4">
            {selectedToilet ? (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#0284C7] dark:text-[#38BDF8]">
                      Public Toilet (Square Pin)
                    </p>
                    <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {selectedToilet.name}
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {selectedToilet.city}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-md text-xs font-bold whitespace-nowrap ${
                      selectedToilet.status === 'open'
                        ? 'bg-[#0EA5E9] text-white'
                        : 'bg-[#64748B] text-white'
                    }`}
                  >
                    {selectedToilet.status === 'open' ? 'Open' : 'Cleaning'}
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-3 text-sm pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                  <div>
                    <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Usage Fee</dt>
                    <dd className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{selectedToilet.feeLabel}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Accessible</dt>
                    <dd className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {selectedToilet.accessible ? 'Yes' : 'Standard'}
                    </dd>
                  </div>
                </dl>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8]">
                      {selectedRoad.highway} · {selectedRoad.region}
                    </p>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold whitespace-nowrap ${roadMeta.badgeClass}`}>
                      <RoadIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{roadMeta.label}</span>
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                    {selectedRoad.name}
                  </h2>
                </div>

                <dl className="grid grid-cols-2 gap-3 text-sm pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                  <div>
                    <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Length</dt>
                    <dd className="font-bold font-mono text-[#0F172A] dark:text-[#F8FAFC]">
                      {selectedRoad.lengthKm} km
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Status color</dt>
                    <dd className="font-bold text-[#0F172A] dark:text-[#F8FAFC] capitalize">
                      {selectedRoad.condition === 'good'
                        ? 'Green'
                        : selectedRoad.condition === 'construction'
                          ? 'Red'
                          : 'Purple'}
                    </dd>
                  </div>
                </dl>

                <p className="text-sm text-[#334155] dark:text-[#CBD5E1] bg-[#F8FAFC] dark:bg-[#1E293B]/60 border border-[#E2E8F0] dark:border-[#334155] rounded-lg p-3">
                  {selectedRoad.note}
                </p>
              </>
            )}

            <button
              type="button"
              onClick={handleReportClick}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Report Issue in Citizen Services</span>
            </button>
            <p className="text-[11px] text-center text-[#64748B] dark:text-[#94A3B8] -mt-2">
              Opens Grievance form with category &amp; location pre-selected.
            </p>
          </aside>
        </div>
      </div>

      <GovernanceProjects />
    </div>
  );
}
