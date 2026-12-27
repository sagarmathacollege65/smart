import { useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock3,
  MessageSquarePlus,
  ThumbsUp,
  Wrench,
} from 'lucide-react';
import { CATEGORY_LABELS, CITIES, CITY_NAMES } from '../data/seedData.ts';
import type {
  CitizenFeedback,
  CityId,
  FeedbackCategory,
  FeedbackStatus,
} from '../types/civic.ts';
import {
  filterFeedback,
  formatReportCount,
  validateNewFeedback,
} from '../utils/feedbackLogic.ts';

interface CitizenFeedbackDeskProps {
  feedback: CitizenFeedback[];
  defaultReporterName?: string;
  onAddFeedback: (entry: {
    cityId: CityId;
    category: FeedbackCategory;
    title: string;
    details: string;
    reporterName: string;
  }) => void;
  onToggleResolve: (id: string) => void;
  onUpvote: (id: string) => void;
}

function StatusBadge({ status }: { status: FeedbackStatus }) {
  if (status === 'resolved') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0F766E] text-white text-xs font-semibold whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Resolved</span>
      </span>
    );
  }
  if (status === 'in_progress') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1E40AF] text-white text-xs font-semibold whitespace-nowrap">
        <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
        <span>In Progress</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F59E0B] text-[#0F172A] text-xs font-semibold whitespace-nowrap">
      <Clock3 className="w-3.5 h-3.5" aria-hidden="true" />
      <span>Pending</span>
    </span>
  );
}

export function CitizenFeedbackDesk({
  feedback,
  defaultReporterName = '',
  onAddFeedback,
  onToggleResolve,
  onUpvote,
}: CitizenFeedbackDeskProps) {
  const [cityId, setCityId] = useState<CityId>('kathmandu');
  const [category, setCategory] = useState<FeedbackCategory>('transit');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [reporterName, setReporterName] = useState(defaultReporterName);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const [filterCity, setFilterCity] = useState<CityId | 'all'>('all');
  const [filterStatus, setFilterStatus] = useState<FeedbackStatus | 'all'>('all');

  const visibleFeedback = useMemo(
    () =>
      filterFeedback(feedback, {
        cityId: filterCity,
        status: filterStatus,
        category: 'all',
      }),
    [feedback, filterCity, filterStatus],
  );

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const check = validateNewFeedback({ title, details, reporterName });
    if (!check.valid) {
      setFormError(check.message);
      setSubmittedNotice(false);
      return;
    }

    onAddFeedback({
      cityId,
      category,
      title: title.trim(),
      details: details.trim(),
      reporterName: reporterName.trim(),
    });

    setTitle('');
    setDetails('');
    setReporterName('');
    setFormError(null);
    setSubmittedNotice(true);
    setFilterCity('all');
    setFilterStatus('all');
  }

  return (
    <section
      id="feedback"
      className="py-16 sm:py-20 bg-white dark:bg-[#0F172A] border-b border-[#CBD5E1] dark:border-[#1E293B]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
            Live Civic Channel
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
            Real-time citizen feedback desk
          </h2>
          <p className="text-base text-[#334155] dark:text-[#CBD5E1]">
            Report local service issues or improvements across participating
            municipalities. New submissions update the portal feed immediately and
            persist in your browser.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Submission form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 bg-[#F8FAFC] dark:bg-[#1E293B]/60 border border-[#CBD5E1] dark:border-[#334155] rounded-xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="w-5 h-5 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
              <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Submit a new report
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="fb-city"
                  className="block text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                >
                  Municipality
                </label>
                <select
                  id="fb-city"
                  value={cityId}
                  onChange={(e) => setCityId(e.target.value as CityId)}
                  className="w-full h-11 px-3 rounded-lg bg-white dark:bg-[#0F172A] border border-[#94A3B8] dark:border-[#475569] text-[#0F172A] dark:text-[#F8FAFC] text-sm"
                >
                  {CITIES.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="fb-category"
                  className="block text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                >
                  Category
                </label>
                <select
                  id="fb-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
                  className="w-full h-11 px-3 rounded-lg bg-white dark:bg-[#0F172A] border border-[#94A3B8] dark:border-[#475569] text-[#0F172A] dark:text-[#F8FAFC] text-sm"
                >
                  {(Object.keys(CATEGORY_LABELS) as FeedbackCategory[]).map((key) => (
                    <option key={key} value={key}>
                      {CATEGORY_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="fb-title"
                className="block text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
              >
                Headline
              </label>
              <input
                id="fb-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setFormError(null);
                  setSubmittedNotice(false);
                }}
                placeholder="e.g., Streetlight out near Ward 4 library"
                className="w-full h-11 px-3 rounded-lg bg-white dark:bg-[#0F172A] border border-[#94A3B8] dark:border-[#475569] text-[#0F172A] dark:text-[#F8FAFC] text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="fb-details"
                className="block text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
              >
                Description
              </label>
              <textarea
                id="fb-details"
                rows={3}
                value={details}
                onChange={(e) => {
                  setDetails(e.target.value);
                  setFormError(null);
                  setSubmittedNotice(false);
                }}
                placeholder="Share the location and what should be improved."
                className="w-full p-3 rounded-lg bg-white dark:bg-[#0F172A] border border-[#94A3B8] dark:border-[#475569] text-[#0F172A] dark:text-[#F8FAFC] text-sm resize-none"
              />
            </div>

            <div>
              <label
                htmlFor="fb-reporter"
                className="block text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
              >
                Your name
              </label>
              <input
                id="fb-reporter"
                type="text"
                value={reporterName}
                onChange={(e) => {
                  setReporterName(e.target.value);
                  setFormError(null);
                  setSubmittedNotice(false);
                }}
                placeholder="e.g., Anjali Rai"
                className="w-full h-11 px-3 rounded-lg bg-white dark:bg-[#0F172A] border border-[#94A3B8] dark:border-[#475569] text-[#0F172A] dark:text-[#F8FAFC] text-sm"
              />
            </div>

            {formError && (
              <p
                role="alert"
                className="text-sm font-medium bg-[#FEF3C7] text-[#0F172A] border border-[#F59E0B] rounded-lg px-3 py-2"
              >
                {formError}
              </p>
            )}

            {submittedNotice && (
              <p
                role="status"
                className="text-sm font-medium bg-[#CCFBF1] dark:bg-[#134E4A] text-[#0F172A] dark:text-[#F0FDFA] border border-[#0F766E] rounded-lg px-3 py-2"
              >
                Report published to the live feed.
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] px-4 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-semibold cursor-pointer transition-colors"
            >
              Publish citizen report
            </button>
          </form>

          {/* Live feed */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0] font-mono tabular-nums">
                {formatReportCount(visibleFeedback.length)}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter feedback by city"
                  value={filterCity}
                  onChange={(e) => setFilterCity(e.target.value as CityId | 'all')}
                  className="h-10 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  <option value="all">All cities</option>
                  {CITIES.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter feedback by status"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as FeedbackStatus | 'all')}
                  className="h-10 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            </div>

            {visibleFeedback.length === 0 ? (
              <div className="bg-[#F8FAFC] dark:bg-[#1E293B]/40 border border-dashed border-[#94A3B8] dark:border-[#475569] rounded-xl p-8 text-center text-[#475569] dark:text-[#94A3B8]">
                No reports match the selected filters.
              </div>
            ) : (
              <ul className="space-y-3">
                {visibleFeedback.map((item) => (
                  <li
                    key={item.id}
                    className="bg-[#F8FAFC] dark:bg-[#1E293B]/50 border border-[#CBD5E1] dark:border-[#334155] rounded-xl p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-[#94A3B8]">
                          {CITY_NAMES[item.cityId]} · {CATEGORY_LABELS[item.category]}
                        </p>
                        <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {item.title}
                        </h3>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>

                    <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                      {item.details}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0] dark:border-[#334155]">
                      <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        Reported by <strong className="text-[#0F172A] dark:text-[#E2E8F0]">{item.reporterName}</strong>
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onUpvote(item.id)}
                          aria-label={`Support report: ${item.title}`}
                          className="h-9 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer tabular-nums"
                        >
                          <ThumbsUp className="w-3.5 h-3.5 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
                          <span>{item.votes}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleResolve(item.id)}
                          className={`h-9 px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                            item.status === 'resolved'
                              ? 'bg-[#E2E8F0] dark:bg-[#334155] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#CBD5E1] dark:hover:bg-[#475569]'
                              : 'bg-[#0F766E] text-white hover:bg-[#115E59]'
                          }`}
                        >
                          {item.status === 'resolved' ? 'Reopen' : 'Mark Resolved'}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
