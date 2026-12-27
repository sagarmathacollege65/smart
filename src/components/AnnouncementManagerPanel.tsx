import { useMemo, useState, type ChangeEvent } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Database,
  FilePlus2,
  Lock,
  Pin,
  PinOff,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ANNOUNCEMENT_CATEGORIES,
  getCategoryMeta,
  LOCATION_SCOPE_LABELS,
  NEPAL_LOCATION_HIERARCHY,
  PRIORITY_META,
  WARD_OPTIONS,
} from '../data/announcementsCatalog.ts';
import { SERVICE_CATEGORIES } from '../data/citizenServicesCatalog.ts';
import type {
  AnnouncementActionKind,
  AnnouncementAttachmentMeta,
  AnnouncementAuditLog,
  AnnouncementCategory,
  AnnouncementDraftInput,
  AnnouncementPriority,
  AnnouncementRecord,
  AnnouncementStatus,
  LocationScope,
} from '../types/announcements.ts';
import type { ServiceCategoryId } from '../types/citizenServices.ts';
import {
  canOfficerTransitionAnnouncement,
  computeAnnouncementAnalytics,
  formatLocationLabel,
  getEffectiveStatus,
} from '../utils/announcementLogic.ts';

interface AnnouncementManagerPanelProps {
  announcements: AnnouncementRecord[];
  auditLogs: AnnouncementAuditLog[];
  role: 'citizen' | 'ward_officer' | 'municipality_officer' | 'admin';
  isCloudSignedIn: boolean;
  isAdmin: boolean;
  usingCloudAnnouncements: boolean;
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

const EMPTY_DRAFT: AnnouncementDraftInput = {
  titleEn: '',
  titleNe: '',
  summaryEn: '',
  summaryNe: '',
  detailsEn: '',
  detailsNe: '',
  category: 'municipal',
  priority: 'general',
  locationScope: 'municipality',
  province: 'Lumbini Province',
  district: 'Rupandehi',
  municipality: 'Butwal Sub-Metropolitan City',
  wardNumber: 'Ward 11',
  status: 'draft',
  isPinned: false,
  issuingOffice: 'Butwal Sub-Metropolitan City (Demo)',
  contactInfo: '',
  sourceUrl: '',
  eligibility: '',
  requiredDocuments: [],
  attachments: [],
  actionLabel: '',
  actionKind: 'none',
  actionCategoryId: '',
  actionServiceId: '',
  publishAtIso: '2026-12-26T09:00:00.000Z',
  expiresAtIso: '2027-01-31T17:00:00.000Z',
  eventDateIso: '2027-01-10',
};

const STATUS_BADGE: Record<AnnouncementStatus, string> = {
  draft: 'bg-[#E2E8F0] text-[#334155] dark:bg-[#334155] dark:text-[#E2E8F0]',
  pending_approval: 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#F59E0B]/20 dark:text-[#FCD34D]',
  correction_requested: 'bg-[#FFEDD5] text-[#9A3412] dark:bg-[#EA580C]/20 dark:text-[#FDBA74]',
  approved: 'bg-[#DBEAFE] text-[#1E40AF] dark:bg-[#1E3A8A]/40 dark:text-[#93C5FD]',
  published: 'bg-[#DCFCE7] text-[#166534] dark:bg-[#15803D]/25 dark:text-[#86EFAC]',
  expired: 'bg-[#F1F5F9] text-[#475569] dark:bg-[#1E293B] dark:text-[#94A3B8]',
  archived: 'bg-[#E2E8F0] text-[#475569] dark:bg-[#1E293B] dark:text-[#94A3B8]',
};

export function AnnouncementManagerPanel({
  announcements,
  auditLogs,
  role,
  isCloudSignedIn,
  isAdmin,
  usingCloudAnnouncements,
  onSaveDraftOrUpdate,
  onTransitionStatus,
  onTogglePin,
  onDelete,
  onSeedDemoToFirestore,
}: AnnouncementManagerPanelProps) {
  const [subTab, setSubTab] = useState<'workflow' | 'editor' | 'analytics' | 'audit'>(
    'workflow',
  );
  const [demoPreviewRole, setDemoPreviewRole] = useState<
    'ward_officer' | 'municipality_officer'
  >('municipality_officer');
  const [editingItem, setEditingItem] = useState<AnnouncementRecord | null>(null);
  const [draft, setDraft] = useState<AnnouncementDraftInput>(EMPTY_DRAFT);
  const [docsText, setDocsText] = useState('');
  const [actionRemarks, setActionRemarks] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // If signed into Firebase Auth as a verified citizen, never bypass RBAC.
  const isVerifiedCitizenLocked = isCloudSignedIn && role === 'citizen';
  const effectiveRole = isCloudSignedIn ? role : demoPreviewRole;

  const analytics = useMemo(
    () => computeAnnouncementAnalytics(announcements),
    [announcements],
  );

  const selectedServiceCat = useMemo(
    () =>
      SERVICE_CATEGORIES.find((c) => c.id === draft.actionCategoryId) ??
      SERVICE_CATEGORIES[0],
    [draft.actionCategoryId],
  );

  const maxCatViews = Math.max(
    1,
    ...analytics.categoryEngagement.map((c) => c.views),
  );

  function startNew() {
    setEditingItem(null);
    setDraft(EMPTY_DRAFT);
    setDocsText('');
    setSubTab('editor');
    setStatusMessage(null);
  }

  function startEdit(item: AnnouncementRecord) {
    setEditingItem(item);
    setDraft({
      titleEn: item.titleEn,
      titleNe: item.titleNe,
      summaryEn: item.summaryEn,
      summaryNe: item.summaryNe,
      detailsEn: item.detailsEn,
      detailsNe: item.detailsNe,
      category: item.category,
      priority: item.priority,
      locationScope: item.locationScope,
      province: item.province,
      district: item.district,
      municipality: item.municipality,
      wardNumber: item.wardNumber,
      status: item.status,
      isPinned: item.isPinned,
      issuingOffice: item.issuingOffice,
      contactInfo: item.contactInfo,
      sourceUrl: item.sourceUrl,
      eligibility: item.eligibility,
      requiredDocuments: item.requiredDocuments,
      attachments: item.attachments,
      actionLabel: item.actionLabel,
      actionKind: item.actionKind,
      actionCategoryId: item.actionCategoryId,
      actionServiceId: item.actionServiceId,
      publishAtIso: item.publishAtIso,
      expiresAtIso: item.expiresAtIso,
      eventDateIso: item.eventDateIso,
    });
    setDocsText(item.requiredDocuments.join('\n'));
    setSubTab('editor');
    setStatusMessage(null);
  }

  function handleAttachmentSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isImage = file.type.startsWith('image/');
    const meta: AnnouncementAttachmentMeta = {
      name: file.name,
      kind: isPdf ? 'pdf' : isImage ? 'image' : 'document',
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
    };
    setDraft((prev) => ({
      ...prev,
      attachments: [...prev.attachments.slice(0, 9), meta],
    }));
    e.target.value = '';
  }

  async function handleSave(targetStatus: AnnouncementStatus) {
    if (!draft.titleEn.trim() || !draft.summaryEn.trim() || !draft.detailsEn.trim()) {
      setStatusMessage('Please fill English title, short summary, and full details.');
      return;
    }
    setBusy(true);
    setStatusMessage(null);
    try {
      const prepared: AnnouncementDraftInput = {
        ...draft,
        status: targetStatus,
        requiredDocuments: docsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 15),
      };
      await onSaveDraftOrUpdate(prepared, {
        existing: editingItem ?? undefined,
        actionLabel:
          targetStatus === 'published'
            ? 'published'
            : targetStatus === 'pending_approval'
              ? 'submitted_for_approval'
              : 'saved_draft',
        remarks:
          targetStatus === 'published'
            ? 'Published to citizens.'
            : targetStatus === 'pending_approval'
              ? 'Submitted for officer approval.'
              : 'Saved draft.',
      });
      setStatusMessage(
        targetStatus === 'published'
          ? 'Announcement published successfully.'
          : targetStatus === 'pending_approval'
            ? 'Announcement submitted for approval.'
            : 'Draft saved successfully.',
      );
      setEditingItem(null);
      setSubTab('workflow');
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Unable to save announcement.',
      );
    } finally {
      setBusy(false);
    }
  }

  if (isVerifiedCitizenLocked) {
    return (
      <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-8 text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-[#EFF6FF] dark:bg-[#1E293B] text-[#1E40AF] dark:text-[#60A5FA] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Official Publishing Studio (Restricted)
        </h2>
        <p className="text-sm text-[#475569] dark:text-[#94A3B8] max-w-md mx-auto">
          Only verified Ward Officers, Municipality Officers, and Administrators can draft, approve, or publish official announcements.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Studio Banner */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#1E40AF] text-white text-[11px] font-bold uppercase tracking-wide">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isCloudSignedIn
                  ? `${role.replace('_', ' ')} (Cloud RBAC)`
                  : 'Demo Workflow Sandbox'}
              </span>
            </span>
            {!isCloudSignedIn && (
              <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                Local preview only — Sign in with Google inside Citizen Services for Firestore RBAC.
              </span>
            )}
          </div>
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Government Announcement Management &amp; Analytics
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isCloudSignedIn && (
            <select
              aria-label="Preview officer role"
              value={demoPreviewRole}
              onChange={(e) =>
                setDemoPreviewRole(
                  e.target.value as 'ward_officer' | 'municipality_officer',
                )
              }
              className="h-9 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              <option value="ward_officer">Preview: Ward Officer</option>
              <option value="municipality_officer">Preview: Municipality Officer</option>
            </select>
          )}
          {isAdmin && !usingCloudAnnouncements && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const count = await onSeedDemoToFirestore();
                  setStatusMessage(`Seeded ${count} demo announcements to Firestore.`);
                } finally {
                  setBusy(false);
                }
              }}
              className="h-9 px-3 rounded-lg border border-[#0F766E] text-[#0F766E] dark:text-[#2DD4BF] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Seed Demo to Cloud</span>
            </button>
          )}
          <button
            type="button"
            onClick={startNew}
            className="h-9 px-3.5 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" aria-hidden="true" />
            <span>New Announcement</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-lg bg-[#EFF6FF] dark:bg-[#1E3A8A]/30 border border-[#BFDBFE] dark:border-[#1E40AF] text-xs font-semibold text-[#1E40AF] dark:text-[#93C5FD]"
        >
          {statusMessage}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'workflow', label: 'Approval Queue & All Notices', icon: ClipboardList },
            { id: 'editor', label: editingItem ? 'Edit Notice' : 'Create / Draft', icon: FilePlus2 },
            { id: 'analytics', label: 'Analytics & Reach', icon: BarChart3 },
            { id: 'audit', label: `Audit Logs (${auditLogs.length})`, icon: ShieldCheck },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`h-9 px-3.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === id
                ? 'bg-[#0F766E] border-[#0F766E] text-white'
                : 'bg-white dark:bg-[#0F172A] border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#E2E8F0]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Workflow Queue */}
      {subTab === 'workflow' && (
        <div className="space-y-3">
          {announcements.map((item) => {
            const eff = getEffectiveStatus(item);
            const cat = getCategoryMeta(item.category);
            const priority = PRIORITY_META[item.priority];
            const canApprove = canOfficerTransitionAnnouncement({
              role: effectiveRole,
              fromStatus: item.status,
              toStatus: 'approved',
              locationScope: item.locationScope,
            });
            const canPublish = canOfficerTransitionAnnouncement({
              role: effectiveRole,
              fromStatus: item.status,
              toStatus: 'published',
              locationScope: item.locationScope,
            });
            const canRequestFix = canOfficerTransitionAnnouncement({
              role: effectiveRole,
              fromStatus: item.status,
              toStatus: 'correction_requested',
              locationScope: item.locationScope,
            });
            const canArchive = canOfficerTransitionAnnouncement({
              role: effectiveRole,
              fromStatus: item.status,
              toStatus: 'archived',
              locationScope: item.locationScope,
            });

            return (
              <div
                key={item.id}
                className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${STATUS_BADGE[eff]}`}
                      >
                        {eff.replace('_', ' ')}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${priority.badgeClass}`}
                      >
                        {priority.labelEn}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded text-[10px] font-semibold text-white"
                        style={{ backgroundColor: cat.color }}
                      >
                        {cat.shortEn}
                      </span>
                      <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {formatLocationLabel(item)}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {item.titleEn}
                    </h3>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Views: <strong className="tabular-nums">{item.viewCount}</strong> · Unique readers:{' '}
                      <strong className="tabular-nums">{item.uniqueReadersCount}</strong> · Related apps:{' '}
                      <strong className="tabular-nums">{item.relatedApplicationsCount}</strong>
                    </p>
                    {item.approvalRemarks && (
                      <p className="text-[11px] italic text-[#475569] dark:text-[#94A3B8]">
                        Remarks: {item.approvalRemarks}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="h-8 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onTogglePin(item)}
                      className="h-8 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      {item.isPinned ? (
                        <>
                          <PinOff className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Unpin</span>
                        </>
                      ) : (
                        <>
                          <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Pin</span>
                        </>
                      )}
                    </button>
                    {(isAdmin || !isCloudSignedIn) && (
                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        aria-label={`Delete ${item.titleEn}`}
                        className="h-8 w-8 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] text-[#DC2626] dark:text-[#F87171] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Workflow Action Bar */}
                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                  <input
                    type="text"
                    value={actionRemarks[item.id] ?? ''}
                    onChange={(e) =>
                      setActionRemarks((prev) => ({
                        ...prev,
                        [item.id]: e.target.value,
                      }))
                    }
                    placeholder="Official remarks or correction reason..."
                    className="flex-1 h-8 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {item.status === 'draft' && (
                      <button
                        type="button"
                        onClick={() =>
                          onTransitionStatus(
                            item,
                            'pending_approval',
                            actionRemarks[item.id] || 'Submitted for approval.',
                            'submitted_for_approval',
                          )
                        }
                        className="h-8 px-2.5 rounded-lg bg-[#F59E0B] text-[#0F172A] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Send className="w-3 h-3" aria-hidden="true" />
                        <span>Submit for Approval</span>
                      </button>
                    )}
                    {canApprove && item.status === 'pending_approval' && (
                      <button
                        type="button"
                        onClick={() =>
                          onTransitionStatus(
                            item,
                            'approved',
                            actionRemarks[item.id] || 'Approved for release.',
                            'approved',
                          )
                        }
                        className="h-8 px-2.5 rounded-lg bg-[#1E40AF] text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Approve
                      </button>
                    )}
                    {canRequestFix &&
                      (item.status === 'pending_approval' || item.status === 'draft') && (
                        <button
                          type="button"
                          onClick={() =>
                            onTransitionStatus(
                              item,
                              'correction_requested',
                              actionRemarks[item.id] || 'Please verify wording and dates.',
                              'correction_requested',
                            )
                          }
                          className="h-8 px-2.5 rounded-lg border border-[#EA580C] text-[#9A3412] dark:text-[#FDBA74] text-[11px] font-semibold cursor-pointer"
                        >
                          Request Correction
                        </button>
                      )}
                    {canPublish && item.status !== 'published' && (
                      <button
                        type="button"
                        onClick={() =>
                          onTransitionStatus(
                            item,
                            'published',
                            actionRemarks[item.id] || 'Published live to citizens.',
                            'published',
                          )
                        }
                        className="h-8 px-2.5 rounded-lg bg-[#15803D] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        <span>Publish</span>
                      </button>
                    )}
                    {canArchive && item.status !== 'archived' && (
                      <button
                        type="button"
                        onClick={() =>
                          onTransitionStatus(
                            item,
                            'archived',
                            actionRemarks[item.id] || 'Archived notice.',
                            'archived',
                          )
                        }
                        className="h-8 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[11px] font-semibold cursor-pointer"
                      >
                        Archive
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Editor Form */}
      {subTab === 'editor' && (
        <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 space-y-5">
          <div className="grid md:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs font-semibold">
              <span>Title (English) *</span>
              <input
                type="text"
                value={draft.titleEn}
                onChange={(e) => setDraft({ ...draft, titleEn: e.target.value })}
                placeholder="e.g., Ward 11 Drinking Water Maintenance"
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-sm font-normal"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Title (Nepali / नेपाली)</span>
              <input
                type="text"
                value={draft.titleNe}
                onChange={(e) => setDraft({ ...draft, titleNe: e.target.value })}
                placeholder="e.g., वडा ११ खानेपानी मर्मत सूचना"
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-sm font-normal"
              />
            </label>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs font-semibold">
              <span>Short Summary (English) *</span>
              <textarea
                rows={2}
                value={draft.summaryEn}
                onChange={(e) => setDraft({ ...draft, summaryEn: e.target.value })}
                className="w-full p-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-sm font-normal"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Short Summary (Nepali)</span>
              <textarea
                rows={2}
                value={draft.summaryNe}
                onChange={(e) => setDraft({ ...draft, summaryNe: e.target.value })}
                className="w-full p-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-sm font-normal"
              />
            </label>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs font-semibold">
              <span>Full Description (English) *</span>
              <textarea
                rows={4}
                value={draft.detailsEn}
                onChange={(e) => setDraft({ ...draft, detailsEn: e.target.value })}
                className="w-full p-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-sm font-normal"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Full Description (Nepali)</span>
              <textarea
                rows={4}
                value={draft.detailsNe}
                onChange={(e) => setDraft({ ...draft, detailsNe: e.target.value })}
                className="w-full p-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-sm font-normal"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1 text-xs font-semibold">
              <span>Category</span>
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft({ ...draft, category: e.target.value as AnnouncementCategory })
                }
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs font-normal"
              >
                {ANNOUNCEMENT_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.labelEn}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-semibold">
              <span>Priority Level</span>
              <select
                value={draft.priority}
                onChange={(e) =>
                  setDraft({ ...draft, priority: e.target.value as AnnouncementPriority })
                }
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs font-normal"
              >
                {Object.values(PRIORITY_META).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.labelEn}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-semibold">
              <span>Target Scope</span>
              <select
                value={draft.locationScope}
                onChange={(e) =>
                  setDraft({ ...draft, locationScope: e.target.value as LocationScope })
                }
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs font-normal"
              >
                {(Object.keys(LOCATION_SCOPE_LABELS) as LocationScope[]).map((s) => (
                  <option key={s} value={s}>
                    {LOCATION_SCOPE_LABELS[s].en}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-semibold">
              <span>Ward Number</span>
              <select
                value={draft.wardNumber}
                onChange={(e) => setDraft({ ...draft, wardNumber: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs font-normal"
              >
                <option value="">All Wards</option>
                {WARD_OPTIONS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <label className="space-y-1 text-xs font-semibold">
              <span>Province</span>
              <select
                value={draft.province}
                onChange={(e) => setDraft({ ...draft, province: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs font-normal"
              >
                {NEPAL_LOCATION_HIERARCHY.map((p) => (
                  <option key={p.province} value={p.province}>
                    {p.province}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-semibold">
              <span>District</span>
              <input
                type="text"
                value={draft.district}
                onChange={(e) => setDraft({ ...draft, district: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs font-normal"
              />
            </label>

            <label className="space-y-1 text-xs font-semibold">
              <span>Municipality</span>
              <input
                type="text"
                value={draft.municipality}
                onChange={(e) => setDraft({ ...draft, municipality: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs font-normal"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <label className="space-y-1 text-xs font-semibold">
              <span>Publish Date</span>
              <input
                type="date"
                value={draft.publishAtIso.slice(0, 10)}
                onChange={(e) =>
                  setDraft({ ...draft, publishAtIso: `${e.target.value}T06:00:00.000Z` })
                }
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs font-normal"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Expiry / Deadline Date</span>
              <input
                type="date"
                value={draft.expiresAtIso.slice(0, 10)}
                onChange={(e) =>
                  setDraft({ ...draft, expiresAtIso: `${e.target.value}T17:00:00.000Z` })
                }
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs font-normal"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Calendar Event Date</span>
              <input
                type="date"
                value={draft.eventDateIso.slice(0, 10)}
                onChange={(e) => setDraft({ ...draft, eventDateIso: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs font-normal"
              />
            </label>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs font-semibold">
              <span>Issuing Office *</span>
              <input
                type="text"
                value={draft.issuingOffice}
                onChange={(e) => setDraft({ ...draft, issuingOffice: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs font-normal"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Contact Info</span>
              <input
                type="text"
                value={draft.contactInfo}
                onChange={(e) => setDraft({ ...draft, contactInfo: e.target.value })}
                placeholder="Phone, room number, or helpdesk"
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs font-normal"
              />
            </label>
          </div>

          {/* Action link to existing modules */}
          <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
              Actionable Link to Existing Portal Section (Optional)
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="space-y-1 text-xs font-semibold">
                <span>Action Target</span>
                <select
                  value={draft.actionKind}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      actionKind: e.target.value as AnnouncementActionKind,
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-xs font-normal"
                >
                  <option value="none">None</option>
                  <option value="service">Citizen Services Form</option>
                  <option value="infrastructure">Infrastructure Road Map</option>
                  <option value="environment">Environment AQI Map</option>
                  <option value="mobility">Smart Mobility &amp; Parking</option>
                  <option value="waste">Waste &amp; Recycling</option>
                </select>
              </label>

              <label className="space-y-1 text-xs font-semibold">
                <span>Button Label</span>
                <input
                  type="text"
                  value={draft.actionLabel}
                  onChange={(e) => setDraft({ ...draft, actionLabel: e.target.value })}
                  placeholder="e.g., Apply for Allowance"
                  className="w-full h-9 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-xs font-normal"
                />
              </label>

              {draft.actionKind === 'service' && (
                <>
                  <label className="space-y-1 text-xs font-semibold">
                    <span>Service Category</span>
                    <select
                      value={draft.actionCategoryId}
                      onChange={(e) => {
                        const catId = e.target.value as ServiceCategoryId;
                        const cat = SERVICE_CATEGORIES.find((c) => c.id === catId);
                        setDraft({
                          ...draft,
                          actionCategoryId: catId,
                          actionServiceId: cat?.services[0]?.id ?? '',
                        });
                      }}
                      className="w-full h-9 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-xs font-normal"
                    >
                      <option value="">Select category</option>
                      {SERVICE_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold">
                    <span>Service Form</span>
                    <select
                      value={draft.actionServiceId}
                      onChange={(e) =>
                        setDraft({ ...draft, actionServiceId: e.target.value })
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-xs font-normal"
                    >
                      {selectedServiceCat.services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
            </div>
          </div>

          {/* Required docs + attachment metadata */}
          <div className="grid md:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs font-semibold">
              <span>Required Documents (one per line)</span>
              <textarea
                rows={3}
                value={docsText}
                onChange={(e) => setDocsText(e.target.value)}
                placeholder={'Citizenship copy\nBank passbook copy'}
                className="w-full p-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs font-normal"
              />
            </label>

            <div className="space-y-2">
              <span className="block text-xs font-semibold">
                Attach PDF / Image Metadata (no raw blobs stored)
              </span>
              <label className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border border-dashed border-[#94A3B8] text-xs font-semibold cursor-pointer hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]">
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Add Attachment File</span>
                <input
                  type="file"
                  accept=".pdf,image/*"
                  onChange={handleAttachmentSelect}
                  className="sr-only"
                />
              </label>
              <ul className="space-y-1 text-xs text-[#475569] dark:text-[#94A3B8]">
                {draft.attachments.map((att, idx) => (
                  <li key={`${att.name}-${idx}`} className="flex items-center justify-between">
                    <span className="truncate">
                      {att.name} ({att.sizeKb} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          attachments: prev.attachments.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-[#DC2626] text-[11px] font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={draft.isPinned}
              onChange={(e) => setDraft({ ...draft, isPinned: e.target.checked })}
              className="w-4 h-4 accent-[#1E40AF]"
            />
            <span>Pin announcement to the top of the public feed</span>
          </label>

          <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B]">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSave('draft')}
              className="h-10 px-4 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold cursor-pointer"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSave('pending_approval')}
              className="h-10 px-4 rounded-lg bg-[#F59E0B] text-[#0F172A] text-xs font-bold cursor-pointer"
            >
              Submit for Approval
            </button>
            {(effectiveRole === 'municipality_officer' || effectiveRole === 'admin') && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSave('published')}
                className="h-10 px-4 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
              >
                Publish Now
              </button>
            )}
          </div>
        </div>
      )}

      {/* Analytics View */}
      {subTab === 'analytics' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Total Published', value: analytics.totalPublished, sub: `${analytics.activeCount} active · ${analytics.expiredCount} expired` },
              { label: 'Total Views', value: analytics.totalViews.toLocaleString(), sub: `${analytics.draftOrPendingCount} draft / pending` },
              { label: 'Unique Readers', value: analytics.uniqueReaders.toLocaleString(), sub: `${analytics.readRatePct}% unique read rate` },
              { label: 'Related Applications', value: analytics.totalRelatedApplications, sub: 'Submitted via notice links' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-4 space-y-1"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8]">
                  {kpi.label}
                </p>
                <p className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                  {kpi.value}
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">{kpi.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Category-wise Engagement (Views)
              </h3>
              <ul className="space-y-2.5">
                {analytics.categoryEngagement.map((row) => (
                  <li key={row.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                        {row.label} ({row.count})
                      </span>
                      <span className="font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                        {row.views} views · {row.applications} apps
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.round((row.views / maxCatViews) * 100)}%`,
                          backgroundColor: row.color,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Ward &amp; Area Reach
              </h3>
              <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {analytics.wardReach.map((row) => (
                  <li key={row.label} className="py-2.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {row.label}
                    </span>
                    <span className="font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
                      {row.count} notice{row.count === 1 ? '' : 's'} · {row.views} views
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Audit Log */}
      {subTab === 'audit' && (
        <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] dark:bg-[#0B1120] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[#475569] dark:text-[#94A3B8]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Transition</th>
                  <th className="px-4 py-3 font-semibold">Actor</th>
                  <th className="px-4 py-3 font-semibold">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 font-mono whitespace-nowrap tabular-nums">
                      {log.createdAtIso.slice(0, 16).replace('T', ' ')}
                    </td>
                    <td className="px-4 py-2.5 font-semibold">{log.action}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-[#64748B] dark:text-[#94A3B8]">
                      {log.fromStatus || 'new'} → {log.toStatus}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px]">{log.actorUid}</td>
                    <td className="px-4 py-2.5 text-[#475569] dark:text-[#94A3B8]">
                      {log.remarks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
