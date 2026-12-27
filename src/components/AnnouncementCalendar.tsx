import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getCategoryMeta } from '../data/announcementsCatalog.ts';
import type {
  AnnouncementLang,
  AnnouncementRecord,
} from '../types/announcements.ts';
import { getCalendarDaysForMonth } from '../utils/announcementLogic.ts';

interface AnnouncementCalendarProps {
  items: AnnouncementRecord[];
  language: AnnouncementLang;
  onOpenAnnouncement: (item: AnnouncementRecord) => void;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AnnouncementCalendar({
  items,
  language,
  onOpenAnnouncement,
}: AnnouncementCalendarProps) {
  const [cursor, setCursor] = useState({ year: 2026, month: 11 }); // Dec 2026
  const todayIso = '2026-12-26';

  const cells = useMemo(
    () => getCalendarDaysForMonth(cursor.year, cursor.month),
    [cursor.year, cursor.month],
  );

  const eventsByDate = useMemo(() => {
    const map = new Map<string, AnnouncementRecord[]>();
    for (const item of items) {
      if (item.status === 'draft' || item.status === 'pending_approval') continue;
      const dateKey =
        item.eventDateIso?.slice(0, 10) ||
        item.expiresAtIso?.slice(0, 10) ||
        item.publishAtIso?.slice(0, 10);
      if (!dateKey) continue;
      const arr = map.get(dateKey) ?? [];
      arr.push(item);
      map.set(dateKey, arr);
    }
    return map;
  }, [items]);

  const monthEvents = useMemo(() => {
    const prefix = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`;
    const list: { date: string; item: AnnouncementRecord }[] = [];
    for (const [date, arr] of eventsByDate.entries()) {
      if (date.startsWith(prefix)) {
        for (const item of arr) {
          list.push({ date, item });
        }
      }
    }
    return list.sort((a, b) => a.date.localeCompare(b.date));
  }, [cursor.year, cursor.month, eventsByDate]);

  function stepMonth(delta: number) {
    setCursor((prev) => {
      const next = new Date(Date.UTC(prev.year, prev.month + delta, 1));
      return { year: next.getUTCFullYear(), month: next.getUTCMonth() };
    });
  }

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {MONTH_NAMES[cursor.month]} {cursor.year}
            </h2>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              Holidays, deadlines, distributions, health camps &amp; road notices
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              aria-label="Previous month"
              className="h-9 w-9 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] flex items-center justify-center cursor-pointer hover:bg-[#F1F5F9] dark:hover:bg-[#334155]"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setCursor({ year: 2026, month: 11 })}
              className="h-9 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-xs font-semibold cursor-pointer hover:bg-[#F1F5F9] dark:hover:bg-[#334155]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="Next month"
              className="h-9 w-9 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] flex items-center justify-center cursor-pointer hover:bg-[#F1F5F9] dark:hover:bg-[#334155]"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F1F5F9] dark:bg-[#1E293B]/60">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-2 text-center text-[11px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
          {cells.map((cell) => {
            const dayItems = eventsByDate.get(cell.isoDate) ?? [];
            const isToday = cell.isoDate === todayIso;
            return (
              <div
                key={cell.isoDate}
                className={`min-h-[82px] sm:min-h-[96px] p-1.5 sm:p-2 flex flex-col gap-1 ${
                  cell.inCurrentMonth
                    ? 'bg-white dark:bg-[#0F172A]'
                    : 'bg-[#F8FAFC] dark:bg-[#0B1120]/70 opacity-60'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold tabular-nums ${
                    isToday
                      ? 'bg-[#1E40AF] text-white'
                      : 'text-[#334155] dark:text-[#CBD5E1]'
                  }`}
                >
                  {cell.day}
                </span>

                <div className="space-y-1">
                  {dayItems.slice(0, 2).map((item) => {
                    const cat = getCategoryMeta(item.category);
                    const label =
                      language === 'ne' && item.titleNe ? item.titleNe : item.titleEn;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onOpenAnnouncement(item)}
                        className="w-full text-left px-1.5 py-1 rounded text-[10px] font-semibold text-white truncate cursor-pointer hover:opacity-90 transition-opacity"
                        style={{ backgroundColor: cat.color }}
                        title={label}
                      >
                        {label}
                      </button>
                    );
                  })}
                  {dayItems.length > 2 && (
                    <span className="block text-[10px] font-semibold text-[#64748B] dark:text-[#94A3B8] px-1">
                      +{dayItems.length - 2} more
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Agenda list for mobile clarity and quick scanning */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-4 sm:p-5 space-y-3">
        <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Scheduled Dates in {MONTH_NAMES[cursor.month]} {cursor.year} ({monthEvents.length})
        </h3>
        {monthEvents.length === 0 ? (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            No scheduled announcement events in this month. Use the arrows above to browse adjacent months.
          </p>
        ) : (
          <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
            {monthEvents.map(({ date, item }) => {
              const cat = getCategoryMeta(item.category);
              return (
                <li key={`${date}-${item.id}`} className="py-2.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenAnnouncement(item)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                  >
                    <span className="text-xs font-mono font-bold text-[#1E40AF] dark:text-[#60A5FA] w-24 shrink-0 tabular-nums">
                      {date}
                    </span>
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#1E40AF] dark:group-hover:text-[#60A5FA] truncate">
                      {language === 'ne' && item.titleNe ? item.titleNe : item.titleEn}
                    </span>
                  </button>
                  <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] hidden sm:inline shrink-0">
                    {cat.shortEn}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
