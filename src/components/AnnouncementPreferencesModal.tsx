import { useState } from 'react';
import { BellRing, MapPin, ShieldAlert, X } from 'lucide-react';
import {
  ANNOUNCEMENT_CATEGORIES,
  NEPAL_LOCATION_HIERARCHY,
  WARD_OPTIONS,
} from '../data/announcementsCatalog.ts';
import type {
  AnnouncementCategory,
  AnnouncementLang,
  CitizenLocationPreference,
} from '../types/announcements.ts';
import { AnnouncementCategoryIcon } from './AnnouncementCategoryIcon.tsx';

interface AnnouncementPreferencesModalProps {
  open: boolean;
  initialLocation: CitizenLocationPreference;
  initialCategories: AnnouncementCategory[];
  initialLanguage: AnnouncementLang;
  onClose: () => void;
  onSave: (prefs: {
    location: CitizenLocationPreference;
    subscribedCategories: AnnouncementCategory[];
    preferredLanguage: AnnouncementLang;
  }) => void;
}

export function AnnouncementPreferencesModal({
  open,
  initialLocation,
  initialCategories,
  initialLanguage,
  onClose,
  onSave,
}: AnnouncementPreferencesModalProps) {
  const [province, setProvince] = useState(initialLocation.province);
  const [district, setDistrict] = useState(initialLocation.district);
  const [municipality, setMunicipality] = useState(initialLocation.municipality);
  const [wardNumber, setWardNumber] = useState(initialLocation.wardNumber);
  const [subscribed, setSubscribed] = useState<AnnouncementCategory[]>(initialCategories);
  const [language, setLanguage] = useState<AnnouncementLang>(initialLanguage);

  if (!open) return null;

  const provObj =
    NEPAL_LOCATION_HIERARCHY.find((p) => p.province === province) ??
    NEPAL_LOCATION_HIERARCHY[0];
  const distObj =
    provObj.districts.find((d) => d.district === district) ?? provObj.districts[0];

  function toggleCategory(catId: AnnouncementCategory, isSafetyCritical?: boolean) {
    if (isSafetyCritical) return;
    setSubscribed((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId],
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Location and notification preferences"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BellRing className="w-5 h-5 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Location &amp; Notification Preferences
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preferences"
            className="h-8 w-8 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Location Hierarchy */}
          <section className="space-y-3">
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                <span>Your Target Location (No GPS Required)</span>
              </h3>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                You automatically see National, Province, District, Municipality, and matching Ward notices.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                <span>Province</span>
                <select
                  value={province}
                  onChange={(e) => {
                    const nextProv =
                      NEPAL_LOCATION_HIERARCHY.find(
                        (p) => p.province === e.target.value,
                      ) ?? NEPAL_LOCATION_HIERARCHY[0];
                    setProvince(nextProv.province);
                    setDistrict(nextProv.districts[0].district);
                    setMunicipality(nextProv.districts[0].municipalities[0]);
                  }}
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-sm font-normal text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {NEPAL_LOCATION_HIERARCHY.map((p) => (
                    <option key={p.province} value={p.province}>
                      {p.province}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                <span>District</span>
                <select
                  value={distObj.district}
                  onChange={(e) => {
                    const nextDist =
                      provObj.districts.find((d) => d.district === e.target.value) ??
                      provObj.districts[0];
                    setDistrict(nextDist.district);
                    setMunicipality(nextDist.municipalities[0]);
                  }}
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-sm font-normal text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {provObj.districts.map((d) => (
                    <option key={d.district} value={d.district}>
                      {d.district}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                <span>Municipality / Rural Municipality</span>
                <select
                  value={
                    distObj.municipalities.includes(municipality)
                      ? municipality
                      : distObj.municipalities[0]
                  }
                  onChange={(e) => setMunicipality(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-sm font-normal text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {distObj.municipalities.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                <span>Ward Number</span>
                <select
                  value={wardNumber}
                  onChange={(e) => setWardNumber(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-sm font-normal text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {WARD_OPTIONS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          {/* Language Preference */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Default Notice Language
            </h3>
            <div className="inline-flex rounded-lg border border-[#CBD5E1] dark:border-[#334155] overflow-hidden">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`h-9 px-4 text-xs font-semibold cursor-pointer ${
                  language === 'en'
                    ? 'bg-[#1E40AF] text-white'
                    : 'bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#CBD5E1]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ne')}
                className={`h-9 px-4 text-xs font-semibold cursor-pointer ${
                  language === 'ne'
                    ? 'bg-[#1E40AF] text-white'
                    : 'bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#CBD5E1]'
                }`}
              >
                नेपाली (Nepali)
              </button>
            </div>
          </section>

          {/* Category Subscriptions */}
          <section className="space-y-3">
            <div className="p-3 rounded-xl bg-[#FEF2F2] dark:bg-[#991B1B]/20 border border-[#FECACA] dark:border-[#991B1B]/50 flex items-start gap-2.5 text-xs text-[#7F1D1D] dark:text-[#FCA5A5]">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Critical public safety alerts (Weather &amp; Disaster, Health &amp; Public Safety) remain visible in your feed and bell even when optional categories are muted.
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              {ANNOUNCEMENT_CATEGORIES.map((cat) => {
                const checked = cat.isSafetyCritical || subscribed.includes(cat.id);
                return (
                  <label
                    key={cat.id}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-xs transition-colors ${
                      cat.isSafetyCritical
                        ? 'border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEF2F2]/50 dark:bg-[#991B1B]/10 cursor-not-allowed'
                        : checked
                          ? 'border-[#1E40AF] dark:border-[#60A5FA] bg-[#EFF6FF]/60 dark:bg-[#1E3A8A]/20 cursor-pointer'
                          : 'border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={cat.isSafetyCritical}
                      onChange={() => toggleCategory(cat.id, cat.isSafetyCritical)}
                      className="w-4 h-4 accent-[#1E40AF]"
                    />
                    <span
                      className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 text-white"
                      style={{ backgroundColor: cat.color }}
                    >
                      <AnnouncementCategoryIcon category={cat.id} className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        {cat.shortEn}
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                        {cat.isSafetyCritical ? 'Always enabled' : cat.labelNe}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>
        </div>

        <div className="px-5 py-3.5 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave({
                location: {
                  province: provObj.province,
                  district: distObj.district,
                  municipality: distObj.municipalities.includes(municipality)
                    ? municipality
                    : distObj.municipalities[0],
                  wardNumber,
                },
                subscribedCategories: subscribed,
                preferredLanguage: language,
              });
              onClose();
            }}
            className="h-10 px-4 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
          >
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
}
