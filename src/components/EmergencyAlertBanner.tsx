import { AlertOctagon, ChevronRight, X } from 'lucide-react';
import type {
  AnnouncementLang,
  AnnouncementRecord,
} from '../types/announcements.ts';
import { formatLocationLabel } from '../utils/announcementLogic.ts';

interface EmergencyAlertBannerProps {
  banners: AnnouncementRecord[];
  language: AnnouncementLang;
  onOpenAnnouncement: (item: AnnouncementRecord) => void;
  onDismiss: (id: string) => void;
}

export function EmergencyAlertBanner({
  banners,
  language,
  onOpenAnnouncement,
  onDismiss,
}: EmergencyAlertBannerProps) {
  if (banners.length === 0) return null;
  const alert = banners[0];
  const title =
    language === 'ne' && alert.titleNe ? alert.titleNe : alert.titleEn;
  const summary =
    language === 'ne' && alert.summaryNe ? alert.summaryNe : alert.summaryEn;

  return (
    <div
      role="alert"
      className="bg-[#991B1B] text-white border-b border-[#7F1D1D]"
    >
      <div className="px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 max-w-[1440px] mx-auto">
        <button
          type="button"
          onClick={() => onOpenAnnouncement(alert)}
          className="flex items-start sm:items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer group"
        >
          <span className="mt-0.5 sm:mt-0 w-7 h-7 rounded-md bg-white/15 flex items-center justify-center shrink-0">
            <AlertOctagon className="w-4 h-4 text-white" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-[11px] font-bold uppercase tracking-wider bg-white text-[#991B1B] px-1.5 py-0.5 rounded">
                Emergency Alert
              </span>
              <span className="text-xs font-semibold text-white/90">
                {formatLocationLabel(alert)}
              </span>
              {alert.isDemoData && (
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-black/25 text-white/90">
                  Demo Data
                </span>
              )}
            </div>
            <p className="text-sm font-bold leading-snug group-hover:underline truncate">
              {title}
            </p>
            <p className="text-xs text-white/85 truncate hidden md:block">
              {summary}
            </p>
          </div>
          <span className="hidden sm:inline-flex items-center gap-0.5 text-xs font-semibold text-white shrink-0">
            <span>Details</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onDismiss(alert.id)}
          aria-label="Dismiss emergency alert banner"
          className="self-end sm:self-center h-8 w-8 rounded-md bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
