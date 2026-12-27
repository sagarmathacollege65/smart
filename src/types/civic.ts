export type CityId =
  | 'kathmandu'
  | 'pokhara'
  | 'biratnagar'
  | 'lumbini'
  | 'lalitpur'
  | 'birgunj';

export type FeedbackCategory =
  | 'transit'
  | 'energy'
  | 'water'
  | 'digital_services'
  | 'waste'
  | 'lighting';

export type FeedbackStatus = 'resolved' | 'pending' | 'in_progress';

export type ProjectStatus = 'resolved' | 'pending' | 'active';

export interface CityInfo {
  id: CityId;
  name: string;
  province: string;
}

export interface SmartPillar {
  id: string;
  title: string;
  summary: string;
  imageUrl: string;
  imageAlt: string;
  metricLabel: string;
  metricValue: string;
  focusAreas: string[];
}

export interface GovernanceProject {
  id: string;
  title: string;
  cityId: CityId;
  department: string;
  status: ProjectStatus;
  completionPct: number;
  updatedAt: string;
  summary: string;
}

export interface CitizenFeedback {
  id: string;
  cityId: CityId;
  category: FeedbackCategory;
  title: string;
  details: string;
  reporterName: string;
  status: FeedbackStatus;
  votes: number;
  createdAt: string;
}
