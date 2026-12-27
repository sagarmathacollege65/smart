import type {
  ApplicationStatus,
  CitizenApplicationRecord,
  CitizenServicePrefill,
} from '../types/citizenServices.ts';

export const SUBMISSION_SUCCESS_MESSAGE =
  'Thank you! Your application has been submitted successfully.';

export const CERTIFICATE_SUBMISSION_SUCCESS_MESSAGE =
  'Thank you! Your certificate request has been submitted successfully.';

export function getSubmissionSuccessMessage(categoryId: string): string {
  return categoryId === 'certificates'
    ? CERTIFICATE_SUBMISSION_SUCCESS_MESSAGE
    : SUBMISSION_SUCCESS_MESSAGE;
}

export const VERIFIED_GRIEVANCE_POINTS = 15;

export function generateTrackingRef(existingCount: number, seed?: string): string {
  const year = new Date().getFullYear();
  const seq = (1000 + Math.max(0, existingCount)).toString(36).toUpperCase();
  const tail = (seed ?? Math.random().toString(36).slice(2, 5))
    .replace(/[^A-Z0-9]/gi, '')
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, 'X');
  const code = `${seq}${tail}`.slice(0, 6);
  return `IN-CS-${year}-${code}`;
}

export function getStatusMeta(status: ApplicationStatus): {
  label: string;
  badgeClass: string;
  stepIndex: number;
} {
  switch (status) {
    case 'submitted':
      return {
        label: 'Submitted',
        badgeClass: 'bg-[#F59E0B] text-[#0F172A]',
        stepIndex: 0,
      };
    case 'ward_reviewing':
      return {
        label: 'Ward Review',
        badgeClass: 'bg-[#1E40AF] text-white',
        stepIndex: 1,
      };
    case 'correction_requested':
      return {
        label: 'Correction Needed',
        badgeClass: 'bg-[#EA580C] text-white',
        stepIndex: 1,
      };
    case 'forwarded_to_municipality':
      return {
        label: 'At Nagarpalika',
        badgeClass: 'bg-[#7C3AED] text-white',
        stepIndex: 2,
      };
    case 'approved':
      return {
        label: 'Approved',
        badgeClass: 'bg-[#0F766E] text-white',
        stepIndex: 3,
      };
    case 'rejected':
      return {
        label: 'Rejected',
        badgeClass: 'bg-[#991B1B] text-white',
        stepIndex: 3,
      };
  }
}

export function summarizeApplications(apps: CitizenApplicationRecord[]): {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  latestStatus: ApplicationStatus | null;
} {
  let pending = 0;
  let approved = 0;
  let rejected = 0;
  for (const app of apps) {
    if (app.status === 'approved') approved += 1;
    else if (app.status === 'rejected') rejected += 1;
    else pending += 1;
  }
  const latest = apps.length > 0 ? apps[0].status : null;
  return { total: apps.length, pending, approved, rejected, latestStatus: latest };
}

export function canWardOfficerTransition(
  currentStatus: ApplicationStatus,
  nextStatus: ApplicationStatus,
  requiresMunicipality: boolean,
): boolean {
  if (currentStatus === 'approved' || currentStatus === 'rejected') return false;
  if (!['submitted', 'ward_reviewing', 'correction_requested'].includes(currentStatus)) {
    return false;
  }
  if (
    nextStatus === 'ward_reviewing' ||
    nextStatus === 'correction_requested' ||
    nextStatus === 'forwarded_to_municipality'
  ) {
    return true;
  }
  return nextStatus === 'approved' && !requiresMunicipality;
}

export function canMunicipalityOfficerTransition(
  currentStatus: ApplicationStatus,
  nextStatus: ApplicationStatus,
): boolean {
  if (currentStatus !== 'forwarded_to_municipality') return false;
  return (
    nextStatus === 'approved' ||
    nextStatus === 'rejected' ||
    nextStatus === 'correction_requested'
  );
}

export function mapInfrastructureToPrefill(input: {
  kind: 'road' | 'toilet';
  locationLabel: string;
  conditionLabel: string;
  note: string;
}): CitizenServicePrefill {
  const isButwal = input.locationLabel.toLowerCase().includes('butwal');
  const municipality = isButwal
    ? 'Butwal Sub-Metropolitan City'
    : 'Kathmandu Metropolitan City';
  const wardNumber = isButwal ? 'Ward 6' : 'Ward 10';

  if (input.kind === 'toilet') {
    return {
      categoryId: 'grievances',
      serviceId: 'public_infra_complaint',
      municipality,
      wardNumber,
      locationDetails: input.locationLabel,
      notes: input.note,
      bannerText: `Public toilet issue pre-selected from Infrastructure (${input.conditionLabel}). Review, attach a photo, and submit.`,
    };
  }
  return {
    categoryId: 'grievances',
    serviceId: 'road_damage',
    municipality,
    wardNumber,
    locationDetails: input.locationLabel,
    notes: input.note,
    bannerText: `Road issue pre-selected from Infrastructure (${input.conditionLabel}). Review, attach a photo, and submit.`,
  };
}
