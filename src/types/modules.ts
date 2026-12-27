export type NavSection =
  | 'dashboard'
  | 'environment'
  | 'waste'
  | 'mobility'
  | 'infrastructure'
  | 'services'
  | 'announcements';

export interface NavItem {
  id: NavSection;
  label: string;
  subtitle?: string;
}

export interface AqiStation {
  id: string;
  city: string;
  station: string;
  aqi: number;
  pm25: number;
  pm10: number;
  humidity: number;
  windKmh: number;
  hourlyAqi: { label: string; value: number }[];
}

export type RecyclingMaterialId = 'pet_bottle' | 'glass_bottle' | 'aluminum_can' | 'cardboard_kg';

export interface RecyclingMaterial {
  id: RecyclingMaterialId;
  label: string;
  unit: string;
  coinsPerUnit: number;
  co2SavedKg: number;
}

export interface RecyclingLog {
  id: string;
  materialId: RecyclingMaterialId;
  quantity: number;
  coinsEarned: number;
  loggedAt: string;
}

export interface EvChargerStation {
  id: string;
  name: string;
  city: string;
  powerKw: number;
  connector: string;
  availablePorts: number;
  totalPorts: number;
  status: 'available' | 'busy';
}

export interface ParkingZone {
  id: string;
  name: string;
  city: string;
  availableSlots: number;
  totalSlots: number;
  vehicleTypes: string;
  status: 'open' | 'filling';
}

export interface RoadCorridor {
  id: string;
  name: string;
  city: string;
  status: 'in_progress' | 'delayed' | 'completed';
  completionPct: number;
  lengthKm: string;
  timeline: string;
  diversionNote: string;
  x: number;
  y: number;
}

export type ServiceType =
  | 'air_pollution'
  | 'road_issue'
  | 'social_vatta'
  | 'business_renewal'
  | 'birth_certificate'
  | 'water_connection';

export interface ServiceApplication {
  refId: string;
  serviceType: ServiceType;
  applicantName: string;
  ward: string;
  status: 'received' | 'under_review' | 'approved';
  submittedAt: string;
  note: string;
  photoName?: string;
}

export type AnnouncementKind = 'alert' | 'notice' | 'schedule';

export interface AnnouncementItem {
  id: string;
  title: string;
  kind: AnnouncementKind;
  department: string;
  publishedAt: string;
  summary: string;
  details: string;
}

export type BottleMachineStatus = 'online' | 'almost_full' | 'maintenance';

export interface BottleMachine {
  id: string;
  code: string;
  name: string;
  city: string;
  provinceId: string;
  address: string;
  lonLat: [number, number];
  status: BottleMachineStatus;
  capacityPct: number;
  bottlesToday: number;
  isHomeHub?: boolean;
}

export type PayoutProviderId =
  | 'esewa'
  | 'khalti'
  | 'ime_pay'
  | 'connect_ips'
  | 'mobile_banking';

export interface PayoutOption {
  id: PayoutProviderId;
  name: string;
  kind: 'wallet' | 'banking';
  description: string;
  accountLabel: string;
  accountPlaceholder: string;
}

export interface BottleDepositCounts {
  pet_bottle: number;
  glass_bottle: number;
  aluminum_can: number;
}

export interface PayoutRecord {
  id: string;
  machineCode: string;
  machineName: string;
  totalBottles: number;
  amountNpr: number;
  providerId: PayoutProviderId;
  providerLabel: string;
  maskedAccount: string;
  redeemedAt: string;
}
