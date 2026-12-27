import type { ServiceCategoryId } from './citizenServices.ts';

export type AnnouncementCategory =
  | 'benefits'
  | 'holidays'
  | 'weather'
  | 'agriculture'
  | 'infrastructure'
  | 'education'
  | 'health'
  | 'municipal'
  | 'events';

export type AnnouncementPriority =
  | 'emergency'
  | 'important'
  | 'general'
  | 'information';

export type LocationScope =
  | 'nepal'
  | 'province'
  | 'district'
  | 'municipality'
  | 'rural_municipality'
  | 'ward';

export type AnnouncementStatus =
  | 'draft'
  | 'pending_approval'
  | 'correction_requested'
  | 'approved'
  | 'published'
  | 'expired'
  | 'archived';

export type AnnouncementActionKind =
  | 'none'
  | 'service'
  | 'infrastructure'
  | 'environment'
  | 'mobility'
  | 'waste';

export type AnnouncementLang = 'en' | 'ne';

export interface AnnouncementAttachmentMeta {
  name: string;
  kind: 'pdf' | 'image' | 'document';
  sizeKb: number;
}

export interface AnnouncementRecord {
  id: string;
  titleEn: string;
  titleNe: string;
  summaryEn: string;
  summaryNe: string;
  detailsEn: string;
  detailsNe: string;
  category: AnnouncementCategory;
  priority: AnnouncementPriority;
  locationScope: LocationScope;
  province: string;
  district: string;
  municipality: string;
  wardNumber: string;
  status: AnnouncementStatus;
  isPinned: boolean;
  isDemoData: boolean;
  issuingOffice: string;
  contactInfo: string;
  sourceUrl: string;
  eligibility: string;
  requiredDocuments: string[];
  attachments: AnnouncementAttachmentMeta[];
  actionLabel: string;
  actionKind: AnnouncementActionKind;
  actionCategoryId: ServiceCategoryId | '';
  actionServiceId: string;
  publishAtIso: string;
  expiresAtIso: string;
  eventDateIso: string;
  approvalRemarks: string;
  createdByUid: string;
  approvedByUid: string;
  publishedByUid: string;
  editedByUid: string;
  viewCount: number;
  uniqueReadersCount: number;
  relatedApplicationsCount: number;
  createdAtIso: string;
  updatedAtIso: string;
  storageMode: 'firestore' | 'local';
}

export interface CitizenLocationPreference {
  province: string;
  district: string;
  municipality: string;
  wardNumber: string;
}

export interface AnnouncementUserState {
  uid: string;
  readIds: string[];
  savedIds: string[];
  viewedIds: string[];
  dismissedBannerIds: string[];
  subscribedCategories: AnnouncementCategory[];
  province: string;
  district: string;
  municipality: string;
  wardNumber: string;
  preferredLanguage: AnnouncementLang;
  updatedAtIso: string;
}

export interface AnnouncementAuditLog {
  id: string;
  announcementId: string;
  actorUid: string;
  action: string;
  fromStatus: AnnouncementStatus | '';
  toStatus: AnnouncementStatus | '';
  remarks: string;
  createdAtIso: string;
}

export interface CategoryMeta {
  id: AnnouncementCategory;
  labelEn: string;
  labelNe: string;
  shortEn: string;
  color: string;
  surfaceTint: string;
  isSafetyCritical?: boolean;
}

export interface PriorityMeta {
  id: AnnouncementPriority;
  labelEn: string;
  labelNe: string;
  rank: number;
  badgeClass: string;
  dotColor: string;
}

export interface AnnouncementFilterOptions {
  search: string;
  category: 'all' | AnnouncementCategory;
  priority: 'all' | AnnouncementPriority;
  scope: 'all' | LocationScope;
  dateFilter: 'all' | 'today' | 'week' | 'month';
  unreadOnly: boolean;
  respectLocation: boolean;
  tab:
    | 'all'
    | 'deadlines'
    | 'pinned'
    | 'saved'
    | 'archive';
}

export interface AnnouncementAnalytics {
  totalPublished: number;
  activeCount: number;
  expiredCount: number;
  archivedCount: number;
  draftOrPendingCount: number;
  totalViews: number;
  uniqueReaders: number;
  readRatePct: number;
  totalRelatedApplications: number;
  categoryEngagement: {
    category: AnnouncementCategory;
    label: string;
    count: number;
    views: number;
    applications: number;
    color: string;
  }[];
  wardReach: {
    label: string;
    count: number;
    views: number;
  }[];
}

export interface AnnouncementDraftInput {
  id?: string;
  titleEn: string;
  titleNe: string;
  summaryEn: string;
  summaryNe: string;
  detailsEn: string;
  detailsNe: string;
  category: AnnouncementCategory;
  priority: AnnouncementPriority;
  locationScope: LocationScope;
  province: string;
  district: string;
  municipality: string;
  wardNumber: string;
  status: AnnouncementStatus;
  isPinned: boolean;
  issuingOffice: string;
  contactInfo: string;
  sourceUrl: string;
  eligibility: string;
  requiredDocuments: string[];
  attachments: AnnouncementAttachmentMeta[];
  actionLabel: string;
  actionKind: AnnouncementActionKind;
  actionCategoryId: ServiceCategoryId | '';
  actionServiceId: string;
  publishAtIso: string;
  expiresAtIso: string;
  eventDateIso: string;
}
