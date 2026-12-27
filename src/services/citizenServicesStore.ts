import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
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
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase.ts';
import type {
  ApplicationStatus,
  CitizenApplicationRecord,
  CitizenNotificationRecord,
  ServiceCategoryId,
  UploadedDocumentMeta,
  UserRole,
} from '../types/citizenServices.ts';
import { generateTrackingRef } from '../utils/citizenServicesLogic.ts';

const APPS_COLLECTION = 'citizenApplications';
const NOTIFS_COLLECTION = 'citizenNotifications';
const PROFILES_COLLECTION = 'citizenProfiles';
const ADMINS_COLLECTION = 'admins';
const WARD_OFFICERS_COLLECTION = 'wardOfficers';
const MUNI_OFFICERS_COLLECTION = 'municipalityOfficers';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function mapDocToApp(id: string, data: DocumentData): CitizenApplicationRecord {
  return {
    id,
    refId: String(data.refId ?? ''),
    applicantUid: String(data.applicantUid ?? ''),
    applicantName: String(data.applicantName ?? ''),
    categoryId: data.categoryId as ServiceCategoryId,
    serviceId: String(data.serviceId ?? ''),
    serviceTitle: String(data.serviceTitle ?? ''),
    municipality: String(data.municipality ?? ''),
    wardNumber: String(data.wardNumber ?? ''),
    locationDetails: String(data.locationDetails ?? ''),
    notes: String(data.notes ?? ''),
    formFields: (data.formFields && typeof data.formFields === 'object'
      ? data.formFields
      : {}) as Record<string, string>,
    checkedDocuments: Array.isArray(data.checkedDocuments)
      ? data.checkedDocuments.slice(0, 15).map(String)
      : [],
    uploadedDocuments: Array.isArray(data.uploadedDocuments)
      ? (data.uploadedDocuments.slice(0, 10) as UploadedDocumentMeta[])
      : [],
    requiresMunicipality: Boolean(data.requiresMunicipality),
    status: (data.status ?? 'submitted') as ApplicationStatus,
    wardOfficerUid: String(data.wardOfficerUid ?? ''),
    wardRemarks: String(data.wardRemarks ?? ''),
    municipalityOfficerUid: String(data.municipalityOfficerUid ?? ''),
    municipalityRemarks: String(data.municipalityRemarks ?? ''),
    contributionPointsAwarded:
      typeof data.contributionPointsAwarded === 'number'
        ? data.contributionPointsAwarded
        : 0,
    isDemoData: Boolean(data.isDemoData),
    createdAtIso: tsToIso(data.createdAt),
    updatedAtIso: tsToIso(data.updatedAt),
    storageMode: 'firestore',
  };
}

function mapDocToNotif(id: string, data: DocumentData): CitizenNotificationRecord {
  return {
    id,
    recipientUid: String(data.recipientUid ?? ''),
    applicationId: String(data.applicationId ?? ''),
    refId: String(data.refId ?? ''),
    title: String(data.title ?? ''),
    message: String(data.message ?? ''),
    status: (data.status ?? 'submitted') as ApplicationStatus,
    isRead: Boolean(data.isRead),
    createdAtIso: tsToIso(data.createdAt),
  };
}

function clampStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function sanitizeFormFields(raw: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  const entries = Object.entries(raw).slice(0, 15);
  for (const [k, v] of entries) {
    const cleanKey = k.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 40);
    if (!cleanKey) continue;
    out[cleanKey] = clampStr(String(v ?? ''), 200);
  }
  return out;
}

function sanitizeDocMeta(docs: UploadedDocumentMeta[]): UploadedDocumentMeta[] {
  return docs.slice(0, 10).map((d) => ({
    name: clampStr(d.name || 'attachment', 160),
    kind: d.kind === 'photo' ? 'photo' : 'document',
    sizeKb: Math.max(0, Math.min(20480, Math.round(d.sizeKb || 0))),
  }));
}

export interface ResolvedRoleInfo {
  role: UserRole;
  isWardOfficer: boolean;
  isMunicipalityOfficer: boolean;
  isAdmin: boolean;
}

export async function resolveUserRoles(user: User): Promise<ResolvedRoleInfo> {
  const isBootstrapAdmin =
    Boolean(user.emailVerified) && user.email === BOOTSTRAP_ADMIN_EMAIL;
  if (isBootstrapAdmin) {
    return {
      role: 'admin',
      isWardOfficer: true,
      isMunicipalityOfficer: true,
      isAdmin: true,
    };
  }

  let isAdmin = false;
  let isWardOfficer = false;
  let isMunicipalityOfficer = false;

  try {
    const [admSnap, wardSnap, muniSnap] = await Promise.all([
      getDoc(doc(db, ADMINS_COLLECTION, user.uid)),
      getDoc(doc(db, WARD_OFFICERS_COLLECTION, user.uid)),
      getDoc(doc(db, MUNI_OFFICERS_COLLECTION, user.uid)),
    ]);
    isAdmin = admSnap.exists();
    isWardOfficer = isAdmin || wardSnap.exists();
    isMunicipalityOfficer = isAdmin || muniSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${WARD_OFFICERS_COLLECTION}/${user.uid}`);
  }

  const role: UserRole = isAdmin
    ? 'admin'
    : isMunicipalityOfficer
      ? 'municipality_officer'
      : isWardOfficer
        ? 'ward_officer'
        : 'citizen';

  return { role, isWardOfficer, isMunicipalityOfficer, isAdmin };
}

export async function ensureCitizenProfile(user: User): Promise<number> {
  const path = `${PROFILES_COLLECTION}/${user.uid}`;
  try {
    const ref = doc(db, PROFILES_COLLECTION, user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: clampStr(user.displayName || user.email?.split('@')[0] || 'Citizen', 120),
        contributionPoints: 0,
        updatedAt: serverTimestamp(),
      });
      return 0;
    }
    const data = snap.data();
    return typeof data.contributionPoints === 'number' ? data.contributionPoints : 0;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeCitizenProfile(
  uid: string,
  onPoints: (points: number) => void,
): () => void {
  const path = `${PROFILES_COLLECTION}/${uid}`;
  return onSnapshot(
    doc(db, PROFILES_COLLECTION, uid),
    (snap) => {
      if (snap.exists()) {
        const pts = snap.data().contributionPoints;
        onPoints(typeof pts === 'number' ? pts : 0);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path),
  );
}

export function subscribeMyApplications(
  uid: string,
  onData: (apps: CitizenApplicationRecord[]) => void,
): () => void {
  const q = query(
    collection(db, APPS_COLLECTION),
    where('applicantUid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => mapDocToApp(d.id, d.data())));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, APPS_COLLECTION),
  );
}

export function subscribeOfficerApplications(
  onData: (apps: CitizenApplicationRecord[]) => void,
): () => void {
  const q = query(
    collection(db, APPS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(80),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => mapDocToApp(d.id, d.data())));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, APPS_COLLECTION),
  );
}

export function subscribeMyNotifications(
  uid: string,
  onData: (items: CitizenNotificationRecord[]) => void,
): () => void {
  const q = query(
    collection(db, NOTIFS_COLLECTION),
    where('recipientUid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(30),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => mapDocToNotif(d.id, d.data())));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, NOTIFS_COLLECTION),
  );
}

export interface SubmitApplicationInput {
  applicantUid: string;
  applicantName: string;
  categoryId: ServiceCategoryId;
  serviceId: string;
  serviceTitle: string;
  municipality: string;
  wardNumber: string;
  locationDetails: string;
  notes: string;
  formFields: Record<string, string>;
  checkedDocuments: string[];
  uploadedDocuments: UploadedDocumentMeta[];
  requiresMunicipality: boolean;
  existingCount: number;
}

export async function createCitizenApplication(
  input: SubmitApplicationInput,
): Promise<{ id: string; refId: string }> {
  const appId = `app_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const notifId = `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const refId = generateTrackingRef(input.existingCount, appId.slice(-3));

  const batch = writeBatch(db);
  batch.set(doc(db, APPS_COLLECTION, appId), {
    refId,
    applicantUid: input.applicantUid,
    applicantName: clampStr(input.applicantName, 120),
    categoryId: input.categoryId,
    serviceId: input.serviceId.replace(/[^a-z0-9_]/g, '').slice(0, 64),
    serviceTitle: clampStr(input.serviceTitle, 140),
    municipality: clampStr(input.municipality, 100),
    wardNumber: clampStr(input.wardNumber, 32),
    locationDetails: clampStr(input.locationDetails, 240),
    notes: clampStr(input.notes, 1000),
    formFields: sanitizeFormFields(input.formFields),
    checkedDocuments: input.checkedDocuments.slice(0, 15).map((s) => clampStr(s, 140)),
    uploadedDocuments: sanitizeDocMeta(input.uploadedDocuments),
    requiresMunicipality: Boolean(input.requiresMunicipality),
    status: 'submitted',
    wardOfficerUid: '',
    wardRemarks: '',
    municipalityOfficerUid: '',
    municipalityRemarks: '',
    contributionPointsAwarded: 0,
    isDemoData: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, NOTIFS_COLLECTION, notifId), {
    recipientUid: input.applicantUid,
    applicationId: appId,
    refId,
    title: 'Application Submitted',
    message: clampStr(
      `Your ${input.serviceTitle} application (${refId}) has been queued for Ward verification.`,
      500,
    ),
    status: 'submitted',
    isRead: false,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { id: appId, refId };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${APPS_COLLECTION}/${appId}`);
  }
}

export async function resubmitCitizenApplication(
  applicationId: string,
  updates: {
    locationDetails: string;
    notes: string;
    formFields: Record<string, string>;
    checkedDocuments: string[];
    uploadedDocuments: UploadedDocumentMeta[];
  },
): Promise<void> {
  const path = `${APPS_COLLECTION}/${applicationId}`;
  try {
    await updateDoc(doc(db, APPS_COLLECTION, applicationId), {
      locationDetails: clampStr(updates.locationDetails, 240),
      notes: clampStr(updates.notes, 1000),
      formFields: sanitizeFormFields(updates.formFields),
      checkedDocuments: updates.checkedDocuments.slice(0, 15).map((s) => clampStr(s, 140)),
      uploadedDocuments: sanitizeDocMeta(updates.uploadedDocuments),
      status: 'submitted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function officerReviewApplication(params: {
  application: CitizenApplicationRecord;
  officerUid: string;
  officerKind: 'ward' | 'municipality';
  nextStatus: ApplicationStatus;
  remarks: string;
  awardPointsDelta?: number;
}): Promise<void> {
  const { application, officerUid, officerKind, nextStatus, remarks, awardPointsDelta = 0 } = params;
  const appPath = `${APPS_COLLECTION}/${application.id}`;
  const notifId = `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const safeDelta = Math.max(0, Math.min(50, Math.floor(awardPointsDelta)));
  const newAwarded = Math.min(50, application.contributionPointsAwarded + safeDelta);

  const batch = writeBatch(db);
  if (officerKind === 'ward') {
    batch.update(doc(db, APPS_COLLECTION, application.id), {
      status: nextStatus,
      wardOfficerUid: officerUid,
      wardRemarks: clampStr(remarks, 600),
      contributionPointsAwarded: newAwarded,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.update(doc(db, APPS_COLLECTION, application.id), {
      status: nextStatus,
      municipalityOfficerUid: officerUid,
      municipalityRemarks: clampStr(remarks, 600),
      contributionPointsAwarded: newAwarded,
      updatedAt: serverTimestamp(),
    });
  }

  const labelMap: Record<ApplicationStatus, string> = {
    submitted: 'Submitted',
    ward_reviewing: 'Under Ward Verification',
    correction_requested: 'Correction Requested',
    forwarded_to_municipality: 'Forwarded to Nagarpalika',
    approved: 'Application Approved',
    rejected: 'Application Rejected',
  };

  batch.set(doc(db, NOTIFS_COLLECTION, notifId), {
    recipientUid: application.applicantUid,
    applicationId: application.id,
    refId: application.refId,
    title: labelMap[nextStatus],
    message: clampStr(
      `${application.serviceTitle} (${application.refId}): ${remarks || labelMap[nextStatus]}${
        safeDelta > 0 ? ` · +${safeDelta} Citizen Contribution Points awarded.` : ''
      }`,
      500,
    ),
    status: nextStatus,
    isRead: false,
    createdAt: serverTimestamp(),
  });

  if (safeDelta > 0) {
    try {
      const profileRef = doc(db, PROFILES_COLLECTION, application.applicantUid);
      const profileSnap = await getDoc(profileRef);
      if (profileSnap.exists()) {
        const current = Number(profileSnap.data().contributionPoints ?? 0);
        batch.update(profileRef, {
          contributionPoints: Math.min(100000, current + safeDelta),
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Profile might not exist yet; application points field still records the award.
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, appPath);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `${NOTIFS_COLLECTION}/${notificationId}`;
  try {
    await updateDoc(doc(db, NOTIFS_COLLECTION, notificationId), {
      isRead: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function assignOfficerRole(params: {
  adminUid: string;
  targetUid: string;
  roleKind: 'ward' | 'municipality';
  municipality: string;
  wardNumber?: string;
}): Promise<void> {
  const col = params.roleKind === 'ward' ? WARD_OFFICERS_COLLECTION : MUNI_OFFICERS_COLLECTION;
  const cleanUid = params.targetUid.trim();
  const path = `${col}/${cleanUid}`;
  try {
    await setDoc(doc(db, col, cleanUid), {
      uid: cleanUid,
      municipality: clampStr(params.municipality, 100),
      ...(params.roleKind === 'ward' && params.wardNumber
        ? { wardNumber: clampStr(params.wardNumber, 32) }
        : {}),
      assignedBy: params.adminUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeOfficerRole(
  roleKind: 'ward' | 'municipality',
  targetUid: string,
): Promise<void> {
  const col = roleKind === 'ward' ? WARD_OFFICERS_COLLECTION : MUNI_OFFICERS_COLLECTION;
  const cleanUid = targetUid.trim();
  try {
    await deleteDoc(doc(db, col, cleanUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${col}/${cleanUid}`);
  }
}

export async function listOfficerAssignments(): Promise<{
  ward: { uid: string; municipality: string; wardNumber?: string }[];
  municipality: { uid: string; municipality: string }[];
}> {
  try {
    const [wardSnap, muniSnap] = await Promise.all([
      getDocs(query(collection(db, WARD_OFFICERS_COLLECTION), limit(50))),
      getDocs(query(collection(db, MUNI_OFFICERS_COLLECTION), limit(50))),
    ]);
    return {
      ward: wardSnap.docs.map((d) => ({
        uid: d.id,
        municipality: String(d.data().municipality ?? ''),
        wardNumber: d.data().wardNumber ? String(d.data().wardNumber) : undefined,
      })),
      municipality: muniSnap.docs.map((d) => ({
        uid: d.id,
        municipality: String(d.data().municipality ?? ''),
      })),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, WARD_OFFICERS_COLLECTION);
  }
}
