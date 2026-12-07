export const TIMELINE_MIN_YEAR = 1914;
export const TIMELINE_MAX_YEAR = 2026;

export interface HistoricalEventMarker {
  id: string;
  year: number;
  dateLabel: string;
  title: string;
  location: string;
  coordinates: [number, number]; // [lon, lat]
  category: 'Treaty' | 'Border Shift' | 'Crisis' | 'Summit';
  summary: string;
}

export interface HistoricalFrontierLine {
  id: string;
  label: string;
  style: 'iron-curtain' | 'frontline' | 'maritime-arc';
  color: string;
  coordinates: Array<[number, number]>;
}

export interface HistoricalMilestone {
  id: string;
  year: number;
  endYear: number;
  eraLabel: string;
  shortLabel: string;
  title: string;
  summary: string;
  borderShiftSummary: string;
  focusCoordinates: [number, number] | null;
  focusScale: number;
  globeScale: number;
  frontierLines: HistoricalFrontierLine[];
  events: HistoricalEventMarker[];
}

export const HISTORICAL_MILESTONES: HistoricalMilestone[] = [
  {
    id: 'ww1-1914',
    year: 1914,
    endYear: 1918,
    eraLabel: 'World War I (1914-1918)',
    shortLabel: '1914',
    title: 'Triple Entente vs. Central Powers & Imperial Blocs',
    summary:
      'Following the July Crisis of 1914, rival European alliance systems mobilized across continental empires and overseas colonial dominions, shattering the 19th-century Concert of Europe.',
    borderShiftSummary:
      'Britain, France, and the Russian Empire anchor the Entente alongside global dominions; Germany, Austria-Hungary, Bulgaria, and the Ottoman territories form the Central Powers.',
    focusCoordinates: [18, 48],
    focusScale: 2.6,
    globeScale: 1.7,
    frontierLines: [
      {
        id: 'western-front-1914',
        label: 'Western Trench Front (1914-1918)',
        style: 'frontline',
        color: '#991B1B',
        coordinates: [
          [2.9, 51.1],
          [2.8, 49.9],
          [4.0, 49.3],
          [5.4, 49.2],
          [7.1, 47.8],
        ],
      },
      {
        id: 'eastern-front-1914',
        label: 'Eastern Imperial Front',
        style: 'frontline',
        color: '#991B1B',
        coordinates: [
          [21.2, 54.7],
          [21.0, 52.2],
          [24.0, 49.8],
          [26.2, 46.5],
        ],
      },
    ],
    events: [
      {
        id: 'sarajevo-1914',
        year: 1914,
        dateLabel: 'Jun-Jul 1914',
        title: 'Sarajevo Crisis & Alliance Mobilization',
        location: 'Sarajevo',
        coordinates: [18.41, 43.86],
        category: 'Crisis',
        summary:
          'Interlocking Austro-German and Franco-Russian mobilization schedules escalated a Balkan crisis into general European war.',
      },
      {
        id: 'sykes-picot-1916',
        year: 1916,
        dateLabel: 'May 1916',
        title: 'Ottoman Partition Mandates Drafted',
        location: 'Levant & Mesopotamia',
        coordinates: [38.0, 34.5],
        category: 'Border Shift',
        summary:
          'Anglo-French wartime accords laid the template for post-imperial mandate borders across the Levant and Mesopotamia.',
      },
      {
        id: 'brest-litovsk-1917',
        year: 1917,
        dateLabel: 'Nov 1917',
        title: 'Russian Revolution & Imperial Collapse',
        location: 'Petrograd (St. Petersburg)',
        coordinates: [30.33, 59.93],
        category: 'Border Shift',
        summary:
          'Bolshevik seizure of power ended Tsarist participation in the Entente and foreshadowed the formation of the Soviet Union.',
      },
    ],
  },
  {
    id: 'versailles-1920',
    year: 1920,
    endYear: 1938,
    eraLabel: 'Interwar Order (1919-1938)',
    shortLabel: '1920',
    title: 'Versailles Settlement & League of Nations',
    summary:
      'Four continental empires--Hohenzollern, Habsburg, Romanov, and Ottoman--gave way to successor republics in Central Europe, League of Nations mandates, and an isolated Soviet Union.',
    borderShiftSummary:
      'Poland, Czechoslovakia, Yugoslavia, and the Baltic republics emerge on the European map; the United States remains outside the Geneva League while European colonial empires reach peak territorial extent.',
    focusCoordinates: [15, 49],
    focusScale: 2.5,
    globeScale: 1.65,
    frontierLines: [],
    events: [
      {
        id: 'geneva-league-1920',
        year: 1920,
        dateLabel: 'Jan 1920',
        title: 'League of Nations Convenes',
        location: 'Geneva, Switzerland',
        coordinates: [6.14, 46.2],
        category: 'Treaty',
        summary:
          'First permanent multilateral collective-security organization established under the Covenant of the Treaty of Versailles.',
      },
      {
        id: 'ussr-treaty-1922',
        year: 1922,
        dateLabel: 'Dec 1922',
        title: 'Formation of the USSR',
        location: 'Moscow',
        coordinates: [37.62, 55.75],
        category: 'Border Shift',
        summary:
          'Russian, Ukrainian, Byelorussian, and Transcaucasian Soviet republics ratified the Union Treaty creating the Soviet state.',
      },
      {
        id: 'lausanne-1923',
        year: 1923,
        dateLabel: 'Jul 1923',
        title: 'Treaty of Lausanne & Turkish Republic',
        location: 'Ankara',
        coordinates: [32.86, 39.93],
        category: 'Border Shift',
        summary:
          'Internationally recognized the sovereign borders of the modern Republic of Turkey following the dissolution of the Ottoman Empire.',
      },
    ],
  },
  {
    id: 'ww2-1942',
    year: 1942,
    endYear: 1945,
    eraLabel: 'World War II (1939-1945)',
    shortLabel: '1942',
    title: 'Allied United Nations vs. Tripartite Axis',
    summary:
      'Global total war pitted the Grand Alliance--anchored by the United States, British Commonwealth, Soviet Union, and China--against Axis expansion across Europe, North Africa, and the Asia-Pacific.',
    borderShiftSummary:
      'Tripartite Axis powers and occupied continental zones confront the 1942 Declaration by United Nations coalition spanning the Americas, Commonwealth, USSR, and China.',
    focusCoordinates: [25, 35],
    focusScale: 1.6,
    globeScale: 1.35,
    frontierLines: [
      {
        id: 'eastern-front-stalingrad-1942',
        label: '1942 Eastern Front Line (Volga-Caucasus)',
        style: 'frontline',
        color: '#7F1D1D',
        coordinates: [
          [30.3, 59.9],
          [34.3, 55.0],
          [39.2, 51.6],
          [44.5, 48.7],
          [44.0, 43.5],
        ],
      },
    ],
    events: [
      {
        id: 'un-declaration-1942',
        year: 1942,
        dateLabel: 'Jan 1942',
        title: 'Declaration by United Nations',
        location: 'Washington, D.C.',
        coordinates: [-77.04, 38.9],
        category: 'Treaty',
        summary:
          'Twenty-six Allied governments pledged joint war prosecution and no separate peace, coining the "United Nations" alliance.',
      },
      {
        id: 'stalingrad-1942',
        year: 1942,
        dateLabel: 'Nov 1942',
        title: 'Turning Point on the Volga',
        location: 'Stalingrad (Volgograd)',
        coordinates: [44.51, 48.71],
        category: 'Crisis',
        summary:
          'Operation Uranus encircled the Axis Sixth Army, reversing Nazi Germany’s eastward territorial advance.',
      },
      {
        id: 'yalta-san-francisco-1945',
        year: 1945,
        dateLabel: 'Feb-Jun 1945',
        title: 'Yalta Settlement & UN Charter',
        location: 'Yalta / Crimea',
        coordinates: [34.16, 44.5],
        category: 'Summit',
        summary:
          'Allied occupation zones in Europe and the five permanent UN Security Council veto seats defined postwar order.',
      },
    ],
  },
  {
    id: 'early-cold-war-1949',
    year: 1949,
    endYear: 1954,
    eraLabel: 'Bipolar Dawn (1946-1954)',
    shortLabel: '1949',
    title: 'Founding of NATO, Partition of South Asia & PRC',
    summary:
      'Postwar allied unity fractured into ideological and nuclear bipolarity across divided Germany and Korea, even as South and Southeast Asian nations won independence from European empires.',
    borderShiftSummary:
      '12 North Atlantic democracies sign the Washington Treaty (NATO); India, Pakistan, Indonesia, Myanmar, and Sri Lanka gain sovereignty; Mao proclaims the PRC aligned with Moscow.',
    focusCoordinates: [20, 42],
    focusScale: 1.75,
    globeScale: 1.4,
    frontierLines: [
      {
        id: 'iron-curtain-1949',
        label: 'Iron Curtain Division (1949)',
        style: 'iron-curtain',
        color: '#7F1D1D',
        coordinates: [
          [10.9, 54.0],
          [10.5, 51.5],
          [12.1, 50.3],
          [13.8, 48.8],
          [16.9, 48.0],
          [16.0, 46.6],
          [13.8, 45.6],
        ],
      },
    ],
    events: [
      {
        id: 'washington-treaty-1949',
        year: 1949,
        dateLabel: 'Apr 1949',
        title: 'North Atlantic Treaty Signed (12 Founders)',
        location: 'Washington, D.C.',
        coordinates: [-77.04, 38.9],
        category: 'Treaty',
        summary:
          'United States, Canada, and ten Western European states established peacetime mutual defense under Article 5.',
      },
      {
        id: 'south-asia-independence-1947',
        year: 1947,
        dateLabel: 'Aug 1947',
        title: 'South Asian Independence & Partition',
        location: 'New Delhi',
        coordinates: [77.21, 28.61],
        category: 'Border Shift',
        summary:
          'End of the British Raj created sovereign India and Pakistan, launching the first wave of 20th-century decolonization.',
      },
      {
        id: 'prc-proclamation-1949',
        year: 1949,
        dateLabel: 'Oct 1949',
        title: 'Proclamation of the PRC & Sino-Soviet Pact',
        location: 'Beijing',
        coordinates: [116.4, 39.9],
        category: 'Border Shift',
        summary:
          'Victory of the Chinese Communist Party and the 1950 Sino-Soviet Treaty created a contiguous Eurasian socialist bloc.',
      },
    ],
  },
  {
    id: 'warsaw-bandung-1955',
    year: 1955,
    endYear: 1960,
    eraLabel: 'Cold War Blocs & Bandung (1955-1960)',
    shortLabel: '1955',
    title: 'Warsaw Pact, EEC Treaty of Rome & Bandung Awakening',
    summary:
      'West Germany’s entry into NATO prompted the Soviet Union to formalize the Warsaw Pact in 1955, while newly independent Asian and African states convened in Bandung to forge a Non-Aligned third path.',
    borderShiftSummary:
      'NATO adds Greece, Turkey (1952), and West Germany (1955); USSR binds 7 Eastern European satellites into the Warsaw Pact; 17 African colonies prepare for 1960 independence.',
    focusCoordinates: [28, 34],
    focusScale: 1.65,
    globeScale: 1.35,
    frontierLines: [
      {
        id: 'iron-curtain-1955',
        label: 'NATO-Warsaw Pact Frontier',
        style: 'iron-curtain',
        color: '#7F1D1D',
        coordinates: [
          [10.9, 54.0],
          [10.5, 51.5],
          [12.1, 50.3],
          [13.8, 48.8],
          [16.9, 48.0],
          [22.5, 44.2],
          [26.6, 41.7],
        ],
      },
    ],
    events: [
      {
        id: 'bandung-1955',
        year: 1955,
        dateLabel: 'Apr 1955',
        title: 'Bandung Afro-Asian Conference',
        location: 'Bandung, Indonesia',
        coordinates: [107.61, -6.91],
        category: 'Summit',
        summary:
          'Twenty-nine Asian and African nations endorsed sovereignty and non-interference, laying the foundation for the Non-Aligned Movement.',
      },
      {
        id: 'warsaw-pact-1955',
        year: 1955,
        dateLabel: 'May 1955',
        title: 'Warsaw Treaty Organization Founded',
        location: 'Warsaw, Poland',
        coordinates: [21.01, 52.23],
        category: 'Treaty',
        summary:
          'Integrated military command linking the USSR with Poland, East Germany, Czechoslovakia, Hungary, Romania, Bulgaria, and Albania.',
      },
      {
        id: 'rome-treaty-1957',
        year: 1957,
        dateLabel: 'Mar 1957',
        title: 'Treaty of Rome (EEC Inner Six)',
        location: 'Rome, Italy',
        coordinates: [12.5, 41.9],
        category: 'Treaty',
        summary:
          'France, West Germany, Italy, Belgium, Netherlands, and Luxembourg launched the European Economic Community.',
      },
    ],
  },
  {
    id: 'cuban-decolonization-1962',
    year: 1962,
    endYear: 1971,
    eraLabel: 'Decolonization & Nuclear Brink (1961-1971)',
    shortLabel: '1962',
    title: 'Cuban Missile Crisis, Sino-Soviet Split & Year of Africa',
    summary:
      'Over thirty African nations entered the UN as sovereign states and formed the Organisation of African Unity (1963), while Beijing broke ideologically with Moscow and superpower nuclear rivalry peaked over Cuba.',
    borderShiftSummary:
      'Sub-Saharan and North Africa transition from European colonial rule to sovereign Non-Aligned / OAU states; China separates from the Soviet bloc; ASEAN forms in 1967.',
    focusCoordinates: [5, 22],
    focusScale: 1.45,
    globeScale: 1.25,
    frontierLines: [
      {
        id: 'iron-curtain-1962',
        label: 'Berlin Wall & Iron Curtain',
        style: 'iron-curtain',
        color: '#7F1D1D',
        coordinates: [
          [10.9, 54.0],
          [10.5, 51.5],
          [12.1, 50.3],
          [13.8, 48.8],
          [16.9, 48.0],
        ],
      },
      {
        id: 'cuba-missile-arc-1962',
        label: '1962 Soviet-Cuba Naval Quarantine Line',
        style: 'maritime-arc',
        color: '#B91C1C',
        coordinates: [
          [37.62, 55.75],
          [-82.36, 23.11],
        ],
      },
    ],
    events: [
      {
        id: 'belgrade-nam-1961',
        year: 1961,
        dateLabel: 'Sep 1961',
        title: '1st Non-Aligned Movement Summit',
        location: 'Belgrade, Yugoslavia',
        coordinates: [20.46, 44.81],
        category: 'Summit',
        summary:
          'Tito, Nehru, Nasser, Nkrumah, and Sukarno formalized the Non-Aligned Movement independent of NATO and the Warsaw Pact.',
      },
      {
        id: 'havana-crisis-1962',
        year: 1962,
        dateLabel: 'Oct 1962',
        title: 'Cuban Missile Crisis',
        location: 'Havana, Cuba',
        coordinates: [-82.36, 23.11],
        category: 'Crisis',
        summary:
          'Thirteen-day confrontation over Soviet ballistic missiles in Cuba led to the Moscow-Washington hotline and Partial Test Ban Treaty.',
      },
      {
        id: 'oau-addis-1963',
        year: 1963,
        dateLabel: 'May 1963',
        title: 'Organisation of African Unity Charter',
        location: 'Addis Ababa, Ethiopia',
        coordinates: [38.76, 9.03],
        category: 'Treaty',
        summary:
          'Thirty-two newly independent African governments pledged continental solidarity and decolonization of southern Africa.',
      },
    ],
  },
  {
    id: 'detente-helsinki-1975',
    year: 1975,
    endYear: 1988,
    eraLabel: 'Détente & Tripolar Diplomacy (1972-1988)',
    shortLabel: '1975',
    title: 'Helsinki Accords, EEC Enlargement & US-China Opening',
    summary:
      'Washington’s opening to Beijing transformed Cold War geometry into triangular diplomacy, Western Europe expanded its common market to Britain, Ireland, and Iberia, and 35 states signed the Helsinki Final Act.',
    borderShiftSummary:
      'UK, Ireland, and Denmark join the EEC (1973), followed by Greece (1981) and Spain/Portugal (1986); Spain joins NATO (1982); Lusophone Africa achieves independence (1975).',
    focusCoordinates: [14, 48],
    focusScale: 2.2,
    globeScale: 1.55,
    frontierLines: [
      {
        id: 'iron-curtain-1975',
        label: 'Helsinki Recognized European Frontier',
        style: 'iron-curtain',
        color: '#7F1D1D',
        coordinates: [
          [10.9, 54.0],
          [10.5, 51.5],
          [12.1, 50.3],
          [13.8, 48.8],
          [16.9, 48.0],
        ],
      },
    ],
    events: [
      {
        id: 'shanghai-communique-1972',
        year: 1972,
        dateLabel: 'Feb 1972',
        title: 'Shanghai Communiqué & Tripolar Shift',
        location: 'Shanghai, China',
        coordinates: [121.47, 31.23],
        category: 'Summit',
        summary:
          'US-PRC rapprochement reshaped global strategic deterrence and paved the way for diplomatic normalization in 1979.',
      },
      {
        id: 'helsinki-accords-1975',
        year: 1975,
        dateLabel: 'Aug 1975',
        title: 'Helsinki Final Act (CSCE)',
        location: 'Helsinki, Finland',
        coordinates: [24.94, 60.17],
        category: 'Treaty',
        summary:
          'Recognized inviolability of postwar European frontiers against force while codifying Basket III human-rights commitments.',
      },
      {
        id: 'rambouillet-g7-1975',
        year: 1975,
        dateLabel: 'Nov 1975',
        title: 'Inaugural G6/G7 Economic Summit',
        location: 'Rambouillet, France',
        coordinates: [1.83, 48.64],
        category: 'Summit',
        summary:
          'Major industrial democracies launched annual macroeconomic coordination following the collapse of Bretton Woods parities and oil shocks.',
      },
    ],
  },
  {
    id: 'berlin-wall-1989',
    year: 1989,
    endYear: 1990,
    eraLabel: 'Autumn of Nations (1989-1990)',
    shortLabel: '1989',
    title: 'Revolutions of 1989, Fall of the Berlin Wall & German Unity',
    summary:
      'Civic movements from Gdańsk to Prague dismantled single-party rule across Central and Eastern Europe, opening the Berlin Wall in November 1989 and enabling peaceful German reunification within NATO in 1990.',
    borderShiftSummary:
      'Poland, Hungary, Czechoslovakia, Bulgaria, and Romania transition out of Soviet satellite control; East and West Germany reunify in October 1990 under the Two Plus Four Treaty.',
    focusCoordinates: [16, 51],
    focusScale: 3.1,
    globeScale: 1.8,
    frontierLines: [],
    events: [
      {
        id: 'gdansk-roundtable-1989',
        year: 1989,
        dateLabel: 'Jun 1989',
        title: 'Polish Semi-Free Elections & Solidarity',
        location: 'Warsaw, Poland',
        coordinates: [21.01, 52.23],
        category: 'Border Shift',
        summary:
          'Solidarity’s landslide victory formed the first non-communist government in the Warsaw Pact.',
      },
      {
        id: 'berlin-wall-nov-1989',
        year: 1989,
        dateLabel: '9 Nov 1989',
        title: 'Opening of the Berlin Wall',
        location: 'Berlin, Germany',
        coordinates: [13.38, 52.52],
        category: 'Border Shift',
        summary:
          'Breaching of the inner-Berlin barrier symbolized the end of Europe’s forty-year Cold War division.',
      },
      {
        id: 'malta-summit-1989',
        year: 1989,
        dateLabel: 'Dec 1989',
        title: 'Malta Superpower Summit',
        location: 'Valletta, Malta',
        coordinates: [14.51, 35.9],
        category: 'Summit',
        summary:
          'Bush and Gorbachev declared an end to Cold War confrontation weeks after the Berlin Wall opened.',
      },
    ],
  },
  {
    id: 'ussr-maastricht-1991',
    year: 1991,
    endYear: 1998,
    eraLabel: 'Post-Cold War Transition (1991-1998)',
    shortLabel: '1991',
    title: 'Dissolution of the USSR, Maastricht EU & Mercosur',
    summary:
      'In 1991 the Warsaw Pact dissolved and the Soviet Union fractured into fifteen independent sovereign states, while Western Europe signed the Maastricht Treaty founding the European Union and South America launched Mercosur.',
    borderShiftSummary:
      '15 Soviet republics--from the Baltics and Ukraine to Central Asia--emerge as sovereign states; Russia and 5 post-Soviet states sign the Collective Security Treaty (1992); Austria, Finland, and Sweden join the EU (1995).',
    focusCoordinates: [32, 50],
    focusScale: 2.0,
    globeScale: 1.5,
    frontierLines: [],
    events: [
      {
        id: 'asuncion-mercosur-1991',
        year: 1991,
        dateLabel: 'Mar 1991',
        title: 'Treaty of Asunción (Mercosur)',
        location: 'Asunción, Paraguay',
        coordinates: [-57.58, -25.26],
        category: 'Treaty',
        summary:
          'Argentina, Brazil, Paraguay, and Uruguay established the Southern Common Market in South America.',
      },
      {
        id: 'belavezha-ussr-1991',
        year: 1991,
        dateLabel: 'Dec 1991',
        title: 'Dissolution of the Soviet Union',
        location: 'Moscow / Minsk',
        coordinates: [37.62, 55.75],
        category: 'Border Shift',
        summary:
          'Belavezha and Alma-Ata Accords formally ended the USSR, recognizing 15 independent states across Eurasia.',
      },
      {
        id: 'maastricht-eu-1992',
        year: 1992,
        dateLabel: 'Feb 1992',
        title: 'Maastricht Treaty Establishes the EU',
        location: 'Maastricht, Netherlands',
        coordinates: [5.69, 50.85],
        category: 'Treaty',
        summary:
          'Created the modern European Union pillar structure, common foreign policy, and roadmap to the Euro.',
      },
    ],
  },
  {
    id: 'eastern-enlargement-2004',
    year: 2004,
    endYear: 2013,
    eraLabel: 'Euro-Atlantic Enlargement & Rising Asia (1999-2013)',
    shortLabel: '2004',
    title: 'NATO & EU Eastern Enlargement, African Union & SCO',
    summary:
      'Former Warsaw Pact and Baltic republics integrated into NATO (1999, 2004) and the European Union (2004, 2007), while China joined the WTO, co-founded the SCO (2001), and launched the BRICS grouping (2009-2010).',
    borderShiftSummary:
      'NATO and the EU expand from the Elbe to the Baltic states, Poland, Romania, and the Black Sea; the OAU transforms into the African Union (2002); SCO and BRICS take shape across Eurasia and the Global South.',
    focusCoordinates: [24, 51],
    focusScale: 2.3,
    globeScale: 1.55,
    frontierLines: [],
    events: [
      {
        id: 'sco-founding-2001',
        year: 2001,
        dateLabel: 'Jun 2001',
        title: 'Shanghai Cooperation Organisation Founded',
        location: 'Shanghai, China',
        coordinates: [121.47, 31.23],
        category: 'Treaty',
        summary:
          'China, Russia, Kazakhstan, Kyrgyzstan, Tajikistan, and Uzbekistan institutionalized Eurasian security cooperation.',
      },
      {
        id: 'au-durban-2002',
        year: 2002,
        dateLabel: 'Jul 2002',
        title: 'African Union Replaces the OAU',
        location: 'Durban, South Africa',
        coordinates: [31.02, -29.86],
        category: 'Treaty',
        summary:
          'Established the Peace and Security Council and continental integration mandate across Africa.',
      },
      {
        id: 'big-bang-enlargement-2004',
        year: 2004,
        dateLabel: 'Mar-May 2004',
        title: 'Dual NATO (7) & EU (10) Enlargement',
        location: 'Brussels / Prague',
        coordinates: [4.35, 50.85],
        category: 'Border Shift',
        summary:
          'Estonia, Latvia, Lithuania, Poland, Czechia, Slovakia, Hungary, and Slovenia anchored Central Europe inside both treaties.',
      },
    ],
  },
  {
    id: 'crimea-bri-2014',
    year: 2014,
    endYear: 2021,
    eraLabel: 'Renewed Great-Power Rivalry (2014-2021)',
    shortLabel: '2014',
    title: 'Crimea Crisis, Belt & Road, Brexit & Indo-Pacific Pivot',
    summary:
      'Russia’s 2014 annexation of Crimea ended post-Cold War security cooperation with the G7/NATO, Britain voted to exit the EU (formalized 2020), and Indo-Pacific democracies revived the Quad and launched AUKUS (2021).',
    borderShiftSummary:
      'Montenegro (2017) and North Macedonia (2020) join NATO; India and Pakistan join the SCO (2017); the United Kingdom exits the EU in 2020 while co-founding AUKUS in 2021.',
    focusCoordinates: [48, 34],
    focusScale: 1.6,
    globeScale: 1.35,
    frontierLines: [],
    events: [
      {
        id: 'crimea-g8-2014',
        year: 2014,
        dateLabel: 'Mar 2014',
        title: 'Crimea Annexation & G8 Suspension',
        location: 'Black Sea / Crimea',
        coordinates: [34.1, 45.0],
        category: 'Crisis',
        summary:
          'Triggered Western sanctions, NATO Forward Presence in the Baltics, and suspension of Russia from the G8.',
      },
      {
        id: 'fortaleza-ndb-2014',
        year: 2014,
        dateLabel: 'Jul 2014',
        title: 'BRICS New Development Bank Treaty',
        location: 'Fortaleza, Brazil',
        coordinates: [-38.52, -3.73],
        category: 'Treaty',
        summary:
          'Brazil, Russia, India, China, and South Africa created multilateral development financing outside Bretton Woods.',
      },
      {
        id: 'brexit-aukus-2020',
        year: 2020,
        dateLabel: '2020-2021',
        title: 'UK Exits EU & Co-Founds AUKUS',
        location: 'London / Canberra',
        coordinates: [-0.12, 51.5],
        category: 'Border Shift',
        summary:
          'Britain departed the EU Single Market while deepening Indo-Pacific naval and submarine integration via AUKUS.',
      },
    ],
  },
  {
    id: 'multipolar-2026',
    year: 2026,
    endYear: 2026,
    eraLabel: 'Contemporary Multipolarity (2022-2026)',
    shortLabel: '2026',
    title: 'Nordic NATO Enlargement, BRICS+ & Multi-Aligned Swing Powers',
    summary:
      'Russia’s 2022 full-scale invasion of Ukraine prompted historic Nordic accession to NATO (Finland 2023, Sweden 2024), while BRICS+ expanded to ten emerging powers and Global South states practiced strategic multi-alignment.',
    borderShiftSummary:
      'NATO reaches 32 allies across the Nordic-Baltic theater; BRICS+ incorporates Egypt, Ethiopia, Iran, UAE, and Indonesia; Iran and Belarus join the SCO; Bolivia ratifies Mercosur.',
    focusCoordinates: null,
    focusScale: 1,
    globeScale: 1,
    frontierLines: [
      {
        id: 'eastern-flank-2026',
        label: 'NATO-Russia / Belarus Eastern Flank',
        style: 'frontline',
        color: '#991B1B',
        coordinates: [
          [28.9, 69.5],
          [30.0, 64.5],
          [27.8, 60.5],
          [28.2, 57.8],
          [26.6, 55.7],
          [23.6, 52.1],
        ],
      },
    ],
    events: [
      {
        id: 'nordic-nato-2024',
        year: 2024,
        dateLabel: '2023-2024',
        title: 'Finland & Sweden Accede to NATO',
        location: 'Helsinki & Stockholm',
        coordinates: [18.06, 59.33],
        category: 'Treaty',
        summary:
          'Ended decades of military non-alignment, uniting Nordic defense planning and Baltic Sea maritime security.',
      },
      {
        id: 'brics-plus-2025',
        year: 2025,
        dateLabel: '2024-2025',
        title: 'BRICS+ Ten-Nation Expansion',
        location: 'Johannesburg / Kazan',
        coordinates: [28.04, -26.2],
        category: 'Summit',
        summary:
          'Egypt, Ethiopia, Iran, UAE, and Indonesia joined founding BRICS powers, spanning key energy and maritime corridors.',
      },
      {
        id: 'indo-pacific-chokepoints-2026',
        year: 2026,
        dateLabel: '2025-2026',
        title: 'Indo-Pacific Deterrence & Supply Corridors',
        location: 'Luzon & Taiwan Strait',
        coordinates: [120.5, 22.8],
        category: 'Crisis',
        summary:
          'Quad, AUKUS, and trilateral US-Japan-ROK defense ties intersect with semiconductor and maritime trade arteries.',
      },
    ],
  },
];

// Historical constituent & accession tables (ISO-3166 numeric IDs matching countries.ts)

export const USSR_CORE_IDS = [
  '643', '804', '112', '268', '051', '031', '398', '860', '795', '417', '762',
];
export const USSR_1940_ANNEXED_IDS = ['233', '428', '440', '498'];

export const WWI_ENTENTE_CORE_IDS = [
  '826', '250', '643', '804', '112', '233', '428', '440', '268', '051', '031',
  '398', '860', '795', '417', '762', '498', '246', '056', '688', '499', '392',
  '380', '620', '642', '300', '840', '124', '036', '554', '710', '076', '156',
];

export const WWI_CENTRAL_POWERS_IDS = [
  '276', '040', '348', '203', '703', '191', '705', '070', '100', '792', '368',
  '760', '400', '422', '275', '376',
];

export const WWII_ALLIED_IDS = [
  '840', '826', '643', '804', '112', '268', '051', '031', '398', '860', '795',
  '417', '762', '156', '124', '036', '554', '710', '356', '586', '050', '104',
  '144', '076', '484', '192', '170', '862', '604', '188', '591', '214', '332',
  '320', '340', '558', '222', '231', '430', '364', '368', '496',
];

export const WWII_AXIS_AND_OCCUPIED_IDS = [
  '276', '380', '392', '040', '348', '642', '100', '246', '703', '203', '616',
  '250', '056', '528', '442', '208', '578', '688', '191', '705', '070', '499',
  '807', '300', '008', '233', '428', '440', '434', '788', '408', '410', '158',
  '764', '704', '418', '116', '458', '702', '360', '608',
];

// NATO exact accession years
export const NATO_ACCESSION_YEAR: Record<string, number> = {
  '056': 1949, // Belgium
  '124': 1949, // Canada
  '208': 1949, // Denmark
  '250': 1949, // France
  '352': 1949, // Iceland
  '380': 1949, // Italy
  '442': 1949, // Luxembourg
  '528': 1949, // Netherlands
  '578': 1949, // Norway
  '620': 1949, // Portugal
  '826': 1949, // United Kingdom
  '840': 1949, // United States
  '300': 1952, // Greece
  '792': 1952, // Turkey
  '276': 1955, // Germany (West Germany 1955, unified 1990)
  '724': 1982, // Spain
  '203': 1999, // Czechia
  '348': 1999, // Hungary
  '616': 1999, // Poland
  '100': 2004, // Bulgaria
  '233': 2004, // Estonia
  '428': 2004, // Latvia
  '440': 2004, // Lithuania
  '642': 2004, // Romania
  '703': 2004, // Slovakia
  '705': 2004, // Slovenia
  '008': 2009, // Albania
  '191': 2009, // Croatia
  '499': 2017, // Montenegro
  '807': 2020, // North Macedonia
  '246': 2023, // Finland
  '752': 2024, // Sweden
};

// EEC / EU accession & exit years
export const EU_ACCESSION_RANGE: Record<string, [number, number]> = {
  '056': [1957, 9999],
  '250': [1957, 9999],
  '276': [1957, 9999],
  '380': [1957, 9999],
  '442': [1957, 9999],
  '528': [1957, 9999],
  '208': [1973, 9999],
  '372': [1973, 9999],
  '826': [1973, 2019], // UK exited Jan 2020
  '300': [1981, 9999],
  '620': [1986, 9999],
  '724': [1986, 9999],
  '040': [1995, 9999],
  '246': [1995, 9999],
  '752': [1995, 9999],
  '196': [2004, 9999],
  '203': [2004, 9999],
  '233': [2004, 9999],
  '348': [2004, 9999],
  '428': [2004, 9999],
  '440': [2004, 9999],
  '470': [2004, 9999],
  '616': [2004, 9999],
  '703': [2004, 9999],
  '705': [2004, 9999],
  '100': [2007, 9999],
  '642': [2007, 9999],
  '191': [2013, 9999],
};

// Warsaw Pact & Soviet Satellite years (1946 satellite alignment -> 1955 formal treaty -> 1989 revolutions)
export const WARSAW_SATELLITE_END_YEAR: Record<string, number> = {
  '616': 1988, // Poland (1989 June transition)
  '348': 1988, // Hungary
  '203': 1988, // Czechoslovakia
  '703': 1988,
  '100': 1988, // Bulgaria
  '642': 1988, // Romania
  '008': 1961, // Albania split with USSR in 1961 (formally withdrew 1968)
};

// Bilateral US Pacific / Western Allies during Cold War & Post-Cold War
export const WESTERN_BILATERAL_ALLY_YEAR: Record<string, number> = {
  '036': 1951, // Australia (ANZUS)
  '554': 1951, // New Zealand (ANZUS)
  '608': 1951, // Philippines (MDT)
  '392': 1951, // Japan (US-Japan Security Treaty)
  '410': 1953, // South Korea (ROK-US MDT)
  '158': 1954, // Taiwan
  '764': 1954, // Thailand (Manila Pact)
  '376': 1962, // Israel
};

// BRICS+ exact accession years
export const BRICS_ACCESSION_YEAR: Record<string, number> = {
  '076': 2009, // Brazil
  '643': 2009, // Russia
  '356': 2009, // India
  '156': 2009, // China
  '710': 2010, // South Africa
  '818': 2024, // Egypt
  '231': 2024, // Ethiopia
  '364': 2024, // Iran
  '784': 2024, // UAE
  '360': 2025, // Indonesia
};

// SCO exact accession years
export const SCO_ACCESSION_YEAR: Record<string, number> = {
  '156': 2001,
  '643': 2001,
  '398': 2001,
  '417': 2001,
  '762': 2001,
  '860': 2001,
  '356': 2017,
  '586': 2017,
  '364': 2023,
  '112': 2024,
};

// CIS / CSTO post-Soviet security framework (Dec 1991 Belavezha/Alma-Ata CIS -> May 1992 Tashkent CSTO)
export const CSTO_RANGE: Record<string, [number, number]> = {
  '643': [1991, 9999],
  '112': [1991, 9999],
  '051': [1991, 9999],
  '398': [1991, 9999],
  '417': [1991, 9999],
  '762': [1991, 9999],
  '860': [1991, 2012],
  '031': [1993, 1999],
  '268': [1993, 1999],
};

// ASEAN exact accession years
export const ASEAN_ACCESSION_YEAR: Record<string, number> = {
  '360': 1967,
  '458': 1967,
  '608': 1967,
  '702': 1967,
  '764': 1967,
  '096': 1984,
  '704': 1995,
  '418': 1997,
  '104': 1997,
  '116': 1999,
  '626': 2025,
};

// Mercosur exact accession years
export const MERCOSUR_ACCESSION_YEAR: Record<string, number> = {
  '076': 1991,
  '032': 1991,
  '858': 1991,
  '600': 1991,
  '862': 2012, // Suspended 2016
  '068': 2024,
};

// Decolonization / Sovereign Independence Years for Colonies & Mandates (post-1914)
export const SOVEREIGN_INDEPENDENCE_YEAR: Record<string, number> = {
  '818': 1922, // Egypt
  '368': 1932, // Iraq
  '682': 1932, // Saudi Arabia unified
  '422': 1943, // Lebanon
  '760': 1946, // Syria
  '400': 1946, // Jordan
  '608': 1946, // Philippines
  '356': 1947, // India
  '586': 1947, // Pakistan
  '050': 1947, // East Pakistan (1947) -> Bangladesh (1971)
  '104': 1948, // Myanmar
  '144': 1948, // Sri Lanka
  '376': 1948, // Israel
  '410': 1948, // South Korea
  '408': 1948, // North Korea
  '360': 1949, // Indonesia
  '434': 1951, // Libya
  '116': 1953, // Cambodia
  '418': 1953, // Laos
  '704': 1954, // Vietnam
  '504': 1956, // Morocco
  '788': 1956, // Tunisia
  '729': 1956, // Sudan
  '288': 1957, // Ghana
  '458': 1957, // Malaya / Malaysia
  '324': 1958, // Guinea
  // 1960: "Year of Africa" + Cyprus
  '120': 1960,
  '686': 1960,
  '768': 1960,
  '466': 1960,
  '450': 1960,
  '180': 1960,
  '706': 1960,
  '204': 1960,
  '562': 1960,
  '854': 1960,
  '384': 1960,
  '148': 1960,
  '140': 1960,
  '178': 1960,
  '196': 1960,
  '266': 1960,
  '566': 1960,
  '478': 1960,
  // 1961-1968 wave
  '694': 1961,
  '414': 1961,
  '834': 1961,
  '012': 1962, // Algeria
  '108': 1962,
  '646': 1962,
  '388': 1962,
  '780': 1962,
  '800': 1962,
  '404': 1963, // Kenya
  '454': 1964,
  '470': 1964,
  '894': 1964,
  '270': 1965,
  '702': 1965, // Singapore
  '328': 1966,
  '072': 1966,
  '426': 1966,
  '226': 1968,
  '748': 1968,
  // 1970s-1990s wave
  '242': 1970,
  '048': 1971,
  '634': 1971,
  '784': 1971,
  '044': 1973,
  '624': 1974,
  '508': 1975, // Mozambique
  '024': 1975, // Angola
  '598': 1975,
  '740': 1975,
  '262': 1977,
  '090': 1978,
  '548': 1980,
  '716': 1980, // Zimbabwe
  '084': 1981,
  '096': 1984,
  '516': 1990, // Namibia
  '232': 1993, // Eritrea
  '626': 2002, // Timor-Leste
  '728': 2011, // South Sudan
};
