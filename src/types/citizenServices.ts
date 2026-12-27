export type ServiceCategoryId =
  | 'ward_office'
  | 'municipality'
  | 'grievances'
  | 'allowances'
  | 'agriculture'
  | 'certificates';

export type ApplicationStatus =
  | 'submitted'
  | 'ward_reviewing'
  | 'correction_requested'
  | 'forwarded_to_municipality'
  | 'approved'
  | 'rejected';

export type UserRole = 'citizen' | 'ward_officer' | 'municipality_officer' | 'admin';

export interface CustomFieldDef {
  key: string;
  label: string;
  placeholder: string;
  type: 'text' | 'date' | 'number' | 'select';
  required?: boolean;
  options?: string[];
}

export interface ServiceDefinition {
  id: string;
  categoryId: ServiceCategoryId;
  title: string;
  nepaliTitle: string;
  shortDesc: string;
  requiresMunicipality: boolean;
  estimatedDays: string;
  demoFeeLabel: string;
  eligibility?: string;
  requiredDocuments: string[];
  customFields: CustomFieldDef[];
}

export interface ServiceCategoryDef {
  id: ServiceCategoryId;
  title: string;
  nepaliTitle: string;
  subtitle: string;
  accentColor: string;
  surfaceTint: string;
  approvalLabel: string;
  services: ServiceDefinition[];
}

export interface UploadedDocumentMeta {
  name: string;
  kind: 'photo' | 'document';
  sizeKb: number;
}

export interface CitizenApplicationRecord {
  id: string;
  refId: string;
  applicantUid: string;
  applicantName: string;
  categoryId: ServiceCategoryId;
  serviceId: string;
  serviceTitle: string;
  municipality: string;
  wardNumber: string;
  locationDetails: string;
  notes: string;
  formFields: Record<string, string>;
  checkedDocuments: string[];
  uploadedDocuments: UploadedDocumentMeta[];
  requiresMunicipality: boolean;
  status: ApplicationStatus;
  wardOfficerUid: string;
  wardRemarks: string;
  municipalityOfficerUid: string;
  municipalityRemarks: string;
  contributionPointsAwarded: number;
  isDemoData: boolean;
  createdAtIso: string;
  updatedAtIso: string;
  storageMode: 'firestore' | 'local';
}

export interface CitizenNotificationRecord {
  id: string;
  recipientUid: string;
  applicationId: string;
  refId: string;
  title: string;
  message: string;
  status: ApplicationStatus;
  isRead: boolean;
  createdAtIso: string;
}

export interface CitizenServicePrefill {
  categoryId: ServiceCategoryId;
  serviceId: string;
  municipality: string;
  wardNumber: string;
  locationDetails: string;
  notes: string;
  bannerText: string;
}

export interface OfficerAssignmentRecord {
  uid: string;
  municipality: string;
  wardNumber?: string;
  assignedBy: string;
}
