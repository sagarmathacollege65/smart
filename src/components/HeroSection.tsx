import { ArrowRight, Award, CheckCircle2, Clock3, MessageSquareText } from 'lucide-react';
import { HERO_IMAGE } from '../data/seedData.ts';
import { getCivicRank } from '../utils/civicPoints.ts';
import type { FeedbackSummary } from '../utils/feedbackLogic.ts';
import { formatReportCount } from '../utils/feedbackLogic.ts';
import { SafeImage } from './SafeImage.tsx';

interface HeroSectionProps {
  summary: FeedbackSummary;
  projectCount: number;
  civicPoints: number;
}

export function HeroSection({ summary, projectCount, civicPoints }: HeroSectionProps) {
  return (
    <section
      id="top"
      className="border-b border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-sm font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
              Smart Cities &amp; Digital Governance
            </p>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] leading-[1.08]">
              Transparent municipal services across Nepal.
            </h1>

            <p className="text-lg text-[#334155] dark:text-[#CBD5E1] leading-relaxed max-w-xl">
              Follow smart-city upgrades in transit, clean energy, and digital ward
              services—and share real-time citizen reports directly from your
              municipality.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="#feedback"
                className="min-h-[48px] px-6 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <span>Open Feedback Desk</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href="#projects"
                className="min-h-[48px] px-6 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] font-semibold inline-flex items-center gap-2 hover:bg-[#F1F5F9] dark:hover:bg-[#334155] transition-colors"
              >
                <span>View Projects</span>
              </a>
            </div>

            {/* Live summary strip tied to interactive feedback & points state */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-[#E2E8F0] dark:border-[#1E293B]">
              <div className="flex flex-col">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#475569] dark:text-[#94A3B8] flex items-center gap-1 whitespace-nowrap">
                  <MessageSquareText className="w-3.5 h-3.5 shrink-0 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
                  <span>Reports</span>
                </dt>
                <dd className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-1 font-mono tabular-nums">
                  {summary.total}
                </dd>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {formatReportCount(summary.total)}
                </p>
              </div>
              <div className="flex flex-col">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#475569] dark:text-[#94A3B8] flex items-center gap-1 whitespace-nowrap">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                  <span>Resolved</span>
                </dt>
                <dd className="text-2xl font-bold text-[#0F766E] dark:text-[#2DD4BF] mt-1 font-mono tabular-nums">
                  {summary.resolved}
                </dd>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {summary.resolutionRatePct}% completion
                </p>
              </div>
              <div className="flex flex-col">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#475569] dark:text-[#94A3B8] flex items-center gap-1 whitespace-nowrap">
                  <Clock3 className="w-3.5 h-3.5 shrink-0 text-[#D97706] dark:text-[#F59E0B]" aria-hidden="true" />
                  <span>Pending</span>
                </dt>
                <dd className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-1 font-mono tabular-nums">
                  {summary.pending}
                </dd>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {projectCount} projects
                </p>
              </div>
              <div className="flex flex-col">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#B45309] dark:text-[#FBBF24] flex items-center gap-1 whitespace-nowrap">
                  <Award className="w-3.5 h-3.5 shrink-0 text-[#D97706] dark:text-[#F59E0B]" aria-hidden="true" />
                  <span>Civic Points</span>
                </dt>
                <dd
                  data-testid="hero-civic-points"
                  className="text-2xl font-bold text-[#B45309] dark:text-[#FBBF24] mt-1 font-mono tabular-nums"
                >
                  {civicPoints}
                </dd>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {getCivicRank(civicPoints)}
                </p>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-6">
            <figure className="overflow-hidden rounded-2xl border border-[#CBD5E1] dark:border-[#1E293B] bg-[#E2E8F0] dark:bg-[#1E293B]">
              <SafeImage
                src={HERO_IMAGE.src}
                alt={HERO_IMAGE.alt}
                className="w-full h-[320px] sm:h-[400px] lg:h-[440px] object-cover"
              />
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
