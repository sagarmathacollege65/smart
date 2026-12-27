import { useState } from 'react';
import {
  Crosshair,
  Droplets,
  Flag,
  MapPin,
  ShieldAlert,
  Wind,
} from 'lucide-react';
import {
  formatCoords,
  getBandLabel,
  MY_HOME_LOCATION,
  sampleNepalLocation,
  type LocatedReading,
  type PollutionBand,
} from '../utils/nepalGeo.ts';
import { NepalAqiMap } from './NepalAqiMap.tsx';

export interface PollutionReportDraft {
  locationLabel: string;
  aqi: number;
  pm25: number;
  pm10: number;
  bandLabel: string;
}

interface EnvironmentViewProps {
  darkMode: boolean;
  onReportToGovernment: (draft: PollutionReportDraft) => void;
}

type PermissionState = 'prompt' | 'locating' | 'granted' | 'denied' | 'skipped';

function getBandBadgeClass(band: PollutionBand): string {
  if (band === 'polluted') return 'bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5]';
  if (band === 'normal') return 'bg-[#F1F5F9] text-[#0F172A] border border-[#CBD5E1]';
  return 'bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]';
}

function getAdvisoryText(band: PollutionBand): string {
  if (band === 'polluted') {
    return 'Pollution level is elevated here. Limit prolonged outdoor exertion, wear a fitted mask near busy roads, and consider reporting severe smoke or dust to the government desk.';
  }
  if (band === 'normal') {
    return 'Air quality is within normal range. Sensitive groups should stay mindful during morning and evening traffic hours.';
  }
  return 'Air quality is good for outdoor commuting, walking, and regular civic activity.';
}

export function EnvironmentView({ darkMode, onReportToGovernment }: EnvironmentViewProps) {
  const [permission, setPermission] = useState<PermissionState>('prompt');
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [selected, setSelected] = useState<LocatedReading>(() =>
    sampleNepalLocation(
      MY_HOME_LOCATION.lat,
      MY_HOME_LOCATION.lon,
      'station',
      MY_HOME_LOCATION.provinceId,
    ),
  );

  function requestLiveLocation() {
    if (!('geolocation' in navigator)) {
      setPermission('denied');
      setLocationNotice('Live location is not supported in this browser. Click anywhere on the Nepal map instead.');
      return;
    }

    setPermission('locating');
    setLocationNotice(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const inside = lat >= 26.15 && lat <= 30.65 && lon >= 79.8 && lon <= 88.45;
        const reading = sampleNepalLocation(lat, lon, 'gps');
        setSelected(reading);
        setPermission('granted');
        if (!inside) {
          setLocationNotice(
            'Your browser location is outside Nepal, so the map shows the nearest Nepal monitoring reference. Click anywhere on the map to check another area.',
          );
        }
      },
      () => {
        setPermission('denied');
        setLocationNotice(
          'Location permission was declined. You can still click anywhere on the Nepal map below to check AQI and pollution levels.',
        );
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  function handleMapClick(lat: number, lon: number, provinceId?: string) {
    setSelected(sampleNepalLocation(lat, lon, 'map_click', provinceId));
    if (permission === 'prompt') {
      setPermission('skipped');
    }
  }

  function handleReportClick() {
    onReportToGovernment({
      locationLabel: `${selected.nearestPlace} (${formatCoords(selected.lat, selected.lon)})`,
      aqi: selected.aqi,
      pm25: selected.pm25,
      pm10: selected.pm10,
      bandLabel: getBandLabel(selected.band),
    });
  }

  const bandLabel = getBandLabel(selected.band);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
            Environment · Air Quality &amp; Live Location
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Nepal AQI &amp; pollution monitoring
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
            Allow live location or click anywhere on the Nepal map to inspect AQI and report pollution directly to Citizen Sewa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSelected(
                sampleNepalLocation(
                  MY_HOME_LOCATION.lat,
                  MY_HOME_LOCATION.lon,
                  'station',
                  MY_HOME_LOCATION.provinceId,
                ),
              );
              setLocationNotice(null);
              if (permission === 'prompt') setPermission('skipped');
            }}
            className="h-11 px-3.5 rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <MapPin className="w-4 h-4 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
            <span>My Location: Butwal</span>
          </button>

          <button
            type="button"
            onClick={requestLiveLocation}
            disabled={permission === 'locating'}
            className="h-11 px-4 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-60"
          >
            <Crosshair className="w-4 h-4" aria-hidden="true" />
            <span>{permission === 'locating' ? 'Locating...' : 'Use my live location'}</span>
          </button>
        </div>
      </div>

      {/* First-step Live Location Permission Prompt */}
      {(permission === 'prompt' || permission === 'locating') && (
        <section
          role="dialog"
          aria-labelledby="location-prompt-title"
          className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] shadow-sm rounded-2xl p-6 sm:p-8 max-w-2xl mx-auto text-center space-y-4"
        >
          <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] dark:bg-[#1E293B] text-[#1E40AF] dark:text-[#60A5FA] flex items-center justify-center mx-auto">
            <MapPin className="w-6 h-6" aria-hidden="true" />
          </div>

          <div className="space-y-1.5">
            <h2
              id="location-prompt-title"
              className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Allow live location for local AQI
            </h2>
            <p className="text-sm text-[#475569] dark:text-[#94A3B8] max-w-lg mx-auto">
              Share your current location to automatically pinpoint your area on the Nepal air quality map, or skip and click any location manually.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <button
              type="button"
              disabled={permission === 'locating'}
              onClick={requestLiveLocation}
              className="min-h-[48px] w-full sm:w-auto px-6 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Crosshair className="w-4 h-4" aria-hidden="true" />
              <span>{permission === 'locating' ? 'Requesting location...' : 'Allow Live Location'}</span>
            </button>

            <button
              type="button"
              onClick={() => setPermission('skipped')}
              className="min-h-[48px] w-full sm:w-auto px-6 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] font-semibold cursor-pointer hover:bg-[#F1F5F9] dark:hover:bg-[#334155]"
            >
              Skip &amp; open map
            </button>
          </div>
        </section>
      )}

      {/* Map & Selected Location Panel (shown once allowed, denied, or skipped) */}
      {permission !== 'prompt' && permission !== 'locating' && (
        <>
          {locationNotice && (
            <p
              role="note"
              className="text-sm bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#E2E8F0] rounded-lg px-4 py-2.5"
            >
              {locationNotice}
            </p>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-8">
              <NepalAqiMap
                selected={selected}
                darkMode={darkMode}
                onMapClick={handleMapClick}
              />
            </div>

            {/* Selected Location AQI Readout + Report to Government Button */}
            <aside className="xl:col-span-4 bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 space-y-5">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8]">
                    {selected.provinceName} Province
                  </p>
                  <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                    {selected.nearestPlace}
                  </h2>
                  <p className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                    {formatCoords(selected.lat, selected.lon)}
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-md text-xs font-bold whitespace-nowrap ${getBandBadgeClass(selected.band)}`}>
                  {bandLabel}
                </span>
              </div>

              <div className="flex items-baseline gap-2.5 pb-4 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                <span className="text-5xl font-extrabold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {selected.aqi}
                </span>
                <span className="text-sm font-medium text-[#64748B] dark:text-[#94A3B8]">
                  AQI (demo est.)
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-[#F8FAFC] dark:bg-[#1E293B]/60 rounded-lg p-3 border border-[#E2E8F0] dark:border-[#334155]">
                  <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">PM2.5</dt>
                  <dd className="text-lg font-bold font-mono text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                    {selected.pm25} <span className="text-xs font-normal">µg/m³</span>
                  </dd>
                </div>
                <div className="bg-[#F8FAFC] dark:bg-[#1E293B]/60 rounded-lg p-3 border border-[#E2E8F0] dark:border-[#334155]">
                  <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">PM10</dt>
                  <dd className="text-lg font-bold font-mono text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                    {selected.pm10} <span className="text-xs font-normal">µg/m³</span>
                  </dd>
                </div>
                <div className="flex items-center gap-1.5 text-[#334155] dark:text-[#CBD5E1]">
                  <Droplets className="w-4 h-4 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
                  <span>Humidity {selected.humidity}%</span>
                </div>
                <div className="flex items-center gap-1.5 text-[#334155] dark:text-[#CBD5E1]">
                  <Wind className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                  <span>Wind {selected.windKmh} km/h</span>
                </div>
              </dl>

              <div className="rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B]/60 border border-[#E2E8F0] dark:border-[#334155] p-3 text-xs text-[#334155] dark:text-[#CBD5E1] flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#0F172A] dark:text-[#F59E0B]" aria-hidden="true" />
                <span>{getAdvisoryText(selected.band)}</span>
              </div>

              {/* Redirects directly to Citizen Services (Citizen Sewa) pre-filled */}
              <button
                type="button"
                onClick={handleReportClick}
                className="w-full min-h-[50px] px-4 rounded-xl bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Report Air Pollution to Government</span>
              </button>
              <p className="text-[11px] text-center text-[#64748B] dark:text-[#94A3B8] -mt-2">
                Opens Citizen Sewa with this location &amp; AQI pre-filled.
              </p>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
