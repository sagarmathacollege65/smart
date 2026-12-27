import { useEffect, useRef, useState } from 'react';
import { Bell, Check, CheckCheck, ChevronRight, FileCheck2 } from 'lucide-react';
import { getCategoryMeta, PRIORITY_META } from '../data/announcementsCatalog.ts';
import type {
  AnnouncementLang,
  AnnouncementRecord,
} from '../types/announcements.ts';
import type { CitizenNotificationRecord } from '../types/citizenServices.ts';
import {
  formatRelativeTime,
  formatUnreadBadge,
} from '../utils/announcementLogic.ts';
import { AnnouncementCategoryIcon } from './AnnouncementCategoryIcon.tsx';

interface NotificationBellProps {
  items: AnnouncementRecord[];
  readIds: string[];
  unreadCount: number;
  pulseKey: number;
  language: AnnouncementLang;
  appNotifications?: CitizenNotificationRecord[];
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onOpenAnnouncement: (item: AnnouncementRecord) => void;
  onMarkAppNotifRead?: (id: string) => void;
  onOpenCitizenServices?: () => void;
  onViewAll: () => void;
}

export function NotificationBell({
  items,
  readIds,
  unreadCount,
  pulseKey,
  language,
  appNotifications = [],
  onMarkAsRead,
  onMarkAllAsRead,
  onOpenAnnouncement,
  onMarkAppNotifRead,
  onOpenCitizenServices,
  onViewAll,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const unreadAppNotifs = appNotifications.filter((n) => !n.isRead);
  const totalUnread = unreadCount + unreadAppNotifs.length;
  const badgeText = formatUnreadBadge(totalUnread);
  const readSet = new Set(readIds);
  const latestItems = items.slice(0, 7);
  const latestAppNotifs = appNotifications.slice(0, 3);

  useEffect(() => {
    if (!open) return undefined;
    function handleOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={
          totalUnread > 0
            ? `Notifications (${totalUnread} unread)`
            : 'Notifications (all read)'
        }
        aria-expanded={open}
        aria-haspopup="true"
        className="relative h-10 w-10 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center hover:bg-[#F1F5F9] dark:hover:bg-[#334155] cursor-pointer transition-colors"
      >
        <Bell
          key={pulseKey}
          className={`w-5 h-5 ${pulseKey > 0 ? 'animate-bell-ring' : ''}`}
          aria-hidden="true"
        />
        {badgeText && (
          <span
            data-testid="notification-bell-badge"
            className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#DC2626] text-white text-[11px] font-bold leading-5 text-center border-2 border-[#F8FAFC] dark:border-[#0B1120] shadow-sm tabular-nums"
          >
            {badgeText}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Latest government announcements"
          className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[4.25rem] sm:top-12 sm:w-[24rem] md:w-[26rem] z-50 rounded-xl bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] shadow-xl overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between gap-2 bg-[#F8FAFC] dark:bg-[#0B1120]">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Notifications
              </h2>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                {totalUnread > 0
                  ? `${totalUnread} unread alert${totalUnread === 1 ? '' : 's'} & update${totalUnread === 1 ? '' : 's'}`
                  : 'You are all caught up'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllAsRead}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11px] font-semibold text-[#1E40AF] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E293B] hover:bg-[#DBEAFE] dark:hover:bg-[#334155] cursor-pointer whitespace-nowrap"
              >
                <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mark All Read</span>
              </button>
            )}
          </div>

          {latestAppNotifs.length > 0 && (
            <div className="border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F0FDFA]/60 dark:bg-[#134E4A]/20">
              <div className="px-4 py-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#5EEAD4]">
                <span className="inline-flex items-center gap-1">
                  <FileCheck2 className="w-3 h-3" aria-hidden="true" />
                  <span>Application Status Updates</span>
                </span>
                {onOpenCitizenServices && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onOpenCitizenServices();
                    }}
                    className="underline cursor-pointer"
                  >
                    Open Services
                  </button>
                )}
              </div>
              <ul className="divide-y divide-[#CCFBF1] dark:divide-[#1E293B]">
                {latestAppNotifs.map((n) => (
                  <li key={n.id} className="px-4 py-2 text-xs flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                        {!n.isRead && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626] shrink-0" />
                        )}
                        <span className="truncate">{n.title}</span>
                        <span className="font-mono text-[10px] text-[#0F766E] dark:text-[#5EEAD4]">
                          {n.refId}
                        </span>
                      </p>
                      <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1] line-clamp-1">
                        {n.message}
                      </p>
                    </div>
                    {!n.isRead && onMarkAppNotifRead && (
                      <button
                        type="button"
                        onClick={() => onMarkAppNotifRead(n.id)}
                        className="shrink-0 text-[10px] font-semibold text-[#0F766E] dark:text-[#5EEAD4] underline cursor-pointer"
                      >
                        Read
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <ul className="max-h-[24rem] overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
            {latestItems.length === 0 ? (
              <li className="p-6 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
                No announcements match your selected location yet.
              </li>
            ) : (
              latestItems.map((item) => {
                const isUnread = !readSet.has(item.id);
                const cat = getCategoryMeta(item.category);
                const priority = PRIORITY_META[item.priority];
                const title =
                  language === 'ne' && item.titleNe ? item.titleNe : item.titleEn;
                const summary =
                  language === 'ne' && item.summaryNe
                    ? item.summaryNe
                    : item.summaryEn;

                return (
                  <li
                    key={item.id}
                    className={`p-3.5 transition-colors ${
                      isUnread
                        ? 'bg-[#EFF6FF]/65 dark:bg-[#1E3A8A]/20'
                        : 'bg-white dark:bg-[#0F172A]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          onOpenAnnouncement(item);
                        }}
                        className="flex-1 min-w-0 text-left flex items-start gap-3 cursor-pointer group"
                      >
                        <span
                          className="mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-white"
                          style={{ backgroundColor: cat.color }}
                        >
                          <AnnouncementCategoryIcon
                            category={item.category}
                            className="w-4 h-4"
                          />
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {isUnread && (
                              <span
                                className="w-2 h-2 rounded-full bg-[#DC2626] shrink-0"
                                aria-label="Unread"
                              />
                            )}
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${priority.badgeClass}`}
                            >
                              {priority.labelEn}
                            </span>
                            <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                              {formatRelativeTime(item.publishAtIso || item.createdAtIso)}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#1E40AF] dark:group-hover:text-[#60A5FA] line-clamp-2">
                            {title}
                          </p>
                          <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] line-clamp-2">
                            {summary}
                          </p>
                        </div>
                      </button>

                      {isUnread && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onMarkAsRead(item.id);
                          }}
                          title="Mark as read"
                          aria-label={`Mark "${title}" as read`}
                          className="shrink-0 h-7 px-2 rounded-md border border-[#BFDBFE] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[10px] font-semibold text-[#1E40AF] dark:text-[#93C5FD] hover:bg-[#DBEAFE] dark:hover:bg-[#334155] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3 h-3" aria-hidden="true" />
                          <span>Read</span>
                        </button>
                      )}
                    </div>
                  </li>
                );
              })
            )}
          </ul>

          <div className="p-2.5 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120]">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onViewAll();
              }}
              className="w-full h-9 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <span>View All Announcements</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
