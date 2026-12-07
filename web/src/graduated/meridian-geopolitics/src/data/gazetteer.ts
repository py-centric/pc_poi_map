export interface WorldCityEntry {
  id: string;
  name: string;
  countryId: string;
  countryName: string;
  iso3: string;
  coordinates: [number, number]; // [lon, lat]
  role: 'Diplomatic Hub' | 'Financial & Trade Hub' | 'Strategic Port' | 'Major Metropolis';
  populationMillions?: number;
}

/**
 * Curated gazetteer of major non-capital global cities, diplomatic headquarters,
 * financial centers, and strategic maritime ports (capitals are automatically
 * indexed from ALL_COUNTRIES alongside these entries).
 */
export const MAJOR_WORLD_CITIES: WorldCityEntry[] = [
  // North America
  { id: 'nyc', name: 'New York City', countryId: '840', countryName: 'United States', iso3: 'USA', coordinates: [-74.006, 40.7128], role: 'Diplomatic Hub', populationMillions: 18.9 },
  { id: 'lax', name: 'Los Angeles', countryId: '840', countryName: 'United States', iso3: 'USA', coordinates: [-118.2437, 34.0522], role: 'Strategic Port', populationMillions: 12.5 },
  { id: 'chi', name: 'Chicago', countryId: '840', countryName: 'United States', iso3: 'USA', coordinates: [-87.6298, 41.8781], role: 'Financial & Trade Hub', populationMillions: 8.9 },
  { id: 'sfo', name: 'San Francisco', countryId: '840', countryName: 'United States', iso3: 'USA', coordinates: [-122.4194, 37.7749], role: 'Financial & Trade Hub', populationMillions: 4.6 },
  { id: 'hou', name: 'Houston', countryId: '840', countryName: 'United States', iso3: 'USA', coordinates: [-95.3698, 29.7604], role: 'Strategic Port', populationMillions: 7.3 },
  { id: 'mia', name: 'Miami', countryId: '840', countryName: 'United States', iso3: 'USA', coordinates: [-80.1918, 25.7617], role: 'Financial & Trade Hub', populationMillions: 6.2 },
  { id: 'sea', name: 'Seattle', countryId: '840', countryName: 'United States', iso3: 'USA', coordinates: [-122.3321, 47.6062], role: 'Strategic Port', populationMillions: 4.0 },
  { id: 'tor', name: 'Toronto', countryId: '124', countryName: 'Canada', iso3: 'CAN', coordinates: [-79.3832, 43.6532], role: 'Financial & Trade Hub', populationMillions: 6.4 },
  { id: 'van', name: 'Vancouver', countryId: '124', countryName: 'Canada', iso3: 'CAN', coordinates: [-123.1207, 49.2827], role: 'Strategic Port', populationMillions: 2.7 },
  { id: 'mtl', name: 'Montreal', countryId: '124', countryName: 'Canada', iso3: 'CAN', coordinates: [-73.5673, 45.5017], role: 'Major Metropolis', populationMillions: 4.3 },
  { id: 'mty', name: 'Monterrey', countryId: '484', countryName: 'Mexico', iso3: 'MEX', coordinates: [-100.3161, 25.6866], role: 'Financial & Trade Hub', populationMillions: 5.1 },
  { id: 'gdl', name: 'Guadalajara', countryId: '484', countryName: 'Mexico', iso3: 'MEX', coordinates: [-103.3496, 20.6597], role: 'Major Metropolis', populationMillions: 5.3 },

  // South America
  { id: 'sao', name: 'São Paulo', countryId: '076', countryName: 'Brazil', iso3: 'BRA', coordinates: [-46.6333, -23.5505], role: 'Financial & Trade Hub', populationMillions: 22.6 },
  { id: 'rio', name: 'Rio de Janeiro', countryId: '076', countryName: 'Brazil', iso3: 'BRA', coordinates: [-43.1729, -22.9068], role: 'Strategic Port', populationMillions: 13.7 },
  { id: 'med', name: 'Medellín', countryId: '170', countryName: 'Colombia', iso3: 'COL', coordinates: [-75.5636, 6.2518], role: 'Major Metropolis', populationMillions: 4.1 },
  { id: 'gye', name: 'Guayaquil', countryId: '218', countryName: 'Ecuador', iso3: 'ECU', coordinates: [-79.8891, -2.171], role: 'Strategic Port', populationMillions: 3.1 },
  { id: 'cor', name: 'Córdoba', countryId: '032', countryName: 'Argentina', iso3: 'ARG', coordinates: [-64.1888, -31.4201], role: 'Major Metropolis', populationMillions: 1.6 },

  // Europe & Eurasia
  { id: 'gva', name: 'Geneva', countryId: '756', countryName: 'Switzerland', iso3: 'CHE', coordinates: [6.1432, 46.2044], role: 'Diplomatic Hub', populationMillions: 0.6 },
  { id: 'zrh', name: 'Zurich', countryId: '756', countryName: 'Switzerland', iso3: 'CHE', coordinates: [8.5417, 47.3769], role: 'Financial & Trade Hub', populationMillions: 1.4 },
  { id: 'hag', name: 'The Hague', countryId: '528', countryName: 'Netherlands', iso3: 'NLD', coordinates: [4.3007, 52.0705], role: 'Diplomatic Hub', populationMillions: 0.7 },
  { id: 'rtm', name: 'Rotterdam', countryId: '528', countryName: 'Netherlands', iso3: 'NLD', coordinates: [4.4777, 51.9244], role: 'Strategic Port', populationMillions: 1.0 },
  { id: 'ant', name: 'Antwerp', countryId: '056', countryName: 'Belgium', iso3: 'BEL', coordinates: [4.4025, 51.2194], role: 'Strategic Port', populationMillions: 1.1 },
  { id: 'sxtras', name: 'Strasbourg', countryId: '250', countryName: 'France', iso3: 'FRA', coordinates: [7.7521, 48.5734], role: 'Diplomatic Hub', populationMillions: 0.5 },
  { id: 'mrs', name: 'Marseille', countryId: '250', countryName: 'France', iso3: 'FRA', coordinates: [5.3698, 43.2965], role: 'Strategic Port', populationMillions: 1.6 },
  { id: 'lyo', name: 'Lyon', countryId: '250', countryName: 'France', iso3: 'FRA', coordinates: [4.8357, 45.764], role: 'Major Metropolis', populationMillions: 1.7 },
  { id: 'fra', name: 'Frankfurt', countryId: '276', countryName: 'Germany', iso3: 'DEU', coordinates: [8.6821, 50.1109], role: 'Financial & Trade Hub', populationMillions: 2.3 },
  { id: 'muc', name: 'Munich', countryId: '276', countryName: 'Germany', iso3: 'DEU', coordinates: [11.582, 48.1351], role: 'Diplomatic Hub', populationMillions: 1.6 },
  { id: 'ham', name: 'Hamburg', countryId: '276', countryName: 'Germany', iso3: 'DEU', coordinates: [9.9937, 53.5511], role: 'Strategic Port', populationMillions: 1.9 },
  { id: 'mil', name: 'Milan', countryId: '380', countryName: 'Italy', iso3: 'ITA', coordinates: [9.19, 45.4642], role: 'Financial & Trade Hub', populationMillions: 3.1 },
  { id: 'nap', name: 'Naples', countryId: '380', countryName: 'Italy', iso3: 'ITA', coordinates: [14.2681, 40.8518], role: 'Strategic Port', populationMillions: 2.2 },
  { id: 'bcn', name: 'Barcelona', countryId: '724', countryName: 'Spain', iso3: 'ESP', coordinates: [2.1734, 41.3851], role: 'Strategic Port', populationMillions: 5.7 },
  { id: 'man', name: 'Manchester', countryId: '826', countryName: 'United Kingdom', iso3: 'GBR', coordinates: [-2.2426, 53.4808], role: 'Major Metropolis', populationMillions: 2.8 },
  { id: 'edi', name: 'Edinburgh', countryId: '826', countryName: 'United Kingdom', iso3: 'GBR', coordinates: [-3.1883, 55.9533], role: 'Major Metropolis', populationMillions: 0.55 },
  { id: 'gdn', name: 'Gdańsk', countryId: '616', countryName: 'Poland', iso3: 'POL', coordinates: [18.6466, 54.352], role: 'Strategic Port', populationMillions: 0.8 },
  { id: 'krk', name: 'Kraków', countryId: '616', countryName: 'Poland', iso3: 'POL', coordinates: [19.945, 50.0647], role: 'Major Metropolis', populationMillions: 0.8 },
  { id: 'ist', name: 'Istanbul', countryId: '792', countryName: 'Turkey', iso3: 'TUR', coordinates: [28.9784, 41.0082], role: 'Strategic Port', populationMillions: 15.9 },
  { id: 'izm', name: 'İzmir', countryId: '792', countryName: 'Turkey', iso3: 'TUR', coordinates: [27.1428, 38.4237], role: 'Strategic Port', populationMillions: 3.1 },
  { id: 'ods', name: 'Odesa', countryId: '804', countryName: 'Ukraine', iso3: 'UKR', coordinates: [30.7233, 46.4825], role: 'Strategic Port', populationMillions: 1.0 },
  { id: 'hrk', name: 'Kharkiv', countryId: '804', countryName: 'Ukraine', iso3: 'UKR', coordinates: [36.2304, 49.9935], role: 'Major Metropolis', populationMillions: 1.4 },
  { id: 'lwo', name: 'Lviv', countryId: '804', countryName: 'Ukraine', iso3: 'UKR', coordinates: [24.0297, 49.8397], role: 'Major Metropolis', populationMillions: 0.72 },
  { id: 'led', name: 'St. Petersburg', countryId: '643', countryName: 'Russia', iso3: 'RUS', coordinates: [30.3351, 59.9343], role: 'Strategic Port', populationMillions: 5.6 },
  { id: 'vvo', name: 'Vladivostok', countryId: '643', countryName: 'Russia', iso3: 'RUS', coordinates: [131.8869, 43.1155], role: 'Strategic Port', populationMillions: 0.6 },
  { id: 'kgd', name: 'Kaliningrad', countryId: '643', countryName: 'Russia', iso3: 'RUS', coordinates: [20.4522, 54.7104], role: 'Strategic Port', populationMillions: 0.5 },
  { id: 'mur', name: 'Murmansk', countryId: '643', countryName: 'Russia', iso3: 'RUS', coordinates: [33.0827, 68.9585], role: 'Strategic Port', populationMillions: 0.27 },
  { id: 'ala', name: 'Almaty', countryId: '398', countryName: 'Kazakhstan', iso3: 'KAZ', coordinates: [76.8512, 43.222], role: 'Financial & Trade Hub', populationMillions: 2.2 },

  // Middle East & North Africa
  { id: 'dxb', name: 'Dubai', countryId: '784', countryName: 'United Arab Emirates', iso3: 'ARE', coordinates: [55.2708, 25.2048], role: 'Financial & Trade Hub', populationMillions: 3.6 },
  { id: 'jed', name: 'Jeddah', countryId: '682', countryName: 'Saudi Arabia', iso3: 'SAU', coordinates: [39.1925, 21.4858], role: 'Strategic Port', populationMillions: 4.8 },
  { id: 'tlv', name: 'Tel Aviv', countryId: '376', countryName: 'Israel', iso3: 'ISR', coordinates: [34.7818, 32.0853], role: 'Financial & Trade Hub', populationMillions: 4.4 },
  { id: 'gza', name: 'Gaza City', countryId: '275', countryName: 'Palestine', iso3: 'PSE', coordinates: [34.4668, 31.5017], role: 'Major Metropolis', populationMillions: 0.75 },
  { id: 'aly', name: 'Alexandria', countryId: '818', countryName: 'Egypt', iso3: 'EGY', coordinates: [29.9187, 31.2001], role: 'Strategic Port', populationMillions: 5.6 },
  { id: 'suez', name: 'Port Said / Suez', countryId: '818', countryName: 'Egypt', iso3: 'EGY', coordinates: [32.3019, 31.2653], role: 'Strategic Port', populationMillions: 0.8 },
  { id: 'cmn', name: 'Casablanca', countryId: '504', countryName: 'Morocco', iso3: 'MAR', coordinates: [-7.5898, 33.5731], role: 'Financial & Trade Hub', populationMillions: 3.9 },
  { id: 'ade', name: 'Aden', countryId: '887', countryName: 'Yemen', iso3: 'YEM', coordinates: [45.0187, 12.7855], role: 'Strategic Port', populationMillions: 1.1 },
  { id: 'bsr', name: 'Basra', countryId: '368', countryName: 'Iraq', iso3: 'IRQ', coordinates: [47.7804, 30.5085], role: 'Strategic Port', populationMillions: 1.5 },
  { id: 'bnd', name: 'Bandar Abbas', countryId: '364', countryName: 'Iran', iso3: 'IRN', coordinates: [56.2808, 27.1832], role: 'Strategic Port', populationMillions: 0.6 },

  // Sub-Saharan Africa
  { id: 'los', name: 'Lagos', countryId: '566', countryName: 'Nigeria', iso3: 'NGA', coordinates: [3.3792, 6.5244], role: 'Financial & Trade Hub', populationMillions: 16.5 },
  { id: 'jnb', name: 'Johannesburg', countryId: '710', countryName: 'South Africa', iso3: 'ZAF', coordinates: [28.0473, -26.2041], role: 'Financial & Trade Hub', populationMillions: 6.3 },
  { id: 'cpt', name: 'Cape Town', countryId: '710', countryName: 'South Africa', iso3: 'ZAF', coordinates: [18.4241, -33.9249], role: 'Strategic Port', populationMillions: 4.9 },
  { id: 'dur', name: 'Durban', countryId: '710', countryName: 'South Africa', iso3: 'ZAF', coordinates: [31.0218, -29.8587], role: 'Strategic Port', populationMillions: 3.2 },
  { id: 'mba', name: 'Mombasa', countryId: '404', countryName: 'Kenya', iso3: 'KEN', coordinates: [39.6682, -4.0435], role: 'Strategic Port', populationMillions: 1.4 },
  { id: 'dar', name: 'Dar es Salaam', countryId: '834', countryName: 'Tanzania', iso3: 'TZA', coordinates: [39.2083, -6.7924], role: 'Strategic Port', populationMillions: 7.8 },
  { id: 'gom', name: 'Goma', countryId: '180', countryName: 'Democratic Republic of the Congo', iso3: 'COD', coordinates: [29.2285, -1.6792], role: 'Major Metropolis', populationMillions: 1.1 },
  { id: 'pzu', name: 'Port Sudan', countryId: '729', countryName: 'Sudan', iso3: 'SDN', coordinates: [37.2164, 19.6175], role: 'Strategic Port', populationMillions: 0.55 },

  // East, South & Southeast Asia + Oceania
  { id: 'sha', name: 'Shanghai', countryId: '156', countryName: 'China', iso3: 'CHN', coordinates: [121.4737, 31.2304], role: 'Financial & Trade Hub', populationMillions: 29.9 },
  { id: 'hkg', name: 'Hong Kong', countryId: '156', countryName: 'China', iso3: 'CHN', coordinates: [114.1694, 22.3193], role: 'Financial & Trade Hub', populationMillions: 7.5 },
  { id: 'szx', name: 'Shenzhen', countryId: '156', countryName: 'China', iso3: 'CHN', coordinates: [114.0579, 22.5431], role: 'Financial & Trade Hub', populationMillions: 17.7 },
  { id: 'can', name: 'Guangzhou', countryId: '156', countryName: 'China', iso3: 'CHN', coordinates: [113.2644, 23.1291], role: 'Strategic Port', populationMillions: 18.8 },
  { id: 'ctu', name: 'Chengdu', countryId: '156', countryName: 'China', iso3: 'CHN', coordinates: [104.0668, 30.5728], role: 'Major Metropolis', populationMillions: 21.1 },
  { id: 'bom', name: 'Mumbai', countryId: '356', countryName: 'India', iso3: 'IND', coordinates: [72.8777, 19.076], role: 'Financial & Trade Hub', populationMillions: 21.7 },
  { id: 'blr', name: 'Bengaluru', countryId: '356', countryName: 'India', iso3: 'IND', coordinates: [77.5946, 12.9716], role: 'Financial & Trade Hub', populationMillions: 14.0 },
  { id: 'ccu', name: 'Kolkata', countryId: '356', countryName: 'India', iso3: 'IND', coordinates: [88.3639, 22.5726], role: 'Major Metropolis', populationMillions: 15.6 },
  { id: 'maa', name: 'Chennai', countryId: '356', countryName: 'India', iso3: 'IND', coordinates: [80.2707, 13.0827], role: 'Strategic Port', populationMillions: 12.0 },
  { id: 'khi', name: 'Karachi', countryId: '586', countryName: 'Pakistan', iso3: 'PAK', coordinates: [67.0011, 24.8607], role: 'Strategic Port', populationMillions: 17.6 },
  { id: 'lhe', name: 'Lahore', countryId: '586', countryName: 'Pakistan', iso3: 'PAK', coordinates: [74.3587, 31.5204], role: 'Major Metropolis', populationMillions: 14.4 },
  { id: 'gwd', name: 'Gwadar', countryId: '586', countryName: 'Pakistan', iso3: 'PAK', coordinates: [62.3254, 25.1216], role: 'Strategic Port', populationMillions: 0.3 },
  { id: 'osa', name: 'Osaka', countryId: '392', countryName: 'Japan', iso3: 'JPN', coordinates: [135.5023, 34.6937], role: 'Financial & Trade Hub', populationMillions: 19.0 },
  { id: 'oka', name: 'Okinawa (Naha)', countryId: '392', countryName: 'Japan', iso3: 'JPN', coordinates: [127.6809, 26.2124], role: 'Strategic Port', populationMillions: 1.4 },
  { id: 'pus', name: 'Busan', countryId: '410', countryName: 'South Korea', iso3: 'KOR', coordinates: [129.0756, 35.1796], role: 'Strategic Port', populationMillions: 3.4 },
  { id: 'khh', name: 'Kaohsiung', countryId: '158', countryName: 'Taiwan', iso3: 'TWN', coordinates: [120.3014, 22.6273], role: 'Strategic Port', populationMillions: 2.7 },
  { id: 'hsz', name: 'Hsinchu', countryId: '158', countryName: 'Taiwan', iso3: 'TWN', coordinates: [120.9675, 24.8138], role: 'Financial & Trade Hub', populationMillions: 0.45 },
  { id: 'sgn', name: 'Ho Chi Minh City', countryId: '704', countryName: 'Vietnam', iso3: 'VNM', coordinates: [106.6297, 10.8231], role: 'Financial & Trade Hub', populationMillions: 9.5 },
  { id: 'sub', name: 'Surabaya', countryId: '360', countryName: 'Indonesia', iso3: 'IDN', coordinates: [112.7521, -7.2575], role: 'Strategic Port', populationMillions: 3.0 },
  { id: 'rgn', name: 'Yangon', countryId: '104', countryName: 'Myanmar', iso3: 'MMR', coordinates: [96.1951, 16.8409], role: 'Strategic Port', populationMillions: 5.7 },
  { id: 'syd', name: 'Sydney', countryId: '036', countryName: 'Australia', iso3: 'AUS', coordinates: [151.2093, -33.8688], role: 'Financial & Trade Hub', populationMillions: 5.4 },
  { id: 'mel', name: 'Melbourne', countryId: '036', countryName: 'Australia', iso3: 'AUS', coordinates: [144.9631, -37.8136], role: 'Major Metropolis', populationMillions: 5.2 },
  { id: 'drw', name: 'Darwin', countryId: '036', countryName: 'Australia', iso3: 'AUS', coordinates: [130.8456, -12.4634], role: 'Strategic Port', populationMillions: 0.15 },
  { id: 'akl', name: 'Auckland', countryId: '554', countryName: 'New Zealand', iso3: 'NZL', coordinates: [174.7633, -36.8485], role: 'Strategic Port', populationMillions: 1.7 },
];
