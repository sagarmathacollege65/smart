import {
  ArrowRight,
  Award,
  Bell,
  CheckCircle2,
  Clock3,
  MapPin,
  Siren,
} from 'lucide-react';
import type { SavedUserLocation } from '../data/nepalLocations.ts';
import type {
  CitizenApplicationRecord,
  CitizenNotificationRecord,
  ServiceCategoryId,
} from '../types/citizenServices.ts';
import { summarizeApplications } from '../utils/citizenServicesLogic.ts';

interface DashboardCivicWidgetsProps {
  location: SavedUserLocation;
  applications: CitizenApplicationRecord[];
  notifications: CitizenNotificationRecord[];
  onOpenSos: () => void;
  onOpenChangeLocation: () => void;
  onOpenServices: (categoryId?: ServiceCategoryId) => void;
}

export function DashboardCivicWidgets({
  location,
  applications,
  notifications,
  onOpenSos,
  onOpenChangeLocation,
  onOpenServices,
}: DashboardCivicWidgetsProps) {
  const summary = summarizeApplications(applications);
  const certificateCount = applications.filter((a) => a.categoryId === 'certificates').length;
  const latestUpdate = notifications[0] ?? null;

  return (
    <section
      aria-label="Civic quick actions and personal overview"
      className="px-4 sm:px-6 lg:px-8 pt-6 pb-2 max-w-7xl mx-auto"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {/* Emergency SOS */}
        <div className="rounded-2xl bg-[#FEF2F2] dark:bg-[#7F1D1D]/25 border-2 border-[#DC2626] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#FCA5A5]">
                Emergency Helpline · 24/7
              </p>
              <h2 className="text-base font-extrabold text-[#7F1D1D] dark:text-[#FEF2F2] mt-0.5">
                Emergency SOS
              </h2>
              <p className="text-xs font-mono font-semibold text-[#991B1B] dark:text-[#FECACA] mt-0.5">
                Police 100 · Ambulance 102 · Fire 101
              </p>
            </div>
            <span className="w-10 h-10 rounded-xl bg-[#DC2626] text-white flex items-center justify-center shrink-0">
              <Siren className="w-5 h-5" aria-hidden="true" />
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenSos}
            className="w-full min-h-[40px] px-3 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <span>Open Emergency SOS</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* My Municipality & Ward */}
        <div className="rounded-2xl bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
                My Municipality &amp; Ward
              </p>
              <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5 truncate">
                {location.municipality}
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                {location.wardNumber} · {location.district}, {location.province}
              </p>
            </div>
            <span className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-[#1E293B] text-[#1E40AF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" aria-hidden="true" />
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenChangeLocation}
            className="w-full min-h-[40px] px-3 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] hover:bg-[#F1F5F9] dark:hover:bg-[#334155] text-[#0F172A] dark:text-[#F8FAFC] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Change Location</span>
          </button>
        </div>

        {/* My Certificate Requests */}
        <div className="rounded-2xl bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                My Certificate Requests
              </p>
              <p className="text-2xl font-extrabold font-mono text-[#1E40AF] dark:text-[#60A5FA] mt-0.5">
                {certificateCount}
              </p>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Birth, Death &amp; Marriage certificates
              </p>
            </div>
            <span className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-[#1E293B] text-[#1E40AF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" aria-hidden="true" />
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenServices('certificates')}
            className="w-full min-h-[40px] px-3 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Apply for Certificate</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Pending Applications */}
        <button
          type="button"
          onClick={() => onOpenServices()}
          className="text-left rounded-2xl bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] hover:border-[#D97706] p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors"
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              Pending Applications
            </p>
            <p className="text-2xl font-extrabold font-mono text-[#B45309] dark:text-[#FBBF24] mt-0.5">
              {summary.pending}
            </p>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
              Under Ward or Municipality review
            </p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-[#FEF3C7] dark:bg-[#78350F]/40 text-[#B45309] dark:text-[#FBBF24] flex items-center justify-center shrink-0">
            <Clock3 className="w-5 h-5" aria-hidden="true" />
          </span>
        </button>

        {/* Approved Applications */}
        <button
          type="button"
          onClick={() => onOpenServices()}
          className="text-left rounded-2xl bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] hover:border-[#0F766E] p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors"
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              Approved Applications
            </p>
            <p className="text-2xl font-extrabold font-mono text-[#0F766E] dark:text-[#2DD4BF] mt-0.5">
              {summary.approved}
            </p>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
              Completed &amp; ready for download
            </p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-[#CCFBF1] dark:bg-[#134E4A]/50 text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </span>
        </button>

        {/* Latest Application Updates */}
        <button
          type="button"
          onClick={() => onOpenServices()}
          className="text-left rounded-2xl bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] hover:border-[#1E40AF] p-4 flex items-start justify-between gap-3 cursor-pointer transition-colors"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              Latest Application Updates
            </p>
            {latestUpdate ? (
              <>
                <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-1 truncate">
                  {latestUpdate.title}{' '}
                  <span className="font-mono text-[#1E40AF] dark:text-[#93C5FD]">
                    ({latestUpdate.refId})
                  </span>
                </p>
                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] line-clamp-2 mt-0.5">
                  {latestUpdate.message}
                </p>
              </>
            ) : (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                No updates yet. Track submitted services inside Citizen Services.
              </p>
            )}
          </div>
          <span className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-[#1E293B] text-[#1E40AF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" aria-hidden="true" />
          </span>
        </button>
      </div>
    </section>
  );
}
