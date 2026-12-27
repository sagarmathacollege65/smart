import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ALL_CATEGORY_IDS,
  DEFAULT_CITIZEN_LOCATION,
  DEMO_ANNOUNCEMENTS,
} from '../data/announcementsCatalog.ts';
import type { AnnouncementRecord } from '../types/announcements.ts';
import {
  canOfficerTransitionAnnouncement,
  computeAnnouncementAnalytics,
  countUnreadForCitizen,
  filterAnnouncements,
  formatUnreadBadge,
  getCalendarDaysForMonth,
  getEffectiveStatus,
  getEmergencyBanners,
  isAnnouncementExpired,
  matchesCitizenLocation,
  sortAnnouncements,
} from './announcementLogic.ts';

const NOW_MS = Date.parse('2026-12-26T12:00:00.000Z');

describe('announcementLogic', () => {
  it('formats notification bell unread badge with 99+ cap and hidden zero', () => {
    assert.equal(formatUnreadBadge(0), null);
    assert.equal(formatUnreadBadge(-3), null);
    assert.equal(formatUnreadBadge(1), '1');
    assert.equal(formatUnreadBadge(99), '99');
    assert.equal(formatUnreadBadge(100), '99+');
    assert.equal(formatUnreadBadge(245), '99+');
  });

  it('automatically detects expired announcements based on deadline timestamp', () => {
    const expiredItem = DEMO_ANNOUNCEMENTS.find((a) => a.id === 'ann-expired-fert-10')!;
    const activeItem = DEMO_ANNOUNCEMENTS.find((a) => a.id === 'ann-benefits-allowance-02')!;

    assert.equal(isAnnouncementExpired(expiredItem, NOW_MS), true);
    assert.equal(getEffectiveStatus(expiredItem, NOW_MS), 'expired');
    assert.equal(isAnnouncementExpired(activeItem, NOW_MS), false);
    assert.equal(getEffectiveStatus(activeItem, NOW_MS), 'published');
  });

  it('matches hierarchical Nepal locations for Butwal Ward 11', () => {
    const loc = DEFAULT_CITIZEN_LOCATION; // Lumbini / Rupandehi / Butwal / Ward 11
    const national = {
      locationScope: 'nepal' as const,
      province: '',
      district: '',
      municipality: '',
      wardNumber: '',
    };
    const otherProvince = {
      locationScope: 'province' as const,
      province: 'Bagmati Province',
      district: '',
      municipality: '',
      wardNumber: '',
    };
    const matchingWard = {
      locationScope: 'ward' as const,
      province: 'Lumbini Province',
      district: 'Rupandehi',
      municipality: 'Butwal Sub-Metropolitan City',
      wardNumber: 'Ward 11',
    };
    const otherWard = {
      ...matchingWard,
      wardNumber: 'Ward 3',
    };

    assert.equal(matchesCitizenLocation(national, loc), true);
    assert.equal(matchesCitizenLocation(otherProvince, loc), false);
    assert.equal(matchesCitizenLocation(matchingWard, loc), true);
    assert.equal(matchesCitizenLocation(otherWard, loc), false);
  });

  it('sorts active emergency announcements above pinned and regular items', () => {
    const sorted = sortAnnouncements(
      DEMO_ANNOUNCEMENTS.filter((a) => a.status === 'published'),
      NOW_MS,
    );
    assert.equal(sorted[0].priority, 'emergency');
    assert.equal(sorted[0].id, 'ann-weather-rupandehi-01');
    // Expired notice should sort to the bottom
    assert.equal(sorted[sorted.length - 1].id, 'ann-expired-fert-10');
  });

  it('returns only active, non-dismissed emergency banners matching location', () => {
    const banners = getEmergencyBanners(
      DEMO_ANNOUNCEMENTS,
      DEFAULT_CITIZEN_LOCATION,
      [],
      NOW_MS,
    );
    assert.equal(banners.length, 1);
    assert.equal(banners[0].id, 'ann-weather-rupandehi-01');

    const afterDismiss = getEmergencyBanners(
      DEMO_ANNOUNCEMENTS,
      DEFAULT_CITIZEN_LOCATION,
      ['ann-weather-rupandehi-01'],
      NOW_MS,
    );
    assert.equal(afterDismiss.length, 0);
  });

  it('counts unread notices respecting category subscriptions while keeping safety alerts visible', () => {
    const noneSubscribed = countUnreadForCitizen(
      DEMO_ANNOUNCEMENTS,
      DEFAULT_CITIZEN_LOCATION,
      [],
      [],
      NOW_MS,
    );
    // Weather (emergency/safety-critical) and Health (safety-critical) remain counted
    assert.equal(noneSubscribed, 2);

    const allSubscribed = countUnreadForCitizen(
      DEMO_ANNOUNCEMENTS,
      DEFAULT_CITIZEN_LOCATION,
      ['ann-benefits-allowance-02'],
      ALL_CATEGORY_IDS,
      NOW_MS,
    );
    assert.equal(allSubscribed, 8);
  });

  it('filters announcements by tab, archive expiration, category, and search query', () => {
    const archiveItems = filterAnnouncements(
      DEMO_ANNOUNCEMENTS,
      {
        search: '',
        category: 'all',
        priority: 'all',
        scope: 'all',
        dateFilter: 'all',
        unreadOnly: false,
        respectLocation: true,
        tab: 'archive',
      },
      DEFAULT_CITIZEN_LOCATION,
      [],
      [],
      NOW_MS,
    );
    assert.equal(archiveItems.length, 1);
    assert.equal(archiveItems[0].id, 'ann-expired-fert-10');

    const searchItems = filterAnnouncements(
      DEMO_ANNOUNCEMENTS,
      {
        search: 'seed',
        category: 'agriculture',
        priority: 'all',
        scope: 'all',
        dateFilter: 'all',
        unreadOnly: false,
        respectLocation: true,
        tab: 'all',
      },
      DEFAULT_CITIZEN_LOCATION,
      [],
      [],
      NOW_MS,
    );
    assert.equal(searchItems.length, 1);
    assert.equal(searchItems[0].id, 'ann-agri-seeds-03');
  });

  it('enforces officer role transition permissions', () => {
    assert.equal(
      canOfficerTransitionAnnouncement({
        role: 'citizen',
        fromStatus: 'draft',
        toStatus: 'published',
        locationScope: 'ward',
      }),
      false,
    );
    assert.equal(
      canOfficerTransitionAnnouncement({
        role: 'ward_officer',
        fromStatus: 'draft',
        toStatus: 'published',
        locationScope: 'municipality',
      }),
      false,
    );
    assert.equal(
      canOfficerTransitionAnnouncement({
        role: 'ward_officer',
        fromStatus: 'approved',
        toStatus: 'published',
        locationScope: 'ward',
      }),
      true,
    );
    assert.equal(
      canOfficerTransitionAnnouncement({
        role: 'municipality_officer',
        fromStatus: 'pending_approval',
        toStatus: 'published',
        locationScope: 'municipality',
      }),
      true,
    );
  });

  it('computes real engagement and readership analytics from announcement records', () => {
    const sample: AnnouncementRecord[] = DEMO_ANNOUNCEMENTS;
    const stats = computeAnnouncementAnalytics(sample, NOW_MS);
    assert.equal(stats.totalPublished, 10);
    assert.equal(stats.activeCount, 9);
    assert.equal(stats.expiredCount, 1);
    assert.equal(stats.draftOrPendingCount, 2);
    assert.ok(stats.totalViews > 1500);
    assert.ok(stats.readRatePct > 50 && stats.readRatePct <= 100);
    assert.equal(stats.categoryEngagement.length, 9);
    assert.ok(stats.wardReach.length >= 3);
  });

  it('generates a complete 42-cell monthly calendar grid', () => {
    const cells = getCalendarDaysForMonth(2026, 11); // December 2026
    assert.equal(cells.length, 42);
    assert.equal(cells.filter((c) => c.inCurrentMonth).length, 31);
    assert.equal(cells.find((c) => c.isoDate === '2026-12-30')?.inCurrentMonth, true);
  });
});
