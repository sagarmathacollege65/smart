import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Forward,
  Lock,
  ShieldCheck,
  Trash2,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { NEPAL_MUNICIPALITIES, WARD_NUMBERS } from '../../data/citizenServicesCatalog.ts';
import {
  assignOfficerRole,
  listOfficerAssignments,
  removeOfficerRole,
} from '../../services/citizenServicesStore.ts';
import type {
  ApplicationStatus,
  CitizenApplicationRecord,
} from '../../types/citizenServices.ts';
import {
  canMunicipalityOfficerTransition,
  canWardOfficerTransition,
  getStatusMeta,
  VERIFIED_GRIEVANCE_POINTS,
} from '../../utils/citizenServicesLogic.ts';

interface OfficerReviewPanelProps {
  mode: 'ward' | 'municipality';
  hasPermission: boolean;
  isAdmin: boolean;
  isSignedIn: boolean;
  currentUid: string | null;
  assignedMunicipality?: string;
  applications: CitizenApplicationRecord[];
  onSignInGoogle: () => void;
  onPerformAction: (params: {
    application: CitizenApplicationRecord;
    nextStatus: ApplicationStatus;
    remarks: string;
    awardPointsDelta: number;
  }) => Promise<void>;
}

export function OfficerReviewPanel({
  mode,
  hasPermission,
  isAdmin,
  isSignedIn,
  currentUid,
  assignedMunicipality = '',
  applications,
  onSignInGoogle,
  onPerformAction,
}: OfficerReviewPanelProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [jurisdictionOnly, setJurisdictionOnly] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [awardPoints, setAwardPoints] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Admin role assignment state
  const [assignUid, setAssignUid] = useState('');
  const [assignRoleKind, setAssignRoleKind] = useState<'ward' | 'municipality'>(mode);
  const [assignMuni, setAssignMuni] = useState<string>(NEPAL_MUNICIPALITIES[0]);
  const [assignWard, setAssignWard] = useState<string>('Ward 6');
  const [assignments, setAssignments] = useState<{
    ward: { uid: string; municipality: string; wardNumber?: string }[];
    municipality: { uid: string; municipality: string }[];
  }>({ ward: [], municipality: [] });

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    listOfficerAssignments()
      .then((res) => {
        if (active) setAssignments(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const queue = applications.filter((app) => {
    if (
      jurisdictionOnly &&
      assignedMunicipality &&
      app.municipality.toLowerCase() !== assignedMunicipality.toLowerCase()
    ) {
      return false;
    }
    if (mode === 'ward') {
      return ['submitted', 'ward_reviewing', 'correction_requested', 'forwarded_to_municipality', 'approved'].includes(
        app.status,
      );
    }
    return ['forwarded_to_municipality', 'approved', 'rejected', 'correction_requested'].includes(
      app.status,
    );
  });

  const activeApp = queue.find((a) => a.id === selectedId) ?? queue[0] ?? null;

  useEffect(() => {
    if (activeApp) {
      setRemarks(
        mode === 'ward' ? activeApp.wardRemarks : activeApp.municipalityRemarks,
      );
      setAwardPoints(
        activeApp.categoryId === 'grievances' && activeApp.contributionPointsAwarded === 0,
      );
    }
  }, [activeApp?.id, mode]);

  if (!hasPermission) {
    return (
      <section className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-2xl p-6 sm:p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] dark:bg-[#1E293B] mx-auto flex items-center justify-center">
          <Lock className="w-6 h-6 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
        </div>
        <div className="space-y-1.5 max-w-lg mx-auto">
          <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {mode === 'ward'
              ? 'Ward Officer Verification Interface'
              : 'Municipality Officer (Nagarpalika) Interface'}
          </h2>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
            {isSignedIn
              ? 'Your Google account does not hold official officer permissions in Firestore. An administrator must assign your UID in the officer registry to review applications.'
              : 'Sign in with a verified Google account holding official officer permissions to access the verification queue.'}
          </p>
        </div>
        {!isSignedIn && (
          <button
            type="button"
            onClick={onSignInGoogle}
            className="min-h-[44px] px-5 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
          >
            Sign in with Google for Officer Access
          </button>
        )}
      </section>
    );
  }

  async function trigger(nextStatus: ApplicationStatus) {
    if (!activeApp) return;
    setBusy(true);
    setErrorMsg(null);
    setActionMessage(null);
    try {
      const canAward =
        awardPoints &&
        activeApp.categoryId === 'grievances' &&
        activeApp.contributionPointsAwarded === 0 &&
        (nextStatus === 'approved' || nextStatus === 'forwarded_to_municipality');
      await onPerformAction({
        application: activeApp,
        nextStatus,
        remarks: remarks.trim() || `Status updated to ${getStatusMeta(nextStatus).label}.`,
        awardPointsDelta: canAward ? VERIFIED_GRIEVANCE_POINTS : 0,
      });
      setActionMessage(
        `Updated ${activeApp.refId} → ${getStatusMeta(nextStatus).label}${
          canAward ? ` (+${VERIFIED_GRIEVANCE_POINTS} verified contribution points)` : ''
        }.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save review decision.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAssignOfficer(e: FormEvent) {
    e.preventDefault();
    if (!currentUid || !assignUid.trim()) return;
    setErrorMsg(null);
    try {
      await assignOfficerRole({
        adminUid: currentUid,
        targetUid: assignUid.trim(),
        roleKind: assignRoleKind,
        municipality: assignMuni,
        wardNumber: assignRoleKind === 'ward' ? assignWard : undefined,
      });
      setAssignUid('');
      setAssignments(await listOfficerAssignments());
      setActionMessage(`Assigned ${assignRoleKind} officer role successfully.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not assign officer role.');
    }
  }

  async function handleRevoke(roleKind: 'ward' | 'municipality', uid: string) {
    try {
      await removeOfficerRole(roleKind, uid);
      setAssignments(await listOfficerAssignments());
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not remove officer role.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>
              {mode === 'ward'
                ? 'Ward Officer Verification Desk'
                : 'Nagarpalika (Municipality) Officer Desk'}
            </span>
          </p>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
            {mode === 'ward'
              ? 'Verify submitted documents, request corrections, approve ward-level requests, or forward to Nagarpalika.'
              : 'Review forwarded applications from wards, record official remarks, and issue final approval or rejection.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {assignedMunicipality && (
            <button
              type="button"
              onClick={() => setJurisdictionOnly((prev) => !prev)}
              className={`h-8 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                jurisdictionOnly
                  ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                  : 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#E2E8F0] border-[#CBD5E1] dark:border-[#334155]'
              }`}
            >
              {jurisdictionOnly ? `Filtered: ${assignedMunicipality}` : `All Areas (${assignedMunicipality})`}
            </button>
          )}
          <span className="px-3 py-1 rounded-lg text-xs font-bold bg-[#EFF6FF] dark:bg-[#1E293B] text-[#1E40AF] dark:text-[#93C5FD] border border-[#BFDBFE] dark:border-[#334155]">
            {queue.length} in queue
          </span>
        </div>
      </div>

      {actionMessage && (
        <p
          role="status"
          className="text-sm font-semibold bg-[#CCFBF1] dark:bg-[#134E4A] border border-[#0F766E] text-[#0F172A] dark:text-[#F0FDFA] rounded-lg px-4 py-2.5"
        >
          {actionMessage}
        </p>
      )}
      {errorMsg && (
        <p
          role="alert"
          className="text-sm font-semibold bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] rounded-lg px-4 py-2.5"
        >
          {errorMsg}
        </p>
      )}

      {queue.length === 0 ? (
        <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-8 text-center text-sm text-[#64748B]">
          No applications are currently waiting in this officer queue.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Queue list */}
          <ul className="lg:col-span-5 space-y-2.5">
            {queue.map((item) => {
              const meta = getStatusMeta(item.status);
              const selected = activeApp?.id === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                      selected
                        ? 'bg-[#EFF6FF] dark:bg-[#1E293B] border-[#1E40AF] dark:border-[#60A5FA]'
                        : 'bg-white dark:bg-[#0F172A] border-[#CBD5E1] dark:border-[#1E293B] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#1E40AF] dark:text-[#93C5FD]">
                        {item.refId}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${meta.badgeClass}`}>
                        {meta.label}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {item.serviceTitle}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {item.applicantName} · {item.municipality} ({item.wardNumber})
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Selected application review card */}
          {activeApp && (
            <section className="lg:col-span-7 bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                <div>
                  <p className="font-mono text-xs font-bold text-[#1E40AF] dark:text-[#93C5FD]">
                    {activeApp.refId} · {activeApp.requiresMunicipality ? 'Ward → Municipality' : 'Ward Level'}
                  </p>
                  <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {activeApp.serviceTitle}
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {activeApp.applicantName} · {activeApp.municipality}, {activeApp.wardNumber} · {activeApp.locationDetails}
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${getStatusMeta(activeApp.status).badgeClass}`}>
                  {getStatusMeta(activeApp.status).label}
                </span>
              </div>

              {Object.keys(activeApp.formFields).length > 0 && (
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-[#F8FAFC] dark:bg-[#1E293B]/50 border border-[#E2E8F0] dark:border-[#334155] rounded-lg p-3.5">
                  {Object.entries(activeApp.formFields).map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-[#64748B] capitalize">{k.replace(/([A-Z])/g, ' $1')}</dt>
                      <dd className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{v || '—'}</dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="space-y-2 text-xs">
                <p className="font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                  <span>Confirmed Documents ({activeApp.checkedDocuments.length}) &amp; Uploads ({activeApp.uploadedDocuments.length})</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeApp.checkedDocuments.map((docName) => (
                    <span
                      key={docName}
                      className="px-2 py-0.5 rounded bg-[#DCFCE7] text-[#166534] font-medium"
                    >
                      ✓ {docName}
                    </span>
                  ))}
                  {activeApp.uploadedDocuments.map((u, idx) => (
                    <span
                      key={`${u.name}-${idx}`}
                      className="px-2 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1] font-medium"
                    >
                      📎 {u.name} ({u.sizeKb} KB)
                    </span>
                  ))}
                </div>
              </div>

              {activeApp.notes && (
                <p className="text-sm text-[#334155] dark:text-[#CBD5E1] bg-[#F8FAFC] dark:bg-[#1E293B]/50 border border-[#E2E8F0] dark:border-[#334155] rounded-lg p-3">
                  {activeApp.notes}
                </p>
              )}

              {activeApp.categoryId === 'grievances' && activeApp.contributionPointsAwarded === 0 && (
                <label className="flex items-start gap-2.5 rounded-lg bg-[#FFFBEB] dark:bg-[#78350F]/30 border border-[#F59E0B] p-3 text-xs text-[#0F172A] dark:text-[#FEF3C7] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={awardPoints}
                    onChange={(e) => setAwardPoints(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#D97706]"
                  />
                  <span>
                    <strong className="inline-flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                      <span>Award +{VERIFIED_GRIEVANCE_POINTS} Citizen Contribution Points</span>
                    </strong>
                    <br />
                    For verified civic issue reporting only — does not affect government benefit eligibility.
                  </span>
                </label>
              )}

              <div>
                <label
                  htmlFor="officer-remarks"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                >
                  Official {mode === 'ward' ? 'Ward' : 'Municipality'} Remarks
                </label>
                <textarea
                  id="officer-remarks"
                  rows={2}
                  maxLength={600}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Write verification notes or correction instructions for the citizen..."
                  className="w-full p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] dark:border-[#475569] text-sm text-[#0F172A] dark:text-[#F8FAFC] resize-none"
                />
              </div>

              {/* Action buttons strictly respecting workflow transitions */}
              <div className="flex flex-wrap gap-2.5 pt-2">
                {mode === 'ward' ? (
                  <>
                    <button
                      type="button"
                      disabled={busy || !canWardOfficerTransition(activeApp.status, 'correction_requested', activeApp.requiresMunicipality)}
                      onClick={() => trigger('correction_requested')}
                      className="min-h-[42px] px-4 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                      <span>Request Corrections</span>
                    </button>
                    {activeApp.requiresMunicipality ? (
                      <button
                        type="button"
                        disabled={busy || !canWardOfficerTransition(activeApp.status, 'forwarded_to_municipality', true)}
                        onClick={() => trigger('forwarded_to_municipality')}
                        className="min-h-[42px] px-4 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Forward className="w-4 h-4" aria-hidden="true" />
                        <span>Forward to Nagarpalika</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy || !canWardOfficerTransition(activeApp.status, 'approved', false)}
                        onClick={() => trigger('approved')}
                        className="min-h-[42px] px-4 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>Approve (Ward Level)</span>
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={busy || !canMunicipalityOfficerTransition(activeApp.status, 'correction_requested')}
                      onClick={() => trigger('correction_requested')}
                      className="min-h-[42px] px-4 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                      <span>Return for Corrections</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy || !canMunicipalityOfficerTransition(activeApp.status, 'rejected')}
                      onClick={() => trigger('rejected')}
                      className="min-h-[42px] px-4 rounded-lg bg-[#991B1B] hover:bg-[#7F1D1D] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Reject Application</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy || !canMunicipalityOfficerTransition(activeApp.status, 'approved')}
                      onClick={() => trigger('approved')}
                      className="min-h-[42px] px-4 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Approve Application</span>
                    </button>
                  </>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Admin-only officer assignment panel */}
      {isAdmin && (
        <section className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 space-y-4">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-[#1E40AF]" aria-hidden="true" />
              <span>Admin Role Management (Ward &amp; Municipality Officers)</span>
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Assign Firebase Auth UIDs to trusted officer registries in Firestore.
            </p>
          </div>

          <form onSubmit={handleAssignOfficer} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-4">
              <label htmlFor="adm-uid" className="block text-[11px] font-semibold mb-1 text-[#475569] dark:text-[#CBD5E1]">
                User UID
              </label>
              <input
                id="adm-uid"
                type="text"
                required
                value={assignUid}
                onChange={(e) => setAssignUid(e.target.value)}
                placeholder="Firebase Auth UID"
                className="w-full h-10 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="adm-role" className="block text-[11px] font-semibold mb-1 text-[#475569] dark:text-[#CBD5E1]">
                Role
              </label>
              <select
                id="adm-role"
                value={assignRoleKind}
                onChange={(e) => setAssignRoleKind(e.target.value as 'ward' | 'municipality')}
                className="w-full h-10 px-2 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] text-xs"
              >
                <option value="ward">Ward Officer</option>
                <option value="municipality">Municipality</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="adm-muni" className="block text-[11px] font-semibold mb-1 text-[#475569] dark:text-[#CBD5E1]">
                Municipality
              </label>
              <select
                id="adm-muni"
                value={assignMuni}
                onChange={(e) => setAssignMuni(e.target.value)}
                className="w-full h-10 px-2 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] text-xs"
              >
                {NEPAL_MUNICIPALITIES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            {assignRoleKind === 'ward' && (
              <div className="sm:col-span-1">
                <label htmlFor="adm-ward" className="block text-[11px] font-semibold mb-1 text-[#475569] dark:text-[#CBD5E1]">
                  Ward
                </label>
                <select
                  id="adm-ward"
                  value={assignWard}
                  onChange={(e) => setAssignWard(e.target.value)}
                  className="w-full h-10 px-1 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] text-xs"
                >
                  {WARD_NUMBERS.map((w) => (
                    <option key={w} value={w}>
                      {w.replace('Ward ', 'W')}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className={assignRoleKind === 'ward' ? 'sm:col-span-2' : 'sm:col-span-3'}>
              <button
                type="submit"
                className="w-full h-10 px-3 rounded-lg bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
              >
                Assign Officer
              </button>
            </div>
          </form>

          {(assignments.ward.length > 0 || assignments.municipality.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              <div>
                <p className="font-bold text-[#475569] dark:text-[#94A3B8] mb-1">Ward Officers</p>
                {assignments.ward.map((o) => (
                  <div key={o.uid} className="flex items-center justify-between gap-2 py-1 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                    <span className="font-mono truncate">{o.uid} · {o.wardNumber}</span>
                    <button
                      type="button"
                      onClick={() => handleRevoke('ward', o.uid)}
                      aria-label={`Remove ${o.uid}`}
                      className="text-[#991B1B] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
              <div>
                <p className="font-bold text-[#475569] dark:text-[#94A3B8] mb-1">Municipality Officers</p>
                {assignments.municipality.map((o) => (
                  <div key={o.uid} className="flex items-center justify-between gap-2 py-1 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                    <span className="font-mono truncate">{o.uid} · {o.municipality}</span>
                    <button
                      type="button"
                      onClick={() => handleRevoke('municipality', o.uid)}
                      aria-label={`Remove ${o.uid}`}
                      className="text-[#991B1B] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
