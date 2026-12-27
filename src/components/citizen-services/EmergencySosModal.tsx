import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ambulance,
  Check,
  Crosshair,
  ExternalLink,
  Flame,
  Globe,
  MapPin,
  Navigation,
  PhoneCall,
  Share2,
  ShieldAlert,
  Siren,
  X,
} from 'lucide-react';
import {
  NATIONAL_EMERGENCY_CONTACTS,
  type EmergencyServiceType,
} from '../../data/emergencyServices.ts';
import {
  DEFAULT_USER_LOCATION,
  findMunicipalityDef,
  getDistrictsForProvince,
  getMunicipalitiesForDistrict,
  NEPAL_LOCATIONS,
  type SavedUserLocation,
} from '../../data/nepalLocations.ts';
import {
  buildDirectionsUrl,
  buildMapSearchUrl,
  findNearestEmergencyStation,
  formatEmergencyShareText,
} from '../../utils/emergencyLogic.ts';

interface EmergencySosModalProps {
  open: boolean;
  savedLocation?: SavedUserLocation | null;
  initialLang?: 'en' | 'ne';
  onClose: () => void;
}

type GpsState = 'idle' | 'requesting' | 'granted' | 'denied';

export function EmergencySosModal({
  open,
  savedLocation,
  initialLang = 'en',
  onClose,
}: EmergencySosModalProps) {
  const [lang, setLang] = useState<'en' | 'ne'>(initialLang);
  const [gpsState, setGpsState] = useState<GpsState>('idle');
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [gpsNote, setGpsNote] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const [manualProvince, setManualProvince] = useState(
    savedLocation?.province || DEFAULT_USER_LOCATION.province,
  );
  const [manualDistrict, setManualDistrict] = useState(
    savedLocation?.district || DEFAULT_USER_LOCATION.district,
  );
  const [manualMuni, setManualMuni] = useState(
    savedLocation?.municipality || DEFAULT_USER_LOCATION.municipality,
  );

  const districtOptions = useMemo(
    () => getDistrictsForProvince(manualProvince),
    [manualProvince],
  );
  const muniOptions = useMemo(
    () => getMunicipalitiesForDistrict(manualProvince, manualDistrict),
    [manualProvince, manualDistrict],
  );

  const fallbackMuniDef = useMemo(
    () => findMunicipalityDef(manualProvince, manualDistrict, manualMuni),
    [manualProvince, manualDistrict, manualMuni],
  );

  const activeCoords = useMemo(() => {
    if (coords) return coords;
    if (fallbackMuniDef) return { lat: fallbackMuniDef.lat, lon: fallbackMuniDef.lon };
    return { lat: 27.7006, lon: 83.4484 };
  }, [coords, fallbackMuniDef]);

  useEffect(() => {
    if (!open) return;
    setCopiedShare(false);
    requestGps();
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  function requestGps() {
    if (!('geolocation' in navigator)) {
      setGpsState('denied');
      setGpsNote(
        lang === 'ne'
          ? 'यो ब्राउजरमा GPS उपलब्ध छैन। कृपया तल आफ्नो नगरपालिका छान्नुहोस्।'
          : 'GPS is not supported in this browser. Select your municipality manually below.',
      );
      return;
    }

    setGpsState('requesting');
    setGpsNote(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setGpsState('granted');
        setGpsNote(null);
      },
      () => {
        setGpsState('denied');
        setGpsNote(
          lang === 'ne'
            ? 'स्थान अनुमति अस्वीकार भयो। नजिकको सेवा हेर्न तल नगरपालिका छान्नुहोस्।'
            : 'Location permission denied. Select your municipality manually below to find nearby reference services.',
        );
      },
      { enableHighAccuracy: true, timeout: 7000 },
    );
  }

  async function handleShareLocation() {
    const text = formatEmergencyShareText({
      lat: activeCoords.lat,
      lon: activeCoords.lon,
      municipality: manualMuni,
      wardNumber: savedLocation?.wardNumber,
      lang,
    });
    if (navigator.share) {
      try {
        await navigator.share({
          title: lang === 'ne' ? 'आपतकालीन स्थान' : 'Emergency Location',
          text,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 3000);
    } catch {
      setCopiedShare(false);
    }
  }

  if (!open) return null;

  const serviceCards: {
    type: EmergencyServiceType;
    icon: typeof Siren;
    emoji: string;
  }[] = [
    { type: 'police', icon: ShieldAlert, emoji: '🚓' },
    { type: 'ambulance', icon: Ambulance, emoji: '🚑' },
    { type: 'fire', icon: Flame, emoji: '🚒' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-sos-heading"
      className="fixed inset-0 z-50 bg-[#0F172A]/80 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-4xl bg-white dark:bg-[#0F172A] border-2 border-[#DC2626] rounded-2xl shadow-2xl overflow-hidden my-auto">
        {/* Urgent Header */}
        <div className="bg-[#DC2626] text-white px-5 py-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Siren className="w-6 h-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-white/90">
                {lang === 'ne'
                  ? 'लगइन आवश्यक छैन · नेपाल राष्ट्रिय हेल्पलाइन'
                  : 'No Login Required · Nepal Verified National Helplines'}
              </p>
              <h2 id="emergency-sos-heading" className="text-xl sm:text-2xl font-extrabold leading-tight">
                {lang === 'ne' ? 'आपतकालीन SOS सहायता' : 'Emergency SOS Assistance'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'en' ? 'ne' : 'en'))}
              className="h-9 px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'en' ? 'नेपाली' : 'English'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'ne' ? 'बन्द गर्नुहोस्' : 'Close emergency SOS dialog'}
              className="h-9 w-9 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5 max-h-[88vh] overflow-y-auto">
          {/* Honest dispatch notice */}
          <div className="rounded-xl bg-[#FEF2F2] dark:bg-[#7F1D1D]/25 border border-[#FCA5A5] dark:border-[#991B1B] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#7F1D1D] dark:text-[#FECACA]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              {lang === 'ne'
                ? 'महत्त्वपूर्ण: कल वा स्थान सेयर गर्दा सहायता स्वतः पठाइँदैन। आपतकालीन सेवाले फोनमा पुष्टि गरेपछि मात्र सेवा खटिन्छ। नजिकका केन्द्रहरूको विवरण नमुना सन्दर्भ (Demo Ref.) हुन् र फोन नम्बरहरू प्रमाणित राष्ट्रिय हेल्पलाइन (100, 102, 101) हुन्।'
                : 'Important: Calling or sharing your location does NOT automatically dispatch emergency responders. Help is only dispatched after the emergency service confirms on the call. Nearby station pins are clearly labeled demo reference locations; phone numbers are verified national Nepal helplines (100, 102, 101).'}
            </p>
          </div>

          {/* Location Bar (GPS + Manual Fallback + Share) */}
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#1E293B]/60 border border-[#CBD5E1] dark:border-[#334155] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                <MapPin className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                <span>
                  {gpsState === 'granted'
                    ? lang === 'ne'
                      ? 'तपाईंको GPS स्थान सक्रिय छ'
                      : 'GPS location detected'
                    : gpsState === 'requesting'
                      ? lang === 'ne'
                        ? 'स्थान खोजिँदैछ...'
                        : 'Requesting GPS location...'
                      : lang === 'ne'
                        ? 'नगरपालिका अनुसार स्थान छान्नुहोस्'
                        : 'Select your area manually (fallback)'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={requestGps}
                  className="h-9 px-3 rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#475569] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-1.5 hover:bg-[#F1F5F9] dark:hover:bg-[#334155] cursor-pointer"
                >
                  <Crosshair className="w-3.5 h-3.5 text-[#DC2626]" aria-hidden="true" />
                  <span>{lang === 'ne' ? 'GPS पुनः जाँच' : 'Use GPS'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareLocation}
                  className="h-9 px-3 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedShare ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {copiedShare
                      ? lang === 'ne'
                        ? 'स्थान कपी भयो'
                        : 'Location Copied'
                      : lang === 'ne'
                        ? 'स्थान सेयर गर्नुहोस्'
                        : 'Share Location'}
                  </span>
                </button>
              </div>
            </div>

            {gpsNote && (
              <p className="text-xs text-[#92400E] dark:text-[#FDE68A]">{gpsNote}</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                aria-label="Emergency Province"
                value={manualProvince}
                onChange={(e) => {
                  const nextProv = e.target.value;
                  const dists = getDistrictsForProvince(nextProv);
                  const firstDist = dists[0]?.name ?? '';
                  const firstMuni = dists[0]?.municipalities[0]?.name ?? '';
                  setManualProvince(nextProv);
                  setManualDistrict(firstDist);
                  setManualMuni(firstMuni);
                  setCoords(null);
                }}
                className="h-10 px-3 rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#475569] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {NEPAL_LOCATIONS.map((p) => (
                  <option key={p.name} value={p.name}>
                    {lang === 'ne' ? p.nepaliName : p.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Emergency District"
                value={manualDistrict}
                onChange={(e) => {
                  const nextDist = e.target.value;
                  const munis = getMunicipalitiesForDistrict(manualProvince, nextDist);
                  setManualDistrict(nextDist);
                  setManualMuni(munis[0]?.name ?? '');
                  setCoords(null);
                }}
                className="h-10 px-3 rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#475569] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {districtOptions.map((d) => (
                  <option key={d.name} value={d.name}>
                    {lang === 'ne' ? d.nepaliName : d.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Emergency Municipality"
                value={manualMuni}
                onChange={(e) => {
                  setManualMuni(e.target.value);
                  setCoords(null);
                }}
                className="h-10 px-3 rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#475569] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {muniOptions.map((m) => (
                  <option key={m.name} value={m.name}>
                    {lang === 'ne' ? m.nepaliName : m.name}
                  </option>
                ))}
              </select>
            </div>

            <p className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
              {lang === 'ne' ? 'प्रयोग गरिएको स्थान:' : 'Active coordinates:'}{' '}
              {activeCoords.lat.toFixed(4)}° N, {activeCoords.lon.toFixed(4)}° E
            </p>
          </div>

          {/* 3 Large Emergency Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {serviceCards.map(({ type, emoji }) => {
              const info = NATIONAL_EMERGENCY_CONTACTS[type];
              const nearest = findNearestEmergencyStation(
                type,
                activeCoords.lat,
                activeCoords.lon,
              );
              const station = nearest?.station;
              const distanceKm = nearest?.distanceKm;

              return (
                <article
                  key={type}
                  className="bg-white dark:bg-[#0F172A] border-2 border-[#FCA5A5] dark:border-[#991B1B] rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-sm"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xl" aria-hidden="true">
                          {emoji}
                        </span>
                        <h3 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5 leading-snug">
                          {lang === 'ne' ? info.titleNe : info.titleEn}
                        </h3>
                      </div>
                      <span className="px-3 py-1 rounded-lg bg-[#DC2626] text-white font-mono text-xl font-extrabold shrink-0">
                        {info.number}
                      </span>
                    </div>

                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                      {lang === 'ne' ? info.descNe : info.descEn}
                    </p>

                    {station && (
                      <div className="rounded-xl bg-[#FEF2F2] dark:bg-[#1E293B] border border-[#FECACA] dark:border-[#334155] p-3 space-y-1 text-xs">
                        <p className="font-bold text-[#991B1B] dark:text-[#FCA5A5]">
                          {lang === 'ne' ? 'नजिकको सेवा केन्द्र' : 'Nearest Reference Service'}
                        </p>
                        <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {lang === 'ne' ? station.nameNe : station.nameEn}
                        </p>
                        <p className="text-[#475569] dark:text-[#CBD5E1]">
                          {lang === 'ne' ? station.addressNe : station.addressEn}
                        </p>
                        {typeof distanceKm === 'number' && (
                          <p className="font-mono font-bold text-[#DC2626] dark:text-[#FCA5A5] pt-0.5">
                            {lang === 'ne'
                              ? `अनुमानित दूरी: ~${distanceKm} कि.मी.`
                              : `Est. distance: ~${distanceKm} km`}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 pt-2">
                    <a
                      href={`tel:${info.number}`}
                      className="w-full min-h-[48px] px-4 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <PhoneCall className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {lang === 'ne' ? `अहिले कल (${info.number})` : `Call Now (${info.number})`}
                      </span>
                    </a>

                    {station && (
                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={buildMapSearchUrl(station.lat, station.lon, station.nameEn)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[40px] px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] hover:bg-[#F1F5F9] dark:hover:bg-[#334155] text-[#0F172A] dark:text-[#F8FAFC] text-xs font-semibold inline-flex items-center justify-center gap-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{lang === 'ne' ? 'नक्सा' : 'View on Map'}</span>
                        </a>
                        <a
                          href={buildDirectionsUrl(
                            station.lat,
                            station.lon,
                            activeCoords.lat,
                            activeCoords.lon,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[40px] px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B] hover:bg-[#F1F5F9] dark:hover:bg-[#334155] text-[#0F172A] dark:text-[#F8FAFC] text-xs font-semibold inline-flex items-center justify-center gap-1"
                        >
                          <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{lang === 'ne' ? 'दिशा' : 'Directions'}</span>
                        </a>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
