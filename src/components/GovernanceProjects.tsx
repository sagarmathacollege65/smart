import { useState } from 'react';
import { CheckCircle2, Clock3, Activity } from 'lucide-react';
import { CITY_NAMES, GOVERNANCE_PROJECTS } from '../data/seedData.ts';
import type { ProjectStatus } from '../types/civic.ts';

function ProjectBadge({ status }: { status: ProjectStatus }) {
  if (status === 'resolved') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0F766E] text-white text-xs font-semibold whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Resolved</span>
      </span>
    );
  }
  if (status === 'active') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1E40AF] text-white text-xs font-semibold whitespace-nowrap">
        <Activity className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Active</span>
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

export function GovernanceProjects() {
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');

  const projects =
    statusFilter === 'all'
      ? GOVERNANCE_PROJECTS
      : GOVERNANCE_PROJECTS.filter((p) => p.status === statusFilter);

  return (
    <section id="projects" className="py-16 sm:py-20 bg-[#F8FAFC] dark:bg-[#0B1120]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <p className="text-sm font-semibold uppercase tracking-wider text-[#1E40AF] dark:text-[#60A5FA]">
              Accountability Ledger
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
              Digital governance initiatives
            </h2>
            <p className="text-base text-[#334155] dark:text-[#CBD5E1]">
              Track public rollouts across Nepal&apos;s pilot municipalities with clear
              delivery status and progress bars.
            </p>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter projects by status">
            {(['all', 'active', 'resolved', 'pending'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`h-10 px-3.5 rounded-lg text-sm font-semibold capitalize cursor-pointer transition-colors border ${
                  statusFilter === status
                    ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                    : 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#E2E8F0] border-[#CBD5E1] dark:border-[#334155] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((proj) => (
            <article
              key={proj.id}
              className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 flex flex-col gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-[#94A3B8]">
                    {CITY_NAMES[proj.cityId]} · {proj.department}
                  </p>
                  <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-1 leading-snug">
                    {proj.title}
                  </h3>
                </div>
                <ProjectBadge status={proj.status} />
              </div>

              <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed flex-1">
                {proj.summary}
              </p>

              <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                  <span>Delivery progress</span>
                  <span className="font-mono tabular-nums">{proj.completionPct}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={proj.completionPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${proj.title} delivery progress`}
                  className="w-full h-2.5 bg-[#E2E8F0] dark:bg-[#1E293B] rounded-full overflow-hidden"
                >
                  <div
                    className={`h-full ${
                      proj.status === 'resolved'
                        ? 'bg-[#0F766E]'
                        : proj.status === 'pending'
                        ? 'bg-[#F59E0B]'
                        : 'bg-[#1E40AF]'
                    }`}
                    style={{ width: `${proj.completionPct}%` }}
                  />
                </div>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Updated {proj.updatedAt}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
