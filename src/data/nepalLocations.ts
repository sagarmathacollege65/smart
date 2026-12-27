export type LocalBodyType =
  | 'Metropolitan City'
  | 'Sub-Metropolitan City'
  | 'Municipality'
  | 'Rural Municipality';

export interface NepalMunicipalityDef {
  name: string;
  nepaliName: string;
  type: LocalBodyType;
  wards: number;
  lat: number;
  lon: number;
}

export interface NepalDistrictDef {
  name: string;
  nepaliName: string;
  municipalities: NepalMunicipalityDef[];
}

export interface NepalProvinceDef {
  name: string;
  nepaliName: string;
  districts: NepalDistrictDef[];
}

export interface SavedUserLocation {
  province: string;
  district: string;
  municipality: string;
  wardNumber: string;
}

export const DEFAULT_USER_LOCATION: SavedUserLocation = {
  province: 'Lumbini Province',
  district: 'Rupandehi',
  municipality: 'Butwal Sub-Metropolitan City',
  wardNumber: 'Ward 11',
};

/**
 * Curated administrative dataset covering all 7 provinces of Nepal with
 * accurate local body classifications and official ward counts.
 */
export const NEPAL_LOCATIONS: NepalProvinceDef[] = [
  {
    name: 'Koshi Province',
    nepaliName: 'कोशी प्रदेश',
    districts: [
      {
        name: 'Morang',
        nepaliName: 'मोरङ',
        municipalities: [
          { name: 'Biratnagar Metropolitan City', nepaliName: 'विराटनगर महानगरपालिका', type: 'Metropolitan City', wards: 19, lat: 26.4525, lon: 87.2718 },
          { name: 'Sundarharaicha Municipality', nepaliName: 'सुन्दरहरैंचा नगरपालिका', type: 'Municipality', wards: 12, lat: 26.6667, lon: 87.3833 },
          { name: 'Belbari Municipality', nepaliName: 'बेलबारी नगरपालिका', type: 'Municipality', wards: 11, lat: 26.6619, lon: 87.4161 },
          { name: 'Pathari Sanischare Municipality', nepaliName: 'पथरी शनिश्चरे नगरपालिका', type: 'Municipality', wards: 10, lat: 26.6661, lon: 87.5522 },
          { name: 'Budhiganga Rural Municipality', nepaliName: 'बुढीगंगा गाउँपालिका', type: 'Rural Municipality', wards: 7, lat: 26.5267, lon: 87.2692 },
        ],
      },
      {
        name: 'Sunsari',
        nepaliName: 'सुनसरी',
        municipalities: [
          { name: 'Dharan Sub-Metropolitan City', nepaliName: 'धरान उपमहानगरपालिका', type: 'Sub-Metropolitan City', wards: 20, lat: 26.812, lon: 87.2833 },
          { name: 'Itahari Sub-Metropolitan City', nepaliName: 'इटहरी उपमहानगरपालिका', type: 'Sub-Metropolitan City', wards: 20, lat: 26.6667, lon: 87.2747 },
          { name: 'Inaruwa Municipality', nepaliName: 'इनरुवा नगरपालिका', type: 'Municipality', wards: 10, lat: 26.6064, lon: 87.1478 },
        ],
      },
      {
        name: 'Jhapa',
        nepaliName: 'झापा',
        municipalities: [
          { name: 'Mechinagar Municipality', nepaliName: 'मेचीनगर नगरपालिका', type: 'Municipality', wards: 15, lat: 26.6525, lon: 88.1444 },
          { name: 'Birtamod Municipality', nepaliName: 'बिर्तामोड नगरपालिका', type: 'Municipality', wards: 10, lat: 26.6439, lon: 87.9897 },
          { name: 'Damak Municipality', nepaliName: 'दमक नगरपालिका', type: 'Municipality', wards: 10, lat: 26.6667, lon: 87.7 },
          { name: 'Bhadrapur Municipality', nepaliName: 'भद्रपुर नगरपालिका', type: 'Municipality', wards: 10, lat: 26.5444, lon: 88.0942 },
        ],
      },
      {
        name: 'Ilam',
        nepaliName: 'इलाम',
        municipalities: [
          { name: 'Ilam Municipality', nepaliName: 'इलाम नगरपालिका', type: 'Municipality', wards: 12, lat: 26.9117, lon: 87.9286 },
          { name: 'Suryodaya Municipality', nepaliName: 'सूर्योदय नगरपालिका', type: 'Municipality', wards: 14, lat: 26.9056, lon: 88.075 },
        ],
      },
    ],
  },
  {
    name: 'Madhesh Province',
    nepaliName: 'मधेश प्रदेश',
    districts: [
      {
        name: 'Parsa',
        nepaliName: 'पर्सा',
        municipalities: [
          { name: 'Birgunj Metropolitan City', nepaliName: 'वीरगंज महानगरपालिका', type: 'Metropolitan City', wards: 32, lat: 27.0104, lon: 84.8774 },
          { name: 'Pokhariya Municipality', nepaliName: 'पोखरिया नगरपालिका', type: 'Municipality', wards: 10, lat: 27.0886, lon: 84.7497 },
          { name: 'Bahudarmai Municipality', nepaliName: 'बहुदरमाई नगरपालिका', type: 'Municipality', wards: 9, lat: 27.0642, lon: 84.8228 },
        ],
      },
      {
        name: 'Dhanusha',
        nepaliName: 'धनुषा',
        municipalities: [
          { name: 'Janakpurdham Sub-Metropolitan City', nepaliName: 'जनकपुरधाम उपमहानगरपालिका', type: 'Sub-Metropolitan City', wards: 25, lat: 26.7288, lon: 85.925 },
          { name: 'Mithila Municipality', nepaliName: 'मिथिला नगरपालिका', type: 'Municipality', wards: 11, lat: 26.915, lon: 85.928 },
          { name: 'Kshireshwarnath Municipality', nepaliName: 'क्षिरेश्वरनाथ नगरपालिका', type: 'Municipality', wards: 10, lat: 26.826, lon: 85.944 },
        ],
      },
      {
        name: 'Bara',
        nepaliName: 'बारा',
        municipalities: [
          { name: 'Jitpur Simara Sub-Metropolitan City', nepaliName: 'जीतपुर सिमरा उपमहानगरपालिका', type: 'Sub-Metropolitan City', wards: 24, lat: 27.1636, lon: 84.9839 },
          { name: 'Kalaiya Sub-Metropolitan City', nepaliName: 'कलैया उपमहानगरपालिका', type: 'Sub-Metropolitan City', wards: 27, lat: 27.0339, lon: 85.0028 },
        ],
      },
      {
        name: 'Saptari',
        nepaliName: 'सप्तरी',
        municipalities: [
          { name: 'Rajbiraj Municipality', nepaliName: 'राजविराज नगरपालिका', type: 'Municipality', wards: 16, lat: 26.5403, lon: 86.7478 },
          { name: 'Kanchanrup Municipality', nepaliName: 'कञ्चनरूप नगरपालिका', type: 'Municipality', wards: 12, lat: 26.647, lon: 86.906 },
        ],
      },
    ],
  },
  {
    name: 'Bagmati Province',
    nepaliName: 'बागमती प्रदेश',
    districts: [
      {
        name: 'Kathmandu',
        nepaliName: 'काठमाडौँ',
        municipalities: [
          { name: 'Kathmandu Metropolitan City', nepaliName: 'काठमाडौँ महानगरपालिका', type: 'Metropolitan City', wards: 32, lat: 27.7172, lon: 85.324 },
          { name: 'Budhanilkantha Municipality', nepaliName: 'बूढानीलकण्ठ नगरपालिका', type: 'Municipality', wards: 13, lat: 27.765, lon: 85.365 },
          { name: 'Tokha Municipality', nepaliName: 'टोखा नगरपालिका', type: 'Municipality', wards: 11, lat: 27.756, lon: 85.326 },
          { name: 'Kirtipur Municipality', nepaliName: 'कीर्तिपुर नगरपालिका', type: 'Municipality', wards: 10, lat: 27.6788, lon: 85.2775 },
          { name: 'Gokarneshwor Municipality', nepaliName: 'गोकर्णेश्वर नगरपालिका', type: 'Municipality', wards: 9, lat: 27.737, lon: 85.388 },
          { name: 'Chandragiri Municipality', nepaliName: 'चन्द्रागिरि नगरपालिका', type: 'Municipality', wards: 15, lat: 27.685, lon: 85.225 },
        ],
      },
      {
        name: 'Lalitpur',
        nepaliName: 'ललितपुर',
        municipalities: [
          { name: 'Lalitpur Metropolitan City', nepaliName: 'ललितपुर महानगरपालिका', type: 'Metropolitan City', wards: 29, lat: 27.6588, lon: 85.3247 },
          { name: 'Godawari Municipality', nepaliName: 'गोदावरी नगरपालिका', type: 'Municipality', wards: 14, lat: 27.595, lon: 85.387 },
          { name: 'Mahalaxmi Municipality', nepaliName: 'महालक्ष्मी नगरपालिका', type: 'Municipality', wards: 10, lat: 27.649, lon: 85.357 },
          { name: 'Konjyosom Rural Municipality', nepaliName: 'कोन्ज्योसोम गाउँपालिका', type: 'Rural Municipality', wards: 5, lat: 27.541, lon: 85.355 },
        ],
      },
      {
        name: 'Bhaktapur',
        nepaliName: 'भक्तपुर',
        municipalities: [
          { name: 'Bhaktapur Municipality', nepaliName: 'भक्तपुर नगरपालिका', type: 'Municipality', wards: 10, lat: 27.671, lon: 85.4298 },
          { name: 'Madhyapur Thimi Municipality', nepaliName: 'मध्यपुर थिमी नगरपालिका', type: 'Municipality', wards: 9, lat: 27.6798, lon: 85.3882 },
          { name: 'Suryabinayak Municipality', nepaliName: 'सूर्यविनायक नगरपालिका', type: 'Municipality', wards: 10, lat: 27.657, lon: 85.432 },
          { name: 'Changunarayan Municipality', nepaliName: 'चाँगुनारायण नगरपालिका', type: 'Municipality', wards: 9, lat: 27.716, lon: 85.427 },
        ],
      },
      {
        name: 'Chitwan',
        nepaliName: 'चितवन',
        municipalities: [
          { name: 'Bharatpur Metropolitan City', nepaliName: 'भरतपुर महानगरपालिका', type: 'Metropolitan City', wards: 29, lat: 27.6833, lon: 84.4333 },
          { name: 'Ratnanagar Municipality', nepaliName: 'रत्ननगर नगरपालिका', type: 'Municipality', wards: 16, lat: 27.624, lon: 84.501 },
          { name: 'Khairahani Municipality', nepaliName: 'खैरहनी नगरपालिका', type: 'Municipality', wards: 13, lat: 27.606, lon: 84.573 },
        ],
      },
      {
        name: 'Makwanpur',
        nepaliName: 'मकवानपुर',
        municipalities: [
          { name: 'Hetauda Sub-Metropolitan City', nepaliName: 'हेटौँडा उपमहानगरपालिका', type: 'Sub-Metropolitan City', wards: 19, lat: 27.4287, lon: 85.0322 },
          { name: 'Thaha Municipality', nepaliName: 'थाहा नगरपालिका', type: 'Municipality', wards: 12, lat: 27.614, lon: 85.083 },
        ],
      },
    ],
  },
  {
    name: 'Gandaki Province',
    nepaliName: 'गण्डकी प्रदेश',
    districts: [
      {
        name: 'Kaski',
        nepaliName: 'कास्की',
        municipalities: [
          { name: 'Pokhara Metropolitan City', nepaliName: 'पोखरा महानगरपालिका', type: 'Metropolitan City', wards: 33, lat: 28.2096, lon: 83.9856 },
          { name: 'Annapurna Rural Municipality', nepaliName: 'अन्नपूर्ण गाउँपालिका', type: 'Rural Municipality', wards: 11, lat: 28.316, lon: 83.823 },
          { name: 'Machhapuchchhre Rural Municipality', nepaliName: 'माछापुच्छ्रे गाउँपालिका', type: 'Rural Municipality', wards: 9, lat: 28.348, lon: 83.949 },
        ],
      },
      {
        name: 'Tanahun',
        nepaliName: 'तनहुँ',
        municipalities: [
          { name: 'Vyas Municipality', nepaliName: 'व्यास नगरपालिका', type: 'Municipality', wards: 14, lat: 27.977, lon: 84.265 },
          { name: 'Shuklagandaki Municipality', nepaliName: 'शुक्लागण्डकी नगरपालिका', type: 'Municipality', wards: 12, lat: 28.055, lon: 84.088 },
        ],
      },
      {
        name: 'Gorkha',
        nepaliName: 'गोरखा',
        municipalities: [
          { name: 'Gorkha Municipality', nepaliName: 'गोरखा नगरपालिका', type: 'Municipality', wards: 14, lat: 28.0, lon: 84.633 },
          { name: 'Palungtar Municipality', nepaliName: 'पालुङटार नगरपालिका', type: 'Municipality', wards: 10, lat: 28.046, lon: 84.469 },
        ],
      },
      {
        name: 'Nawalpur',
        nepaliName: 'नवलपुर',
        municipalities: [
          { name: 'Kawasoti Municipality', nepaliName: 'कावासोती नगरपालिका', type: 'Municipality', wards: 17, lat: 27.641, lon: 84.132 },
          { name: 'Gaindakot Municipality', nepaliName: 'गैँडाकोट नगरपालिका', type: 'Municipality', wards: 18, lat: 27.702, lon: 84.414 },
        ],
      },
    ],
  },
  {
    name: 'Lumbini Province',
    nepaliName: 'लुम्बिनी प्रदेश',
    districts: [
      {
        name: 'Rupandehi',
        nepaliName: 'रुपन्देही',
        municipalities: [
          { name: 'Butwal Sub-Metropolitan City', nepaliName: 'बुटवल उपमहानगरपालिका', type: 'Sub-Metropolitan City', wards: 19, lat: 27.7006, lon: 83.4484 },
          { name: 'Tilottama Municipality', nepaliName: 'तिलोत्तमा नगरपालिका', type: 'Municipality', wards: 17, lat: 27.6247, lon: 83.4655 },
          { name: 'Siddharthanagar Municipality', nepaliName: 'सिद्धार्थनगर नगरपालिका', type: 'Municipality', wards: 13, lat: 27.5065, lon: 83.4486 },
          { name: 'Lumbini Sanskritik Municipality', nepaliName: 'लुम्बिनी सांस्कृतिक नगरपालिका', type: 'Municipality', wards: 13, lat: 27.4698, lon: 83.2757 },
          { name: 'Sainamaina Municipality', nepaliName: 'सैनामैना नगरपालिका', type: 'Municipality', wards: 11, lat: 27.6908, lon: 83.332 },
          { name: 'Devdaha Municipality', nepaliName: 'देवदह नगरपालिका', type: 'Municipality', wards: 12, lat: 27.6515, lon: 83.553 },
          { name: 'Omsatiya Rural Municipality', nepaliName: 'ओमसतिया गाउँपालिका', type: 'Rural Municipality', wards: 6, lat: 27.55, lon: 83.52 },
        ],
      },
      {
        name: 'Dang',
        nepaliName: 'दाङ',
        municipalities: [
          { name: 'Ghorahi Sub-Metropolitan City', nepaliName: 'घोराही उपमहानगरपालिका', type: 'Sub-Metropolitan City', wards: 19, lat: 28.0405, lon: 82.4871 },
          { name: 'Tulsipur Sub-Metropolitan City', nepaliName: 'तुलसीपुर उपमहानगरपालिका', type: 'Sub-Metropolitan City', wards: 19, lat: 28.131, lon: 82.297 },
        ],
      },
      {
        name: 'Banke',
        nepaliName: 'बाँके',
        municipalities: [
          { name: 'Nepalgunj Sub-Metropolitan City', nepaliName: 'नेपालगन्ज उपमहानगरपालिका', type: 'Sub-Metropolitan City', wards: 23, lat: 28.05, lon: 81.6167 },
          { name: 'Kohalpur Municipality', nepaliName: 'कोहलपुर नगरपालिका', type: 'Municipality', wards: 15, lat: 28.198, lon: 81.689 },
        ],
      },
      {
        name: 'Kapilvastu',
        nepaliName: 'कपिलवस्तु',
        municipalities: [
          { name: 'Kapilvastu Municipality', nepaliName: 'कपिलवस्तु नगरपालिका', type: 'Municipality', wards: 12, lat: 27.547, lon: 83.053 },
          { name: 'Banganga Municipality', nepaliName: 'बाणगंगा नगरपालिका', type: 'Municipality', wards: 11, lat: 27.694, lon: 83.153 },
        ],
      },
      {
        name: 'Palpa',
        nepaliName: 'पाल्पा',
        municipalities: [
          { name: 'Tansen Municipality', nepaliName: 'तानसेन नगरपालिका', type: 'Municipality', wards: 14, lat: 27.867, lon: 83.547 },
          { name: 'Rampur Municipality', nepaliName: 'रामपुर नगरपालिका', type: 'Municipality', wards: 10, lat: 27.855, lon: 83.889 },
        ],
      },
    ],
  },
  {
    name: 'Karnali Province',
    nepaliName: 'कर्णाली प्रदेश',
    districts: [
      {
        name: 'Surkhet',
        nepaliName: 'सुर्खेत',
        municipalities: [
          { name: 'Birendranagar Municipality', nepaliName: 'वीरेन्द्रनगर नगरपालिका', type: 'Municipality', wards: 16, lat: 28.601, lon: 81.615 },
          { name: 'Bheriganga Municipality', nepaliName: 'भेरीगंगा नगरपालिका', type: 'Municipality', wards: 13, lat: 28.431, lon: 81.751 },
        ],
      },
      {
        name: 'Jumla',
        nepaliName: 'जुम्ला',
        municipalities: [
          { name: 'Chandannath Municipality', nepaliName: 'चन्दननाथ नगरपालिका', type: 'Municipality', wards: 10, lat: 29.2747, lon: 82.1838 },
          { name: 'Patarasi Rural Municipality', nepaliName: 'पातारासी गाउँपालिका', type: 'Rural Municipality', wards: 7, lat: 29.318, lon: 82.299 },
        ],
      },
      {
        name: 'Dailekh',
        nepaliName: 'दैलेख',
        municipalities: [
          { name: 'Narayan Municipality', nepaliName: 'नारायण नगरपालिका', type: 'Municipality', wards: 11, lat: 28.847, lon: 81.712 },
          { name: 'Dullu Municipality', nepaliName: 'दुल्लु नगरपालिका', type: 'Municipality', wards: 13, lat: 28.859, lon: 81.611 },
        ],
      },
    ],
  },
  {
    name: 'Sudurpashchim Province',
    nepaliName: 'सुदूरपश्चिम प्रदेश',
    districts: [
      {
        name: 'Kailali',
        nepaliName: 'कैलाली',
        municipalities: [
          { name: 'Dhangadhi Sub-Metropolitan City', nepaliName: 'धनगढी उपमहानगरपालिका', type: 'Sub-Metropolitan City', wards: 19, lat: 28.6989, lon: 80.5831 },
          { name: 'Godawari Municipality (Kailali)', nepaliName: 'गोदावरी नगरपालिका (कैलाली)', type: 'Municipality', wards: 12, lat: 28.826, lon: 80.562 },
          { name: 'Tikapur Municipality', nepaliName: 'टीकापुर नगरपालिका', type: 'Municipality', wards: 9, lat: 28.528, lon: 81.124 },
        ],
      },
      {
        name: 'Kanchanpur',
        nepaliName: 'कञ्चनपुर',
        municipalities: [
          { name: 'Bhimdatta Municipality', nepaliName: 'भीमदत्त नगरपालिका', type: 'Municipality', wards: 19, lat: 28.964, lon: 80.178 },
          { name: 'Bedkot Municipality', nepaliName: 'वेदकोट नगरपालिका', type: 'Municipality', wards: 10, lat: 28.969, lon: 80.264 },
        ],
      },
      {
        name: 'Dadeldhura',
        nepaliName: 'डडेल्धुरा',
        municipalities: [
          { name: 'Amargadhi Municipality', nepaliName: 'अमरगढी नगरपालिका', type: 'Municipality', wards: 11, lat: 29.3, lon: 80.583 },
          { name: 'Parashuram Municipality', nepaliName: 'परशुराम नगरपालिका', type: 'Municipality', wards: 12, lat: 29.105, lon: 80.343 },
        ],
      },
    ],
  },
];

export function getDistrictsForProvince(provinceName: string): NepalDistrictDef[] {
  return NEPAL_LOCATIONS.find((p) => p.name === provinceName)?.districts ?? [];
}

export function getMunicipalitiesForDistrict(
  provinceName: string,
  districtName: string,
): NepalMunicipalityDef[] {
  const districts = getDistrictsForProvince(provinceName);
  return districts.find((d) => d.name === districtName)?.municipalities ?? [];
}

export function findMunicipalityDef(
  provinceName: string,
  districtName: string,
  municipalityName: string,
): NepalMunicipalityDef | null {
  const list = getMunicipalitiesForDistrict(provinceName, districtName);
  return list.find((m) => m.name === municipalityName) ?? null;
}

export function findMunicipalityByNameOnly(municipalityName: string): {
  province: string;
  district: string;
  municipality: NepalMunicipalityDef;
} | null {
  for (const prov of NEPAL_LOCATIONS) {
    for (const dist of prov.districts) {
      const found = dist.municipalities.find((m) => m.name === municipalityName);
      if (found) {
        return { province: prov.name, district: dist.name, municipality: found };
      }
    }
  }
  return null;
}

export function getWardsForMunicipality(
  provinceName: string,
  districtName: string,
  municipalityName: string,
): string[] {
  const found = findMunicipalityDef(provinceName, districtName, municipalityName);
  const count = found ? found.wards : 19;
  return Array.from({ length: count }, (_, idx) => `Ward ${idx + 1}`);
}

export const ALL_NEPAL_MUNICIPALITY_NAMES: string[] = NEPAL_LOCATIONS.flatMap((p) =>
  p.districts.flatMap((d) => d.municipalities.map((m) => m.name)),
);
