import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Globe,
  MapPin,
  Phone,
  Share2,
  X,
} from 'lucide-react';
import {
  getCategoryMeta,
  LOCATION_SCOPE_LABELS,
  PRIORITY_META,
} from '../data/announcementsCatalog.ts';
import type {
  AnnouncementLang,
  AnnouncementRecord,
} from '../types/announcements.ts';
import {
  formatLocationLabel,
  isAnnouncementExpired,
} from '../utils/announcementLogic.ts';
import { AnnouncementCategoryIcon } from './AnnouncementCategoryIcon.tsx';

interface AnnouncementDetailModalProps {
  item: AnnouncementRecord | null;
  relatedItems: AnnouncementRecord[];
  isSaved: boolean;
  language: AnnouncementLang;
  onChangeLanguage: (lang: AnnouncementLang) => void;
  onClose: () => void;
  onToggleSave: (id: string) => void;
  onSelectRelated: (item: AnnouncementRecord) => void;
  onTriggerAction: (item: AnnouncementRecord) => void;
}

export function AnnouncementDetailModal({
  item,
  relatedItems,
  isSaved,
  language,
  onChangeLanguage,
  onClose,
  onToggleSave,
  onSelectRelated,
  onTriggerAction,
}: AnnouncementDetailModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [item?.id]);

  useEffect(() => {
    if (!item) return undefined;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const cat = getCategoryMeta(item.category);
  const priority = PRIORITY_META[item.priority];
  const expired = isAnnouncementExpired(item);
  const title = language === 'ne' && item.titleNe ? item.titleNe : item.titleEn;
  const summary =
    language === 'ne' && item.summaryNe ? item.summaryNe : item.summaryEn;
  const details =
    language === 'ne' && item.detailsNe ? item.detailsNe : item.detailsEn;

  async function handleShare() {
    if (!item) return;
    const shareText = `${title}\n${item.issuingOffice}\n${formatLocationLabel(item)}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="announcement-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] shadow-2xl overflow-hidden">
        {/* Top bar */}
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold text-white"
              style={{ backgroundColor: cat.color }}
            >
              <AnnouncementCategoryIcon category={item.category} className="w-3.5 h-3.5" />
              <span>{language === 'ne' ? cat.labelNe : cat.shortEn}</span>
            </span>
            <span
              className={`px-2 py-1 rounded-md text-[11px] font-bold uppercase tracking-wide ${priority.badgeClass}`}
            >
              {language === 'ne' ? priority.labelNe : priority.labelEn}
            </span>
            {expired && (
              <span className="px-2 py-1 rounded-md bg-[#64748B] text-white text-[11px] font-bold uppercase">
                Expired
              </span>
            )}
            {item.isDemoData && (
              <span className="px-2 py-1 rounded-md border border-[#CBD5E1] dark:border-[#334155] text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
                Demo Data
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <div
              className="inline-flex rounded-lg border border-[#CBD5E1] dark:border-[#334155] overflow-hidden"
              role="group"
              aria-label="Announcement language"
            >
              <button
                type="button"
                onClick={() => onChangeLanguage('en')}
                className={`h-8 px-2.5 text-xs font-semibold cursor-pointer ${
                  language === 'en'
                    ? 'bg-[#1E40AF] text-white'
                    : 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#CBD5E1]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onChangeLanguage('ne')}
                className={`h-8 px-2.5 text-xs font-semibold cursor-pointer ${
                  language === 'ne'
                    ? 'bg-[#1E40AF] text-white'
                    : 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#CBD5E1]'
                }`}
              >
                नेपाली
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close announcement details"
              className="h-8 w-8 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center hover:bg-[#F1F5F9] dark:hover:bg-[#334155] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          <div className="space-y-2">
            <h2
              id="announcement-detail-title"
              className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug"
            >
              {title}
            </h2>
            <p className="text-sm font-medium text-[#334155] dark:text-[#CBD5E1]">
              {summary}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] text-xs">
            <div className="space-y-0.5">
              <span className="text-[#64748B] dark:text-[#94A3B8] font-medium">
                Issuing Authority
              </span>
              <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {item.issuingOffice}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="text-[#64748B] dark:text-[#94A3B8] font-medium flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Applicable Location</span>
              </span>
              <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {formatLocationLabel(item)} ·{' '}
                <span className="font-normal text-[#475569] dark:text-[#94A3B8]">
                  {LOCATION_SCOPE_LABELS[item.locationScope][language]}
                </span>
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="text-[#64748B] dark:text-[#94A3B8] font-medium flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Published / Updated</span>
              </span>
              <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {(item.publishAtIso || item.createdAtIso).slice(0, 10)} · Updated{' '}
                {item.updatedAtIso.slice(0, 10)}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="text-[#64748B] dark:text-[#94A3B8] font-medium flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Application / Notice Deadline</span>
              </span>
              <p
                className={`font-semibold tabular-nums ${
                  expired
                    ? 'text-[#DC2626] dark:text-[#F87171]'
                    : 'text-[#0F766E] dark:text-[#2DD4BF]'
                }`}
              >
                {item.expiresAtIso
                  ? `${item.expiresAtIso.slice(0, 10)}${expired ? ' (Closed)' : ''}`
                  : 'Ongoing / No deadline'}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Full Notice Details
            </h3>
            <p className="text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1] whitespace-pre-line">
              {details}
            </p>
          </div>

          {item.eligibility && (
            <div className="p-4 rounded-xl bg-[#F0FDFA] dark:bg-[#0F766E]/15 border border-[#99F6E4] dark:border-[#0F766E]/40 space-y-1">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#0F766E] dark:text-[#2DD4BF]">
                Eligibility &amp; Applicability
              </h3>
              <p className="text-sm text-[#0F172A] dark:text-[#E2E8F0]">
                {item.eligibility}
              </p>
            </div>
          )}

          {item.requiredDocuments.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Required Documents
              </h3>
              <ul className="grid sm:grid-cols-2 gap-2">
                {item.requiredDocuments.map((doc) => (
                  <li
                    key={doc}
                    className="flex items-start gap-2 text-sm text-[#334155] dark:text-[#CBD5E1] bg-[#F8FAFC] dark:bg-[#1E293B]/60 rounded-lg px-3 py-2 border border-[#E2E8F0] dark:border-[#334155]"
                  >
                    <CheckCircle2
                      className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {item.attachments.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Attachments (Metadata Preview)
              </h3>
              <ul className="space-y-2">
                {item.attachments.map((att) => (
                  <li
                    key={att.name}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-sm"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText
                        className="w-4 h-4 text-[#1E40AF] dark:text-[#60A5FA] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                        {att.name}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8] shrink-0 uppercase">
                      {att.kind} · {att.sizeKb} KB
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(item.contactInfo || item.sourceUrl) && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] text-xs">
              {item.contactInfo && (
                <div className="flex items-center gap-2 text-[#334155] dark:text-[#CBD5E1]">
                  <Phone className="w-4 h-4 text-[#1E40AF] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
                  <span>{item.contactInfo}</span>
                </div>
              )}
              {item.sourceUrl && (
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#1E40AF] dark:text-[#60A5FA] hover:underline shrink-0"
                >
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Official Source</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
            </div>
          )}

          {relatedItems.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                Related Notices
              </h3>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {relatedItems.slice(0, 2).map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectRelated(rel)}
                    className="text-left p-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] hover:border-[#1E40AF] dark:hover:border-[#60A5FA] bg-white dark:bg-[#0B1120] cursor-pointer transition-colors"
                  >
                    <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] line-clamp-2">
                      {language === 'ne' && rel.titleNe ? rel.titleNe : rel.titleEn}
                    </p>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-1">
                      {formatLocationLabel(rel)}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-5 py-3.5 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleSave(item.id)}
              className={`h-10 px-3.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                isSaved
                  ? 'bg-[#FFFBEB] dark:bg-[#F59E0B]/20 border-[#F59E0B] text-[#0F172A] dark:text-[#FCD34D]'
                  : 'bg-white dark:bg-[#1E293B] border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#334155]'
              }`}
            >
              {isSaved ? (
                <BookmarkCheck className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
              ) : (
                <Bookmark className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="h-10 px-3.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#F1F5F9] dark:hover:bg-[#334155] cursor-pointer"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
              <span>{copied ? 'Copied!' : 'Share'}</span>
            </button>
          </div>

          {item.actionKind !== 'none' && item.actionLabel && (
            <button
              type="button"
              disabled={expired && item.actionKind === 'service'}
              onClick={() => onTriggerAction(item)}
              className={`h-10 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                expired && item.actionKind === 'service'
                  ? 'bg-[#CBD5E1] dark:bg-[#334155] text-[#64748B] dark:text-[#94A3B8] cursor-not-allowed'
                  : 'bg-[#1E40AF] hover:bg-[#1D4ED8] text-white cursor-pointer'
              }`}
            >
              <span>
                {expired && item.actionKind === 'service'
                  ? 'Application Closed (Expired)'
                  : item.actionLabel}
              </span>
              {!(expired && item.actionKind === 'service') && (
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
