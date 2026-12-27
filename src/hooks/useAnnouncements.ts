import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ALL_CATEGORY_IDS,
  DEFAULT_CITIZEN_LOCATION,
  DEMO_ANNOUNCEMENTS,
} from '../data/announcementsCatalog.ts';
import { auth } from '../lib/firebase.ts';
import {
  createAnnouncementInFirestore,
  deleteAnnouncementInFirestore,
  incrementRelatedApplicationsInFirestore,
  recordAnnouncementViewInFirestore,
  saveAnnouncementUserState,
  subscribeAllAnnouncementsForOfficer,
  subscribeAnnouncementAuditLogs,
  subscribeAnnouncementUserState,
  subscribePublicAnnouncements,
  updateAnnouncementInFirestore,
} from '../services/announcementsStore.ts';
import { resolveUserRoles, type ResolvedRoleInfo } from '../services/citizenServicesStore.ts';
import type {
  AnnouncementAuditLog,
  AnnouncementCategory,
  AnnouncementDraftInput,
  AnnouncementLang,
  AnnouncementRecord,
  AnnouncementStatus,
  AnnouncementUserState,
  CitizenLocationPreference,
} from '../types/announcements.ts';
import {
  countUnreadForCitizen,
  getActivePublicAnnouncements,
  getEmergencyBanners,
  sortAnnouncements,
} from '../utils/announcementLogic.ts';

const LOCAL_ANN_KEY = 'smartpalika-announcements-v1';
const LOCAL_STATE_KEY = 'smartpalika-ann-user-state-v1';
const LOCAL_AUDIT_KEY = 'smartpalika-ann-audit-v1';

const DEFAULT_USER_STATE: AnnouncementUserState = {
  uid: 'local-citizen',
  readIds: ['ann-holiday-tihar-05', 'ann-muni-tax-08'],
  savedIds: ['ann-benefits-allowance-02'],
  viewedIds: [],
  dismissedBannerIds: [],
  subscribedCategories: [...ALL_CATEGORY_IDS],
  ...DEFAULT_CITIZEN_LOCATION,
  preferredLanguage: 'en',
  updatedAtIso: new Date().toISOString(),
};

function readLocalAnnouncements(): AnnouncementRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_ANN_KEY);
    if (!raw) return DEMO_ANNOUNCEMENTS;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as AnnouncementRecord[];
    }
  } catch {
    // Fallback to demo catalog
  }
  return DEMO_ANNOUNCEMENTS;
}

function readLocalUserState(): AnnouncementUserState {
  try {
    const raw = window.localStorage.getItem(LOCAL_STATE_KEY);
    if (!raw) return DEFAULT_USER_STATE;
    const parsed = JSON.parse(raw) as Partial<AnnouncementUserState>;
    if (parsed && typeof parsed === 'object') {
      return {
        ...DEFAULT_USER_STATE,
        ...parsed,
        readIds: Array.isArray(parsed.readIds) ? parsed.readIds : DEFAULT_USER_STATE.readIds,
        savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : DEFAULT_USER_STATE.savedIds,
        viewedIds: Array.isArray(parsed.viewedIds) ? parsed.viewedIds : [],
        dismissedBannerIds: Array.isArray(parsed.dismissedBannerIds)
          ? parsed.dismissedBannerIds
          : [],
        subscribedCategories: Array.isArray(parsed.subscribedCategories)
          ? parsed.subscribedCategories
          : [...ALL_CATEGORY_IDS],
        preferredLanguage: parsed.preferredLanguage === 'ne' ? 'ne' : 'en',
      };
    }
  } catch {
    // Ignore malformed state
  }
  return DEFAULT_USER_STATE;
}

function readLocalAuditLogs(): AnnouncementAuditLog[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_AUDIT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) return parsed as AnnouncementAuditLog[];
  } catch {
    // Ignore malformed logs
  }
  return [
    {
      id: 'demo-log-1',
      announcementId: 'ann-weather-rupandehi-01',
      actorUid: 'demo-admin',
      action: 'published',
      fromStatus: 'approved',
      toStatus: 'published',
      remarks: 'Activated emergency weather banner for Rupandehi District (Demo).',
      createdAtIso: '2026-12-26T06:00:00.000Z',
    },
    {
      id: 'demo-log-2',
      announcementId: 'ann-pending-park-11',
      actorUid: 'demo-ward',
      action: 'submitted_for_approval',
      fromStatus: 'draft',
      toStatus: 'pending_approval',
      remarks: 'Forwarded parking tariff notice for Municipality sign-off (Demo).',
      createdAtIso: '2026-12-26T04:30:00.000Z',
    },
  ];
}

export function useAnnouncements() {
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [roleInfo, setRoleInfo] = useState<ResolvedRoleInfo>({
    role: 'citizen',
    isWardOfficer: false,
    isMunicipalityOfficer: false,
    isAdmin: false,
  });
  const [localAnnouncements, setLocalAnnouncements] =
    useState<AnnouncementRecord[]>(readLocalAnnouncements);
  const [cloudAnnouncements, setCloudAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [localState, setLocalState] = useState<AnnouncementUserState>(readLocalUserState);
  const [cloudState, setCloudState] = useState<AnnouncementUserState | null>(null);
  const [localLogs, setLocalLogs] = useState<AnnouncementAuditLog[]>(readLocalAuditLogs);
  const [cloudLogs, setCloudLogs] = useState<AnnouncementAuditLog[]>([]);
  const [usingCloudAnnouncements, setUsingCloudAnnouncements] = useState(false);

  // Sync Firebase auth and role resolution
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      if (!user || !user.emailVerified) {
        setRoleInfo({
          role: 'citizen',
          isWardOfficer: false,
          isMunicipalityOfficer: false,
          isAdmin: false,
        });
        setUsingCloudAnnouncements(false);
        setCloudAnnouncements([]);
        setCloudState(null);
        setCloudLogs([]);
        return;
      }
      resolveUserRoles(user)
        .then((info) => setRoleInfo(info))
        .catch(() => {
          setRoleInfo({
            role: 'citizen',
            isWardOfficer: false,
            isMunicipalityOfficer: false,
            isAdmin: false,
          });
        });
    });
    return unsub;
  }, []);

  // Live Firestore subscriptions when signed in with verified Google Auth
  useEffect(() => {
    if (!fbUser || !fbUser.emailVerified) return undefined;

    const isOfficer = roleInfo.isWardOfficer || roleInfo.isMunicipalityOfficer;
    const unsubAnn = isOfficer
      ? subscribeAllAnnouncementsForOfficer((items) => {
          if (items.length > 0) {
            setCloudAnnouncements(items);
            setUsingCloudAnnouncements(true);
          } else {
            setUsingCloudAnnouncements(false);
          }
        })
      : subscribePublicAnnouncements((items) => {
          if (items.length > 0) {
            setCloudAnnouncements(items);
            setUsingCloudAnnouncements(true);
          } else {
            setUsingCloudAnnouncements(false);
          }
        });

    const unsubState = subscribeAnnouncementUserState(fbUser.uid, (state) => {
      setCloudState(state);
    });

    const unsubLogs = isOfficer
      ? subscribeAnnouncementAuditLogs((logs) => setCloudLogs(logs))
      : () => {};

    return () => {
      unsubAnn();
      unsubState();
      unsubLogs();
    };
  }, [fbUser, roleInfo.isWardOfficer, roleInfo.isMunicipalityOfficer]);

  // Persist local demo state
  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_ANN_KEY, JSON.stringify(localAnnouncements));
    } catch {
      // Ignore storage quota errors
    }
  }, [localAnnouncements]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(localState));
    } catch {
      // Ignore storage quota errors
    }
  }, [localState]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_AUDIT_KEY, JSON.stringify(localLogs));
    } catch {
      // Ignore storage quota errors
    }
  }, [localLogs]);

  const announcements = usingCloudAnnouncements ? cloudAnnouncements : localAnnouncements;
  const userState = fbUser && cloudState ? cloudState : localState;
  const auditLogs = usingCloudAnnouncements && cloudLogs.length > 0 ? cloudLogs : localLogs;
  const isOfficer = roleInfo.isWardOfficer || roleInfo.isMunicipalityOfficer;

  const persistState = useCallback(
    (updater: (prev: AnnouncementUserState) => AnnouncementUserState) => {
      const next = updater(fbUser && cloudState ? cloudState : localState);
      const stamped: AnnouncementUserState = {
        ...next,
        uid: fbUser?.uid ?? 'local-citizen',
        updatedAtIso: new Date().toISOString(),
      };
      setLocalState(stamped);
      if (fbUser && fbUser.emailVerified) {
        setCloudState(stamped);
        saveAnnouncementUserState(stamped).catch(() => {
          // Fallback remains safely stored locally
        });
      }
    },
    [fbUser, cloudState, localState],
  );

  const location: CitizenLocationPreference = useMemo(
    () => ({
      province: userState.province,
      district: userState.district,
      municipality: userState.municipality,
      wardNumber: userState.wardNumber,
    }),
    [userState.province, userState.district, userState.municipality, userState.wardNumber],
  );

  const activePublicAnnouncements = useMemo(
    () => getActivePublicAnnouncements(announcements, location, Date.now(), true),
    [announcements, location],
  );

  const allSortedAnnouncements = useMemo(
    () => sortAnnouncements(announcements, Date.now()),
    [announcements],
  );

  const emergencyBanners = useMemo(
    () => getEmergencyBanners(announcements, location, userState.dismissedBannerIds, Date.now()),
    [announcements, location, userState.dismissedBannerIds],
  );

  const unreadCount = useMemo(
    () =>
      countUnreadForCitizen(
        announcements,
        location,
        userState.readIds,
        userState.subscribedCategories,
        Date.now(),
      ),
    [announcements, location, userState.readIds, userState.subscribedCategories],
  );

  // Track bell wiggle trigger when unread count increases
  const prevUnreadRef = useRef<number>(unreadCount);
  const [bellPulseKey, setBellPulseKey] = useState(0);
  useEffect(() => {
    if (unreadCount > prevUnreadRef.current) {
      setBellPulseKey((k) => k + 1);
    }
    prevUnreadRef.current = unreadCount;
  }, [unreadCount]);

  const markAsRead = useCallback(
    (id: string) => {
      persistState((prev) => {
        if (prev.readIds.includes(id)) return prev;
        return { ...prev, readIds: [...prev.readIds, id] };
      });
    },
    [persistState],
  );

  const markAllAsRead = useCallback(() => {
    const activeIds = activePublicAnnouncements.map((a) => a.id);
    persistState((prev) => ({
      ...prev,
      readIds: Array.from(new Set([...prev.readIds, ...activeIds])),
    }));
  }, [activePublicAnnouncements, persistState]);

  const toggleSave = useCallback(
    (id: string) => {
      persistState((prev) => ({
        ...prev,
        savedIds: prev.savedIds.includes(id)
          ? prev.savedIds.filter((x) => x !== id)
          : [...prev.savedIds, id],
      }));
    },
    [persistState],
  );

  const dismissBanner = useCallback(
    (id: string) => {
      persistState((prev) => ({
        ...prev,
        dismissedBannerIds: prev.dismissedBannerIds.includes(id)
          ? prev.dismissedBannerIds
          : [...prev.dismissedBannerIds, id],
      }));
    },
    [persistState],
  );

  const updatePreferences = useCallback(
    (prefs: {
      location: CitizenLocationPreference;
      subscribedCategories: AnnouncementCategory[];
      preferredLanguage: AnnouncementLang;
    }) => {
      persistState((prev) => ({
        ...prev,
        ...prefs.location,
        subscribedCategories: prefs.subscribedCategories,
        preferredLanguage: prefs.preferredLanguage,
      }));
    },
    [persistState],
  );

  const setLanguage = useCallback(
    (lang: AnnouncementLang) => {
      persistState((prev) => ({ ...prev, preferredLanguage: lang }));
    },
    [persistState],
  );

  const recordView = useCallback(
    (item: AnnouncementRecord) => {
      const alreadyViewed = userState.viewedIds.includes(item.id);
      persistState((prev) => ({
        ...prev,
        readIds: prev.readIds.includes(item.id) ? prev.readIds : [...prev.readIds, item.id],
        viewedIds: prev.viewedIds.includes(item.id)
          ? prev.viewedIds
          : [...prev.viewedIds, item.id],
      }));

      if (item.storageMode === 'firestore' && fbUser && fbUser.emailVerified) {
        recordAnnouncementViewInFirestore(item.id, !alreadyViewed).catch(() => {});
      } else {
        setLocalAnnouncements((prev) =>
          prev.map((a) =>
            a.id === item.id
              ? {
                  ...a,
                  viewCount: a.viewCount + 1,
                  uniqueReadersCount: a.uniqueReadersCount + (alreadyViewed ? 0 : 1),
                }
              : a,
          ),
        );
      }
    },
    [fbUser, persistState, userState.viewedIds],
  );

  const recordRelatedApplication = useCallback(
    (announcementId: string) => {
      const target = announcements.find((a) => a.id === announcementId);
      if (!target) return;
      if (target.storageMode === 'firestore' && fbUser && fbUser.emailVerified) {
        incrementRelatedApplicationsInFirestore(announcementId).catch(() => {});
      } else {
        setLocalAnnouncements((prev) =>
          prev.map((a) =>
            a.id === announcementId
              ? { ...a, relatedApplicationsCount: a.relatedApplicationsCount + 1 }
              : a,
          ),
        );
      }
    },
    [announcements, fbUser],
  );

  const createOrUpdateAnnouncement = useCallback(
    async (
      draft: AnnouncementDraftInput,
      options: { existing?: AnnouncementRecord; actionLabel: string; remarks?: string },
    ) => {
      const actorUid = fbUser?.uid ?? 'demo-officer';
      const nowIso = new Date().toISOString();

      if (usingCloudAnnouncements && fbUser && fbUser.emailVerified) {
        if (options.existing && options.existing.storageMode === 'firestore') {
          await updateAnnouncementInFirestore({
            existing: options.existing,
            draft,
            actorUid,
            actionLabel: options.actionLabel,
            remarks: options.remarks,
          });
          return options.existing.id;
        }
        return createAnnouncementInFirestore({
          draft,
          actorUid,
          remarks: options.remarks,
        });
      }

      if (options.existing) {
        const updated: AnnouncementRecord = {
          ...options.existing,
          ...draft,
          approvalRemarks: options.remarks ?? options.existing.approvalRemarks,
          approvedByUid:
            draft.status === 'approved' || draft.status === 'published'
              ? actorUid
              : options.existing.approvedByUid,
          publishedByUid:
            draft.status === 'published' ? actorUid : options.existing.publishedByUid,
          editedByUid: actorUid,
          updatedAtIso: nowIso,
          storageMode: 'local',
        };
        setLocalAnnouncements((prev) =>
          prev.map((a) => (a.id === updated.id ? updated : a)),
        );
        setLocalLogs((prev) => [
          {
            id: `log-${Date.now()}`,
            announcementId: updated.id,
            actorUid,
            action: options.actionLabel,
            fromStatus: options.existing!.status,
            toStatus: draft.status,
            remarks: options.remarks || options.actionLabel,
            createdAtIso: nowIso,
          },
          ...prev,
        ]);
        return updated.id;
      }

      const newId = `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const created: AnnouncementRecord = {
        ...draft,
        id: newId,
        isDemoData: true,
        approvalRemarks: options.remarks ?? '',
        createdByUid: actorUid,
        approvedByUid: draft.status === 'approved' || draft.status === 'published' ? actorUid : '',
        publishedByUid: draft.status === 'published' ? actorUid : '',
        editedByUid: actorUid,
        viewCount: 0,
        uniqueReadersCount: 0,
        relatedApplicationsCount: 0,
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
        storageMode: 'local',
      };
      setLocalAnnouncements((prev) => [created, ...prev]);
      setLocalLogs((prev) => [
        {
          id: `log-${Date.now()}`,
          announcementId: newId,
          actorUid,
          action: options.actionLabel,
          fromStatus: '',
          toStatus: draft.status,
          remarks: options.remarks || 'Created announcement',
          createdAtIso: nowIso,
        },
        ...prev,
      ]);
      return newId;
    },
    [fbUser, usingCloudAnnouncements],
  );

  const transitionStatus = useCallback(
    async (
      item: AnnouncementRecord,
      nextStatus: AnnouncementStatus,
      remarks: string,
      actionLabel: string,
    ) => {
      const { id, ...rest } = item;
      void id;
      await createOrUpdateAnnouncement(
        {
          ...rest,
          status: nextStatus,
        },
        { existing: item, actionLabel, remarks },
      );
    },
    [createOrUpdateAnnouncement],
  );

  const togglePin = useCallback(
    async (item: AnnouncementRecord) => {
      const { id, ...rest } = item;
      void id;
      await createOrUpdateAnnouncement(
        { ...rest, isPinned: !item.isPinned },
        {
          existing: item,
          actionLabel: item.isPinned ? 'unpinned' : 'pinned',
          remarks: item.isPinned ? 'Unpinned from top' : 'Pinned to top of feed',
        },
      );
    },
    [createOrUpdateAnnouncement],
  );

  const removeAnnouncement = useCallback(
    async (item: AnnouncementRecord) => {
      if (item.storageMode === 'firestore' && fbUser && roleInfo.isAdmin) {
        await deleteAnnouncementInFirestore(item.id);
        return;
      }
      setLocalAnnouncements((prev) => prev.filter((a) => a.id !== item.id));
    },
    [fbUser, roleInfo.isAdmin],
  );

  const seedDemoToFirestore = useCallback(async () => {
    if (!fbUser || !roleInfo.isAdmin) return 0;
    let count = 0;
    for (const demo of DEMO_ANNOUNCEMENTS) {
      await createAnnouncementInFirestore({
        draft: {
          titleEn: demo.titleEn,
          titleNe: demo.titleNe,
          summaryEn: demo.summaryEn,
          summaryNe: demo.summaryNe,
          detailsEn: demo.detailsEn,
          detailsNe: demo.detailsNe,
          category: demo.category,
          priority: demo.priority,
          locationScope: demo.locationScope,
          province: demo.province,
          district: demo.district,
          municipality: demo.municipality,
          wardNumber: demo.wardNumber,
          status: demo.status === 'published' || demo.status === 'draft' || demo.status === 'pending_approval'
            ? demo.status
            : 'draft',
          isPinned: demo.isPinned,
          issuingOffice: demo.issuingOffice,
          contactInfo: demo.contactInfo,
          sourceUrl: demo.sourceUrl,
          eligibility: demo.eligibility,
          requiredDocuments: demo.requiredDocuments,
          attachments: demo.attachments,
          actionLabel: demo.actionLabel,
          actionKind: demo.actionKind,
          actionCategoryId: demo.actionCategoryId,
          actionServiceId: demo.actionServiceId,
          publishAtIso: demo.publishAtIso,
          expiresAtIso: demo.expiresAtIso,
          eventDateIso: demo.eventDateIso,
        },
        actorUid: fbUser.uid,
        remarks: 'Seeded clearly labeled demo announcement.',
      });
      count += 1;
    }
    return count;
  }, [fbUser, roleInfo.isAdmin]);

  return {
    fbUser,
    roleInfo,
    isOfficer,
    usingCloudAnnouncements,
    announcements: allSortedAnnouncements,
    activePublicAnnouncements,
    emergencyBanners,
    unreadCount,
    bellPulseKey,
    userState,
    location,
    auditLogs,
    markAsRead,
    markAllAsRead,
    toggleSave,
    dismissBanner,
    updatePreferences,
    setLanguage,
    recordView,
    recordRelatedApplication,
    createOrUpdateAnnouncement,
    transitionStatus,
    togglePin,
    removeAnnouncement,
    seedDemoToFirestore,
  };
}
