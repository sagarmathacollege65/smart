export type RoadCondition = 'good' | 'construction' | 'traffic';

export interface NepalRoadSegment {
  id: string;
  name: string;
  highway: string;
  region: string;
  condition: RoadCondition;
  lengthKm: number;
  note: string;
  points: [number, number][]; // [lon, lat]
}

export interface PublicToiletPin {
  id: string;
  name: string;
  city: string;
  provinceId: string;
  lonLat: [number, number];
  status: 'open' | 'cleaning';
  accessible: boolean;
  feeLabel: string;
}

/**
 * Major highway segments across Nepal using real [lon, lat] waypoints:
 * - green ('good'): Smooth road flow
 * - red ('construction'): Active roadwork / widening / diversion
 * - purple ('traffic'): Heavy urban or junction congestion
 */
export const NEPAL_ROAD_SEGMENTS: NepalRoadSegment[] = [
  // East–West (Mahendra) Highway
  {
    id: 'mh-west-1',
    name: 'Mahendranagar – Dhangadhi (Mahendra Hwy)',
    highway: 'H01 · Mahendra Hwy',
    region: 'Sudurpashchim',
    condition: 'good',
    lengthKm: 52,
    note: 'Two-lane blacktop in good condition with clear shoulder markings.',
    points: [[80.18, 28.97], [80.38, 28.83], [80.59, 28.70]],
  },
  {
    id: 'mh-west-2',
    name: 'Dhangadhi – Kohalpur (Mahendra Hwy)',
    highway: 'H01 · Mahendra Hwy',
    region: 'Sudurpashchim / Lumbini',
    condition: 'good',
    lengthKm: 138,
    note: 'Normal highway flow through Chisapani Karnali bridge.',
    points: [[80.59, 28.70], [80.98, 28.60], [81.28, 28.48], [81.52, 28.25], [81.66, 28.20]],
  },
  {
    id: 'mh-west-3',
    name: 'Kohalpur – Lamahi (Dang Approach)',
    highway: 'H01 · Mahendra Hwy',
    region: 'Lumbini',
    condition: 'good',
    lengthKm: 112,
    note: 'Clear travel; forest wildlife caution zones active.',
    points: [[81.66, 28.20], [82.05, 28.05], [82.52, 27.87]],
  },
  {
    id: 'mh-butwal-const',
    name: 'Narayangadh – Butwal Widening Section',
    highway: 'H01 · Mahendra Hwy',
    region: 'Lumbini / Bagmati',
    condition: 'construction',
    lengthKm: 113,
    note: 'Active 4-lane highway widening & bridge works near Daunne hills. Expect gravel patches and single-lane diversions.',
    points: [[83.45, 27.70], [83.72, 27.62], [83.95, 27.58], [84.18, 27.63], [84.43, 27.69]],
  },
  {
    id: 'mh-butwal-traffic',
    name: 'Butwal – Bhairahawa Corridor (Traffic)',
    highway: 'H10 · Siddhartha Hwy',
    region: 'Lumbini (My Location)',
    condition: 'traffic',
    lengthKm: 24,
    note: 'Peak-hour congestion between Traffic Chowk, Yogikuti, and Tilottama 6-lane junction.',
    points: [[83.45, 27.70], [83.45, 27.60], [83.43, 27.51]],
  },
  {
    id: 'mh-central-1',
    name: 'Narayangadh – Hetauda (East–West Hwy)',
    highway: 'H01 · Mahendra Hwy',
    region: 'Bagmati',
    condition: 'good',
    lengthKm: 76,
    note: 'Smooth highway flow along Chitwan National Park buffer corridor.',
    points: [[84.43, 27.69], [84.72, 27.56], [85.03, 27.43]],
  },
  {
    id: 'mh-birgunj-traffic',
    name: 'Hetauda – Pathlaiya – Birgunj Junction',
    highway: 'H02 · Tribhuvan Hwy',
    region: 'Bagmati / Madhesh',
    condition: 'traffic',
    lengthKm: 56,
    note: 'Heavy freight & customs truck queue near Jitpur and Birgunj dry port.',
    points: [[85.03, 27.43], [84.99, 27.18], [84.88, 27.01]],
  },
  {
    id: 'mh-madhesh-const',
    name: 'Pathlaiya – Dhalkebar (Bridge Upgrade)',
    highway: 'H01 · Mahendra Hwy',
    region: 'Madhesh',
    condition: 'construction',
    lengthKm: 108,
    note: 'Culvert replacement and asphalt resurfacing around Nijgadh & Chandranigahapur.',
    points: [[85.03, 27.43], [85.18, 27.18], [85.36, 27.12], [85.64, 27.02], [85.94, 26.92]],
  },
  {
    id: 'mh-madhesh-good',
    name: 'Dhalkebar – Lahan – Itahari (East–West)',
    highway: 'H01 · Mahendra Hwy',
    region: 'Madhesh / Koshi',
    condition: 'good',
    lengthKm: 145,
    note: 'Steady movement across Koshi Barrage; minor evening market slowdown in Lahan.',
    points: [[85.94, 26.92], [86.49, 26.72], [86.93, 26.64], [87.28, 26.66]],
  },
  {
    id: 'mh-east-good',
    name: 'Itahari – Birtamode – Kakarbhitta',
    highway: 'H01 · Mahendra Hwy',
    region: 'Koshi',
    condition: 'good',
    lengthKm: 96,
    note: 'Upgraded eastern highway with smooth dual-carriageway stretches.',
    points: [[87.28, 26.66], [87.64, 26.66], [87.99, 26.64], [88.14, 26.65]],
  },

  // Siddhartha & Prithvi Highways
  {
    id: 'sh-butwal-pokhara',
    name: 'Butwal – Palpa – Syangja – Pokhara',
    highway: 'H10 · Siddhartha Hwy',
    region: 'Lumbini / Gandaki',
    condition: 'good',
    lengthKm: 158,
    note: 'Scenic hill highway open; cautious speed advised near Siddhababa rock-shed site.',
    points: [[83.45, 27.70], [83.55, 27.87], [83.76, 28.02], [83.88, 28.10], [83.99, 28.21]],
  },
  {
    id: 'ph-pokhara-mugling',
    name: 'Pokhara – Damauli – Mugling (Prithvi Hwy)',
    highway: 'H04 · Prithvi Hwy',
    region: 'Gandaki',
    condition: 'construction',
    lengthKm: 90,
    note: 'Major highway expansion active through Aanbu Khaireni and Damauli bazaar.',
    points: [[83.99, 28.21], [84.27, 27.97], [84.56, 27.85]],
  },
  {
    id: 'ph-mugling-narayangadh',
    name: 'Mugling – Narayangadh Gorge Corridor',
    highway: 'H05 · Narayangadh–Mugling',
    region: 'Gandaki / Bagmati',
    condition: 'good',
    lengthKm: 36,
    note: 'Reconstructed two-lane corridor; landslide sensors monitored 24/7.',
    points: [[84.56, 27.85], [84.43, 27.69]],
  },
  {
    id: 'ph-mugling-ktm',
    name: 'Mugling – Thankot – Kathmandu (Prithvi Hwy)',
    highway: 'H04 · Prithvi Hwy',
    region: 'Bagmati',
    condition: 'traffic',
    lengthKm: 110,
    note: 'Dense inbound queue at Naubise–Thankot–Kalanki corridor during daytime peaks.',
    points: [[84.56, 27.85], [84.82, 27.81], [85.08, 27.73], [85.32, 27.71]],
  },

  // Araniko, BP & Northern Corridors
  {
    id: 'ah-ktm-dhulikhel',
    name: 'Kathmandu – Bhaktapur – Dhulikhel (Araniko)',
    highway: 'H03 · Araniko Hwy',
    region: 'Bagmati',
    condition: 'traffic',
    lengthKm: 30,
    note: 'Heavy commuter traffic at Koteshwor, Sallaghari, and Banepa chowks.',
    points: [[85.32, 27.71], [85.43, 27.67], [85.56, 27.62]],
  },
  {
    id: 'bp-dhulikhel-sindhuli',
    name: 'Dhulikhel – Khurkot – Bardibas (BP Hwy)',
    highway: 'H06 · BP Hwy',
    region: 'Bagmati / Madhesh',
    condition: 'construction',
    lengthKm: 158,
    note: 'Temporary slope stabilization and diversion sections along Roshi river stretch.',
    points: [[85.56, 27.62], [85.78, 27.46], [85.97, 27.32], [85.94, 26.92]],
  },
  {
    id: 'kh-surkhet-jumla',
    name: 'Kohalpur – Surkhet – Jumla (Karnali Hwy)',
    highway: 'H13 · Karnali Hwy',
    region: 'Karnali',
    condition: 'construction',
    lengthKm: 233,
    note: 'Periodic rock-fall clearing and grading on mountain bends above Manma.',
    points: [[81.66, 28.20], [81.63, 28.60], [81.82, 28.92], [82.18, 29.27]],
  },
  {
    id: 'ko-biratnagar-dharan',
    name: 'Biratnagar – Itahari – Dharan (Koshi Hwy)',
    highway: 'H08 · Koshi Hwy',
    region: 'Koshi',
    condition: 'good',
    lengthKm: 42,
    note: '6-lane Rani–Itahari corridor open with smooth traffic.',
    points: [[87.27, 26.48], [87.28, 26.66], [87.28, 26.81]],
  },
  {
    id: 'me-birtamode-ilam',
    name: 'Birtamode – Ilam (Mechi Hwy)',
    highway: 'H07 · Mechi Hwy',
    region: 'Koshi',
    condition: 'good',
    lengthKm: 48,
    note: 'Paved hill highway with light tourist traffic.',
    points: [[87.99, 26.64], [87.93, 26.91]],
  },
  {
    id: 'jnk-spur',
    name: 'Dhalkebar – Janakpur Dham Link',
    highway: 'H09 · Janakpur Spur',
    region: 'Madhesh',
    condition: 'good',
    lengthKm: 26,
    note: 'Wide urban approach with smooth pilgrim shuttle access.',
    points: [[85.94, 26.92], [85.92, 26.73]],
  },
  {
    id: 'lmb-spur',
    name: 'Bhairahawa – Lumbini Peace Corridor',
    highway: 'H10A · Lumbini Link',
    region: 'Lumbini',
    condition: 'good',
    lengthKm: 22,
    note: 'Smooth widened approach serving Gautam Buddha Airport & Peace Zone.',
    points: [[83.43, 27.51], [83.28, 27.49]],
  },
];

/**
 * Square symbols on the Infrastructure road map marking available public toilets.
 */
export const PUBLIC_TOILET_PINS: PublicToiletPin[] = [
  { id: 'wc-btw-1', name: 'Traffic Chowk Public Toilet', city: 'Butwal', provinceId: 'lumbini', lonLat: [83.46, 27.72], status: 'open', accessible: true, feeLabel: 'Free' },
  { id: 'wc-lmb-1', name: 'Maya Devi Gate Washroom', city: 'Lumbini', provinceId: 'lumbini', lonLat: [83.26, 27.47], status: 'open', accessible: true, feeLabel: 'Free' },
  { id: 'wc-btl-1', name: 'Bhairahawa Bus Bay WC', city: 'Bhairahawa', provinceId: 'lumbini', lonLat: [83.41, 27.52], status: 'open', accessible: false, feeLabel: 'NPR 10' },
  { id: 'wc-khp-1', name: 'Kohalpur Highway Plaza WC', city: 'Kohalpur', provinceId: 'lumbini', lonLat: [81.69, 28.18], status: 'open', accessible: true, feeLabel: 'NPR 10' },
  { id: 'wc-lmh-1', name: 'Lamahi Rest Area Toilet', city: 'Lamahi', provinceId: 'lumbini', lonLat: [82.55, 27.89], status: 'open', accessible: false, feeLabel: 'Free' },
  { id: 'wc-dhg-1', name: 'Dhangadhi Chauraha WC', city: 'Dhangadhi', provinceId: 'sudurpashchim', lonLat: [80.61, 28.72], status: 'open', accessible: true, feeLabel: 'Free' },
  { id: 'wc-srk-1', name: 'Mangalgadhi Chowk WC', city: 'Surkhet', provinceId: 'karnali', lonLat: [81.66, 28.62], status: 'open', accessible: false, feeLabel: 'NPR 10' },
  { id: 'wc-jml-1', name: 'Chandannath Bazaar WC', city: 'Jumla', provinceId: 'karnali', lonLat: [82.20, 29.29], status: 'cleaning', accessible: false, feeLabel: 'Free' },
  { id: 'wc-pkr-1', name: 'Lakeside Smart Washroom', city: 'Pokhara', provinceId: 'gandaki', lonLat: [83.97, 28.23], status: 'open', accessible: true, feeLabel: 'Free' },
  { id: 'wc-mug-1', name: 'Mugling Bridge Restroom', city: 'Mugling', provinceId: 'gandaki', lonLat: [84.59, 27.87], status: 'open', accessible: true, feeLabel: 'NPR 10' },
  { id: 'wc-bht-1', name: 'Narayangadh Pulchowk WC', city: 'Bharatpur', provinceId: 'bagmati', lonLat: [84.41, 27.71], status: 'open', accessible: true, feeLabel: 'Free' },
  { id: 'wc-ktm-1', name: 'Ratnapark Smart Toilet', city: 'Kathmandu', provinceId: 'bagmati', lonLat: [85.30, 27.73], status: 'open', accessible: true, feeLabel: 'NPR 10' },
  { id: 'wc-htd-1', name: 'Hetauda Buddha Chowk WC', city: 'Hetauda', provinceId: 'bagmati', lonLat: [85.05, 27.45], status: 'open', accessible: false, feeLabel: 'Free' },
  { id: 'wc-brj-1', name: 'Ghantaghar Public WC', city: 'Birgunj', provinceId: 'madhesh', lonLat: [84.90, 27.03], status: 'open', accessible: true, feeLabel: 'Free' },
  { id: 'wc-jnk-1', name: 'Janakpur Pilgrim Washroom', city: 'Janakpur', provinceId: 'madhesh', lonLat: [85.94, 26.75], status: 'open', accessible: true, feeLabel: 'Free' },
  { id: 'wc-ith-1', name: 'Itahari Chowk Smart WC', city: 'Itahari', provinceId: 'koshi', lonLat: [87.30, 26.68], status: 'open', accessible: true, feeLabel: 'NPR 10' },
  { id: 'wc-brt-1', name: 'Biratnagar Bus Park WC', city: 'Biratnagar', provinceId: 'koshi', lonLat: [87.29, 26.50], status: 'cleaning', accessible: false, feeLabel: 'NPR 10' },
  { id: 'wc-btm-1', name: 'Birtamode Mukti Chowk WC', city: 'Birtamode', provinceId: 'koshi', lonLat: [87.97, 26.62], status: 'open', accessible: true, feeLabel: 'Free' },
];
