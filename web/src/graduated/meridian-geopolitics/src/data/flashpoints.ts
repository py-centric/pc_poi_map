export interface StrategicFlashpoint {
  id: string;
  name: string;
  region: string;
  category: 'Active Conflict' | 'Maritime Chokepoint' | 'Territorial Flashpoint' | 'Strategic Frontier';
  severity: 'Critical' | 'Elevated' | 'Watch';
  coordinates: [number, number]; // [lon, lat]
  zoomScale: number;
  dailyStakesMetric: string;
  summary: string;
  geopoliticalDynamics: string;
  primaryActorIds: string[];
}

export const STRATEGIC_FLASHPOINTS: StrategicFlashpoint[] = [
  {
    id: 'taiwan-strait',
    name: 'Taiwan Strait & First Island Chain',
    region: 'East Asia',
    category: 'Territorial Flashpoint',
    severity: 'Critical',
    coordinates: [120.5, 24.0],
    zoomScale: 4.2,
    dailyStakesMetric: '~48% of global container fleet & >90% of leading-edge logic semiconductors',
    summary:
      '180-kilometer maritime corridor separating Taiwan from mainland China and anchoring security architecture across the Western Pacific.',
    geopoliticalDynamics:
      'Intensified naval and aerial grey-zone patrols by Beijing intersect with US Taiwan Relations Act commitments, Japanese southwestern island fortifications, and Philippine EDCA basing.',
    primaryActorIds: ['156', '158', '840', '392', '608'],
  },
  {
    id: 'ukraine-frontier',
    name: 'Russo-Ukrainian War & Eastern Flank',
    region: 'Eastern Europe',
    category: 'Active Conflict',
    severity: 'Critical',
    coordinates: [35.0, 48.5],
    zoomScale: 3.8,
    dailyStakesMetric: '2,500+ km NATO-Russia-Belarus fortified land border & Black Sea grain corridors',
    summary:
      'High-intensity conventional and drone warfare across eastern and southern Ukraine reshaping European defense posture, energy flows, and transatlantic deterrence.',
    geopoliticalDynamics:
      'Sustained Russian attritional offensive backed by North Korean munitions and Iranian drone designs confronts Ukrainian defense supported by NATO/EU military and financial aid.',
    primaryActorIds: ['804', '643', '616', '276', '840', '826'],
  },
  {
    id: 'bab-el-mandeb',
    name: 'Red Sea & Bab el-Mandeb Strait',
    region: 'Middle East / Horn of Africa',
    category: 'Maritime Chokepoint',
    severity: 'Critical',
    coordinates: [43.3, 12.6],
    zoomScale: 4.5,
    dailyStakesMetric: '~12% of global seaborne trade & ~8.8M barrels/day pre-rerouting',
    summary:
      '29-kilometer strait linking the Red Sea and Suez Canal to the Gulf of Aden and Indian Ocean, bordered by Yemen, Djibouti, and Eritrea.',
    geopoliticalDynamics:
      'Asymmetric anti-ship ballistic missile and drone attacks on commercial shipping forced major container lines around the Cape of Good Hope, lengthening Asia-Europe transit by 10-14 days.',
    primaryActorIds: ['887', '818', '682', '262', '364', '840'],
  },
  {
    id: 'strait-of-hormuz',
    name: 'Strait of Hormuz',
    region: 'Persian Gulf',
    category: 'Maritime Chokepoint',
    severity: 'Elevated',
    coordinates: [56.25, 26.56],
    zoomScale: 4.8,
    dailyStakesMetric: '~20.5M barrels/day (~20% of global petroleum liquids) & ~20% of global LNG',
    summary:
      'World’s single most vital energy transit chokepoint between Oman and Iran connecting Persian Gulf producers to open ocean markets.',
    geopoliticalDynamics:
      'Over80% of crude transiting Hormuz supplies Asian importers (China, India, Japan, South Korea), creating complex deterrence incentives across GCC, Iranian, and external naval forces.',
    primaryActorIds: ['364', '512', '784', '682', '634', '840'],
  },
  {
    id: 'malacca-strait',
    name: 'Strait of Malacca',
    region: 'Southeast Asia',
    category: 'Maritime Chokepoint',
    severity: 'Watch',
    coordinates: [101.2, 2.5],
    zoomScale: 4.2,
    dailyStakesMetric: '~23.7M barrels/day crude/refined fuel & >90,000 vessel transits annually',
    summary:
      'Primary maritime artery linking the Indian Ocean to the South China Sea and Pacific Rim between the Malay Peninsula and Sumatra.',
    geopoliticalDynamics:
      'Co-managed by Indonesia, Malaysia, and Singapore under ASEAN littoral sovereignty while shaping Beijing’s "Malacca Dilemma" overland pipeline strategies.',
    primaryActorIds: ['702', '458', '360', '156', '356'],
  },
  {
    id: 'south-china-sea',
    name: 'South China Sea (Spratly & Scarborough Shoals)',
    region: 'Southeast Asia',
    category: 'Territorial Flashpoint',
    severity: 'Elevated',
    coordinates: [114.5, 11.5],
    zoomScale: 3.8,
    dailyStakesMetric: '$3.4+ trillion annual maritime trade & rich continental shelf fisheries/hydrocarbons',
    summary:
      'Contested semi-enclosed sea featuring overlapping maritime and Exclusive Economic Zone claims between China and multiple ASEAN littoral states.',
    geopoliticalDynamics:
      'Frequent coast guard standoffs around Second Thomas Shoal and Scarborough Shoal test the 1951 US-Philippines Mutual Defense Treaty and ASEAN Code of Conduct talks.',
    primaryActorIds: ['156', '608', '704', '458', '840'],
  },
  {
    id: 'levant-corridor',
    name: 'Eastern Mediterranean & Levant',
    region: 'Middle East',
    category: 'Active Conflict',
    severity: 'Critical',
    coordinates: [35.2, 32.5],
    zoomScale: 4.6,
    dailyStakesMetric: 'Regional state stability, Eastern Med offshore gas basins & Suez proximity',
    summary:
      'Multi-front Middle Eastern security crisis encompassing Gaza, southern Lebanon, post-Assad political restructuring in Syria, and Iran-Israel deterrence.',
    geopoliticalDynamics:
      'Direct missile exchanges, shifting proxy networks, and Arab-international reconstruction diplomacy redefine the regional balance of power.',
    primaryActorIds: ['376', '275', '422', '760', '364', '818', '400'],
  },
  {
    id: 'sahel-sudan',
    name: 'Sudan & Central Sahel Belt',
    region: 'North & West Africa',
    category: 'Active Conflict',
    severity: 'Critical',
    coordinates: [30.0, 15.5],
    zoomScale: 3.2,
    dailyStakesMetric: '12M+ displaced civilians, Red Sea port access & Sahelian uranium/gold corridors',
    summary:
      'Civil war in Sudan alongside military-led Alliance of Sahel States (Mali, Burkina Faso, Niger) realigning West and Northeast African security ties.',
    geopoliticalDynamics:
      'Withdrawal of Sahel juntas from ECOWAS, Russian Africa Corps deployments, and competing Gulf and Red Sea diplomacy reshape continental governance.',
    primaryActorIds: ['729', '466', '562', '854', '148', '818'],
  },
  {
    id: 'korean-peninsula',
    name: 'Korean Peninsula (38th Parallel DMZ)',
    region: 'Northeast Asia',
    category: 'Strategic Frontier',
    severity: 'Elevated',
    coordinates: [127.0, 38.0],
    zoomScale: 4.6,
    dailyStakesMetric: 'World’s densest conventional artillery frontier & ICBM nuclear deterrence',
    summary:
      'Fortified armistice line dividing nuclear-armed North Korea from South Korea, a central node in global memory-chip manufacturing and US-ROK-Japan trilateral defense.',
    geopoliticalDynamics:
      '2024 Russia-DPRK Comprehensive Strategic Partnership Treaty revived mutual defense commitments while Seoul, Tokyo, and Washington institutionalized Camp David trilateral deterrence.',
    primaryActorIds: ['408', '410', '840', '392', '643', '156'],
  },
  {
    id: 'arctic-giuk',
    name: 'High North, Arctic Passages & GIUK Gap',
    region: 'Arctic / North Atlantic',
    category: 'Strategic Frontier',
    severity: 'Watch',
    coordinates: [-15.0, 66.0],
    zoomScale: 3.0,
    dailyStakesMetric: 'Northern Sea Route LNG corridors, transatlantic undersea cables & SSBN bastions',
    summary:
      'Melting polar ice opens seasonal Northern Sea Route shipping while intensifying submarine surveillance and undersea infrastructure defense across the Greenland-Iceland-UK Gap.',
    geopoliticalDynamics:
      'With 7 of the 8 Arctic Council states now NATO allies, polar governance is bifurcated between the NATO Seven and Russia’s Northern Fleet bastion on the Kola Peninsula.',
    primaryActorIds: ['643', '578', '352', '208', '124', '840', '826'],
  },
];
