export type ConflictIntensity =
  | 'High-Intensity War'
  | 'Active Armed Conflict'
  | 'Armed Escalation / Deterrence';

export type ConflictCategory =
  | 'Interstate War'
  | 'Civil War & Insurgency'
  | 'Cross-Border Escalation'
  | 'Maritime Armed Disruption'
  | 'Fortified Deterrence Zone';

export interface ActiveConflict {
  id: string;
  name: string;
  region: string;
  category: ConflictCategory;
  intensity: ConflictIntensity;
  onsetLabel: string;
  coordinates: [number, number]; // [lon, lat]
  zoomScale: number;
  riskSeverityScore: number; // 0..100 theater intensity
  humanitarianOrTradeImpact: string;
  summary: string;
  securityDynamics: string;
  involvedCountryIds: string[];
  spilloverCountryIds: string[];
}

export const ACTIVE_CONFLICTS: ActiveConflict[] = [
  {
    id: 'russo-ukrainian-war',
    name: 'Russo-Ukrainian War',
    region: 'Eastern Europe & Black Sea',
    category: 'Interstate War',
    intensity: 'High-Intensity War',
    onsetLabel: '2014 · Full-Scale Escalation Feb 2022',
    coordinates: [36.4, 48.3],
    zoomScale: 3.9,
    riskSeverityScore: 96,
    humanitarianOrTradeImpact: '~10M displaced internally/abroad · Black Sea grain & European energy realignment',
    summary:
      'Europe’s largest conventional interstate war since 1945, fought across a 1,000-kilometer fortified front from Kharkiv and Donbas to Zaporizhzhia and the Black Sea.',
    securityDynamics:
      'Combines massed artillery, glide bombs, long-range strike drones, and electronic warfare while driving NATO’s Nordic enlargement and European defense-industrial mobilization.',
    involvedCountryIds: ['804', '643'],
    spilloverCountryIds: ['112', '616', '642', '498', '440', '428', '233'],
  },
  {
    id: 'levant-gaza-multi-front',
    name: 'Gaza, Lebanon & Levant Multi-Front Conflict',
    region: 'Middle East / Eastern Mediterranean',
    category: 'Cross-Border Escalation',
    intensity: 'High-Intensity War',
    onsetLabel: 'Oct 2023 · Regional Escalation 2024-2026',
    coordinates: [34.85, 32.1],
    zoomScale: 4.8,
    riskSeverityScore: 95,
    humanitarianOrTradeImpact: '2M+ displaced across Gaza & Lebanon · Direct Iran-Israel missile exchanges',
    summary:
      'High-intensity urban and cross-border warfare spanning Gaza and southern Lebanon alongside direct long-range missile strikes and Syrian security restructuring.',
    securityDynamics:
      'Tests air-defense umbrellas, US carrier deterrence deployments, and Arab-international diplomatic frameworks for post-conflict governance.',
    involvedCountryIds: ['376', '275', '422', '364', '760'],
    spilloverCountryIds: ['400', '818', '368'],
  },
  {
    id: 'sudan-civil-war',
    name: 'Sudanese Civil War (SAF-RSF)',
    region: 'Northeast Africa & Red Sea',
    category: 'Civil War & Insurgency',
    intensity: 'High-Intensity War',
    onsetLabel: 'Apr 2023 - Present',
    coordinates: [32.56, 15.55],
    zoomScale: 3.5,
    riskSeverityScore: 94,
    humanitarianOrTradeImpact: '11.5M+ forcibly displaced (world’s largest displacement crisis) & famine risk',
    summary:
      'Nationwide armed struggle between the Sudanese Armed Forces (SAF) and Rapid Support Forces (RSF) across Khartoum, Darfur, Gezira, and Red Sea corridors.',
    securityDynamics:
      'External arms flows, gold supply networks, and competing Red Sea naval access ambitions complicate African Union and Jeddah mediation efforts.',
    involvedCountryIds: ['729'],
    spilloverCountryIds: ['148', '728', '231', '818', '232', '140'],
  },
  {
    id: 'myanmar-civil-war',
    name: 'Myanmar Multi-Front Civil War',
    region: 'Southeast Asia',
    category: 'Civil War & Insurgency',
    intensity: 'High-Intensity War',
    onsetLabel: 'Feb 2021 - Present',
    coordinates: [96.2, 20.8],
    zoomScale: 4.0,
    riskSeverityScore: 89,
    humanitarianOrTradeImpact: '3.4M+ internally displaced · Disrupted China-Myanmar-Indian Ocean border trade',
    summary:
      'Widespread armed conflict pitting Myanmar’s military junta (SAC) against Ethnic Armed Organizations and People’s Defense Forces across Shan, Rakhine, Kachin, and Sagaing.',
    securityDynamics:
      'Opposition offensives seized major border crossings with China, India, Thailand, and Bangladesh, straining ASEAN’s Five-Point Consensus.',
    involvedCountryIds: ['104'],
    spilloverCountryIds: ['764', '050', '356', '156'],
  },
  {
    id: 'central-sahel-insurgency',
    name: 'Central Sahel Insurgency (Liptako-Gourma)',
    region: 'West Africa / Sahel',
    category: 'Civil War & Insurgency',
    intensity: 'Active Armed Conflict',
    onsetLabel: '2012 · AES Junta Bloc 2023-2026',
    coordinates: [-1.5, 14.4],
    zoomScale: 3.4,
    riskSeverityScore: 84,
    humanitarianOrTradeImpact: '4.5M+ displaced across Mali, Burkina Faso & Niger · Coastal spillover pressure',
    summary:
      'Transnational jihadist insurgencies across the tri-border Liptako-Gourma zone alongside military-led governments forming the Confederation of Sahel States (AES).',
    securityDynamics:
      'Departure of French/UN forces, ECOWAS withdrawal by Mali, Burkina Faso, and Niger, and Russian Africa Corps security deployments reshaped West African alignments.',
    involvedCountryIds: ['466', '854', '562'],
    spilloverCountryIds: ['204', '768', '288', '566', '478', '148'],
  },
  {
    id: 'red-sea-yemen-maritime',
    name: 'Yemen & Red Sea Maritime Disruption',
    region: 'Middle East / Bab el-Mandeb',
    category: 'Maritime Armed Disruption',
    intensity: 'Active Armed Conflict',
    onsetLabel: '2014 Civil War · Nov 2023 Shipping Attacks',
    coordinates: [43.8, 14.2],
    zoomScale: 4.3,
    riskSeverityScore: 88,
    humanitarianOrTradeImpact: '~60% drop in Suez container tonnage · 18M+ Yemenis requiring humanitarian aid',
    summary:
      'Protracted Yemeni fragmentation combined with Houthi anti-ship missile, drone, and USV strikes targeting commercial vessels transiting Bab el-Mandeb.',
    securityDynamics:
      'Multinational naval escorts (Prosperity Guardian & EU Aspides) operate alongside fragile Saudi-Houthi de-escalation channels.',
    involvedCountryIds: ['887'],
    spilloverCountryIds: ['682', '262', '818', '232', '364'],
  },
  {
    id: 'eastern-drc-kivu',
    name: 'Eastern DR Congo (North & South Kivu Conflict)',
    region: 'Central Africa / Great Lakes',
    category: 'Cross-Border Escalation',
    intensity: 'Active Armed Conflict',
    onsetLabel: '1998 Legacy · 2022-2026 M23 Offensive',
    coordinates: [29.1, -1.65],
    zoomScale: 4.2,
    riskSeverityScore: 83,
    humanitarianOrTradeImpact: '7M+ displaced in DRC · Critical cobalt, coltan & tantalum supply corridors',
    summary:
      'Armed offensives by M23 and over 100 militia groups around Goma and Bukavu triggering acute Great Lakes diplomatic and military confrontation.',
    securityDynamics:
      'SADC regional deployments, Luanda/Nairobi peace tracks, and cross-border accusations between Kinshasa and Kigali shape Great Lakes stability.',
    involvedCountryIds: ['180', '646'],
    spilloverCountryIds: ['800', '108', '834', '024'],
  },
  {
    id: 'somalia-horn-insurgency',
    name: 'Somalia Insurgency & Horn Maritime Tensions',
    region: 'Horn of Africa',
    category: 'Civil War & Insurgency',
    intensity: 'Active Armed Conflict',
    onsetLabel: '2006 - Present',
    coordinates: [45.2, 2.6],
    zoomScale: 4.0,
    riskSeverityScore: 81,
    humanitarianOrTradeImpact: '3.8M+ displaced · Western Indian Ocean anti-piracy & Red Sea port rivalry',
    summary:
      'Federal counter-insurgency campaign against Al-Shabaab across central and southern Somalia amid African Union mission transitions and Red Sea port disputes.',
    securityDynamics:
      'Turkish naval/aerospace defense pacts with Mogadishu, Ethiopian maritime access diplomacy, and Egyptian security deployments intersect in the Horn.',
    involvedCountryIds: ['706'],
    spilloverCountryIds: ['404', '231', '262', 'Somaliland'],
  },
  {
    id: 'haiti-security-collapse',
    name: 'Haiti Armed Gang & Institutional Crisis',
    region: 'Caribbean',
    category: 'Civil War & Insurgency',
    intensity: 'Active Armed Conflict',
    onsetLabel: '2021 · 2024-2026 Multinational Mission',
    coordinates: [-72.34, 18.54],
    zoomScale: 5.0,
    riskSeverityScore: 82,
    humanitarianOrTradeImpact: '700K+ internally displaced · Port-au-Prince port & airport disruptions',
    summary:
      'Coordinated armed gang coalitions controlling major districts of Port-au-Prince, paralyzing state institutions and prompting a UN-backed Kenyan-led security support mission.',
    securityDynamics:
      'CARICOM transitional governance efforts and Caribbean maritime migration pressures elevate Western Hemisphere stabilization priorities.',
    involvedCountryIds: ['332'],
    spilloverCountryIds: ['214', '388', '044'],
  },
  {
    id: 'syria-fragmentation',
    name: 'Syrian Post-Transition Security Restructuring',
    region: 'Middle East',
    category: 'Civil War & Insurgency',
    intensity: 'Active Armed Conflict',
    onsetLabel: '2011 Civil War · Post-2024 Transition',
    coordinates: [37.16, 35.4],
    zoomScale: 4.4,
    riskSeverityScore: 85,
    humanitarianOrTradeImpact: '13M+ refugees & IDPs · Contested northern border & eastern energy zones',
    summary:
      'Complex security consolidation across Damascus, northern Turkish-backed zones, northeastern SDF-administered territories, and southern border buffer areas.',
    securityDynamics:
      'Competing Turkish, Arab, Israeli, Russian, and US security interests shape constitutional reconstruction and sanctions relief.',
    involvedCountryIds: ['760'],
    spilloverCountryIds: ['792', '368', '422', '400', '376'],
  },
  {
    id: 'durand-pak-afg-frontier',
    name: 'AfPak Durand Frontier Insurgency',
    region: 'South / Central Asia',
    category: 'Cross-Border Escalation',
    intensity: 'Armed Escalation / Deterrence',
    onsetLabel: '2021 Resurgence - Present',
    coordinates: [70.0, 33.2],
    zoomScale: 4.2,
    riskSeverityScore: 73,
    humanitarianOrTradeImpact: 'Cross-border strikes & CPEC infrastructure security operations in KP & Balochistan',
    summary:
      'Escalating TTP and ISKP militant attacks across Khyber Pakhtunkhwa and Balochistan generating cross-border artillery and air tensions between Islamabad and Kabul.',
    securityDynamics:
      'Affects regional counter-terrorism coordination within the SCO and Chinese infrastructure security along the CPEC corridor.',
    involvedCountryIds: ['586', '004'],
    spilloverCountryIds: ['364', '762', '860', '156'],
  },
  {
    id: 'taiwan-strait-deterrence',
    name: 'Taiwan Strait Grey-Zone & Blockade Drills',
    region: 'East Asia / Western Pacific',
    category: 'Fortified Deterrence Zone',
    intensity: 'Armed Escalation / Deterrence',
    onsetLabel: '1949 · Joint Sword Drills 2022-2026',
    coordinates: [120.3, 24.2],
    zoomScale: 4.3,
    riskSeverityScore: 76,
    humanitarianOrTradeImpact: '$2.5T+ annual strait commerce & >90% advanced semiconductor fab concentration',
    summary:
      'Near-daily median-line aerial crossings, coast guard boarding inspections, and joint encirclement exercises testing cross-strait deterrence.',
    securityDynamics:
      'Links PLA theater command posture directly against US Indo-Pacific treaty commitments, Japanese Ryukyu defenses, and Philippine northern basing.',
    involvedCountryIds: ['156', '158'],
    spilloverCountryIds: ['840', '392', '608'],
  },
  {
    id: 'south-china-sea-shoals',
    name: 'South China Sea Maritime Confrontations',
    region: 'Southeast Asia',
    category: 'Maritime Armed Disruption',
    intensity: 'Armed Escalation / Deterrence',
    onsetLabel: '2012 Scarborough · 2023-2026 Shoal Clashes',
    coordinates: [115.8, 10.7],
    zoomScale: 3.9,
    riskSeverityScore: 68,
    humanitarianOrTradeImpact: '$3.4T+ annual Indo-Pacific shipping & contested EEZ hydrocarbon/fishery zones',
    summary:
      'Water-cannon, ramming, and coast guard standoffs around Second Thomas Shoal, Sabina Shoal, and Scarborough Reef.',
    securityDynamics:
      'Directly tests the 1951 US-Philippines Mutual Defense Treaty while accelerating joint US-Japan-Australia-Philippines maritime patrols.',
    involvedCountryIds: ['156', '608', '704'],
    spilloverCountryIds: ['458', '360', '096', '840'],
  },
  {
    id: 'korean-dmz-deterrence',
    name: 'Korean Peninsula Nuclear & Artillery Frontier',
    region: 'Northeast Asia',
    category: 'Fortified Deterrence Zone',
    intensity: 'Armed Escalation / Deterrence',
    onsetLabel: '1953 Armistice · 2024 DPRK-Russia Pact',
    coordinates: [127.0, 38.0],
    zoomScale: 4.5,
    riskSeverityScore: 74,
    humanitarianOrTradeImpact: 'Solid-fuel ICBM testing, GPS jamming & Northeast Asian semiconductor hub risk',
    summary:
      'Heavily mined 250-kilometer Demilitarized Zone where North Korea formally renounced peaceful reunification rhetoric and deepened military-technical ties with Russia.',
    securityDynamics:
      'Countered by the US-ROK Washington Declaration Nuclear Consultative Group and trilateral US-ROK-Japan real-time missile warning integration.',
    involvedCountryIds: ['408', '410'],
    spilloverCountryIds: ['392', '840', '643', '156'],
  },
];

// Explicit baseline overrides ensuring nuanced country-level Risk Index accuracy
export const COUNTRY_RISK_OVERRIDES: Record<string, number> = {
  '804': 95, // Ukraine
  '275': 95, // Palestine
  '729': 94, // Sudan
  '104': 89, // Myanmar
  '887': 88, // Yemen
  '760': 86, // Syria
  '332': 83, // Haiti
  '643': 82, // Russia
  '706': 82, // Somalia
  '422': 81, // Lebanon
  '376': 80, // Israel
  '180': 80, // DR Congo
  '466': 79, // Mali
  '854': 79, // Burkina Faso
  '004': 74, // Afghanistan
  '562': 73, // Niger
  '728': 72, // South Sudan
  '364': 72, // Iran
  '408': 71, // North Korea
  '231': 69, // Ethiopia
  '148': 68, // Chad
  '586': 67, // Pakistan
  '434': 66, // Libya
  '368': 65, // Iraq
  '158': 64, // Taiwan
  '232': 64, // Eritrea
  '140': 64, // Central African Republic
  '566': 61, // Nigeria
  '862': 56, // Venezuela
  '051': 52, // Armenia
  '818': 51, // Egypt
  '031': 49, // Azerbaijan
  '156': 48, // China
  '792': 47, // Turkey
  '608': 46, // Philippines
  '498': 46, // Moldova
  '170': 46, // Colombia
  '410': 45, // South Korea
  '268': 45, // Georgia
  '356': 44, // India
  '682': 43, // Saudi Arabia
  '688': 42, // Serbia
  '616': 36, // Poland
  '484': 36, // Mexico
  '233': 35, // Estonia
  '428': 35, // Latvia
  '440': 35, // Lithuania
  '840': 34, // United States
  '392': 32, // Japan
  '246': 30, // Finland
  '250': 29, // France
  '826': 28, // United Kingdom
  '076': 27, // Brazil
  '276': 26, // Germany
  '360': 26, // Indonesia
  '752': 24, // Sweden
  '036': 18, // Australia
  '124': 16, // Canada
  '702': 16, // Singapore
  '858': 15, // Uruguay
  '578': 14, // Norway
  '188': 14, // Costa Rica
  '040': 13, // Austria
  '372': 11, // Ireland
  '554': 10, // New Zealand
  '756': 9,  // Switzerland
  '352': 7,  // Iceland
};
