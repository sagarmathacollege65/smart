import { SMART_PILLARS } from '../data/seedData.ts';
import { SafeImage } from './SafeImage.tsx';

export function PillarsShowcase() {
  return (
    <section
      id="pillars"
      className="py-16 sm:py-20 bg-[#F8FAFC] dark:bg-[#0B1120] border-b border-[#CBD5E1] dark:border-[#1E293B]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#1E40AF] dark:text-[#60A5FA]">
            Core Infrastructure
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
            Three smart-city pillars built for daily civic life
          </h2>
          <p className="text-base text-[#334155] dark:text-[#CBD5E1]">
            Practical municipal upgrades designed around transparent public services,
            electric mobility, and resilient local power grids.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SMART_PILLARS.map((pillar) => (
            <article
              key={pillar.id}
              className="flex flex-col bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl overflow-hidden"
            >
              <SafeImage
                src={pillar.imageUrl}
                alt={pillar.imageAlt}
                className="w-full h-52 object-cover"
              />
              <div className="p-5 sm:p-6 flex flex-col flex-1 space-y-4">
                <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-[#94A3B8]">
                    {pillar.metricLabel}
                  </span>
                  <span className="text-sm font-bold text-[#0F766E] dark:text-[#2DD4BF] font-mono tabular-nums whitespace-nowrap">
                    {pillar.metricValue}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                  {pillar.title}
                </h3>

                <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed flex-1">
                  {pillar.summary}
                </p>

                <ul className="space-y-1.5 text-sm text-[#0F172A] dark:text-[#E2E8F0] pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                  {pillar.focusAreas.map((area) => (
                    <li key={area} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1E40AF] dark:bg-[#60A5FA] shrink-0" aria-hidden="true" />
                      <span>{area}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
