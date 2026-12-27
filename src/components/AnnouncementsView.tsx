import { useMemo, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  CheckCheck,
  ChevronRight,
  Globe,
  MapPin,
  Pin,
  Search,
  Settings2,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ANNOUNCEMENT_CATEGORIES,
  getCategoryMeta,
  LOCATION_SCOPE_LABELS,
  PRIORITY_META,
} from '../data/announcementsCatalog.ts';
import type {
  AnnouncementAuditLog,
  AnnouncementCategory,
  AnnouncementDraftInput,
  AnnouncementFilterOptions,
  AnnouncementLang,
  AnnouncementPriority,
  AnnouncementRecord,
  AnnouncementStatus,
  CitizenLocationPreference,
  LocationScope,
} from '../types/announcements.ts';
import {
  filterAnnouncements,
  formatLocationLabel,
  formatRelativeTime,
  isAnnouncementExpired,
  isNewAnnouncement,
} from '../utils/announcementLogic.ts';
import { AnnouncementCalendar } from './AnnouncementCalendar.tsx';
import { AnnouncementCategoryIcon } from './AnnouncementCategoryIcon.tsx';
import { AnnouncementManagerPanel } from './AnnouncementManagerPanel.tsx';
import { AnnouncementPreferencesModal } from './AnnouncementPreferencesModal.tsx';

interface AnnouncementsViewProps {
  announcements: AnnouncementRecord[];
  activePublicAnnouncements: AnnouncementRecord[];
  auditLogs: AnnouncementAuditLog[];
  readIds: string[];
  savedIds: string[];
  unreadCount: number;
  location: CitizenLocationPreference;
  subscribedCategories: AnnouncementCategory[];
  language: AnnouncementLang;
  role: 'citizen' | 'ward_officer' | 'municipality_officer' | 'admin';
  isCloudSignedIn: boolean;
  isAdmin: boolean;
  usingCloudAnnouncements: boolean;
  onChangeLanguage: (lang: AnnouncementLang) => void;
  onOpenAnnouncement: (item: AnnouncementRecord) => void;
  onMarkAllAsRead: () => void;
  onToggleSave: (id: string) => void;
  onUpdatePreferences: (prefs: {
    location: CitizenLocationPreference;
    subscribedCategories: AnnouncementCategory[];
    preferredLanguage: AnnouncementLang;
  }) => void;
  onSaveDraftOrUpdate: (
    draft: AnnouncementDraftInput,
    options: { existing?: AnnouncementRecord; actionLabel: string; remarks?: string },
  ) => Promise<string>;
  onTransitionStatus: (
    item: AnnouncementRecord,
    nextStatus: AnnouncementStatus,
    remarks: string,
    actionLabel: string,
  ) => Promise<void>;
  onTogglePin: (item: AnnouncementRecord) => Promise<void>;
  onDelete: (item: AnnouncementRecord) => Promise<void>;
  onSeedDemoToFirestore: () => Promise<number>;
}

const DEFAULT_FILTERS: AnnouncementFilterOptions = {
  search: '',
  category: 'all',
  priority: 'all',
  scope: 'all',
  dateFilter: 'all',
  unreadOnly: false,
  respectLocation: true,
  tab: 'all',
};

export function AnnouncementsView({
  announcements,
  activePublicAnnouncements,
  auditLogs,
  readIds,
  savedIds,
  unreadCount,
  location,
  subscribedCategories,
  language,
  role,
  isCloudSignedIn,
  isAdmin,
  usingCloudAnnouncements,
  onChangeLanguage,
  onOpenAnnouncement,
  onMarkAllAsRead,
  onToggleSave,
  onUpdatePreferences,
  onSaveDraftOrUpdate,
  onTransitionStatus,
  onTogglePin,
  onDelete,
  onSeedDemoToFirestore,
}: AnnouncementsViewProps) {
  const [viewMode, setViewMode] = useState<'feed' | 'calendar' | 'manage'>('feed');
  const [filters, setFilters] = useState<AnnouncementFilterOptions>(DEFAULT_FILTERS);
  const [prefsOpen, setPrefsOpen] = useState(false);

  const readSet = useMemo(() => new Set(readIds), [readIds]);
  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);

  const filteredItems = useMemo(
    () => filterAnnouncements(announcements, filters, location, readIds, savedIds),
    [announcements, filters, location, readIds, savedIds],
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<AnnouncementCategory, number>();
    for (const item of activePublicAnnouncements) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return counts;
  }, [activePublicAnnouncements]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1E40AF] dark:text-[#60A5FA]">
            Announcements · Public Notices, Alerts &amp; Calendar
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Government announcements &amp; alerts
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
            Filter notices for <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{location.municipality} ({location.wardNumber})</strong> across benefits, holidays, weather alerts, agriculture, infrastructure, health, and municipal updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onChangeLanguage(language === 'en' ? 'ne' : 'en')}
            className="h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-1.5 hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
          >
            <Globe className="w-4 h-4 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
            <span>{language === 'en' ? 'नेपाली' : 'English'}</span>
          </button>

          <button
            type="button"
            onClick={() => setPrefsOpen(true)}
            className="h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-1.5 hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
          >
            <Settings2 className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
            <span>Preferences</span>
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllAsRead}
              className="h-10 px-3 rounded-lg bg-[#EFF6FF] dark:bg-[#1E293B] border border-[#BFDBFE] dark:border-[#334155] text-xs font-semibold text-[#1E40AF] dark:text-[#93C5FD] inline-flex items-center gap-1.5 hover:bg-[#DBEAFE] dark:hover:bg-[#334155] cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" aria-hidden="true" />
              <span>Mark all read ({unreadCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2 border-b border-[#CBD5E1] dark:border-[#1E293B] pb-3">
        <button
          type="button"
          onClick={() => setViewMode('feed')}
          className={`h-10 px-4 rounded-lg text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
            viewMode === 'feed'
              ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
              : 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#E2E8F0] border-[#CBD5E1] dark:border-[#334155] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
          }`}
        >
          Public Feed ({activePublicAnnouncements.length})
        </button>
        <button
          type="button"
          onClick={() => setViewMode('calendar')}
          className={`h-10 px-4 rounded-lg text-xs sm:text-sm font-semibold border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
            viewMode === 'calendar'
              ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
              : 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#E2E8F0] border-[#CBD5E1] dark:border-[#334155] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
          }`}
        >
          <CalendarDays className="w-4 h-4" aria-hidden="true" />
          <span>Holiday &amp; Event Calendar</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('manage')}
          className={`h-10 px-4 rounded-lg text-xs sm:text-sm font-semibold border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
            viewMode === 'manage'
              ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
              : 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#E2E8F0] border-[#CBD5E1] dark:border-[#334155] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
          }`}
        >
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          <span>Officer Manager</span>
        </button>
      </div>

      {viewMode === 'calendar' && (
        <AnnouncementCalendar
          items={announcements}
          language={language}
          onOpenAnnouncement={onOpenAnnouncement}
        />
      )}

      {viewMode === 'manage' && (
        <AnnouncementManagerPanel
          announcements={announcements}
          auditLogs={auditLogs}
          role={role}
          isCloudSignedIn={isCloudSignedIn}
          isAdmin={isAdmin}
          usingCloudAnnouncements={usingCloudAnnouncements}
          onSaveDraftOrUpdate={onSaveDraftOrUpdate}
          onTransitionStatus={onTransitionStatus}
          onTogglePin={onTogglePin}
          onDelete={onDelete}
          onSeedDemoToFirestore={onSeedDemoToFirestore}
        />
      )}

      {viewMode === 'feed' && (
        <div className="space-y-5">
          {/* Category cards / pills */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, category: 'all' }))}
              className={`h-9 px-3 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                filters.category === 'all'
                  ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                  : 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#E2E8F0] border-[#CBD5E1] dark:border-[#334155]'
              }`}
            >
              All Categories ({activePublicAnnouncements.length})
            </button>
            {ANNOUNCEMENT_CATEGORIES.map((cat) => {
              const active = filters.category === cat.id;
              const count = categoryCounts.get(cat.id) ?? 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, category: cat.id }))}
                  className={`h-9 px-3 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? 'text-white border-transparent'
                      : 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#E2E8F0] border-[#CBD5E1] dark:border-[#334155] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
                  }`}
                  style={active ? { backgroundColor: cat.color } : undefined}
                >
                  <AnnouncementCategoryIcon category={cat.id} className="w-3.5 h-3.5" />
                  <span>{language === 'ne' ? cat.labelNe : cat.shortEn}</span>
                  <span className="opacity-75 font-mono">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Search, tabs, and filter bar */}
          <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              {([
                { id: 'all', label: 'Active' },
                { id: 'pinned', label: 'Pinned' },
                { id: 'deadlines', label: 'Deadlines' },
                { id: 'saved', label: `Saved (${savedIds.length})` },
                { id: 'archive', label: 'Archive' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, tab: tab.id }))}
                  className={`h-8 px-3 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    filters.tab === tab.id
                      ? 'bg-[#0F172A] dark:bg-[#60A5FA] text-white dark:text-[#0F172A]'
                      : 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#E2E8F0] dark:hover:bg-[#334155]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div className="md:col-span-5 relative">
                <Search
                  className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  role="searchbox"
                  value={filters.search}
                  onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                  placeholder="Search notices, wards, or offices..."
                  className="w-full h-10 pl-9 pr-8 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
                {filters.search && (
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, search: '' }))}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <select
                aria-label="Filter by priority"
                value={filters.priority}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    priority: e.target.value as 'all' | AnnouncementPriority,
                  }))
                }
                className="md:col-span-2 h-10 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC]"
              >
                <option value="all">All priorities</option>
                <option value="emergency">Emergency</option>
                <option value="important">Important</option>
                <option value="general">General</option>
                <option value="information">Information</option>
              </select>

              <select
                aria-label="Filter by scope"
                value={filters.scope}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    scope: e.target.value as 'all' | LocationScope,
                  }))
                }
                className="md:col-span-2 h-10 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC]"
              >
                <option value="all">All scopes</option>
                {(Object.keys(LOCATION_SCOPE_LABELS) as LocationScope[]).map((scope) => (
                  <option key={scope} value={scope}>
                    {LOCATION_SCOPE_LABELS[scope].en}
                  </option>
                ))}
              </select>

              <div className="md:col-span-3 flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#334155] dark:text-[#CBD5E1] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.respectLocation}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, respectLocation: e.target.checked }))
                    }
                    className="accent-[#1E40AF]"
                  />
                  <span>My area</span>
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#334155] dark:text-[#CBD5E1] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.unreadOnly}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, unreadOnly: e.target.checked }))
                    }
                    className="accent-[#1E40AF]"
                  />
                  <span>Unread</span>
                </label>
              </div>
            </div>
          </div>

          {/* Announcement list */}
          {filteredItems.length === 0 ? (
            <div className="bg-white dark:bg-[#0F172A] border border-dashed border-[#94A3B8] dark:border-[#475569] rounded-xl p-10 text-center space-y-2">
              <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                No announcements match your filters.
              </p>
              <button
                type="button"
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="text-xs font-semibold text-[#1E40AF] dark:text-[#60A5FA] underline cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <ul className="space-y-3.5">
              {filteredItems.map((item) => {
                const cat = getCategoryMeta(item.category);
                const priority = PRIORITY_META[item.priority];
                const isUnread = !readSet.has(item.id);
                const isSaved = savedSet.has(item.id);
                const expired = isAnnouncementExpired(item);
                const isNew = isNewAnnouncement(item, readIds);
                const title = language === 'ne' && item.titleNe ? item.titleNe : item.titleEn;
                const summary =
                  language === 'ne' && item.summaryNe ? item.summaryNe : item.summaryEn;

                return (
                  <li
                    key={item.id}
                    className={`bg-white dark:bg-[#0F172A] border rounded-xl p-4 sm:p-5 transition-colors ${
                      isUnread
                        ? 'border-[#93C5FD] dark:border-[#3B82F6]'
                        : 'border-[#CBD5E1] dark:border-[#1E293B]'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className="mt-0.5 w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
                        style={{ backgroundColor: cat.color }}
                      >
                        <AnnouncementCategoryIcon category={item.category} className="w-5 h-5" />
                      </span>

                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.isPinned && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0F172A] text-white text-[10px] font-bold uppercase">
                              <Pin className="w-3 h-3" aria-hidden="true" />
                              Pinned
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${priority.badgeClass}`}
                          >
                            {language === 'ne' ? priority.labelNe : priority.labelEn}
                          </span>
                          {isUnread && (
                            <span className="px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1E40AF] text-[10px] font-bold">
                              Unread
                            </span>
                          )}
                          {isNew && !expired && (
                            <span className="px-2 py-0.5 rounded bg-[#DCFCE7] text-[#166534] text-[10px] font-bold">
                              New
                            </span>
                          )}
                          {expired && (
                            <span className="px-2 py-0.5 rounded bg-[#E2E8F0] text-[#475569] text-[10px] font-bold">
                              Expired
                            </span>
                          )}
                          {item.isDemoData && (
                            <span className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] text-[10px] font-semibold">
                              Demo
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenAnnouncement(item)}
                          className="text-left group cursor-pointer block w-full space-y-1"
                        >
                          <h2 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#1E40AF] dark:group-hover:text-[#60A5FA] leading-snug">
                            {title}
                          </h2>
                          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] line-clamp-2">
                            {summary}
                          </p>
                        </button>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#64748B] dark:text-[#94A3B8]">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                              {formatLocationLabel(item)}
                            </span>
                            <span>{item.issuingOffice}</span>
                            <span>{formatRelativeTime(item.publishAtIso || item.createdAtIso)}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onToggleSave(item.id)}
                              aria-label={isSaved ? 'Remove bookmark' : 'Bookmark announcement'}
                              className="h-8 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#E2E8F0] inline-flex items-center gap-1 hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
                            >
                              {isSaved ? (
                                <BookmarkCheck className="w-3.5 h-3.5 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
                              ) : (
                                <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              <span>{isSaved ? 'Saved' : 'Save'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onOpenAnnouncement(item)}
                              className="h-8 px-3 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>Read</span>
                              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <AnnouncementPreferencesModal
        open={prefsOpen}
        initialLocation={location}
        initialCategories={subscribedCategories}
        initialLanguage={language}
        onClose={() => setPrefsOpen(false)}
        onSave={onUpdatePreferences}
      />
    </div>
  );
}
