import type { CandidateHome } from '../types.ts';

export type MustHaveAmenityTag =
  | 'Pet Friendly'
  | 'In-Unit Laundry'
  | 'Private Parking'
  | 'Balcony'
  | 'EV Charging'
  | 'Private Yard';

export interface AmenityOption {
  tag: MustHaveAmenityTag;
  label: string;
  description: string;
}

export const MUST_HAVE_AMENITY_OPTIONS: AmenityOption[] = [
  {
    tag: 'Pet Friendly',
    label: 'Pet Friendly',
    description: 'Allows dogs & cats with nearby green space',
  },
  {
    tag: 'In-Unit Laundry',
    label: 'In-Unit Laundry',
    description: 'Dedicated washer & dryer inside residence',
  },
  {
    tag: 'Private Parking',
    label: 'Private Parking',
    description: 'Deeded garage bay, driveway, or carport',
  },
  {
    tag: 'Balcony',
    label: 'Balcony',
    description: 'Private balcony, terrace, or walkout deck',
  },
  {
    tag: 'EV Charging',
    label: 'EV Charging',
    description: 'Level 2 EV charger or pre-wired garage outlet',
  },
  {
    tag: 'Private Yard',
    label: 'Private Yard',
    description: 'Fenced garden, patio, or private courtyard',
  },
];

function hashString(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function getCandidateAmenities(home: CandidateHome): MustHaveAmenityTag[] {
  if (Array.isArray(home.amenities) && home.amenities.length > 0) {
    return home.amenities as MustHaveAmenityTag[];
  }

  const tags = new Set<MustHaveAmenityTag>();
  const textBlob = [
    home.title,
    home.vibeLabel,
    home.vibeDescription,
    ...(home.vibeTags || []),
    home.realtor?.quote || '',
    ...(home.realtor?.tourStops?.flatMap((s) => s.highlights || []) || []),
  ]
    .join(' ')
    .toLowerCase();

  const hash = hashString(home.id || home.address || home.title);

  if (
    textBlob.includes('dog') ||
    textBlob.includes('pet') ||
    home.vibe === 'family-friendly' ||
    hash % 4 !== 0
  ) {
    tags.add('Pet Friendly');
  }

  if (
    home.propertyType === 'Single Family' ||
    home.propertyType === 'Victorian' ||
    home.propertyType === 'Townhome' ||
    home.beds >= 2 ||
    hash % 5 !== 0
  ) {
    tags.add('In-Unit Laundry');
  }

  if (
    textBlob.includes('garage') ||
    textBlob.includes('parking') ||
    home.propertyType === 'Single Family' ||
    (home.propertyType === 'Townhome' && hash % 3 !== 0) ||
    (home.propertyType === 'Condominium' && hash % 2 === 0)
  ) {
    tags.add('Private Parking');
  }

  if (
    textBlob.includes('balcony') ||
    textBlob.includes('terrace') ||
    textBlob.includes('deck') ||
    textBlob.includes('roof') ||
    home.propertyType === 'Condominium' ||
    home.propertyType === 'Modern Loft' ||
    hash % 2 === 1
  ) {
    tags.add('Balcony');
  }

  if (
    textBlob.includes('ev') ||
    textBlob.includes('solar') ||
    home.yearBuilt >= 2015 ||
    (tags.has('Private Parking') && hash % 3 === 0)
  ) {
    tags.add('EV Charging');
  }

  if (
    textBlob.includes('garden') ||
    textBlob.includes('yard') ||
    textBlob.includes('backyard') ||
    textBlob.includes('patio') ||
    home.propertyType === 'Single Family' ||
    home.propertyType === 'Victorian'
  ) {
    tags.add('Private Yard');
  }

  return Array.from(tags);
}

export function matchesMustHaveAmenities(
  home: CandidateHome,
  mustHaveAmenities?: string[]
): boolean {
  if (!mustHaveAmenities || mustHaveAmenities.length === 0) {
    return true;
  }
  const homeAmenities = new Set(getCandidateAmenities(home).map((a) => a.toLowerCase()));
  return mustHaveAmenities.every((required) =>
    homeAmenities.has(required.trim().toLowerCase())
  );
}
