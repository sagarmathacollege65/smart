import { useEffect, useMemo, useState } from 'react';
import { MapPin, Save, X } from 'lucide-react';
import {
  DEFAULT_USER_LOCATION,
  getDistrictsForProvince,
  getMunicipalitiesForDistrict,
  getWardsForMunicipality,
  NEPAL_LOCATIONS,
  type SavedUserLocation,
} from '../data/nepalLocations.ts';

interface ProfileLocationModalProps {
  open: boolean;
  currentLocation: SavedUserLocation;
  onSave: (next: SavedUserLocation) => void;
  onClose: () => void;
}

export function ProfileLocationModal({
  open,
  currentLocation,
  onSave,
  onClose,
}: ProfileLocationModalProps) {
  const [province, setProvince] = useState(
    currentLocation.province || DEFAULT_USER_LOCATION.province,
  );
  const [district, setDistrict] = useState(
    currentLocation.district || DEFAULT_USER_LOCATION.district,
  );
  const [municipality, setMunicipality] = useState(
    currentLocation.municipality || DEFAULT_USER_LOCATION.municipality,
  );
  const [wardNumber, setWardNumber] = useState(
    currentLocation.wardNumber || DEFAULT_USER_LOCATION.wardNumber,
  );

  useEffect(() => {
    if (!open) return;
    setProvince(currentLocation.province || DEFAULT_USER_LOCATION.province);
    setDistrict(currentLocation.district || DEFAULT_USER_LOCATION.district);
    setMunicipality(currentLocation.municipality || DEFAULT_USER_LOCATION.municipality);
    setWardNumber(currentLocation.wardNumber || DEFAULT_USER_LOCATION.wardNumber);
  }, [open, currentLocation]);

  useEffect(() => {
    if (!open) return undefined;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const districts = useMemo(() => getDistrictsForProvince(province), [province]);
  const municipalities = useMemo(
    () => getMunicipalitiesForDistrict(province, district),
    [province, district],
  );
  const wards = useMemo(
    () => getWardsForMunicipality(province, district, municipality),
    [province, district, municipality],
  );

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-location-heading"
      className="fixed inset-0 z-50 bg-[#0F172A]/70 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between gap-2 bg-[#F8FAFC] dark:bg-[#0B1120]">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
            <div>
              <h2
                id="profile-location-heading"
                className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]"
              >
                My Municipality &amp; Ward
              </h2>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                Personalizes services, notices, alerts &amp; emergency lookup
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close location settings"
            className="h-9 w-9 rounded-lg border border-[#CBD5E1] dark:border-[#334155] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form
          className="p-5 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSave({ province, district, municipality, wardNumber });
            onClose();
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label
                htmlFor="profile-province"
                className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]"
              >
                Province
              </label>
              <select
                id="profile-province"
                value={province}
                onChange={(e) => {
                  const nextProv = e.target.value;
                  const nextDists = getDistrictsForProvince(nextProv);
                  const firstDist = nextDists[0]?.name ?? '';
                  const firstMuni = nextDists[0]?.municipalities[0]?.name ?? '';
                  setProvince(nextProv);
                  setDistrict(firstDist);
                  setMunicipality(firstMuni);
                  setWardNumber('Ward 1');
                }}
                className="w-full h-11 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {NEPAL_LOCATIONS.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="profile-district"
                className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]"
              >
                District
              </label>
              <select
                id="profile-district"
                value={district}
                onChange={(e) => {
                  const nextDist = e.target.value;
                  const nextMunis = getMunicipalitiesForDistrict(province, nextDist);
                  setDistrict(nextDist);
                  setMunicipality(nextMunis[0]?.name ?? '');
                  setWardNumber('Ward 1');
                }}
                className="w-full h-11 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {districts.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label
                htmlFor="profile-municipality"
                className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]"
              >
                Municipality / Rural Municipality
              </label>
              <select
                id="profile-municipality"
                value={municipality}
                onChange={(e) => {
                  setMunicipality(e.target.value);
                  setWardNumber('Ward 1');
                }}
                className="w-full h-11 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {municipalities.map((m) => (
                  <option key={m.name} value={m.name}>
                    {m.name} ({m.type})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label
                htmlFor="profile-ward"
                className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]"
              >
                Ward Number
              </label>
              <select
                id="profile-ward"
                value={wardNumber}
                onChange={(e) => setWardNumber(e.target.value)}
                className="w-full h-11 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {wards.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-4 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Save Location</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
