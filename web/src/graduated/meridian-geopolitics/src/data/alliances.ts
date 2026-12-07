export const AllianceCategory = {
  Security: 'Security & Defense',
  Economic: 'Economic & Governance',
  Regional: 'Regional Integration',
} as const;
export type AllianceCategory = (typeof AllianceCategory)[keyof typeof AllianceCategory];

export interface Alliance {
  id: string;
  code: string;
  name: string;
  category: AllianceCategory;
  founded: number;
  headquarters: string;
  bindingLevel: string;
  color: string;
  accentLight: string;
  summary: string;
  keyMechanism: string;
  recentDevelopments: string;
  memberIds: string[];
  observerOrPartnerNote?: string;
}

export const ALLIANCES: Alliance[] = [
  {
    id: 'nato',
    code: 'NATO',
    name: 'North Atlantic Treaty Organization',
    category: AllianceCategory.Security,
    founded: 1949,
    headquarters: 'Brussels, Belgium',
    bindingLevel: 'Mutual Defense Treaty (Article 5)',
    color: '#1E3A8A',
    accentLight: '#DBEAFE',
    summary:
      'Transatlantic collective security alliance uniting 32 North American and European democracies under a binding mutual defense guarantee and integrated military command.',
    keyMechanism:
      'Article 5 stipulates that an armed attack against one member in Europe or North America is considered an attack against all allies.',
    recentDevelopments:
      'Finland (2023) and Sweden (2024) acceded following the invasion of Ukraine, transforming the Baltic Sea into an almost entirely allied maritime basin and raising defense spending baselines above 2% of GDP.',
    memberIds: [
      '008', '056', '100', '124', '191', '203', '208', '233', '246', '250',
      '276', '300', '348', '352', '380', '428', '440', '442', '499', '528',
      '807', '578', '616', '620', '642', '703', '705', '724', '752', '792',
      '826', '840',
    ],
    observerOrPartnerNote: 'Major Indo-Pacific partners (IP4): Japan, South Korea, Australia, New Zealand.',
  },
  {
    id: 'eu',
    code: 'EU',
    name: 'European Union',
    category: AllianceCategory.Regional,
    founded: 1993,
    headquarters: 'Brussels, Belgium',
    bindingLevel: 'Supranational Political & Single Market Union',
    color: '#0369A1',
    accentLight: '#E0F2FE',
    summary:
      'Supranational political and economic union of 27 European member states sharing a single internal market, customs union, common trade policy, and mutual assistance clause (TEU Art. 42.7).',
    keyMechanism:
      'European Commission, Council, and Parliament legislate directly across the Single Market; 20 members share the Eurozone monetary union.',
    recentDevelopments:
      'Accelerated defense-industrial integration, critical raw materials autonomy, and accession negotiations with Ukraine, Moldova, and Western Balkan candidates.',
    memberIds: [
      '040', '056', '100', '191', '196', '203', '208', '233', '246', '250',
      '276', '300', '348', '372', '380', '428', '440', '442', '470', '528',
      '616', '620', '642', '703', '705', '724', '752',
    ],
    observerOrPartnerNote: 'Candidate states include Ukraine, Moldova, Georgia, Serbia, Montenegro, Albania, and Bosnia & Herzegovina.',
  },
  {
    id: 'brics',
    code: 'BRICS+',
    name: 'Emerging Economies Multipolar Coalition',
    category: AllianceCategory.Economic,
    founded: 2009,
    headquarters: 'Rotating Presidency (NDB in Shanghai)',
    bindingLevel: 'Multipolar Diplomatic & Financial Coalition',
    color: '#B45309',
    accentLight: '#FEF3C7',
    summary:
      'Coalition of major emerging economies advocating multipolar governance, local-currency trade settlement, reform of Bretton Woods institutions, and Global South development financing.',
    keyMechanism:
      'Annual leaders summit, New Development Bank (NDB) infrastructure lending, and Contingent Reserve Arrangement.',
    recentDevelopments:
      'Expanded from 5 to 10 full members across 2024-2025 with the admission of Egypt, Ethiopia, Iran, the United Arab Emirates, and Indonesia, representing nearly half of the world population.',
    memberIds: [
      '076', '643', '356', '156', '710', '818', '231', '364', '784', '360',
    ],
    observerOrPartnerNote: 'Saudi Arabia participates as an invited state; partner countries include Malaysia, Thailand, Vietnam, Kazakhstan, Nigeria, Cuba, and Bolivia.',
  },
  {
    id: 'g7',
    code: 'G7',
    name: 'Group of Seven',
    category: AllianceCategory.Economic,
    founded: 1975,
    headquarters: 'Rotating Annual Presidency',
    bindingLevel: 'Advanced Democracies Policy Forum',
    color: '#1D4ED8',
    accentLight: '#DBEAFE',
    summary:
      'Informal steering forum of seven advanced market democracies coordinating macroeconomic policy, financial sanctions, sovereign debt standards, and technology supply-chain security.',
    keyMechanism:
      'Consensus communiqués by Heads of State, Finance Ministers, and Central Bank Governors alongside the European Union as a non-enumerated participant.',
    recentDevelopments:
      'Coordinated immobilized sovereign asset financing mechanisms, critical minerals partnerships, and semiconductor export governance.',
    memberIds: ['840', '826', '250', '276', '380', '124', '392'],
    observerOrPartnerNote: 'The European Union participates permanently in all G7 summits.',
  },
  {
    id: 'g20',
    code: 'G20',
    name: 'Group of Twenty',
    category: AllianceCategory.Economic,
    founded: 1999,
    headquarters: 'Rotating Troika Secretariat',
    bindingLevel: 'Premier Global Macroeconomic Forum',
    color: '#374151',
    accentLight: '#F3F4F6',
    summary:
      'Principal forum for international economic cooperation uniting 19 systemically important sovereign economies plus the European Union and African Union, accounting for ~85% of global GDP.',
    keyMechanism:
      'Sherpa and Finance Tracks bridging G7 advanced economies and BRICS+ emerging powers on financial stability, climate finance, and debt restructuring.',
    recentDevelopments:
      'The African Union joined as a permanent institutional member alongside the EU, strengthening Global South representation in sovereign debt and MDB reform.',
    memberIds: [
      '032', '036', '076', '124', '156', '250', '276', '356', '360', '380',
      '392', '410', '484', '643', '682', '710', '792', '826', '840',
    ],
    observerOrPartnerNote: 'Includes both the European Union (27 states) and African Union (55 states) as full institutional members.',
  },
  {
    id: 'sco',
    code: 'SCO',
    name: 'Shanghai Cooperation Organisation',
    category: AllianceCategory.Security,
    founded: 2001,
    headquarters: 'Beijing, China',
    bindingLevel: 'Eurasian Political & Security Charter',
    color: '#881337',
    accentLight: '#FFE4E6',
    summary:
      'Eurasian political, economic, and security organization spanning East Asia, Central Asia, South Asia, and Eastern Europe, focused on border stability, counter-terrorism, and regional connectivity.',
    keyMechanism:
      'Council of Heads of State and the Regional Anti-Terrorist Structure (RATS) headquartered in Tashkent.',
    recentDevelopments:
      'Iran (2023) and Belarus (2024) acceded as full members, bringing total full membership to 10 states across the Eurasian landmass.',
    memberIds: [
      '156', '643', '356', '586', '398', '417', '762', '860', '364', '112',
    ],
    observerOrPartnerNote: 'Dialogue partners include Turkey, Saudi Arabia, Egypt, Qatar, UAE, and Azerbaijan.',
  },
  {
    id: 'quad',
    code: 'QUAD',
    name: 'Quadrilateral Security Dialogue',
    category: AllianceCategory.Security,
    founded: 2007,
    headquarters: 'Diplomatic Rotation (Indo-Pacific)',
    bindingLevel: 'Strategic Indo-Pacific Alignment',
    color: '#0F766E',
    accentLight: '#CCFBF1',
    summary:
      'Strategic diplomatic and maritime security partnership among four major Indo-Pacific democracies committed to a free and open Indo-Pacific, maritime domain awareness, and resilient supply chains.',
    keyMechanism:
      'Annual Leaders Summits, Malabar naval exercises, and the Indo-Pacific Partnership for Maritime Domain Awareness (IPMDA).',
    recentDevelopments:
      'Expanded joint coast guard interoperability, undersea cable resilience initiatives, and critical technology standards across the Indian and Pacific Oceans.',
    memberIds: ['840', '392', '356', '036'],
  },
  {
    id: 'aukus',
    code: 'AUKUS',
    name: 'Australia-United Kingdom-United States Pact',
    category: AllianceCategory.Security,
    founded: 2021,
    headquarters: 'Trilateral Defense Secretariat',
    bindingLevel: 'Trilateral Defense & Submarine Technology Pact',
    color: '#1E40AF',
    accentLight: '#DBEAFE',
    summary:
      'Enhanced trilateral defense technology partnership structured around conventionally armed, nuclear-powered submarines (Pillar I) and advanced capabilities including hypersonics, cyber, and quantum (Pillar II).',
    keyMechanism:
      'Rotational Submarine Force-West deployments in Australia leading to sovereign SSN-AUKUS construction and export-control integration.',
    recentDevelopments:
      'Streamlined defense trade controls among the three allies and initiated Pillar II consultations with Japan and New Zealand on maritime autonomous systems.',
    memberIds: ['036', '826', '840'],
  },
  {
    id: 'fvey',
    code: 'FVEY',
    name: 'Five Eyes Intelligence Alliance',
    category: AllianceCategory.Security,
    founded: 1946,
    headquarters: 'Multilateral Signals & Intelligence Network',
    bindingLevel: 'Binding Signals & Intelligence Sharing (UKUSA)',
    color: '#312E81',
    accentLight: '#E0E7FF',
    summary:
      'The world’s oldest and most deeply integrated multilateral intelligence-sharing arrangement, linking five Anglosphere democracies across signals, geospatial, defense, and cyber intelligence.',
    keyMechanism:
      'UKUSA Agreement enabling real-time burden-sharing of global signals, satellite, cyber, and counter-intelligence analysis.',
    recentDevelopments:
      'Broadened joint attribution of state-sponsored cyber operations, critical infrastructure protection, and research security coordination.',
    memberIds: ['840', '826', '124', '036', '554'],
  },
  {
    id: 'csto',
    code: 'CSTO',
    name: 'Collective Security Treaty Organization',
    category: AllianceCategory.Security,
    founded: 2002,
    headquarters: 'Moscow, Russia',
    bindingLevel: 'Post-Soviet Mutual Defense Treaty (Article 4)',
    color: '#7F1D1D',
    accentLight: '#FEE2E2',
    summary:
      'Post-Soviet military alliance anchored by Russia, maintaining rapid-deployment collective forces and joint air-defense arrangements in Eastern Europe and Central Asia.',
    keyMechanism:
      'Article 4 collective defense clause and Collective Rapid Reaction Force (KSOR).',
    recentDevelopments:
      'Armenia formally froze active participation and financing in 2024 while reviewing treaty withdrawal, testing cohesion within the post-Soviet security architecture.',
    memberIds: ['643', '112', '398', '417', '762', '051'],
    observerOrPartnerNote: 'Armenia (051) remains a de jure signatory with frozen operational participation.',
  },
  {
    id: 'asean',
    code: 'ASEAN',
    name: 'Association of Southeast Asian Nations',
    category: AllianceCategory.Regional,
    founded: 1967,
    headquarters: 'Jakarta, Indonesia',
    bindingLevel: 'Regional Economic & Diplomatic Charter',
    color: '#115E59',
    accentLight: '#CCFBF1',
    summary:
      'Southeast Asian regional organization upholding "ASEAN Centrality," non-interference, economic integration across 680+ million citizens, and the Regional Comprehensive Economic Partnership (RCEP).',
    keyMechanism:
      'Consensus-based decision-making, ASEAN Economic Community, East Asia Summit, and ASEAN Regional Forum.',
    recentDevelopments:
      'Advanced Timor-Leste accession roadmap, Digital Economy Framework Agreement negotiations, and South China Sea Code of Conduct talks.',
    memberIds: [
      '096', '116', '360', '418', '458', '104', '608', '702', '764', '704', '626',
    ],
  },
  {
    id: 'au',
    code: 'AU',
    name: 'African Union',
    category: AllianceCategory.Regional,
    founded: 2002,
    headquarters: 'Addis Ababa, Ethiopia',
    bindingLevel: 'Continental Political Union & AfCFTA',
    color: '#14532D',
    accentLight: '#DCFCE7',
    summary:
      'Continental union encompassing African states driving the African Continental Free Trade Area (AfCFTA), regional peace and security missions, and unified diplomatic representation at the G20.',
    keyMechanism:
      'Assembly of Heads of State, Peace and Security Council, and AfCFTA Secretariat in Accra.',
    recentDevelopments:
      'Expanded intra-African tariff reductions under AfCFTA while managing constitutional transition suspensions in the Sahel belt.',
    memberIds: [
      '012', '024', '204', '072', '854', '108', '120', '140', '148', '178',
      '180', '384', '262', '818', '226', '232', '748', '231', '266', '270',
      '288', '324', '624', '404', '426', '430', '434', '450', '454', '466',
      '478', '504', '508', '516', '562', '566', '646', '686', '694', '706',
      '710', '728', '729', '834', '768', '788', '800', '894', '716',
    ],
  },
  {
    id: 'gcc',
    code: 'GCC',
    name: 'Gulf Cooperation Council',
    category: AllianceCategory.Regional,
    founded: 1981,
    headquarters: 'Riyadh, Saudi Arabia',
    bindingLevel: 'Customs Union & Peninsula Shield Pact',
    color: '#854D0E',
    accentLight: '#FEF9C3',
    summary:
      'Political, energy, and security union of six Arab monarchies bordering the Persian Gulf, stewarding roughly a third of global proven crude oil reserves and sovereign wealth capital.',
    keyMechanism:
      'Supreme Council, GCC Customs Union, integrated power grid, and Peninsula Shield joint military command.',
    recentDevelopments:
      'Deepened sovereign investment diplomacy, regional détente with Iran and Turkey, and economic diversification corridors linking Asia and Europe.',
    memberIds: ['682', '784', '634', '414', '512', '048'],
  },
  {
    id: 'mercosur',
    code: 'MERCOSUR',
    name: 'Southern Common Market (Mercosur)',
    category: AllianceCategory.Regional,
    founded: 1991,
    headquarters: 'Montevideo, Uruguay',
    bindingLevel: 'South American Customs Union',
    color: '#3F6212',
    accentLight: '#ECFCCB',
    summary:
      'South American trade bloc and customs union anchoring agricultural, critical mineral, and industrial trade across the Southern Cone and Amazon basin.',
    keyMechanism:
      'Common External Tariff (CET), free intra-bloc residency movement, and joint external trade negotiations.',
    recentDevelopments:
      'Bolivia completed full accession ratification in 2024 alongside concluded political agreement terms on the landmark EU-Mercosur trade partnership.',
    memberIds: ['076', '032', '858', '600', '068'],
    observerOrPartnerNote: 'Associate states include Chile, Colombia, Ecuador, Peru, Guyana, and Suriname; Venezuela remains suspended.',
  },
];
