import {
  ANNOUNCEMENT_CATEGORIES,
  getCategoryMeta,
  PRIORITY_META,
} from '../data/announcementsCatalog.ts';
import type {
  AnnouncementAnalytics,
  AnnouncementCategory,
  AnnouncementFilterOptions,
  AnnouncementRecord,
  AnnouncementStatus,
  CitizenLocationPreference,
} from '../types/announcements.ts';

export function formatUnreadBadge(count: number): string | null {
  if (!Number.isFinite(count) || count <= 0) return null;
  if (count > 99) return '99+';
  return String(Math.floor(count));
}

export function isAnnouncementExpired(
  item: Pick<AnnouncementRecord, 'status' | 'expiresAtIso'>,
  nowMs: number = Date.now(),
): boolean {
  if (item.status === 'expired' || item.status === 'archived') {
    return true;
  }
  if (!item.expiresAtIso) return false;
  const expMs = Date.parse(item.expiresAtIso);
  if (Number.isNaN(expMs)) return false;
  return expMs < nowMs;
}

export function getEffectiveStatus(
  item: Pick<AnnouncementRecord, 'status' | 'expiresAtIso'>,
  nowMs: number = Date.now(),
): AnnouncementStatus {
  if (item.status === 'published' && isAnnouncementExpired(item, nowMs)) {
    return 'expired';
  }
  return item.status;
}

export function isVisibleToCitizens(
  item: Pick<AnnouncementRecord, 'status' | 'publishAtIso'>,
  nowMs: number = Date.now(),
): boolean {
  if (item.status === 'expired' || item.status === 'archived') {
    return true;
  }
  if (item.status !== 'published') return false;
  if (!item.publishAtIso) return true;
  const pubMs = Date.parse(item.publishAtIso);
  if (Number.isNaN(pubMs)) return true;
  return pubMs <= nowMs;
}

function norm(value: string): string {
  return value.trim().toLowerCase();
}

export function matchesCitizenLocation(
  item: Pick<
    AnnouncementRecord,
    'locationScope' | 'province' | 'district' | 'municipality' | 'wardNumber'
  >,
  location: CitizenLocationPreference,
): boolean {
  switch (item.locationScope) {
    case 'nepal':
      return true;
    case 'province':
      return !item.province || norm(item.province) === norm(location.province);
    case 'district':
      return (
        (!item.province || norm(item.province) === norm(location.province)) &&
        (!item.district || norm(item.district) === norm(location.district))
      );
    case 'municipality':
    case 'rural_municipality':
      return (
        (!item.municipality || norm(item.municipality) === norm(location.municipality))
      );
    case 'ward':
      return (
        (!item.municipality || norm(item.municipality) === norm(location.municipality)) &&
        (!item.wardNumber || norm(item.wardNumber) === norm(location.wardNumber))
      );
    default:
      return true;
  }
}

export function sortAnnouncements(
  items: AnnouncementRecord[],
  nowMs: number = Date.now(),
): AnnouncementRecord[] {
  return [...items].sort((a, b) => {
    const aExp = isAnnouncementExpired(a, nowMs) ? 1 : 0;
    const bExp = isAnnouncementExpired(b, nowMs) ? 1 : 0;
    if (aExp !== bExp) return aExp - bExp;

    // Emergency alerts always bubble above non-emergency active notices
    const aEmergency = a.priority === 'emergency' && !aExp ? 0 : 1;
    const bEmergency = b.priority === 'emergency' && !bExp ? 0 : 1;
    if (aEmergency !== bEmergency) return aEmergency - bEmergency;

    // Pinned announcements next
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;

    // Priority order
    const pDiff = PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank;
    if (pDiff !== 0) return pDiff;

    // Newest published first
    const aTime = Date.parse(a.publishAtIso || a.createdAtIso) || 0;
    const bTime = Date.parse(b.publishAtIso || b.createdAtIso) || 0;
    return bTime - aTime;
  });
}

export function getActivePublicAnnouncements(
  items: AnnouncementRecord[],
  location: CitizenLocationPreference,
  nowMs: number = Date.now(),
  respectLocation: boolean = true,
): AnnouncementRecord[] {
  return sortAnnouncements(
    items.filter((item) => {
      if (!isVisibleToCitizens(item, nowMs)) return false;
      if (isAnnouncementExpired(item, nowMs)) return false;
      if (item.status === 'archived') return false;
      if (respectLocation && !matchesCitizenLocation(item, location)) return false;
      return true;
    }),
    nowMs,
  );
}

export function getEmergencyBanners(
  items: AnnouncementRecord[],
  location: CitizenLocationPreference,
  dismissedIds: string[],
  nowMs: number = Date.now(),
): AnnouncementRecord[] {
  const dismissedSet = new Set(dismissedIds);
  return getActivePublicAnnouncements(items, location, nowMs, true).filter(
    (item) => item.priority === 'emergency' && !dismissedSet.has(item.id),
  );
}

export function countUnreadForCitizen(
  items: AnnouncementRecord[],
  location: CitizenLocationPreference,
  readIds: string[],
  subscribedCategories: AnnouncementCategory[],
  nowMs: number = Date.now(),
): number {
  const readSet = new Set(readIds);
  const subSet = new Set(subscribedCategories);
  return getActivePublicAnnouncements(items, location, nowMs, true).filter((item) => {
    if (readSet.has(item.id)) return false;
    const meta = getCategoryMeta(item.category);
    if (meta.isSafetyCritical || item.priority === 'emergency') return true;
    return subSet.has(item.category);
  }).length;
}

export function formatRelativeTime(iso: string, nowMs: number = Date.now()): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '';
  const diffMin = Math.floor((nowMs - t) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  return iso.slice(0, 10);
}

export function formatLocationLabel(item: Pick<
  AnnouncementRecord,
  'locationScope' | 'province' | 'district' | 'municipality' | 'wardNumber'
>): string {
  if (item.locationScope === 'nepal') return 'All Nepal';
  if (item.locationScope === 'province') return item.province || 'Province';
  if (item.locationScope === 'district') return `${item.district || 'District'} District`;
  if (item.locationScope === 'ward') {
    return [item.municipality, item.wardNumber].filter(Boolean).join(', ') || 'Ward';
  }
  return item.municipality || item.district || item.province || 'Local';
}

export function filterAnnouncements(
  items: AnnouncementRecord[],
  filters: AnnouncementFilterOptions,
  location: CitizenLocationPreference,
  readIds: string[],
  savedIds: string[],
  nowMs: number = Date.now(),
): AnnouncementRecord[] {
  const q = filters.search.trim().toLowerCase();
  const readSet = new Set(readIds);
  const savedSet = new Set(savedIds);

  const filtered = items.filter((item) => {
    if (!isVisibleToCitizens(item, nowMs)) return false;

    const expired = isAnnouncementExpired(item, nowMs);
    const archived = item.status === 'archived';

    if (filters.tab === 'archive') {
      if (!expired && !archived) return false;
    } else if (filters.tab === 'deadlines') {
      if (expired || archived || !item.expiresAtIso) return false;
    } else if (filters.tab === 'pinned') {
      if (expired || archived || !item.isPinned) return false;
    } else if (filters.tab === 'saved') {
      if (!savedSet.has(item.id)) return false;
    } else {
      // 'all' tab excludes archived/expired unless searched or toggled in Archive tab
      if (expired || archived) return false;
    }

    if (filters.respectLocation && filters.tab !== 'saved' && !matchesCitizenLocation(item, location)) {
      return false;
    }

    if (filters.category !== 'all' && item.category !== filters.category) return false;
    if (filters.priority !== 'all' && item.priority !== filters.priority) return false;
    if (filters.scope !== 'all' && item.locationScope !== filters.scope) return false;
    if (filters.unreadOnly && readSet.has(item.id)) return false;

    if (filters.dateFilter !== 'all') {
      const pubMs = Date.parse(item.publishAtIso || item.createdAtIso);
      if (Number.isNaN(pubMs)) return false;
      const diffDays = (nowMs - pubMs) / (1000 * 60 * 60 * 24);
      if (filters.dateFilter === 'today' && diffDays > 1.5) return false;
      if (filters.dateFilter === 'week' && diffDays > 7) return false;
      if (filters.dateFilter === 'month' && diffDays > 31) return false;
    }

    if (q) {
      const hay = [
        item.titleEn,
        item.titleNe,
        item.summaryEn,
        item.summaryNe,
        item.detailsEn,
        item.issuingOffice,
        item.municipality,
        item.district,
        item.wardNumber,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  return sortAnnouncements(filtered, nowMs);
}

export function canOfficerTransitionAnnouncement(params: {
  role: 'citizen' | 'ward_officer' | 'municipality_officer' | 'admin';
  fromStatus: AnnouncementStatus;
  toStatus: AnnouncementStatus;
  locationScope: AnnouncementRecord['locationScope'];
}): boolean {
  const { role, fromStatus, toStatus, locationScope } = params;
  if (role === 'citizen') return false;
  if (role === 'admin') return true;

  if (role === 'municipality_officer') {
    const allowed: Record<AnnouncementStatus, AnnouncementStatus[]> = {
      draft: ['draft', 'pending_approval', 'approved', 'published', 'archived'],
      pending_approval: ['approved', 'correction_requested', 'published', 'archived'],
      correction_requested: ['draft', 'pending_approval', 'approved', 'archived'],
      approved: ['published', 'draft', 'archived'],
      published: ['published', 'expired', 'archived', 'draft'],
      expired: ['archived', 'published'],
      archived: ['draft', 'published'],
    };
    return allowed[fromStatus]?.includes(toStatus) ?? false;
  }

  // Ward Officer permissions
  const wardAllowed: Record<AnnouncementStatus, AnnouncementStatus[]> = {
    draft: ['draft', 'pending_approval'],
    pending_approval: ['draft', 'pending_approval', 'correction_requested'],
    correction_requested: ['draft', 'pending_approval'],
    approved: locationScope === 'ward' ? ['published', 'archived'] : ['pending_approval'],
    published: locationScope === 'ward' ? ['published', 'expired', 'archived'] : [],
    expired: locationScope === 'ward' ? ['archived'] : [],
    archived: locationScope === 'ward' ? ['draft'] : [],
  };
  return wardAllowed[fromStatus]?.includes(toStatus) ?? false;
}

export function computeAnnouncementAnalytics(
  items: AnnouncementRecord[],
  nowMs: number = Date.now(),
): AnnouncementAnalytics {
  let totalPublished = 0;
  let activeCount = 0;
  let expiredCount = 0;
  let archivedCount = 0;
  let draftOrPendingCount = 0;
  let totalViews = 0;
  let uniqueReaders = 0;
  let totalRelatedApplications = 0;

  const catMap = new Map<
    AnnouncementCategory,
    { count: number; views: number; applications: number }
  >();
  for (const cat of ANNOUNCEMENT_CATEGORIES) {
    catMap.set(cat.id, { count: 0, views: 0, applications: 0 });
  }

  const wardMap = new Map<string, { count: number; views: number }>();

  for (const item of items) {
    const eff = getEffectiveStatus(item, nowMs);
    if (eff === 'draft' || eff === 'pending_approval' || eff === 'correction_requested' || eff === 'approved') {
      draftOrPendingCount += 1;
      continue;
    }

    totalPublished += 1;
    if (eff === 'published') activeCount += 1;
    if (eff === 'expired') expiredCount += 1;
    if (eff === 'archived') archivedCount += 1;

    totalViews += item.viewCount;
    uniqueReaders += item.uniqueReadersCount;
    totalRelatedApplications += item.relatedApplicationsCount;

    const c = catMap.get(item.category);
    if (c) {
      c.count += 1;
      c.views += item.viewCount;
      c.applications += item.relatedApplicationsCount;
    }

    const reachKey = formatLocationLabel(item);
    const prev = wardMap.get(reachKey) ?? { count: 0, views: 0 };
    wardMap.set(reachKey, {
      count: prev.count + 1,
      views: prev.views + item.viewCount,
    });
  }

  const readRatePct =
    totalViews > 0 ? Math.min(100, Math.round((uniqueReaders / totalViews) * 100)) : 0;

  const categoryEngagement = ANNOUNCEMENT_CATEGORIES.map((cat) => {
    const stats = catMap.get(cat.id) ?? { count: 0, views: 0, applications: 0 };
    return {
      category: cat.id,
      label: cat.shortEn,
      count: stats.count,
      views: stats.views,
      applications: stats.applications,
      color: cat.color,
    };
  }).sort((a, b) => b.views - a.views);

  const wardReach = Array.from(wardMap.entries())
    .map(([label, stats]) => ({ label, count: stats.count, views: stats.views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);

  return {
    totalPublished,
    activeCount,
    expiredCount,
    archivedCount,
    draftOrPendingCount,
    totalViews,
    uniqueReaders,
    readRatePct,
    totalRelatedApplications,
    categoryEngagement,
    wardReach,
  };
}

export function getCalendarDaysForMonth(year: number, monthIndex: number): {
  isoDate: string;
  day: number;
  inCurrentMonth: boolean;
}[] {
  const first = new Date(Date.UTC(year, monthIndex, 1));
  const startDow = first.getUTCDay(); // 0 = Sun
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const prevMonthDays = new Date(Date.UTC(year, monthIndex, 0)).getUTCDate();

  const cells: { isoDate: string; day: number; inCurrentMonth: boolean }[] = [];

  for (let i = startDow - 1; i >= 0; i -= 1) {
    const d = prevMonthDays - i;
    const prevDate = new Date(Date.UTC(year, monthIndex - 1, d));
    cells.push({
      isoDate: prevDate.toISOString().slice(0, 10),
      day: d,
      inCurrentMonth: false,
    });
  }

  for (let d = 1; d <= daysInMonth; d += 1) {
    const curDate = new Date(Date.UTC(year, monthIndex, d));
    cells.push({
      isoDate: curDate.toISOString().slice(0, 10),
      day: d,
      inCurrentMonth: true,
    });
  }

  while (cells.length < 42) {
    const nextDay = cells.length - (startDow + daysInMonth) + 1;
    const nextDate = new Date(Date.UTC(year, monthIndex + 1, nextDay));
    cells.push({
      isoDate: nextDate.toISOString().slice(0, 10),
      day: nextDay,
      inCurrentMonth: false,
    });
  }

  return cells;
}

export function isNewAnnouncement(
  item: Pick<AnnouncementRecord, 'publishAtIso' | 'createdAtIso'>,
  readIds: string[],
  nowMs: number = Date.now(),
): boolean {
  if (readIds.includes((item as AnnouncementRecord).id)) return false;
  const pubMs = Date.parse(item.publishAtIso || item.createdAtIso);
  if (Number.isNaN(pubMs)) return false;
  return nowMs - pubMs <= 5 * 24 * 60 * 60 * 1000;
}
