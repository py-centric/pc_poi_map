/**
 * Geographic coordinate pair (Latitude and Longitude, EPSG:4326 WGS 84).
 */
export interface Coordinates {
  lat: number;
  lng: number;
}

/**
 * Daily store operating hours specification.
 */
export interface DayHours {
  day: string;
  open: string;
  close: string;
  is24Hours?: boolean;
  isClosed?: boolean;
}

/**
 * Business type categories for store branches.
 */
export type StoreCategory =
  | 'Groceries'
  | 'Electronics'
  | 'Pharmacy'
  | 'Clothing'
  | 'Home & Living'
  | 'Health & Beauty';

/**
 * Filterable store amenities and service tags.
 */
export type StoreAmenity =
  | 'Curbside Pickup'
  | 'In-Store Shopping'
  | 'Returns & Exchanges'
  | 'Wheelchair Accessible'
  | 'Free Parking'
  | 'EV Charging'
  | 'Free Wi-Fi'
  | 'Public Restrooms'
  | 'Cafe';

/**
 * Relative foot-traffic / busyness classification for a store branch.
 */
export type StoreBusynessLevel = 'Quiet' | 'Moderate' | 'Busy' | 'Very Busy';

export interface StoreBusynessInfo {
  level: StoreBusynessLevel;
  percent: number;
  waitEstimate: string;
  hourlyTrend: number[];
}

/**
 * Customer review and star rating entry for a store branch.
 */
export interface StoreReview {
  id: string;
  authorName: string;
  rating: number;
  dateLabel: string;
  comment: string;
  verifiedVisit?: boolean;
}

/**
 * Static placeholder store image metadata used by store detail carousels.
 */
export interface StoreImage {
  url: string;
  alt: string;
  caption: string;
}

export type MallTenantCategory =
  | 'Anchor & Groceries'
  | 'Tech & Electronics'
  | 'Fashion & Apparel'
  | 'Home & Living'
  | 'Health & Beauty'
  | 'Dining & Cafe'
  | 'Books & Lifestyle'
  | 'Services & Banking';

export interface MallTenant {
  id: string;
  name: string;
  category: MallTenantCategory;
  floor: string;
  unit: string;
  wingOrLandmark: string;
  hoursSummary: string;
  isFeaturedBranch?: boolean;
}

export interface MallDirectoryInfo {
  mallName: string;
  mallType: string;
  storeFloor: string;
  storeUnit: string;
  nearestEntrance: string;
  mallHoursSummary: string;
  conciergePhone: string;
  parkingBays: string;
  facilities: string[];
  levels: string[];
  tenants: MallTenant[];
}

/**
 * Comprehensive store branch location entity.
 */
export interface StoreBranch {
  id: string;
  title: string;
  category: StoreCategory;
  addressLines: string[];
  city: string;
  state: string;
  postalCode: string;
  country: string;
  position: Coordinates;
  placeId: string;
  phone: string;
  email: string;
  rating: number;
  reviewCount: number;
  reviews: StoreReview[];
  images: StoreImage[];
  photoUrls: string[];
  hours: DayHours[];
  amenities: StoreAmenity[];
  popularItems: string[];
  parkingDetails: string;
  frequentlyVisited: number;
  lastVisitedDate: string | null;
  busyness: StoreBusynessInfo;
  websiteUrl: string;
  isMall?: boolean;
  mallDirectory?: MallDirectoryInfo;
}

/**
 * Distance unit preference for all distance calculations and display labels.
 */
export type DistanceUnit = 'km' | 'mi';

/**
 * Basemap view style options.
 */
export type MapStyleOption = 'roadmap' | 'satellite' | 'terrain';

/**
 * Store filtering criteria options.
 */
export type StoreSortOption = 'nearest' | 'az' | 'open_now';

export interface FilterOptions {
  openNowOnly: boolean;
  favoritesOnly: boolean;
  mallsOnly?: boolean;
  selectedCategories: StoreCategory[];
  selectedAmenities: StoreAmenity[];
  maxDistanceKm: number | null;
  searchQuery: string;
}

/**
 * Real-time store operating status evaluation.
 */
export interface StoreOpenStatus {
  isOpen: boolean;
  statusText: string;
  statusColor: 'green' | 'orange' | 'red' | 'gray';
  closingTime?: string;
  openingTime?: string;
}

/**
 * Store promotion or community event item used by ICS calendar export.
 */
export type StoreNewsType = 'Promotion' | 'Community Event' | 'Branch Update';

export interface StoreNewsItem {
  title: string;
  type: StoreNewsType;
  dateLabel: string;
  summary: string;
  highlight: string;
}
