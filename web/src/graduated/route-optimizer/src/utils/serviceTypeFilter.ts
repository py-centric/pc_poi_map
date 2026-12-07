import type { BusinessProfile, PetStop } from '../types.ts';

export interface ServiceTypeFilterOption {
  value: string;
  label: string;
  count: number;
}

const PET_CATEGORIES = ['Full Service', 'Grooming', 'Bath & Wash', 'Consultation'] as const;

/**
 * Maps any stop's detailed serviceType string into a clean, scannable
 * high-level service category (e.g., 'Grooming', 'Full Service', 'Consultation', 'Bath & Wash').
 */
export function classifyStopServiceCategory(
  stop: PetStop,
  businessProfile?: BusinessProfile
): string {
  if (stop.id === 'depot') return 'Depot';
  const raw = (stop.serviceType || '').trim();
  const lower = raw.toLowerCase();

  if (lower.includes('fast charge') || lower.includes('charger') || lower.includes('kw dc')) {
    return 'EV Charging';
  }

  // Non-pet business profiles: use clean domain-specific grouping if not pet grooming
  if (businessProfile && businessProfile.id !== 'pet-grooming') {
    if (
      lower.includes('consult') ||
      lower.includes('inspect') ||
      lower.includes('diagnostic') ||
      lower.includes('check')
    ) {
      return 'Consultation';
    }
    if (
      lower.includes('full') ||
      lower.includes('complete') ||
      lower.includes('restoration') ||
      lower.includes('priority') ||
      lower.includes('vip')
    ) {
      return 'Full Service';
    }
    if (lower.includes('express') || lower.includes('pickup') || lower.includes('delivery')) {
      return 'Express Service';
    }
    return raw || 'Standard Service';
  }

  // Pet grooming domain categories (explicitly covers 'Grooming', 'Full Service', 'Consultation', 'Bath & Wash')
  if (
    lower.includes('consult') ||
    lower.includes('check') ||
    lower.includes('ear clean') ||
    lower.includes('odor') ||
    lower.includes('tick shield') ||
    lower.includes('wrinkle care') ||
    lower.includes('paw pad') ||
    lower.includes('balm')
  ) {
    return 'Consultation';
  }

  if (
    lower.includes('full') ||
    lower.includes('spa') ||
    lower.includes('vip') ||
    lower.includes('royal') ||
    lower.includes('imperial') ||
    lower.includes('blowout') ||
    lower.includes('sculpt')
  ) {
    return 'Full Service';
  }

  if (
    lower.includes('trim') ||
    lower.includes('cut') ||
    lower.includes('de-shed') ||
    lower.includes('deshed') ||
    lower.includes('de-fluff') ||
    lower.includes('detangle') ||
    lower.includes('comb') ||
    lower.includes('brush') ||
    lower.includes('groom') ||
    lower.includes('nail') ||
    lower.includes('styling')
  ) {
    return 'Grooming';
  }

  if (
    lower.includes('bath') ||
    lower.includes('wash') ||
    lower.includes('rinse') ||
    lower.includes('soak') ||
    lower.includes('mud') ||
    lower.includes('conditioning') ||
    lower.includes('gloss') ||
    lower.includes('shine')
  ) {
    return 'Bath & Wash';
  }

  return 'Grooming';
}

/**
 * Returns true if the stop matches the selected serviceTypeFilter ('all' matches everything,
 * and the depot always passes so map routes stay anchored).
 */
export function matchesServiceTypeFilter(
  stop: PetStop,
  serviceTypeFilter: string,
  businessProfile?: BusinessProfile
): boolean {
  if (!serviceTypeFilter || serviceTypeFilter === 'all') return true;
  if (stop.id === 'depot') return true;

  const category = classifyStopServiceCategory(stop, businessProfile);
  if (category.toLowerCase() === serviceTypeFilter.toLowerCase()) return true;
  if ((stop.serviceType || '').toLowerCase() === serviceTypeFilter.toLowerCase()) return true;
  return false;
}

/**
 * Builds dropdown options with accurate stop counts for the current stops dataset.
 */
export function getServiceTypeFilterOptions(
  stops: PetStop[],
  businessProfile?: BusinessProfile
): ServiceTypeFilterOption[] {
  const nonDepotStops = stops.filter((s) => s.id !== 'depot');
  const countMap = new Map<string, number>();

  // Seed canonical pet-grooming categories in a logical order for consistency
  if (!businessProfile || businessProfile.id === 'pet-grooming') {
    PET_CATEGORIES.forEach((cat) => countMap.set(cat, 0));
  }

  nonDepotStops.forEach((stop) => {
    const cat = classifyStopServiceCategory(stop, businessProfile);
    countMap.set(cat, (countMap.get(cat) || 0) + 1);
  });

  const options: ServiceTypeFilterOption[] = [
    { value: 'all', label: 'All Services', count: nonDepotStops.length }
  ];

  Array.from(countMap.entries())
    .filter(
      ([category, count]) =>
        count > 0 ||
        ((!businessProfile || businessProfile.id === 'pet-grooming') &&
          (PET_CATEGORIES as readonly string[]).includes(category))
    )
    .forEach(([category, count]) => {
      options.push({
        value: category,
        label: category,
        count
      });
    });

  return options;
}
