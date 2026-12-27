import type {
  CitizenFeedback,
  CityId,
  CityInfo,
  FeedbackCategory,
  GovernanceProject,
  SmartPillar,
} from '../types/civic.ts';

export const CITIES: CityInfo[] = [
  { id: 'kathmandu', name: 'Kathmandu', province: 'Bagmati' },
  { id: 'lalitpur', name: 'Lalitpur', province: 'Bagmati' },
  { id: 'pokhara', name: 'Pokhara', province: 'Gandaki' },
  { id: 'biratnagar', name: 'Biratnagar', province: 'Koshi' },
  { id: 'lumbini', name: 'Lumbini', province: 'Lumbini' },
  { id: 'birgunj', name: 'Birgunj', province: 'Madhesh' },
];

export const CITY_NAMES: Record<CityId, string> = {
  kathmandu: 'Kathmandu',
  lalitpur: 'Lalitpur',
  pokhara: 'Pokhara',
  biratnagar: 'Biratnagar',
  lumbini: 'Lumbini',
  birgunj: 'Birgunj',
};

export const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  transit: 'Electric Transit',
  energy: 'Clean Energy',
  water: 'Water & Drainage',
  digital_services: 'Digital Services',
  waste: 'Smart Waste',
  lighting: 'Street Lighting',
};

export const HERO_IMAGE = {
  src: '/src/assets/images/nepal_smart_valley_dawn_1798344722818.jpg',
  alt: 'Panoramic view of a green smart valley city in Nepal at dawn with Himalayan peaks in the distance',
};

export const SMART_PILLARS: SmartPillar[] = [
  {
    id: 'digital-heritage',
    title: 'Digital Public Services & Heritage',
    summary:
      'Paperless ward counters, open municipal budgets, and sensor-assisted preservation across historic public plazas.',
    imageUrl: '/src/assets/images/nepal_digital_heritage_plaza_1798344723067.jpg',
    imageAlt: 'Historic brick plaza in Nepal enhanced with clean modern digital public signage and pedestrian lighting',
    metricLabel: 'Connected Municipalities',
    metricValue: '6 pilot hubs',
    focusAreas: ['Open budget portals', 'Unified ward service desks', 'Heritage air & footfall sensors'],
  },
  {
    id: 'electric-transit',
    title: 'Zero-Emission Urban Transit',
    summary:
      'Electric bus corridors, live route departure boards, and integrated digital fare cards linking valley neighborhoods.',
    imageUrl: '/src/assets/images/nepal_electric_transit_hub_1798344724509.jpg',
    imageAlt: 'Modern electric bus transit hub in Nepal with shaded canopy and clear route displays',
    metricLabel: 'Fleet Electrification',
    metricValue: '18 active routes',
    focusAreas: ['Live arrival displays', 'Accessible low-floor e-buses', 'Solar depot charging bays'],
  },
  {
    id: 'clean-energy',
    title: 'Resilient Micro-Grids & Streetlight Grid',
    summary:
      'Hydro-backed distribution balancing, rooftop solar feeding into public buildings, and adaptive LED street lighting.',
    imageUrl: '/src/assets/images/nepal_clean_energy_grid_1798344724313.jpg',
    imageAlt: 'Clean energy micro-grid and solar panels supporting a hillside city in Nepal',
    metricLabel: 'Public Lighting Uptime',
    metricValue: '98.4% uptime',
    focusAreas: ['Hydro + solar micro-grids', 'Automated fault alerts', 'Civic building energy dashboards'],
  },
];

export const GOVERNANCE_PROJECTS: GovernanceProject[] = [
  {
    id: 'proj-ward-queue',
    title: 'Unified Digital Ward Service Portal',
    cityId: 'kathmandu',
    department: 'Digital Governance',
    status: 'active',
    completionPct: 74,
    updatedAt: 'Dec 2026',
    summary: 'Single online intake tracking status across birth, residency, and local permit filings.',
  },
  {
    id: 'proj-heritage-wifi',
    title: 'Civic Square Wi-Fi & Air Quality Nodes',
    cityId: 'lalitpur',
    department: 'Urban Infrastructure',
    status: 'resolved',
    completionPct: 100,
    updatedAt: 'Nov 2026',
    summary: 'Public open data air-quality boards and reliable community connectivity across key squares.',
  },
  {
    id: 'proj-lakeside-ev',
    title: 'Lakeside Electric Shuttle Corridor',
    cityId: 'pokhara',
    department: 'Mobility & Transit',
    status: 'active',
    completionPct: 68,
    updatedAt: 'Dec 2026',
    summary: 'High-frequency battery shuttle loop with live ETA boards at 12 shaded stops.',
  },
  {
    id: 'proj-drainage-alert',
    title: 'Monsoon Stormwater Sensor Network',
    cityId: 'biratnagar',
    department: 'Water & Resilience',
    status: 'pending',
    completionPct: 42,
    updatedAt: 'Dec 2026',
    summary: 'Low-cost canal level sensors triggering early maintenance alerts before heavy rainfall.',
  },
  {
    id: 'proj-solar-pilgrim',
    title: 'Solar Canopy & Smart Lighting Ring',
    cityId: 'lumbini',
    department: 'Clean Energy',
    status: 'resolved',
    completionPct: 100,
    updatedAt: 'Oct 2026',
    summary: 'Shaded solar charging walkways powering evening LED lighting with zero diesel backup.',
  },
  {
    id: 'proj-corridor-waste',
    title: 'GPS Waste Collection Route Transparency',
    cityId: 'birgunj',
    department: 'Sanitation',
    status: 'pending',
    completionPct: 35,
    updatedAt: 'Dec 2026',
    summary: 'Neighborhood pickup schedule visibility and missed-collection reporting by ward.',
  },
];

export const INITIAL_FEEDBACK: CitizenFeedback[] = [
  {
    id: 'fb-101',
    cityId: 'kathmandu',
    category: 'transit',
    title: 'Add evening live arrival times at Ratnapark stop',
    details: 'Morning displays update reliably, but buses after 6:30 PM stop showing accurate ETAs on the board.',
    reporterName: 'Aarav Shrestha',
    status: 'in_progress',
    votes: 42,
    createdAt: '2026-12-26T14:20:00.000Z',
  },
  {
    id: 'fb-102',
    cityId: 'lalitpur',
    category: 'lighting',
    title: 'Three LED lamps replaced near Mangal Bazaar alley',
    details: 'Flickering solar streetlights reported last week were swapped out and stayed lit overnight.',
    reporterName: 'Sita Maharjan',
    status: 'resolved',
    votes: 28,
    createdAt: '2026-12-25T18:05:00.000Z',
  },
  {
    id: 'fb-103',
    cityId: 'pokhara',
    category: 'waste',
    title: 'Morning segregated pickup delayed on Ward 6 lane',
    details: 'Compost bin truck arrived two hours late twice this week; updating the schedule notice would help.',
    reporterName: 'Bikram Gurung',
    status: 'pending',
    votes: 19,
    createdAt: '2026-12-25T09:15:00.000Z',
  },
  {
    id: 'fb-104',
    cityId: 'biratnagar',
    category: 'water',
    title: 'Drainage grate clearing before winter canal flushing',
    details: 'Stormwater intake near the eastern market collects plastic debris and needs periodic mesh clearing.',
    reporterName: 'Nisha Koirala',
    status: 'pending',
    votes: 31,
    createdAt: '2026-12-24T11:40:00.000Z',
  },
  {
    id: 'fb-105',
    cityId: 'lumbini',
    category: 'energy',
    title: 'Public EV scooter charger kiosk online near south gate',
    details: 'Both slow-charge bays are now working smoothly with clear tariff information posted.',
    reporterName: 'Ramesh Tharu',
    status: 'resolved',
    votes: 24,
    createdAt: '2026-12-23T16:10:00.000Z',
  },
  {
    id: 'fb-106',
    cityId: 'birgunj',
    category: 'digital_services',
    title: 'Include Nepali PDF receipts in municipal tax portal',
    details: 'Online confirmation works, though older printers struggle with the current receipt font layout.',
    reporterName: 'Priya Yadav',
    status: 'in_progress',
    votes: 37,
    createdAt: '2026-12-22T13:30:00.000Z',
  },
];
