import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  Building2,
  CheckCircle2,
  Clock3,
  Download,
  FileBadge2,
  FileCheck2,
  HandCoins,
  Landmark,
  LogIn,
  LogOut,
  MessageSquareWarning,
  RefreshCcw,
  Search,
  ShieldCheck,
  Siren,
  Sprout,
} from 'lucide-react';
import {
  DEMO_PREVIEW_APPLICATIONS,
  getCategoryById,
  getServiceById,
  SERVICE_CATEGORIES,
} from '../data/citizenServicesCatalog.ts';
import type { SavedUserLocation } from '../data/nepalLocations.ts';
import {
  auth,
  googleProvider,
  testFirestoreConnection,
} from '../lib/firebase.ts';
import {
  createCitizenApplication,
  ensureCitizenProfile,
  markNotificationRead,
  officerReviewApplication,
  resolveUserRoles,
  resubmitCitizenApplication,
  subscribeCitizenProfile,
  subscribeMyApplications,
  subscribeMyNotifications,
  subscribeOfficerApplications,
  type ResolvedRoleInfo,
} from '../services/citizenServicesStore.ts';
import type {
  ApplicationStatus,
  CitizenApplicationRecord,
  CitizenNotificationRecord,
  CitizenServicePrefill,
  ServiceCategoryId,
  ServiceDefinition,
  UploadedDocumentMeta,
} from '../types/citizenServices.ts';
import {
  generateTrackingRef,
  getStatusMeta,
  getSubmissionSuccessMessage,
  summarizeApplications,
} from '../utils/citizenServicesLogic.ts';
import { CertificatePreviewModal } from './citizen-services/CertificatePreviewModal.tsx';
import { OfficerReviewPanel } from './citizen-services/OfficerReviewPanel.tsx';
import { ServiceApplicationModal } from './citizen-services/ServiceApplicationModal.tsx';

const LOCAL_APPS_KEY = 'innovate-nepal-cs-local-apps-v1';
const LOCAL_NOTIFS_KEY = 'innovate-nepal-cs-local-notifs-v1';

const CATEGORY_ICONS: Record<ServiceCategoryId, typeof Landmark> = {
  ward_office: Landmark,
  municipality: Building2,
  grievances: MessageSquareWarning,
  allowances: HandCoins,
  agriculture: Sprout,
  certificates: FileBadge2,
};

function loadLocalApps(): CitizenApplicationRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_APPS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as CitizenApplicationRecord[];
      }
    }
  } catch {
    // Fallback cleanly.
  }
  return DEMO_PREVIEW_APPLICATIONS;
}

function loadLocalNotifs(): CitizenNotificationRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_NOTIFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return parsed as CitizenNotificationRecord[];
    }
  } catch {
    // Ignore.
  }
  return [];
}

function WorkflowStepper({
  status,
  requiresMunicipality,
}: {
  status: ApplicationStatus;
  requiresMunicipality: boolean;
}) {
  const steps = requiresMunicipality
    ? ['Submitted', 'Ward Review', 'Nagarpalika', 'Decision']
    : ['Submitted', 'Ward Review', 'Final Decision'];
  const currentIdx = getStatusMeta(status).stepIndex;
  const mappedIdx = requiresMunicipality
    ? currentIdx
    : Math.min(2, currentIdx >= 3 ? 2 : currentIdx);

  return (
    <div className="flex items-center gap-1.5 text-[10px] font-semibold">
      {steps.map((label, idx) => {
        const done = idx < mappedIdx || status === 'approved';
        const active = idx === mappedIdx && status !== 'approved';
        return (
          <div key={label} className="flex items-center gap-1.5 flex-1 min-w-0">
            <span
              className={`h-1.5 flex-1 rounded-full ${
                status === 'rejected' && idx === mappedIdx
                  ? 'bg-[#991B1B]'
                  : status === 'correction_requested' && idx === mappedIdx
                    ? 'bg-[#EA580C]'
                    : done
                      ? 'bg-[#0F766E]'
                      : active
                        ? 'bg-[#1E40AF]'
                        : 'bg-[#CBD5E1] dark:bg-[#334155]'
              }`}
              title={label}
            />
          </div>
        );
      })}
    </div>
  );
}

export interface CitizenServicesViewProps {
  defaultName?: string;
  defaultLocation?: SavedUserLocation;
  initialPrefill?: CitizenServicePrefill | null;
  initialCategoryId?: ServiceCategoryId | null;
  onClearPrefill?: () => void;
  onVerifiedPointsChange?: (points: number) => void;
  onOpenSos?: () => void;
  onDataSync?: (payload: {
    apps: CitizenApplicationRecord[];
    notifs: CitizenNotificationRecord[];
  }) => void;
}

export function CitizenServicesView({
  defaultName = '',
  defaultLocation,
  initialPrefill = null,
  initialCategoryId = null,
  onClearPrefill,
  onVerifiedPointsChange,
  onOpenSos,
  onDataSync,
}: CitizenServicesViewProps) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<ResolvedRoleInfo>({
    role: 'citizen',
    isWardOfficer: false,
    isMunicipalityOfficer: false,
    isAdmin: false,
  });
  const [authError, setAuthError] = useState<string | null>(null);

  const [workspaceTab, setWorkspaceTab] = useState<'citizen' | 'ward' | 'municipality'>('citizen');
  const [activeCategoryId, setActiveCategoryId] = useState<ServiceCategoryId | null>(
    initialPrefill ? initialPrefill.categoryId : initialCategoryId,
  );
  const [activeServiceModal, setActiveServiceModal] = useState<ServiceDefinition | null>(() =>
    initialPrefill ? getServiceById(initialPrefill.serviceId) ?? null : null,
  );
  const [certificatePreviewApp, setCertificatePreviewApp] =
    useState<CitizenApplicationRecord | null>(null);
  const [resubmitTarget, setResubmitTarget] = useState<CitizenApplicationRecord | null>(null);
  const [prefillState, setPrefillState] = useState<CitizenServicePrefill | null>(initialPrefill);

  const [localApps, setLocalApps] = useState<CitizenApplicationRecord[]>(loadLocalApps);
  const [localNotifs, setLocalNotifs] = useState<CitizenNotificationRecord[]>(loadLocalNotifs);
  const [cloudApps, setCloudApps] = useState<CitizenApplicationRecord[]>([]);
  const [officerApps, setOfficerApps] = useState<CitizenApplicationRecord[]>([]);
  const [cloudNotifs, setCloudNotifs] = useState<CitizenNotificationRecord[]>([]);
  const [verifiedPoints, setVerifiedPoints] = useState<number>(0);

  const [searchRef, setSearchRef] = useState('');
  const [statusToast, setStatusToast] = useState<string | null>(null);

  // Sync local preview store when signed out of Google
  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_APPS_KEY, JSON.stringify(localApps));
    } catch {
      // Ignore storage errors.
    }
  }, [localApps]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_NOTIFS_KEY, JSON.stringify(localNotifs));
    } catch {
      // Ignore storage errors.
    }
  }, [localNotifs]);

  // Firebase Auth initialization & startup connection probe
  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setRoles({
          role: 'citizen',
          isWardOfficer: false,
          isMunicipalityOfficer: false,
          isAdmin: false,
        });
        setCloudApps([]);
        setOfficerApps([]);
        setCloudNotifs([]);
        return;
      }
      try {
        const [resolvedRoles, pts] = await Promise.all([
          resolveUserRoles(user),
          ensureCitizenProfile(user),
        ]);
        setRoles(resolvedRoles);
        setVerifiedPoints(pts);
        onVerifiedPointsChange?.(pts);
      } catch (err) {
        setAuthError(
          err instanceof Error
            ? 'Could not load cloud profile. Check Firestore permissions.'
            : 'Cloud sync error.',
        );
      }
    });
    return () => unsub();
  }, []);

  // Auth-gated live Firestore subscriptions
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const unsubProfile = subscribeCitizenProfile(firebaseUser.uid, (pts) => {
      setVerifiedPoints(pts);
      onVerifiedPointsChange?.(pts);
    });
    const unsubApps = subscribeMyApplications(firebaseUser.uid, setCloudApps);
    const unsubNotifs = subscribeMyNotifications(firebaseUser.uid, setCloudNotifs);
    return () => {
      unsubProfile();
      unsubApps();
      unsubNotifs();
    };
  }, [authReady, firebaseUser?.uid]);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    if (!roles.isWardOfficer && !roles.isMunicipalityOfficer) return;
    return subscribeOfficerApplications(setOfficerApps);
  }, [authReady, firebaseUser?.uid, roles.isWardOfficer, roles.isMunicipalityOfficer]);

  const isCloudSynced = Boolean(firebaseUser);
  const myApps = isCloudSynced ? cloudApps : localApps;
  const myNotifs = isCloudSynced ? cloudNotifs : localNotifs;
  const summary = useMemo(() => summarizeApplications(myApps), [myApps]);
  const unreadCount = useMemo(
    () => myNotifs.filter((n) => !n.isRead).length,
    [myNotifs],
  );
  const totalServiceCount = useMemo(
    () => SERVICE_CATEGORIES.reduce((acc, c) => acc + c.services.length, 0),
    [],
  );

  useEffect(() => {
    onDataSync?.({ apps: myApps, notifs: myNotifs });
  }, [myApps, myNotifs]);

  const filteredApps = useMemo(() => {
    const q = searchRef.trim().toLowerCase();
    if (!q) return myApps;
    return myApps.filter(
      (a) =>
        a.refId.toLowerCase().includes(q) ||
        a.serviceTitle.toLowerCase().includes(q) ||
        a.applicantName.toLowerCase().includes(q) ||
        a.municipality.toLowerCase().includes(q),
    );
  }, [myApps, searchRef]);

  async function handleGoogleSignIn() {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google sign-in popup was closed or blocked.',
      );
    }
  }

  async function handleSubmitApplication(payload: {
    applicantName: string;
    municipality: string;
    wardNumber: string;
    locationDetails: string;
    notes: string;
    formFields: Record<string, string>;
    checkedDocuments: string[];
    uploadedDocuments: UploadedDocumentMeta[];
  }): Promise<{ refId: string }> {
    const service = activeServiceModal;
    if (!service) throw new Error('No service selected.');

    if (resubmitTarget) {
      if (isCloudSynced && resubmitTarget.storageMode === 'firestore') {
        await resubmitCitizenApplication(resubmitTarget.id, {
          locationDetails: payload.locationDetails,
          notes: payload.notes,
          formFields: payload.formFields,
          checkedDocuments: payload.checkedDocuments,
          uploadedDocuments: payload.uploadedDocuments,
        });
      } else {
        setLocalApps((prev) =>
          prev.map((a) =>
            a.id === resubmitTarget.id
              ? {
                  ...a,
                  locationDetails: payload.locationDetails,
                  notes: payload.notes,
                  formFields: payload.formFields,
                  checkedDocuments: payload.checkedDocuments,
                  uploadedDocuments: payload.uploadedDocuments,
                  status: 'submitted',
                  updatedAtIso: new Date().toISOString(),
                }
              : a,
          ),
        );
      }
      setStatusToast(getSubmissionSuccessMessage(service.categoryId));
      setResubmitTarget(null);
      return { refId: resubmitTarget.refId };
    }

    if (isCloudSynced && firebaseUser) {
      const created = await createCitizenApplication({
        applicantUid: firebaseUser.uid,
        applicantName: payload.applicantName,
        categoryId: service.categoryId,
        serviceId: service.id,
        serviceTitle: service.title,
        municipality: payload.municipality,
        wardNumber: payload.wardNumber,
        locationDetails: payload.locationDetails,
        notes: payload.notes,
        formFields: payload.formFields,
        checkedDocuments: payload.checkedDocuments,
        uploadedDocuments: payload.uploadedDocuments,
        requiresMunicipality: service.requiresMunicipality,
        existingCount: cloudApps.length,
      });
      setStatusToast(getSubmissionSuccessMessage(service.categoryId));
      setPrefillState(null);
      onClearPrefill?.();
      return { refId: created.refId };
    }

    // Local preview fallback when user has not connected Google / Firestore yet
    const nowIso = new Date().toISOString();
    const refId = generateTrackingRef(localApps.length);
    const localId = `local_${Date.now()}`;
    const newRecord: CitizenApplicationRecord = {
      id: localId,
      refId,
      applicantUid: 'demo-local',
      applicantName: payload.applicantName,
      categoryId: service.categoryId,
      serviceId: service.id,
      serviceTitle: service.title,
      municipality: payload.municipality,
      wardNumber: payload.wardNumber,
      locationDetails: payload.locationDetails,
      notes: payload.notes,
      formFields: payload.formFields,
      checkedDocuments: payload.checkedDocuments,
      uploadedDocuments: payload.uploadedDocuments,
      requiresMunicipality: service.requiresMunicipality,
      status: 'submitted',
      wardOfficerUid: '',
      wardRemarks: '',
      municipalityOfficerUid: '',
      municipalityRemarks: '',
      contributionPointsAwarded: 0,
      isDemoData: true,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      storageMode: 'local',
    };
    setLocalApps((prev) => [newRecord, ...prev]);
    setLocalNotifs((prev) => [
      {
        id: `lntf_${Date.now()}`,
        recipientUid: 'demo-local',
        applicationId: localId,
        refId,
        title: 'Application Submitted',
        message: `${service.title} (${refId}) queued for Ward verification (local preview).`,
        status: 'submitted',
        isRead: false,
        createdAtIso: nowIso,
      },
      ...prev,
    ]);
    setStatusToast(getSubmissionSuccessMessage(service.categoryId));
    setPrefillState(null);
    onClearPrefill?.();
    return { refId };
  }

  async function handleOfficerAction(params: {
    application: CitizenApplicationRecord;
    nextStatus: ApplicationStatus;
    remarks: string;
    awardPointsDelta: number;
  }) {
    if (!firebaseUser) return;
    await officerReviewApplication({
      application: params.application,
      officerUid: firebaseUser.uid,
      officerKind: workspaceTab === 'municipality' ? 'municipality' : 'ward',
      nextStatus: params.nextStatus,
      remarks: params.remarks,
      awardPointsDelta: params.awardPointsDelta,
    });
  }

  const activeCategory = activeCategoryId ? getCategoryById(activeCategoryId) : null;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-6xl mx-auto">
      {/* Header & Cloud Auth / Role Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
            Citizen Services (नागरिक सेवा) · Demo Programs &amp; Role-Based Portal
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Municipal services, applications &amp; verification
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
            Choose from {SERVICE_CATEGORIES.length} dedicated service categories (including Civil Registration &amp; Certificates), track every step from Ward to Nagarpalika, and review submissions securely. Fictional government programs are labeled as demo data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenSos && (
            <button
              type="button"
              onClick={onOpenSos}
              className="min-h-[42px] px-4 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
            >
              <Siren className="w-4 h-4" aria-hidden="true" />
              <span>Emergency SOS</span>
            </button>
          )}
          {firebaseUser ? (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155]">
              <ShieldCheck className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" aria-hidden="true" />
              <div className="text-xs leading-tight">
                <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC] max-w-[160px] truncate">
                  {firebaseUser.displayName || firebaseUser.email}
                </p>
                <p className="text-[10px] font-semibold uppercase text-[#0F766E] dark:text-[#2DD4BF]">
                  {roles.role.replace('_', ' ')} · Cloud Synced
                </p>
              </div>
              <button
                type="button"
                onClick={() => signOut(auth)}
                title="Sign out of Google Cloud Sync"
                className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F1F5F9] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B] cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="min-h-[42px] px-4 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Sign in with Google (Cloud DB)</span>
            </button>
          )}
        </div>
      </div>

      {authError && (
        <p role="alert" className="text-xs font-semibold bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] rounded-lg px-3.5 py-2.5">
          {authError}
        </p>
      )}

      {statusToast && (
        <div
          role="status"
          className="text-sm font-semibold bg-[#CCFBF1] dark:bg-[#134E4A] border border-[#0F766E] text-[#0F172A] dark:text-[#F0FDFA] rounded-xl px-4 py-3 flex items-center justify-between gap-3"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#0F766E] dark:text-[#5EEAD4] shrink-0" aria-hidden="true" />
            <span>{statusToast}</span>
          </span>
          <button
            type="button"
            onClick={() => setStatusToast(null)}
            className="text-xs font-bold underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 5 Dashboard KPI Summary Cards */}
      <dl className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-4">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1">
            <FileCheck2 className="w-3.5 h-3.5 text-[#1E40AF]" aria-hidden="true" />
            <span>My Applications</span>
          </dt>
          <dd className="text-2xl font-extrabold font-mono text-[#0F172A] dark:text-[#F8FAFC] mt-1">
            {summary.total}
          </dd>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-4">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1">
            <Clock3 className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
            <span>Pending</span>
          </dt>
          <dd className="text-2xl font-extrabold font-mono text-[#B45309] dark:text-[#FBBF24] mt-1">
            {summary.pending}
          </dd>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-4">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
            <span>Approved</span>
          </dt>
          <dd className="text-2xl font-extrabold font-mono text-[#0F766E] dark:text-[#2DD4BF] mt-1">
            {summary.approved}
          </dd>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-4">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8]">
            Latest Status
          </dt>
          <dd className="mt-2">
            {summary.latestStatus ? (
              <span
                className={`inline-flex px-2.5 py-1 rounded-md text-xs font-bold ${
                  getStatusMeta(summary.latestStatus).badgeClass
                }`}
              >
                {getStatusMeta(summary.latestStatus).label}
              </span>
            ) : (
              <span className="text-sm font-semibold text-[#64748B]">None yet</span>
            )}
          </dd>
        </div>
        <div className="col-span-2 md:col-span-1 bg-[#FFFBEB] dark:bg-[#78350F]/30 border border-[#F59E0B] rounded-xl p-4">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#92400E] dark:text-[#FDE68A] flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
            <span>Contribution Pts</span>
          </dt>
          <dd className="text-2xl font-extrabold font-mono text-[#0F172A] dark:text-[#FEF3C7] mt-1">
            {verifiedPoints}
          </dd>
          <p className="text-[10px] text-[#78350F] dark:text-[#FDE68A] leading-tight mt-0.5">
            Verified reports only · no benefit impact
          </p>
        </div>
      </dl>

      {/* Workspace Tabs: Citizen Portal / Ward Officer / Municipality Officer */}
      <div
        role="tablist"
        aria-label="Citizen Services role workspaces"
        className="flex flex-wrap gap-2 border-b border-[#CBD5E1] dark:border-[#1E293B] pb-3"
      >
        {([
          { id: 'citizen', label: `Citizen Portal (${SERVICE_CATEGORIES.length} Categories)` },
          { id: 'ward', label: 'Ward Officer Interface' },
          { id: 'municipality', label: 'Municipality Officer Interface' },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={workspaceTab === tab.id}
            onClick={() => setWorkspaceTab(tab.id)}
            className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
              workspaceTab === tab.id
                ? 'bg-[#1E40AF] border-[#1E40AF] text-white'
                : 'bg-white dark:bg-[#0F172A] border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Citizen Portal */}
      {workspaceTab === 'citizen' && (
        <div className="space-y-6">
          {!activeCategory ? (
            /* Service Category Cards */
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Select a Service Category
                </h2>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded bg-[#FEF3C7] text-[#0F172A] border border-[#F59E0B]">
                  Demo Data · {totalServiceCount} Services
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {SERVICE_CATEGORIES.map((cat) => {
                  const Icon = CATEGORY_ICONS[cat.id];
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategoryId(cat.id)}
                      className="group text-left bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] hover:border-[#1E40AF] dark:hover:border-[#60A5FA] rounded-2xl p-5 space-y-3 transition-all hover:-translate-y-0.5 hover:shadow-md cursor-pointer flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div
                            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                            style={{ backgroundColor: cat.surfaceTint, color: cat.accentColor }}
                          >
                            <Icon className="w-6 h-6" aria-hidden="true" />
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded bg-[#F1F5F9] dark:bg-[#1E293B] text-[#334155] dark:text-[#CBD5E1]">
                            {cat.approvalLabel}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#1E40AF] dark:group-hover:text-[#60A5FA] transition-colors">
                            {cat.title}
                          </h3>
                          <p className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">
                            {cat.nepaliTitle}
                          </p>
                          <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1.5 leading-relaxed">
                            {cat.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B] text-xs font-semibold">
                        <span className="text-[#475569] dark:text-[#94A3B8]">
                          {cat.services.length} services available
                        </span>
                        <span className="text-[#1E40AF] dark:text-[#60A5FA] inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                          <span>Open Services</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : (
            /* Dedicated Service Category Page */
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setActiveCategoryId(null)}
                  className="min-h-[38px] px-3 rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-1.5 hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>All {SERVICE_CATEGORIES.length} Categories</span>
                </button>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded bg-[#FEF3C7] text-[#0F172A] border border-[#F59E0B]">
                  Demo Program Data
                </span>
              </div>

              <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-2xl p-5 sm:p-6 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
                  {activeCategory.nepaliTitle} · {activeCategory.approvalLabel}
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {activeCategory.title}
                </h2>
                <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                  {activeCategory.subtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeCategory.services.map((svc) => (
                  <article
                    key={svc.id}
                    className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                            {svc.title}
                          </h3>
                          <p className="text-xs text-[#0F766E] dark:text-[#2DD4BF] font-medium">
                            {svc.nepaliTitle}
                          </p>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F1F5F9] dark:bg-[#1E293B] text-[#334155] dark:text-[#CBD5E1] whitespace-nowrap">
                          {svc.requiresMunicipality ? 'Ward → Muni' : 'Ward Level'}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                        {svc.shortDesc}
                      </p>
                      {svc.eligibility && (
                        <p className="text-[11px] bg-[#EFF6FF] dark:bg-[#1E3A8A]/25 border border-[#BFDBFE] dark:border-[#3B82F6]/40 text-[#1E3A8A] dark:text-[#BFDBFE] rounded-lg px-2.5 py-1.5">
                          <strong>Eligibility:</strong> {svc.eligibility}
                        </p>
                      )}
                      <div className="pt-1 space-y-1">
                        <p className="text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                          Required documents ({svc.requiredDocuments.length}):
                        </p>
                        <ul className="text-[11px] text-[#64748B] dark:text-[#94A3B8] space-y-0.5 list-disc list-inside">
                          {svc.requiredDocuments.slice(0, 3).map((d) => (
                            <li key={d}>{d}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                      <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        <p className="font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                          {svc.demoFeeLabel}
                        </p>
                        <p>{svc.estimatedDays}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setResubmitTarget(null);
                          setActiveServiceModal(svc);
                        }}
                        className="min-h-[40px] px-4 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {svc.categoryId === 'certificates' ? 'Apply Now' : 'Apply'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* My Applications & Notifications */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-8 bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  My Applications &amp; Status Tracking
                </h2>
                <div className="relative flex-1 min-w-[180px] max-w-xs">
                  <Search
                    className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchRef}
                    onChange={(e) => setSearchRef(e.target.value)}
                    placeholder="Search tracking ID or service..."
                    className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
              </div>

              {!isCloudSynced && (
                <p className="text-xs bg-[#EFF6FF] dark:bg-[#1E293B] border border-[#BFDBFE] dark:border-[#334155] text-[#1E40AF] dark:text-[#93C5FD] rounded-lg px-3 py-2">
                  Showing local preview applications. Sign in with Google above to sync applications permanently to Firebase Firestore.
                </p>
              )}

              {filteredApps.length === 0 ? (
                <p className="text-sm text-[#64748B] py-4">
                  No applications match your search yet.
                </p>
              ) : (
                <ul className="space-y-3">
                  {filteredApps.map((app) => {
                    const meta = getStatusMeta(app.status);
                    return (
                      <li
                        key={app.id}
                        className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#1E293B]/50 border border-[#E2E8F0] dark:border-[#334155] space-y-2.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-mono text-xs font-bold text-[#1E40AF] dark:text-[#93C5FD]">
                              {app.refId}
                              {app.storageMode === 'local' ? ' · LOCAL DEMO' : ' · CLOUD'}
                            </p>
                            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                              {app.serviceTitle}
                            </h3>
                          </div>
                          <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                        </div>

                        <WorkflowStepper
                          status={app.status}
                          requiresMunicipality={app.requiresMunicipality}
                        />

                        <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                          {app.applicantName} · {app.municipality} ({app.wardNumber}) · {app.locationDetails}
                        </p>

                        {(app.wardRemarks || app.municipalityRemarks) && (
                          <div className="text-xs rounded-lg bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] p-2.5 space-y-1">
                            {app.wardRemarks && (
                              <p>
                                <strong>Ward Officer:</strong> {app.wardRemarks}
                              </p>
                            )}
                            {app.municipalityRemarks && (
                              <p>
                                <strong>Municipality Officer:</strong> {app.municipalityRemarks}
                              </p>
                            )}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          {app.status === 'correction_requested' && (
                            <button
                              type="button"
                              onClick={() => {
                                const svc = getServiceById(app.serviceId);
                                if (svc) {
                                  setResubmitTarget(app);
                                  setActiveServiceModal(svc);
                                }
                              }}
                              className="h-8 px-3 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <RefreshCcw className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Fix &amp; Resubmit Application</span>
                            </button>
                          )}

                          {app.categoryId === 'certificates' && app.status === 'approved' && (
                            <button
                              type="button"
                              onClick={() => setCertificatePreviewApp(app)}
                              className="h-8 px-3 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Download DEMO Certificate</span>
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Notifications panel */}
            <aside className="lg:col-span-4 bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#1E40AF]" aria-hidden="true" />
                  <span>Citizen Notifications</span>
                </h2>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded bg-[#1E40AF] text-white text-[11px] font-bold">
                    {unreadCount} new
                  </span>
                )}
              </div>

              {myNotifs.length === 0 ? (
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Status notifications appear here whenever you submit or officers update your applications.
                </p>
              ) : (
                <ul className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                  {myNotifs.map((n) => (
                    <li
                      key={n.id}
                      className={`p-3 rounded-lg border text-xs space-y-1 ${
                        n.isRead
                          ? 'bg-[#F8FAFC] dark:bg-[#1E293B]/40 border-[#E2E8F0] dark:border-[#334155]'
                          : 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/30 border-[#93C5FD] dark:border-[#3B82F6]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">{n.title}</span>
                        {!n.isRead && (
                          <button
                            type="button"
                            onClick={() => {
                              if (isCloudSynced) {
                                markNotificationRead(n.id).catch(() => {});
                              } else {
                                setLocalNotifs((prev) =>
                                  prev.map((item) =>
                                    item.id === n.id ? { ...item, isRead: true } : item,
                                  ),
                                );
                              }
                            }}
                            className="text-[10px] font-semibold text-[#1E40AF] dark:text-[#93C5FD] underline cursor-pointer"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                      <p className="text-[#475569] dark:text-[#CBD5E1] leading-relaxed">{n.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* Ward Officer Interface */}
      {workspaceTab === 'ward' && (
        <OfficerReviewPanel
          mode="ward"
          hasPermission={roles.isWardOfficer}
          isAdmin={roles.isAdmin}
          isSignedIn={Boolean(firebaseUser)}
          currentUid={firebaseUser?.uid ?? null}
          assignedMunicipality={defaultLocation?.municipality}
          applications={officerApps}
          onSignInGoogle={handleGoogleSignIn}
          onPerformAction={handleOfficerAction}
        />
      )}

      {/* Municipality Officer Interface */}
      {workspaceTab === 'municipality' && (
        <OfficerReviewPanel
          mode="municipality"
          hasPermission={roles.isMunicipalityOfficer}
          isAdmin={roles.isAdmin}
          isSignedIn={Boolean(firebaseUser)}
          currentUid={firebaseUser?.uid ?? null}
          assignedMunicipality={defaultLocation?.municipality}
          applications={officerApps}
          onSignInGoogle={handleGoogleSignIn}
          onPerformAction={handleOfficerAction}
        />
      )}

      {/* Application Form / Preview / Submit Modal */}
      {activeServiceModal && (
        <ServiceApplicationModal
          service={activeServiceModal}
          defaultApplicantName={
            firebaseUser?.displayName || defaultName || ''
          }
          initialMunicipality={
            prefillState && prefillState.serviceId === activeServiceModal.id
              ? prefillState.municipality
              : defaultLocation?.municipality
          }
          initialWard={
            prefillState && prefillState.serviceId === activeServiceModal.id
              ? prefillState.wardNumber
              : defaultLocation?.wardNumber
          }
          initialLocation={
            prefillState && prefillState.serviceId === activeServiceModal.id
              ? prefillState.locationDetails
              : undefined
          }
          initialNotes={
            prefillState && prefillState.serviceId === activeServiceModal.id
              ? prefillState.notes
              : undefined
          }
          prefillBanner={
            prefillState && prefillState.serviceId === activeServiceModal.id
              ? prefillState.bannerText
              : null
          }
          resubmitTarget={resubmitTarget}
          isCloudSynced={isCloudSynced}
          onClose={() => {
            setActiveServiceModal(null);
            setResubmitTarget(null);
            setPrefillState(null);
            onClearPrefill?.();
          }}
          onSubmitApplication={handleSubmitApplication}
        />
      )}

      {/* Downloadable DEMO Certificate Modal (Approved only) */}
      <CertificatePreviewModal
        application={certificatePreviewApp}
        onClose={() => setCertificatePreviewApp(null)}
      />
    </div>
  );
}
