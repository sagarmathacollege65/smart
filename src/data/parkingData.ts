export type ParkingVehicleType =
  | 'bike'
  | 'car'
  | 'ev_scooter'
  | 'ev_car'
  | 'van_jeep'
  | 'microbus';

export interface ParkingLot {
  id: string;
  code: string;
  name: string;
  city: string;
  provinceId: string;
  address: string;
  lonLat: [number, number];
  availableSlots: number;
  totalSlots: number;
  status: 'open' | 'filling' | 'full';
  vehicleTypes: string;
  sampleSlots: string[];
  isHomeHub?: boolean;
}

export interface ActiveParkingSession {
  id: string;
  lotId: string;
  lotCode: string;
  lotName: string;
  city: string;
  vehicleType: ParkingVehicleType;
  plateNumber: string;
  slotNumber: string;
  qrCode: string;
  startedAt: number; // epoch ms
}

export interface CompletedParkingRecord {
  id: string;
  lotCode: string;
  lotName: string;
  city: string;
  vehicleType: ParkingVehicleType;
  plateNumber: string;
  slotNumber: string;
  durationLabel: string;
  billableHours: number;
  totalNpr: number;
  checkedOutAt: string;
}

export const VEHICLE_TYPE_OPTIONS: {
  id: ParkingVehicleType;
  label: string;
  examplePlate: string;
}[] = [
  { id: 'bike', label: 'Bike / Scooter', examplePlate: 'Lu 1 Pa 4521' },
  { id: 'car', label: 'Car / Hatchback / SUV', examplePlate: 'Lu 2 Cha 8814' },
  { id: 'ev_scooter', label: 'EV Scooter / E-Bike', examplePlate: 'Ba 026 Pa 3109' },
  { id: 'ev_car', label: 'EV Car', examplePlate: 'Ba 01 Ja 5520' },
  { id: 'van_jeep', label: 'Van / Jeep', examplePlate: 'Ga 1 Jha 2190' },
  { id: 'microbus', label: 'Microbus / Heavy', examplePlate: 'Lu 1 Kha 7742' },
];

export const PARKING_LOTS: ParkingLot[] = [
  {
    id: 'pk-btw-01',
    code: 'PK-BTW-01',
    name: 'Butwal Traffic Chowk Plaza',
    city: 'Butwal',
    provinceId: 'lumbini',
    address: 'Traffic Chowk, Ward 6, Butwal (My Location)',
    lonLat: [83.45, 27.70],
    availableSlots: 38,
    totalSlots: 90,
    status: 'open',
    vehicleTypes: 'Bikes, cars, EVs & vans',
    sampleSlots: ['A-04', 'A-09', 'B-12', 'B-14', 'C-02'],
    isHomeHub: true,
  },
  {
    id: 'pk-btw-02',
    code: 'PK-BTW-02',
    name: 'Golpark Smart Bay',
    city: 'Butwal',
    provinceId: 'lumbini',
    address: 'Golpark Road, Ward 5, Butwal',
    lonLat: [83.465, 27.715],
    availableSlots: 19,
    totalSlots: 55,
    status: 'open',
    vehicleTypes: 'Cars, scooters & EV charging',
    sampleSlots: ['G-03', 'G-07', 'G-11', 'G-15'],
    isHomeHub: true,
  },
  {
    id: 'pk-btw-03',
    code: 'PK-BTW-03',
    name: 'Butwal Bus Park Deck',
    city: 'Butwal',
    provinceId: 'lumbini',
    address: 'Milan Chowk Bus Park, Butwal',
    lonLat: [83.44, 27.685],
    availableSlots: 12,
    totalSlots: 80,
    status: 'filling',
    vehicleTypes: 'Bikes, jeeps & microbuses',
    sampleSlots: ['M-02', 'M-08', 'M-19'],
    isHomeHub: true,
  },
  {
    id: 'pk-lmb-01',
    code: 'PK-LMB-01',
    name: 'Maya Devi Gate Lot',
    city: 'Lumbini',
    provinceId: 'lumbini',
    address: 'Peace Zone South Gate, Lumbini',
    lonLat: [83.28, 27.49],
    availableSlots: 54,
    totalSlots: 110,
    status: 'open',
    vehicleTypes: 'Tourist cars, bikes & EV shuttles',
    sampleSlots: ['L-01', 'L-06', 'L-14', 'L-22'],
  },
  {
    id: 'pk-btl-01',
    code: 'PK-BTL-01',
    name: 'Bhairahawa Gautam Buddha Lot',
    city: 'Bhairahawa',
    provinceId: 'lumbini',
    address: 'Airport Link Road, Siddharthanagar',
    lonLat: [83.42, 27.51],
    availableSlots: 41,
    totalSlots: 100,
    status: 'open',
    vehicleTypes: 'Cars, taxis & airport vans',
    sampleSlots: ['S-05', 'S-12', 'S-18'],
  },
  {
    id: 'pk-ktm-01',
    code: 'PK-KTM-01',
    name: 'New Road Underground Bay',
    city: 'Kathmandu',
    provinceId: 'bagmati',
    address: 'New Road Gate, Ward 22, Kathmandu',
    lonLat: [85.31, 27.705],
    availableSlots: 42,
    totalSlots: 140,
    status: 'open',
    vehicleTypes: '2-wheelers & EV cars',
    sampleSlots: ['U1-08', 'U1-19', 'U2-04', 'U2-11'],
  },
  {
    id: 'pk-ktm-02',
    code: 'PK-KTM-02',
    name: 'Ratnapark Transit Plaza',
    city: 'Kathmandu',
    provinceId: 'bagmati',
    address: 'Ratnapark North Entrance, Kathmandu',
    lonLat: [85.325, 27.715],
    availableSlots: 8,
    totalSlots: 75,
    status: 'filling',
    vehicleTypes: 'Bikes, scooters & compact cars',
    sampleSlots: ['R-03', 'R-07', 'R-14'],
  },
  {
    id: 'pk-llt-01',
    code: 'PK-LLT-01',
    name: 'Lagankhel Smart Lot',
    city: 'Lalitpur',
    provinceId: 'bagmati',
    address: 'Lagankhel Bus Park, Lalitpur',
    lonLat: [85.322, 27.665],
    availableSlots: 11,
    totalSlots: 60,
    status: 'filling',
    vehicleTypes: 'Cars & scooters',
    sampleSlots: ['P-02', 'P-05', 'P-16'],
  },
  {
    id: 'pk-bkt-01',
    code: 'PK-BKT-01',
    name: 'Bhaktapur Heritage Bay',
    city: 'Bhaktapur',
    provinceId: 'bagmati',
    address: 'Kamalbinayak Outer Lot, Bhaktapur',
    lonLat: [85.43, 27.67],
    availableSlots: 29,
    totalSlots: 70,
    status: 'open',
    vehicleTypes: 'Tourist vans, cars & bikes',
    sampleSlots: ['H-04', 'H-09', 'H-13'],
  },
  {
    id: 'pk-pkr-01',
    code: 'PK-PKR-01',
    name: 'Lakeside Hallan Chowk Deck',
    city: 'Pokhara',
    provinceId: 'gandaki',
    address: 'Hallan Chowk, Lakeside, Pokhara',
    lonLat: [83.99, 28.21],
    availableSlots: 36,
    totalSlots: 85,
    status: 'open',
    vehicleTypes: 'Cars, bikes & tourist vans',
    sampleSlots: ['PK-03', 'PK-10', 'PK-18'],
  },
  {
    id: 'pk-cht-01',
    code: 'PK-CHT-01',
    name: 'Narayangadh Lions Chowk Lot',
    city: 'Bharatpur',
    provinceId: 'bagmati',
    address: 'Lions Chowk, Narayangadh, Chitwan',
    lonLat: [84.43, 27.69],
    availableSlots: 33,
    totalSlots: 90,
    status: 'open',
    vehicleTypes: 'Cars, bikes & buses',
    sampleSlots: ['C-05', 'C-11', 'C-20'],
  },
  {
    id: 'pk-brj-01',
    code: 'PK-BRJ-01',
    name: 'Ghantaghar Market Bay',
    city: 'Birgunj',
    provinceId: 'madhesh',
    address: 'Ghantaghar Main Square, Birgunj',
    lonLat: [84.88, 27.01],
    availableSlots: 24,
    totalSlots: 65,
    status: 'open',
    vehicleTypes: 'Bikes, autos & cars',
    sampleSlots: ['B-01', 'B-06', 'B-15'],
  },
  {
    id: 'pk-brt-01',
    code: 'PK-BRT-01',
    name: 'Biratnagar Main Road Plaza',
    city: 'Biratnagar',
    provinceId: 'koshi',
    address: 'Main Road Transit Zone, Biratnagar',
    lonLat: [87.27, 26.48],
    availableSlots: 27,
    totalSlots: 80,
    status: 'open',
    vehicleTypes: 'Cars, bikes & EV taxis',
    sampleSlots: ['K-04', 'K-08', 'K-12'],
  },
  {
    id: 'pk-dhg-01',
    code: 'PK-DHG-01',
    name: 'Dhangadhi Chauraha Lot',
    city: 'Dhangadhi',
    provinceId: 'sudurpashchim',
    address: 'Traffic Chauraha, Dhangadhi',
    lonLat: [80.59, 28.70],
    availableSlots: 22,
    totalSlots: 50,
    status: 'open',
    vehicleTypes: 'Bikes, cars & jeeps',
    sampleSlots: ['D-02', 'D-07', 'D-10'],
  },
];
