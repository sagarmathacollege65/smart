import {
  collection,
  deleteDoc,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import {
  ALL_CATEGORY_IDS,
  DEFAULT_CITIZEN_LOCATION,
} from '../data/announcementsCatalog.ts';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import type {
  AnnouncementActionKind,
  AnnouncementAttachmentMeta,
  AnnouncementAuditLog,
  AnnouncementCategory,
  AnnouncementDraftInput,
  AnnouncementLang,
  AnnouncementPriority,
  AnnouncementRecord,
  AnnouncementStatus,
  AnnouncementUserState,
  LocationScope,
} from '../types/announcements.ts';
import type { ServiceCategoryId } from '../types/citizenServices.ts';

const ANN_COLLECTION = 'announcements';
const USER_STATE_COLLECTION = 'announcementUserState';
const AUDIT_COLLECTION = 'announcementAuditLogs';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function clamp(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function sanitizeAttachments(items: AnnouncementAttachmentMeta[]): AnnouncementAttachmentMeta[] {
  return items.slice(0, 10).map((a) => ({
    name: clamp(a.name || 'notice-attachment', 160),
    kind: a.kind === 'pdf' ? 'pdf' : a.kind === 'image' ? 'image' : 'document',
    sizeKb: Math.max(0, Math.min(20480, Math.round(a.sizeKb || 0))),
  }));
}

function mapDocToAnnouncement(id: string, data: DocumentData): AnnouncementRecord {
  return {
    id,
    titleEn: String(data.titleEn ?? ''),
    titleNe: String(data.titleNe ?? ''),
    summaryEn: String(data.summaryEn ?? ''),
    summaryNe: String(data.summaryNe ?? ''),
    detailsEn: String(data.detailsEn ?? ''),
    detailsNe: String(data.detailsNe ?? ''),
    category: (data.category ?? 'municipal') as AnnouncementCategory,
    priority: (data.priority ?? 'general') as AnnouncementPriority,
    locationScope: (data.locationScope ?? 'municipality') as LocationScope,
    province: String(data.province ?? ''),
    district: String(data.district ?? ''),
    municipality: String(data.municipality ?? ''),
    wardNumber: String(data.wardNumber ?? ''),
    status: (data.status ?? 'draft') as AnnouncementStatus,
    isPinned: Boolean(data.isPinned),
    isDemoData: Boolean(data.isDemoData),
    issuingOffice: String(data.issuingOffice ?? ''),
    contactInfo: String(data.contactInfo ?? ''),
    sourceUrl: String(data.sourceUrl ?? ''),
    eligibility: String(data.eligibility ?? ''),
    requiredDocuments: Array.isArray(data.requiredDocuments)
      ? data.requiredDocuments.slice(0, 15).map(String)
      : [],
    attachments: Array.isArray(data.attachments)
      ? (data.attachments.slice(0, 10) as AnnouncementAttachmentMeta[])
      : [],
    actionLabel: String(data.actionLabel ?? ''),
    actionKind: (data.actionKind ?? 'none') as AnnouncementActionKind,
    actionCategoryId: String(data.actionCategoryId ?? '') as ServiceCategoryId | '',
    actionServiceId: String(data.actionServiceId ?? ''),
    publishAtIso: String(data.publishAtIso ?? ''),
    expiresAtIso: String(data.expiresAtIso ?? ''),
    eventDateIso: String(data.eventDateIso ?? ''),
    approvalRemarks: String(data.approvalRemarks ?? ''),
    createdByUid: String(data.createdByUid ?? ''),
    approvedByUid: String(data.approvedByUid ?? ''),
    publishedByUid: String(data.publishedByUid ?? ''),
    editedByUid: String(data.editedByUid ?? ''),
    viewCount: typeof data.viewCount === 'number' ? data.viewCount : 0,
    uniqueReadersCount: typeof data.uniqueReadersCount === 'number' ? data.uniqueReadersCount : 0,
    relatedApplicationsCount:
      typeof data.relatedApplicationsCount === 'number' ? data.relatedApplicationsCount : 0,
    createdAtIso: tsToIso(data.createdAt),
    updatedAtIso: tsToIso(data.updatedAt),
    storageMode: 'firestore',
  };
}

function mapDocToUserState(uid: string, data: DocumentData): AnnouncementUserState {
  return {
    uid,
    readIds: Array.isArray(data.readIds) ? data.readIds.slice(0, 200).map(String) : [],
    savedIds: Array.isArray(data.savedIds) ? data.savedIds.slice(0, 100).map(String) : [],
    viewedIds: Array.isArray(data.viewedIds) ? data.viewedIds.slice(0, 200).map(String) : [],
    dismissedBannerIds: Array.isArray(data.dismissedBannerIds)
      ? data.dismissedBannerIds.slice(0, 50).map(String)
      : [],
    subscribedCategories: Array.isArray(data.subscribedCategories)
      ? (data.subscribedCategories.slice(0, 12) as AnnouncementCategory[])
      : [...ALL_CATEGORY_IDS],
    province: String(data.province ?? DEFAULT_CITIZEN_LOCATION.province),
    district: String(data.district ?? DEFAULT_CITIZEN_LOCATION.district),
    municipality: String(data.municipality ?? DEFAULT_CITIZEN_LOCATION.municipality),
    wardNumber: String(data.wardNumber ?? DEFAULT_CITIZEN_LOCATION.wardNumber),
    preferredLanguage: data.preferredLanguage === 'ne' ? 'ne' : 'en',
    updatedAtIso: tsToIso(data.updatedAt),
  };
}

function mapDocToAudit(id: string, data: DocumentData): AnnouncementAuditLog {
  return {
    id,
    announcementId: String(data.announcementId ?? ''),
    actorUid: String(data.actorUid ?? ''),
    action: String(data.action ?? ''),
    fromStatus: String(data.fromStatus ?? '') as AnnouncementStatus | '',
    toStatus: String(data.toStatus ?? '') as AnnouncementStatus | '',
    remarks: String(data.remarks ?? ''),
    createdAtIso: tsToIso(data.createdAt),
  };
}

export function subscribePublicAnnouncements(
  onData: (items: AnnouncementRecord[]) => void,
  onError?: () => void,
): () => void {
  const q = query(
    collection(db, ANN_COLLECTION),
    where('status', 'in', ['published', 'expired', 'archived']),
    orderBy('updatedAt', 'desc'),
    limit(100),
  );
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => mapDocToAnnouncement(d.id, d.data()))),
    (error) => {
      console.warn('Firestore public announcements listener warning:', error);
      onError?.();
    },
  );
}

export function subscribeAllAnnouncementsForOfficer(
  onData: (items: AnnouncementRecord[]) => void,
): () => void {
  const q = query(
    collection(db, ANN_COLLECTION),
    orderBy('updatedAt', 'desc'),
    limit(120),
  );
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => mapDocToAnnouncement(d.id, d.data()))),
    (error) => handleFirestoreError(error, OperationType.LIST, ANN_COLLECTION),
  );
}

export function subscribeAnnouncementUserState(
  uid: string,
  onData: (state: AnnouncementUserState | null) => void,
): () => void {
  return onSnapshot(
    doc(db, USER_STATE_COLLECTION, uid),
    (snap) => {
      if (snap.exists()) {
        onData(mapDocToUserState(uid, snap.data()));
      } else {
        onData(null);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, `${USER_STATE_COLLECTION}/${uid}`),
  );
}

export function subscribeAnnouncementAuditLogs(
  onData: (logs: AnnouncementAuditLog[]) => void,
): () => void {
  const q = query(
    collection(db, AUDIT_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(60),
  );
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => mapDocToAudit(d.id, d.data()))),
    (error) => handleFirestoreError(error, OperationType.LIST, AUDIT_COLLECTION),
  );
}

export async function saveAnnouncementUserState(state: AnnouncementUserState): Promise<void> {
  const path = `${USER_STATE_COLLECTION}/${state.uid}`;
  try {
    await setDoc(doc(db, USER_STATE_COLLECTION, state.uid), {
      uid: state.uid,
      readIds: state.readIds.slice(-200),
      savedIds: state.savedIds.slice(-100),
      viewedIds: state.viewedIds.slice(-200),
      dismissedBannerIds: state.dismissedBannerIds.slice(-50),
      subscribedCategories: state.subscribedCategories.slice(0, 12),
      province: clamp(state.province, 80),
      district: clamp(state.district, 80),
      municipality: clamp(state.municipality, 120),
      wardNumber: clamp(state.wardNumber, 32),
      preferredLanguage: (state.preferredLanguage === 'ne' ? 'ne' : 'en') as AnnouncementLang,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function recordAnnouncementViewInFirestore(
  announcementId: string,
  isUnique: boolean,
): Promise<void> {
  try {
    await updateDoc(doc(db, ANN_COLLECTION, announcementId), {
      viewCount: increment(1),
      ...(isUnique ? { uniqueReadersCount: increment(1) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking analytics counter update
  }
}

export async function incrementRelatedApplicationsInFirestore(
  announcementId: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, ANN_COLLECTION, announcementId), {
      relatedApplicationsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking analytics counter update
  }
}

function buildPayload(draft: AnnouncementDraftInput) {
  return {
    titleEn: clamp(draft.titleEn, 180),
    titleNe: clamp(draft.titleNe, 220),
    summaryEn: clamp(draft.summaryEn, 400),
    summaryNe: clamp(draft.summaryNe, 500),
    detailsEn: clamp(draft.detailsEn, 4000),
    detailsNe: clamp(draft.detailsNe, 5000),
    category: draft.category,
    priority: draft.priority,
    locationScope: draft.locationScope,
    province: clamp(draft.province, 80),
    district: clamp(draft.district, 80),
    municipality: clamp(draft.municipality, 120),
    wardNumber: clamp(draft.wardNumber, 32),
    status: draft.status,
    isPinned: Boolean(draft.isPinned),
    isDemoData: true,
    issuingOffice: clamp(draft.issuingOffice, 160),
    contactInfo: clamp(draft.contactInfo, 240),
    sourceUrl: clamp(draft.sourceUrl, 300),
    eligibility: clamp(draft.eligibility, 1000),
    requiredDocuments: draft.requiredDocuments
      .map((d) => clamp(d, 140))
      .filter(Boolean)
      .slice(0, 15),
    attachments: sanitizeAttachments(draft.attachments),
    actionLabel: clamp(draft.actionLabel, 80),
    actionKind: draft.actionKind,
    actionCategoryId: clamp(draft.actionCategoryId, 40),
    actionServiceId: clamp(draft.actionServiceId, 64),
    publishAtIso: clamp(draft.publishAtIso, 40),
    expiresAtIso: clamp(draft.expiresAtIso, 40),
    eventDateIso: clamp(draft.eventDateIso, 40),
  };
}

export async function createAnnouncementInFirestore(params: {
  draft: AnnouncementDraftInput;
  actorUid: string;
  remarks?: string;
}): Promise<string> {
  const annId = `ann_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const batch = writeBatch(db);

  batch.set(doc(db, ANN_COLLECTION, annId), {
    ...buildPayload(params.draft),
    approvalRemarks: clamp(params.remarks ?? '', 600),
    createdByUid: params.actorUid,
    approvedByUid: params.draft.status === 'approved' || params.draft.status === 'published' ? params.actorUid : '',
    publishedByUid: params.draft.status === 'published' ? params.actorUid : '',
    editedByUid: params.actorUid,
    viewCount: 0,
    uniqueReadersCount: 0,
    relatedApplicationsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, AUDIT_COLLECTION, logId), {
    announcementId: annId,
    actorUid: params.actorUid,
    action: 'created',
    fromStatus: '',
    toStatus: params.draft.status,
    remarks: clamp(params.remarks ?? 'Created announcement draft', 600),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return annId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ANN_COLLECTION}/${annId}`);
  }
}

export async function updateAnnouncementInFirestore(params: {
  existing: AnnouncementRecord;
  draft: AnnouncementDraftInput;
  actorUid: string;
  actionLabel: string;
  remarks?: string;
}): Promise<void> {
  const { existing, draft, actorUid, actionLabel, remarks = '' } = params;
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const batch = writeBatch(db);

  batch.update(doc(db, ANN_COLLECTION, existing.id), {
    ...buildPayload(draft),
    approvalRemarks: clamp(remarks || existing.approvalRemarks, 600),
    approvedByUid:
      draft.status === 'approved' || (draft.status === 'published' && !existing.approvedByUid)
        ? actorUid
        : existing.approvedByUid,
    publishedByUid:
      draft.status === 'published' ? actorUid : existing.publishedByUid,
    editedByUid: actorUid,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, AUDIT_COLLECTION, logId), {
    announcementId: existing.id,
    actorUid,
    action: clamp(actionLabel, 60),
    fromStatus: existing.status,
    toStatus: draft.status,
    remarks: clamp(remarks || actionLabel, 600),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ANN_COLLECTION}/${existing.id}`);
  }
}

export async function deleteAnnouncementInFirestore(announcementId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, ANN_COLLECTION, announcementId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${ANN_COLLECTION}/${announcementId}`);
  }
}
