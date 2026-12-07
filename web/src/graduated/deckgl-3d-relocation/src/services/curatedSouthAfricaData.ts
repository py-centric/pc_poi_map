/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { EnclaveConfig } from '../types.ts';

export const CAPE_TOWN_ENCLAVES: EnclaveConfig[] = [
  {
    name: 'Camps Bay',
    subLoc: 'Atlantic Seaboard & Twelve Apostles',
    exactLat: -33.9508,
    exactLng: 18.3778,
    street: '34 Victoria Road, Camps Bay',
    title: 'Ocean-View Modern Villa beneath the Twelve Apostles',
    priceCents: 1185000000n,
    beds: 4,
    baths: 3.5,
    sqft: 3150,
    type: 'Single Family',
    vibe: 'coastal-scenic',
    vibeLabel: 'Atlantic Sunsets, Palm Promenade & Mountain Views',
    vibeTags: ['AtlanticSeaboard', 'OceanViews', 'SunsetCafes', 'MountainTrails'],
    vibeDesc:
      'Sun-soaked coastal enclave framed by white-sand beaches and the dramatic Twelve Apostles peaks, with palm-lined cafes and quick Kloof Nek access into the City Bowl.',
    school: {
      name: 'Camps Bay High School',
      type: 'High',
      rating: 9.1,
      distanceWalkMins: 7,
      district: 'Western Cape Education Dept (Metro Central)',
      highlights: ['Oceanfront Campus', 'Strong Arts & Aquatics', 'High Matric Pass Rate'],
      lat: -33.9544,
      lng: 18.3812,
      address: 'Lower Kloof Road, Camps Bay, Cape Town'
    },
    transit: {
      name: 'MyCiTi Camps Bay Beachfront Stop (106/107)',
      lat: -33.9511,
      lng: 18.3782,
      walkMins: 3,
      address: 'Victoria Road, Camps Bay, Cape Town'
    },
    pois: [
      {
        name: 'MyCiTi Route 106/107 Express Stop',
        category: 'transit',
        lat: -33.9511,
        lng: 18.3782,
        walkMinutes: 3,
        distanceMeters: 210,
        description: 'Direct MyCiTi bus link over Kloof Nek into Cape Town CBD and V&A Waterfront',
        rating: 4.7
      },
      {
        name: 'Camps Bay Primary & High Campus',
        category: 'school',
        lat: -33.9544,
        lng: 18.3812,
        walkMinutes: 7,
        distanceMeters: 540,
        description: 'Renowned coastal public school with panoramic ocean sports fields',
        rating: 4.8
      },
      {
        name: 'Bootlegger Coffee Company Camps Bay',
        category: 'cafe',
        lat: -33.9503,
        lng: 18.3784,
        walkMinutes: 3,
        distanceMeters: 190,
        description: 'Signature Cape Town specialty coffeehouse overlooking the Atlantic palm strip',
        rating: 4.8
      },
      {
        name: 'Tidal Pool & Maiden’s Cove Trail',
        category: 'park',
        lat: -33.9465,
        lng: 18.3749,
        walkMinutes: 6,
        distanceMeters: 460,
        description: 'Scenic coastal boulders, tidal swimming pool, and sunset picnic lawns',
        rating: 4.9
      }
    ],
    realtor: {
      name: 'Thabo Mokoena',
      agency: 'Atlantic Seaboard Fine Homes',
      quote: 'Wake up to Table Mountain silhouettes and stroll three minutes to morning coffee by the ocean.'
    },
    hero: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80'
    ]
  },
  {
    name: 'Newlands',
    subLoc: 'Southern Suburbs & Table Mountain Forest',
    exactLat: -33.9735,
    exactLng: 18.4586,
    street: '19 Dean Street, Newlands',
    title: 'Leafy Heritage Family Residence near Newlands Forest',
    priceCents: 745000000n,
    beds: 4,
    baths: 3,
    sqft: 2860,
    type: 'Single Family',
    vibe: 'family-friendly',
    vibeLabel: 'Premier School Belt, Ancient Oaks & Forest Trails',
    vibeTags: ['TopSASchools', 'NewlandsForest', 'TreeLinedStreets', 'VillageCafes'],
    vibeDesc:
      'Cape Town’s greenest family sanctuary nestled against the eastern slopes of Table Mountain, celebrated for elite schools, leafy lanes, and immediate forest trailheads.',
    school: {
      name: 'SACS (South African College School)',
      type: 'High',
      rating: 9.8,
      distanceWalkMins: 6,
      district: 'Western Cape Premier School Belt',
      highlights: ['Founded 1829', 'Top Academic & Sports Heritage', 'Adjacent Junior & High Campuses'],
      lat: -33.9718,
      lng: 18.4534,
      address: 'Newlands Avenue, Newlands, Cape Town'
    },
    transit: {
      name: 'Newlands Metrorail & Claremont Interchange',
      lat: -33.9781,
      lng: 18.4659,
      walkMins: 8,
      address: 'Main Road, Newlands, Cape Town'
    },
    pois: [
      {
        name: 'SACS & Westerford School Precinct',
        category: 'school',
        lat: -33.9718,
        lng: 18.4534,
        walkMinutes: 6,
        distanceMeters: 480,
        description: 'South Africa’s most sought-after public and independent school cluster',
        rating: 4.9
      },
      {
        name: 'Newlands Forest & Kirstenbosch Contour Path',
        category: 'park',
        lat: -33.9704,
        lng: 18.4442,
        walkMinutes: 9,
        distanceMeters: 720,
        description: 'Shaded indigenous forest walking and trail-running sanctuary on Table Mountain',
        rating: 4.9
      },
      {
        name: 'Dean Street Artisan Roastery & Bakery',
        category: 'cafe',
        lat: -33.9731,
        lng: 18.4596,
        walkMinutes: 2,
        distanceMeters: 150,
        description: 'Neighborhood favorite for sourdough croissants, flat whites, and school-run chats',
        rating: 4.8
      },
      {
        name: 'Newlands Station & M3 Express Access',
        category: 'transit',
        lat: -33.9781,
        lng: 18.4659,
        walkMinutes: 8,
        distanceMeters: 640,
        description: 'Southern Line rail and rapid M3 highway link into Cape Town CBD',
        rating: 4.5
      }
    ],
    realtor: {
      name: 'Annelize van der Merwe',
      agency: 'Southern Suburbs Premier Properties',
      quote: 'Unbeatable walkability to SACS, Herschel, and Newlands Village cafés under century-old oaks.'
    },
    hero: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600573472550-8090b5e0745e?auto=format&fit=crop&w=1000&q=80'
    ]
  },
  {
    name: 'Sea Point',
    subLoc: 'Promenade & Regent Road',
    exactLat: -33.9181,
    exactLng: 18.3879,
    street: '88 Beach Road, Sea Point',
    title: 'Sunlit Promenade Apartment with Panoramic Sea Deck',
    priceCents: 549000000n,
    beds: 2,
    baths: 2,
    sqft: 1420,
    type: 'Condominium',
    vibe: 'urban-vibrant',
    vibeLabel: 'Ocean Promenade Living, Cafés & Walkable Energy',
    vibeTags: ['SeaPointPromenade', 'WalkableLifestyle', 'MyCiTiHub', 'SpecialtyCoffee'],
    vibeDesc:
      'High-energy coastal neighborhood anchored by the iconic Sea Point Promenade, Olympic pools, artisan bakeries, and 8-minute MyCiTi commutes to the V&A Waterfront.',
    school: {
      name: 'Reddam House Atlantic Seaboard',
      type: 'Private',
      rating: 9.4,
      distanceWalkMins: 9,
      district: 'Independent (IEB)',
      highlights: ['IEB Excellence', 'STEM & Performing Arts', 'Walkable from Beach Road'],
      lat: -33.9096,
      lng: 18.4041,
      address: 'Cavalcade Road, Green Point, Cape Town'
    },
    transit: {
      name: 'MyCiTi Sea Point Main Road Station (104/109)',
      lat: -33.9195,
      lng: 18.3894,
      walkMins: 2,
      address: 'Main Road, Sea Point, Cape Town'
    },
    pois: [
      {
        name: 'Sea Point Ocean Promenade & Pavilion',
        category: 'park',
        lat: -33.9173,
        lng: 18.3866,
        walkMinutes: 1,
        distanceMeters: 90,
        description: '7km oceanside running, cycling, and sunset-strolling promenade with saltwater pools',
        rating: 4.9
      },
      {
        name: 'MyCiTi Main Road Express Stop',
        category: 'transit',
        lat: -33.9195,
        lng: 18.3894,
        walkMinutes: 2,
        distanceMeters: 160,
        description: 'High-frequency rapid bus direct to V&A Waterfront and Civic Centre CBD',
        rating: 4.7
      },
      {
        name: 'Jarryds Espresso Bar & Eatery',
        category: 'cafe',
        lat: -33.9201,
        lng: 18.3879,
        walkMinutes: 3,
        distanceMeters: 220,
        description: 'Beloved Sea Point all-day brunch spot and third-wave espresso bar',
        rating: 4.8
      },
      {
        name: 'Mojo Market & Regent Grocer',
        category: 'grocery',
        lat: -33.9212,
        lng: 18.3874,
        walkMinutes: 4,
        distanceMeters: 310,
        description: 'Vibrant food hall, organic produce markets, and artisan delis open daily',
        rating: 4.7
      }
    ],
    realtor: {
      name: 'Lindiwe Ndlovu',
      agency: 'Cape Living Collective',
      quote: 'Step straight onto the Promenade for sunrise runs and reach the Waterfront in under ten minutes.'
    },
    hero: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1000&q=80'
    ]
  },
  {
    name: 'Tamboerskloof',
    subLoc: 'City Bowl & Lion’s Head Slopes',
    exactLat: -33.9296,
    exactLng: 18.4036,
    street: '14 Burnside Road, Tamboerskloof',
    title: 'Restored Victorian Townhome with Lion’s Head Backdrop',
    priceCents: 685000000n,
    beds: 3,
    baths: 2.5,
    sqft: 2140,
    type: 'Victorian',
    vibe: 'historic-victorian',
    vibeLabel: 'Heritage Verandahs, Kloof Street Cafés & Bowl Calm',
    vibeTags: ['CityBowl', 'VictorianHeritage', 'KloofStreet', 'WalkToCBD'],
    vibeDesc:
      'Sheltered residential pocket tucked beneath Lion’s Head and Signal Hill, pairing heritage broekie-lace architecture with a 5-minute walk to Kloof Street dining.',
    school: {
      name: 'Jan van Riebeeck Primary & High',
      type: 'Elementary',
      rating: 9.2,
      distanceWalkMins: 5,
      district: 'City Bowl Public Schools',
      highlights: ['Historic City Bowl Campus', 'Strong Academic & Culture Focus', 'Walkable School Run'],
      lat: -33.9325,
      lng: 18.4091,
      address: '129 Kloof Street, Gardens, Cape Town'
    },
    transit: {
      name: 'MyCiTi Kloof Street / Burnside Stop (101)',
      lat: -33.9301,
      lng: 18.4088,
      walkMins: 4,
      address: 'Kloof Street, Gardens, Cape Town'
    },
    pois: [
      {
        name: 'Our Local & Kloof Street Roasters',
        category: 'cafe',
        lat: -33.9312,
        lng: 18.4095,
        walkMinutes: 4,
        distanceMeters: 310,
        description: 'Plant-filled greenhouse café and specialty coffee row along Kloof Street',
        rating: 4.9
      },
      {
        name: 'Signal Hill & Lion’s Head Trailhead',
        category: 'park',
        lat: -33.9278,
        lng: 18.3965,
        walkMinutes: 7,
        distanceMeters: 540,
        description: 'Iconic sunrise hikes and panoramic City Bowl & Atlantic lookout points',
        rating: 4.9
      },
      {
        name: 'Jan van Riebeeck Campus',
        category: 'school',
        lat: -33.9325,
        lng: 18.4091,
        walkMinutes: 5,
        distanceMeters: 420,
        description: 'Top-performing City Bowl school nestled beneath Table Mountain',
        rating: 4.8
      },
      {
        name: 'MyCiTi Kloof Street Corridor',
        category: 'transit',
        lat: -33.9301,
        lng: 18.4088,
        walkMinutes: 4,
        distanceMeters: 290,
        description: '7-minute bus link into Cape Town CBD and Waterfront Silo District',
        rating: 4.6
      }
    ],
    realtor: {
      name: 'Pieter Botha',
      agency: 'City Bowl Heritage Realty',
      quote: 'Quiet mountain-side evenings with Kloof Street’s finest bakeries and bistros four blocks down.'
    },
    hero: 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80'
    ]
  },
  {
    name: 'Claremont Upper',
    subLoc: 'Cavendish & Bishops Belt',
    exactLat: -33.9825,
    exactLng: 18.4602,
    street: '26 Grove Avenue, Claremont Upper',
    title: 'Contemporary Garden Townhome Steps from Cavendish',
    priceCents: 595000000n,
    beds: 3,
    baths: 2.5,
    sqft: 2380,
    type: 'Townhome',
    vibe: 'family-friendly',
    vibeLabel: 'Walkable Village Square, Top Schools & Mountain Backdrop',
    vibeTags: ['ClaremontUpper', 'PremierSchools', 'CavendishSquare', 'FamilySafe'],
    vibeDesc:
      'Refined residential enclave offering effortless school runs to Herschel and Bishops, boutique shopping at Cavendish Square, and manicured parks like Arderne Gardens.',
    school: {
      name: 'Herschel Girls School',
      type: 'Private',
      rating: 9.8,
      distanceWalkMins: 5,
      district: 'Independent (Southern Suburbs)',
      highlights: ['Top National Matric Results', 'Music & Rowing Academy', '5-Minute Walk'],
      lat: -33.9844,
      lng: 18.4581,
      address: '21 Herschel Road, Claremont, Cape Town'
    },
    transit: {
      name: 'Claremont Public Transport Interchange & M3',
      lat: -33.9806,
      lng: 18.4671,
      walkMins: 6,
      address: 'Main Road, Claremont, Cape Town'
    },
    pois: [
      {
        name: 'Herschel Girls School',
        category: 'school',
        lat: -33.9844,
        lng: 18.4581,
        walkMinutes: 5,
        distanceMeters: 390,
        description: 'Nationally acclaimed independent girls school in Claremont Upper',
        rating: 4.9
      },
      {
        name: 'Arderne Gardens Botanical Park',
        category: 'park',
        lat: -33.9879,
        lng: 18.4648,
        walkMinutes: 8,
        distanceMeters: 620,
        description: 'Historic arboretum with towering figs, koi ponds, and shaded picnic lawns',
        rating: 4.8
      },
      {
        name: 'Starlings & Bootlegger Claremont',
        category: 'cafe',
        lat: -33.9818,
        lng: 18.4628,
        walkMinutes: 3,
        distanceMeters: 230,
        description: 'Leafy courtyard cafés and gourmet bakeries steps from Cavendish',
        rating: 4.8
      },
      {
        name: 'Claremont Rail & Jammie Shuttle Link',
        category: 'transit',
        lat: -33.9806,
        lng: 18.4671,
        walkMinutes: 6,
        distanceMeters: 480,
        description: 'Direct commuter rail and express bus links to UCT and Cape Town CBD',
        rating: 4.5
      }
    ],
    realtor: {
      name: 'Sarah-Jane Pillay',
      agency: 'Cape Southern Suburbs Estates',
      quote: 'A rare lock-up-and-go family sanctuary within five minutes of Herschel, Grove Primary, and Cavendish.'
    },
    hero: 'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80'
    ]
  },
  {
    name: 'Constantia',
    subLoc: 'Wine Valley & Greenbelts',
    exactLat: -34.0276,
    exactLng: 18.4265,
    street: '12 Hohenort Avenue, Constantia',
    title: 'Sun-Filled Winelands Homestead with Solar & Borehole',
    priceCents: 1095000000n,
    beds: 4,
    baths: 4,
    sqft: 3680,
    type: 'Single Family',
    vibe: 'quiet-scenic',
    vibeLabel: 'Historic Wine Estates, Greenbelt Trails & Tranquility',
    vibeTags: ['WineValley', 'GreenbeltTrails', 'HighSafety', 'SolarReady'],
    vibeDesc:
      'Prestigious leafy valley home to South Africa’s oldest wine estates, equestrian greenbelts, top-rated schools, and serene mountain views 20 minutes from the CBD.',
    school: {
      name: 'Reddam House Constantia',
      type: 'Private',
      rating: 9.6,
      distanceWalkMins: 8,
      district: 'Independent (IEB)',
      highlights: ['Expansive Green Campus', 'IEB Academic Distinctions', 'Equestrian & Aquatics'],
      lat: -34.0365,
      lng: 18.4314,
      address: 'Reddam Avenue, Tokai / Constantia, Cape Town'
    },
    transit: {
      name: 'M3 Constantia Main Road Express Ramp',
      lat: -34.0218,
      lng: 18.4451,
      walkMins: 6,
      address: 'Constantia Main Road, Cape Town'
    },
    pois: [
      {
        name: 'Alphen Trail & Constantia Greenbelt',
        category: 'park',
        lat: -34.0221,
        lng: 18.4328,
        walkMinutes: 4,
        distanceMeters: 310,
        description: 'Meandering riverside walking and dog-friendly greenbelt shaded by historic oaks',
        rating: 4.9
      },
      {
        name: 'Chardonnay Deli Constantia',
        category: 'cafe',
        lat: -34.0265,
        lng: 18.4292,
        walkMinutes: 4,
        distanceMeters: 290,
        description: 'Iconic farmstall café serving artisanal bread, harvest bowls, and valley coffee',
        rating: 4.9
      },
      {
        name: 'Reddam House Constantia',
        category: 'school',
        lat: -34.0365,
        lng: 18.4314,
        walkMinutes: 8,
        distanceMeters: 680,
        description: 'Leading private K-12 campus nestled in the Constantia valley',
        rating: 4.9
      },
      {
        name: 'Constantia Village Artisans & Grocer',
        category: 'grocery',
        lat: -34.0241,
        lng: 18.4408,
        walkMinutes: 6,
        distanceMeters: 520,
        description: 'Upscale village shopping with gourmet grocers, wine merchants, and bistros',
        rating: 4.8
      }
    ],
    realtor: {
      name: 'David Louw',
      agency: 'Constantia Valley Signature Estates',
      quote: 'Complete off-grid solar resilience, peaceful vineyard trails, and rapid M3 commutes to town.'
    },
    hero: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80'
    ]
  },
  {
    name: 'Green Point',
    subLoc: 'Urban Park & Waterfront Edge',
    exactLat: -33.9089,
    exactLng: 18.4067,
    street: '55 High Level Road, Green Point',
    title: 'Designer City-Edge Loft Overlooking Green Point Park',
    priceCents: 495000000n,
    beds: 2,
    baths: 2,
    sqft: 1510,
    type: 'Modern Loft',
    vibe: 'artisan-foodie',
    vibeLabel: 'Urban Park, Waterfront Walkability & Trendy Eateries',
    vibeTags: ['GreenPointPark', 'WalkToWaterfront', 'ArtisanDining', 'MyCiTiExpress'],
    vibeDesc:
      'Ultra-convenient coastal village wedged between Signal Hill, the V&A Waterfront, and Green Point Urban Park, buzzing with specialty cafés and fitness studios.',
    school: {
      name: 'Reddam House Atlantic Seaboard',
      type: 'Private',
      rating: 9.4,
      distanceWalkMins: 4,
      district: 'Independent (IEB)',
      highlights: ['Steps from Home', 'Modern STEAM Labs', 'Strong Community'],
      lat: -33.9096,
      lng: 18.4041,
      address: 'Cavalcade Road, Green Point, Cape Town'
    },
    transit: {
      name: 'MyCiTi Stadium & Waterfront Station (T01)',
      lat: -33.9052,
      lng: 18.4105,
      walkMins: 4,
      address: 'Granger Bay Blvd, Green Point, Cape Town'
    },
    pois: [
      {
        name: 'Green Point Urban Park & Biodiversity Garden',
        category: 'park',
        lat: -33.9054,
        lng: 18.4055,
        walkMinutes: 4,
        distanceMeters: 320,
        description: 'Lush manicured parklands, outdoor gyms, fynbos gardens, and children’s play parks',
        rating: 4.9
      },
      {
        name: 'Jason Bakery & Giovanni’s Deli',
        category: 'cafe',
        lat: -33.9102,
        lng: 18.4085,
        walkMinutes: 3,
        distanceMeters: 210,
        description: 'Legendary Cape Town espresso bar, artisanal pastries, and Italian gourmet deli',
        rating: 4.9
      },
      {
        name: 'MyCiTi T01 Trunk Station',
        category: 'transit',
        lat: -33.9052,
        lng: 18.4105,
        walkMinutes: 4,
        distanceMeters: 340,
        description: 'Direct trunk route linking V&A Waterfront, CBD, and Century City',
        rating: 4.7
      },
      {
        name: 'Reddam House Atlantic Seaboard',
        category: 'school',
        lat: -33.9096,
        lng: 18.4041,
        walkMinutes: 4,
        distanceMeters: 280,
        description: 'Premier Atlantic Seaboard private school campus',
        rating: 4.8
      }
    ],
    realtor: {
      name: 'Sipho Dlamini',
      agency: 'Waterfront & Bowl Modern Realty',
      quote: 'Walk ten minutes to the Silo District for work and spend weekends jogging Green Point Park.'
    },
    hero: 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1000&q=80'
    ]
  },
  {
    name: 'Woodstock',
    subLoc: 'Old Biscuit Mill & Creative District',
    exactLat: -33.9271,
    exactLng: 18.4562,
    street: '104 Albert Road, Woodstock',
    title: 'Industrial-Chic Creative Loft with Mountain Terrace',
    priceCents: 345000000n,
    beds: 2,
    baths: 2,
    sqft: 1340,
    type: 'Modern Loft',
    vibe: 'artisan-trendy',
    vibeLabel: 'Design Studios, Craft Roasteries & Saturday Markets',
    vibeTags: ['OldBiscuitMill', 'DesignDistrict', 'TechStartups', 'RapidCBDLink'],
    vibeDesc:
      'Cape Town’s creative and tech-startup hub anchored by The Old Biscuit Mill, contemporary art galleries, specialty coffee roasteries, and 6-minute commutes into the CBD.',
    school: {
      name: 'Mountain Road Primary & UCT Precinct',
      type: 'Elementary',
      rating: 8.4,
      distanceWalkMins: 7,
      district: 'Metro Central',
      highlights: ['Creative Arts Focus', 'Close to UCT Campus', 'Neighborhood Community'],
      lat: -33.9308,
      lng: 18.4508,
      address: 'Mountain Road, Woodstock, Cape Town'
    },
    transit: {
      name: 'MyCiTi Woodstock & Salt River Rail Hub',
      lat: -33.9261,
      lng: 18.4585,
      walkMins: 3,
      address: 'Albert Road, Woodstock, Cape Town'
    },
    pois: [
      {
        name: 'The Old Biscuit Mill & Neighbourgoods Market',
        category: 'cafe',
        lat: -33.9274,
        lng: 18.4573,
        walkMinutes: 2,
        distanceMeters: 160,
        description: 'World-famous weekend artisan food market, Espresso Lab roastery, and design boutiques',
        rating: 4.9
      },
      {
        name: 'MyCiTi Albert Road Stop (102/261)',
        category: 'transit',
        lat: -33.9261,
        lng: 18.4585,
        walkMinutes: 3,
        distanceMeters: 210,
        description: 'Rapid transit directly into Cape Town Civic Centre and Century City',
        rating: 4.6
      },
      {
        name: 'Trafalgar Park & Heritage Pools',
        category: 'park',
        lat: -33.9296,
        lng: 18.4418,
        walkMinutes: 8,
        distanceMeters: 680,
        description: 'Historic public park lawns and shaded walkways overlooking Devil’s Peak',
        rating: 4.5
      },
      {
        name: 'Woodstock Exchange Tech & Co-Work',
        category: 'grocery',
        lat: -33.9268,
        lng: 18.4465,
        walkMinutes: 5,
        distanceMeters: 420,
        description: 'Creative studios, organic markets, and independent South African designers',
        rating: 4.7
      }
    ],
    realtor: {
      name: 'Kagiso Mahlangu',
      agency: 'Cape Urban Lofts',
      quote: 'Double-volume brick loft with Devil’s Peak views, two minutes from Espresso Lab and The Old Biscuit Mill.'
    },
    hero: 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=80'
    ]
  }
];

export const JOHANNESBURG_ENCLAVES: EnclaveConfig[] = [
  {
    name: 'Rosebank',
    subLoc: 'Gautrain Precinct & Keyes Art Mile',
    exactLat: -26.1467,
    exactLng: 28.0416,
    street: '22 Cradock Avenue, Rosebank',
    title: 'Walkable Luxury Apartment on Keyes Art Mile',
    priceCents: 385000000n,
    beds: 2,
    baths: 2,
    sqft: 1380,
    type: 'Condominium',
    vibe: 'transit-connected',
    vibeLabel: 'Gautrain Connectivity, Art Galleries & Café Culture',
    vibeTags: ['GautrainStation', 'KeyesArtMile', 'WalkableJoburg', 'FatherCoffee'],
    vibeDesc:
      'Johannesburg’s most walkable cosmopolitan node, anchored by the Rosebank Gautrain Station (4 mins to Sandton, 15 mins to OR Tambo) and galleries along Keyes Art Mile.',
    school: {
      name: 'Kingsmead College',
      type: 'Private',
      rating: 9.7,
      distanceWalkMins: 7,
      district: 'Independent (IEB)',
      highlights: ['Premier IEB Academics', 'Music & Debating Excellence', 'Leafy Melrose Campus'],
      lat: -26.1419,
      lng: 28.0468,
      address: '132 Oxford Road, Melrose, Johannesburg'
    },
    transit: {
      name: 'Rosebank Gautrain Station',
      lat: -26.1462,
      lng: 28.0437,
      walkMins: 3,
      address: 'Oxford Road, Rosebank, Johannesburg'
    },
    pois: [
      {
        name: 'Rosebank Gautrain Station',
        category: 'transit',
        lat: -26.1462,
        lng: 28.0437,
        walkMinutes: 3,
        distanceMeters: 220,
        description: 'High-speed rail direct to Sandton CBD (4 mins), Pretoria, and OR Tambo Airport',
        rating: 4.8
      },
      {
        name: 'Father Coffee & The Zone Rosebank',
        category: 'cafe',
        lat: -26.1456,
        lng: 28.0409,
        walkMinutes: 2,
        distanceMeters: 140,
        description: 'South Africa’s flagship specialty coffee roaster and sourdough bakery',
        rating: 4.9
      },
      {
        name: 'Kingsmead College',
        category: 'school',
        lat: -26.1419,
        lng: 28.0468,
        walkMinutes: 7,
        distanceMeters: 580,
        description: 'Historic top-ranked independent school under jacaranda-lined streets',
        rating: 4.9
      },
      {
        name: 'Zoo Lake & Parkview Greenbelt',
        category: 'park',
        lat: -26.1578,
        lng: 28.0315,
        walkMinutes: 11,
        distanceMeters: 920,
        description: 'Beloved lakeside lawns, rowing boats, and weekend picnic trails',
        rating: 4.7
      }
    ],
    realtor: {
      name: 'Lerato Khumalo',
      agency: 'Joburg Northern Suburbs Collective',
      quote: 'Leave the car in the basement - Gautrain to Sandton takes four minutes and Father Coffee is downstairs.'
    },
    hero: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=80'
    ]
  },
  {
    name: 'Parkhurst',
    subLoc: '4th Avenue Café Strip',
    exactLat: -26.1384,
    exactLng: 28.0156,
    street: '38 4th Avenue, Parkhurst',
    title: 'Renovated Jacaranda-Lined Home on 4th Avenue',
    priceCents: 465000000n,
    beds: 3,
    baths: 2.5,
    sqft: 2180,
    type: 'Single Family',
    vibe: 'artisan-foodie',
    vibeLabel: 'Sidewalk Bistros, Jacaranda Avenues & Village Spirit',
    vibeTags: ['4thAvenueStrip', 'JacarandaCanopy', 'DogFriendlyParks', 'SolarInverter'],
    vibeDesc:
      'Johannesburg’s beloved village high street lined with sidewalk cafés, antique boutiques, and lush parks, just 10 minutes from Sandton and Rosebank.',
    school: {
      name: 'Parkhurst Primary & St Teresa’s',
      type: 'Elementary',
      rating: 9.1,
      distanceWalkMins: 5,
      district: 'Johannesburg North Parks',
      highlights: ['Strong Community PTA', 'Walkable Neighborhood School', 'Top Feeder to Parktown High'],
      lat: -26.1362,
      lng: 28.0142,
      address: '6th Avenue, Parkhurst, Johannesburg'
    },
    transit: {
      name: 'Rosebank Gautrain Feeder Bus (4th Ave)',
      lat: -26.1388,
      lng: 28.0169,
      walkMins: 2,
      address: '4th Avenue, Parkhurst, Johannesburg'
    },
    pois: [
      {
        name: 'Espresso Café & 4th Avenue Bistro Row',
        category: 'cafe',
        lat: -26.1381,
        lng: 28.0161,
        walkMinutes: 2,
        distanceMeters: 150,
        description: 'Iconic outdoor pavement dining and artisan coffee culture',
        rating: 4.8
      },
      {
        name: 'Verity Park & Delta Park Trail',
        category: 'park',
        lat: -26.1332,
        lng: 28.0112,
        walkMinutes: 5,
        distanceMeters: 420,
        description: 'Expansive greenbelt for trail running, birdwatching, and family picnics',
        rating: 4.8
      },
      {
        name: 'Parkhurst Primary School',
        category: 'school',
        lat: -26.1362,
        lng: 28.0142,
        walkMinutes: 5,
        distanceMeters: 360,
        description: 'Vibrant local neighborhood primary school in the Parks',
        rating: 4.7
      },
      {
        name: 'Gautrain Bus Link to Rosebank & Sandton',
        category: 'transit',
        lat: -26.1388,
        lng: 28.0169,
        walkMinutes: 2,
        distanceMeters: 170,
        description: 'Direct shuttle connecting into Rosebank Gautrain Station in 7 minutes',
        rating: 4.6
      }
    ],
    realtor: {
      name: 'Willem Pretorius',
      agency: 'The Parks Boutique Realty',
      quote: 'Full hybrid solar backup, gleaming parquet floors, and Joburg’s friendliest café village at your gate.'
    },
    hero: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80'
    ]
  },
  {
    name: 'Morningside Sandton',
    subLoc: 'Sandton Financial Core & Redhill Belt',
    exactLat: -26.0882,
    exactLng: 28.0598,
    street: '18 Rivonia Road, Morningside, Sandton',
    title: 'Secure Cluster Estate Minutes from Sandton City',
    priceCents: 625000000n,
    beds: 4,
    baths: 3.5,
    sqft: 3240,
    type: 'Single Family',
    vibe: 'family-friendly',
    vibeLabel: '24/7 Estate Security, Elite Schools & Sandton Proximity',
    vibeTags: ['SandtonCore', 'HighSafety', 'TopIEBSchools', 'SolarBackup'],
    vibeDesc:
      'High-security tree-lined Sandton enclave prized by executive families for 24-hour guarded estates, Crawford & Redhill schools, and 6-minute drives to Sandton’s financial hub.',
    school: {
      name: 'Redhill School & Crawford International Sandton',
      type: 'Private',
      rating: 9.7,
      distanceWalkMins: 6,
      district: 'Independent (IB & IEB)',
      highlights: ['IB Diploma & IEB Excellence', 'State-of-the-Art Innovation Lab', 'Top Sports'],
      lat: -26.0854,
      lng: 28.0574,
      address: '20 Summit Road, Morningside, Sandton'
    },
    transit: {
      name: 'Sandton Gautrain Station',
      lat: -26.1086,
      lng: 28.0569,
      walkMins: 12,
      address: 'West Street & Rivonia Road, Sandton'
    },
    pois: [
      {
        name: 'Redhill School Campus',
        category: 'school',
        lat: -26.0854,
        lng: 28.0574,
        walkMinutes: 6,
        distanceMeters: 480,
        description: 'Internationally acclaimed IB & IEB school in the heart of Morningside',
        rating: 4.9
      },
      {
        name: 'Tashas & Morningside Shopping Centre',
        category: 'cafe',
        lat: -26.0908,
        lng: 28.0581,
        walkMinutes: 4,
        distanceMeters: 310,
        description: 'Upscale boutique bistro, specialty coffee, and gourmet grocery hub',
        rating: 4.8
      },
      {
        name: 'Mushroom Farm Park Sandton',
        category: 'park',
        lat: -26.1021,
        lng: 28.0578,
        walkMinutes: 10,
        distanceMeters: 850,
        description: 'Manicured urban park with duck ponds, walking tracks, and family play zones',
        rating: 4.7
      },
      {
        name: 'Sandton Gautrain Station Hub',
        category: 'transit',
        lat: -26.1086,
        lng: 28.0569,
        walkMinutes: 12,
        distanceMeters: 1050,
        description: 'Rapid rail to OR Tambo International Airport (15 mins) and Pretoria',
        rating: 4.8
      }
    ],
    realtor: {
      name: 'Nomsa Sithole',
      agency: 'Sandton Signature Estates',
      quote: 'Effortless five-minute school drop-offs at Redhill and seamless commutes to Sandton financial towers.'
    },
    hero: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1000&q=80'
    ]
  },
  {
    name: 'Bryanston',
    subLoc: 'Sloane Precinct & St Stithians Belt',
    exactLat: -26.0596,
    exactLng: 28.0218,
    street: '44 Ballyclare Drive, Bryanston',
    title: 'Architectural Glass Pavilion in Boomed Enclave',
    priceCents: 785000000n,
    beds: 4,
    baths: 4,
    sqft: 3850,
    type: 'Single Family',
    vibe: 'leafy-suburban',
    vibeLabel: 'Spacious Estates, Organic Markets & Top Campuses',
    vibeTags: ['BryanstonOrganicMarket', 'StStithians', 'BoomedSecurity', 'SolarEstate'],
    vibeDesc:
      'Expansive leafy suburb offering generous gardens, organic markets, top private colleges, and rapid access to Sandton, Fourways, and the N1 corporate corridor.',
    school: {
      name: 'St Stithians College',
      type: 'Private',
      rating: 9.8,
      distanceWalkMins: 8,
      district: 'Independent (IEB)',
      highlights: ['105-Hectare Campus', 'Top Academic & Sporting Legacy', 'Boys & Girls Colleges'],
      lat: -26.0772,
      lng: 28.0124,
      address: '40 Peter Place, Lyme Park, Bryanston'
    },
    transit: {
      name: 'Gautrain Bus Bryanston-Sandton Express',
      lat: -26.0612,
      lng: 28.0251,
      walkMins: 4,
      address: 'William Nicol / Winnie Mandela Dr, Bryanston'
    },
    pois: [
      {
        name: 'Bryanston Organic & Natural Market',
        category: 'grocery',
        lat: -26.0652,
        lng: 28.0241,
        walkMinutes: 6,
        distanceMeters: 480,
        description: 'Johannesburg’s original open-air organic market with local bakers and artisans',
        rating: 4.8
      },
      {
        name: 'St Stithians College',
        category: 'school',
        lat: -26.0772,
        lng: 28.0124,
        walkMinutes: 8,
        distanceMeters: 720,
        description: 'Premier South African independent campus with world-class sports and academics',
        rating: 4.9
      },
      {
        name: 'Hobart Grove Café & Bakery',
        category: 'cafe',
        lat: -26.0604,
        lng: 28.0256,
        walkMinutes: 4,
        distanceMeters: 310,
        description: 'Neighborhood coffee terrace and artisanal deli under mature trees',
        rating: 4.7
      },
      {
        name: 'Braamfontein Spruit Cycling Trail',
        category: 'park',
        lat: -26.0688,
        lng: 28.0294,
        walkMinutes: 7,
        distanceMeters: 590,
        description: 'Popular riverside mountain biking and morning walking corridor',
        rating: 4.7
      }
    ],
    realtor: {
      name: 'Johan van Niekerk',
      agency: 'Bryanston Prime Living',
      quote: 'Resort-style garden privacy with 12kW solar backup and seamless access to Sandton’s corporate nodes.'
    },
    hero: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80'
    ]
  },
  {
    name: 'Waterkloof',
    subLoc: 'Pretoria Diplomatic Ridge',
    exactLat: -25.7804,
    exactLng: 28.2392,
    street: '19 Albert Street, Waterkloof, Pretoria',
    title: 'Jacaranda Ridge Villa with Panoramic Pretoria Views',
    priceCents: 695000000n,
    beds: 4,
    baths: 3.5,
    sqft: 3520,
    type: 'Single Family',
    vibe: 'quiet-scenic',
    vibeLabel: 'Diplomatic Security, Purple Jacarandas & Ridge Views',
    vibeTags: ['DiplomaticBelt', 'JacarandaCity', 'HighSafety', 'GolfClubAccess'],
    vibeDesc:
      'Pretoria’s premier embassy-lined hilltop enclave featuring sweeping city vistas, top-tier schools, Pretoria Country Club fairways, and quick access to Menlyn & Hatfield Gautrain.',
    school: {
      name: 'Pretoria Boys High & Waterkloof House Prep',
      type: 'High',
      rating: 9.6,
      distanceWalkMins: 8,
      district: 'Tshwane Premier School Belt',
      highlights: ['Historic Heritage Campus', 'Top Academic & Rugby Legacy', 'Close to UP'],
      lat: -25.7641,
      lng: 28.2254,
      address: '251 Roper Street, Brooklyn, Pretoria'
    },
    transit: {
      name: 'Hatfield Gautrain Station Link',
      lat: -25.7478,
      lng: 28.2381,
      walkMins: 12,
      address: 'Grosvenor Street, Hatfield, Pretoria'
    },
    pois: [
      {
        name: 'Pretoria Country Club & Greenbelt',
        category: 'park',
        lat: -25.7862,
        lng: 28.2481,
        walkMinutes: 5,
        distanceMeters: 420,
        description: 'Championship golf greens, tennis courts, and tranquil lakeside dining',
        rating: 4.8
      },
      {
        name: 'The Village Hazelwood Bistro Hub',
        category: 'cafe',
        lat: -25.7745,
        lng: 28.2528,
        walkMinutes: 7,
        distanceMeters: 610,
        description: 'Pretoria’s liveliest culinary village with artisan coffee and wine bars',
        rating: 4.9
      },
      {
        name: 'Waterkloof House Preparatory School',
        category: 'school',
        lat: -25.7731,
        lng: 28.2356,
        walkMinutes: 6,
        distanceMeters: 490,
        description: 'Distinguished independent preparatory school in the heart of Waterkloof',
        rating: 4.9
      },
      {
        name: 'Brooklyn Mall & Menlyn Maine Link',
        category: 'grocery',
        lat: -25.7712,
        lng: 28.2368,
        walkMinutes: 7,
        distanceMeters: 560,
        description: 'Upscale retail, organic markets, and cinemas minutes away',
        rating: 4.7
      }
    ],
    realtor: {
      name: 'Zanele Mthembu',
      agency: 'Tshwane Diplomatic Homes',
      quote: 'Embassy-grade serenity under purple jacarandas with rapid commutes to Menlyn Maine and Hatfield Gautrain.'
    },
    hero: 'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600573472550-8090b5e0745e?auto=format&fit=crop&w=1000&q=80'
    ]
  }
];

export const DURBAN_ENCLAVES: EnclaveConfig[] = [
  {
    name: 'Umhlanga Rocks',
    subLoc: 'Lighthouse Promenade & Indian Ocean',
    exactLat: -29.7279,
    exactLng: 31.0846,
    street: '24 Lagoon Drive, Umhlanga Rocks',
    title: 'Subtropical Oceanfront Residence near Umhlanga Pier',
    priceCents: 645000000n,
    beds: 3,
    baths: 3,
    sqft: 2450,
    type: 'Condominium',
    vibe: 'coastal-scenic',
    vibeLabel: 'Warm Indian Ocean Beaches, Promenade & Ridge Hubs',
    vibeTags: ['UmhlangaPromenade', 'WarmIndianOcean', 'GatewayHub', 'HighSafety'],
    vibeDesc:
      'KwaZulu-Natal’s premier coastal resort suburb pairing warm year-round beach swims, vibrant village restaurants, and 5-minute drives to Umhlanga Ridge corporate campuses.',
    school: {
      name: 'Reddam House Umhlanga',
      type: 'Private',
      rating: 9.5,
      distanceWalkMins: 8,
      district: 'Independent (IEB)',
      highlights: ['Coastal Innovation Campus', 'Strong Swimming & Academics', '100% IEB Pass Rate'],
      lat: -29.7192,
      lng: 31.0724,
      address: '100 Prestondale Road, Umhlanga'
    },
    transit: {
      name: 'Umhlanga Ridge M4 & King Shaka Airport Link',
      lat: -29.7261,
      lng: 31.0698,
      walkMins: 5,
      address: 'Umhlanga Rocks Drive, Umhlanga'
    },
    pois: [
      {
        name: 'Umhlanga Whalebone Pier & Promenade',
        category: 'park',
        lat: -29.7268,
        lng: 31.0894,
        walkMinutes: 3,
        distanceMeters: 240,
        description: 'Iconic oceanfront boardwalk, lighthouse beach, and coastal forest lagoon trail',
        rating: 4.9
      },
      {
        name: 'Olive & Oil / Chartwell Coffee Strip',
        category: 'cafe',
        lat: -29.7272,
        lng: 31.0858,
        walkMinutes: 2,
        distanceMeters: 150,
        description: 'Bustling coastal village dining, artisan espresso bars, and seafood terraces',
        rating: 4.8
      },
      {
        name: 'Reddam House Umhlanga',
        category: 'school',
        lat: -29.7192,
        lng: 31.0724,
        walkMinutes: 8,
        distanceMeters: 680,
        description: 'Leading North Coast independent college serving Umhlanga families',
        rating: 4.9
      },
      {
        name: 'Oceans Mall & Umhlanga Ridge Business Park',
        category: 'grocery',
        lat: -29.7254,
        lng: 31.0842,
        walkMinutes: 3,
        distanceMeters: 220,
        description: 'Luxury retail, fresh produce grocers, and flagship corporate offices',
        rating: 4.8
      }
    ],
    realtor: {
      name: 'Priya Naidoo',
      agency: 'KZN North Coast Luxury Homes',
      quote: 'Year-round warm surf at dawn and a five-minute hop to Umhlanga Ridge’s corporate headquarters.'
    },
    hero: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80'
    ]
  },
  {
    name: 'Morningside Durban',
    subLoc: 'Florida Road & Mitchell Park',
    exactLat: -29.8304,
    exactLng: 31.0156,
    street: '62 Innes Road, Morningside, Durban',
    title: 'Classic Verandah Edwardian Home near Mitchell Park',
    priceCents: 365000000n,
    beds: 4,
    baths: 2.5,
    sqft: 2560,
    type: 'Victorian',
    vibe: 'historic-charming',
    vibeLabel: 'Heritage Verandahs, Florida Road Dining & Lush Parks',
    vibeTags: ['FloridaRoad', 'MitchellPark', 'HeritageCharm', 'CliftonSchool'],
    vibeDesc:
      'Leafy Berea hillside suburb blending restored Edwardian verandah homes with Durban’s vibrant Florida Road café strip and top historic schools.',
    school: {
      name: 'Clifton School Durban',
      type: 'Private',
      rating: 9.5,
      distanceWalkMins: 6,
      district: 'Independent (IEB)',
      highlights: ['Top IEB Results', 'Walkable Berea Campus', 'Aquatic & Cultural Excellence'],
      lat: -29.8321,
      lng: 31.0148,
      address: '102 Lambert Road, Morningside, Durban'
    },
    transit: {
      name: 'M4 Coastal & Durban CBD Commuter Corridor',
      lat: -29.8284,
      lng: 31.0285,
      walkMins: 7,
      address: 'Umgeni Road, Durban'
    },
    pois: [
      {
        name: 'Mitchell Park Gardens & Café',
        category: 'park',
        lat: -29.8261,
        lng: 31.0138,
        walkMinutes: 4,
        distanceMeters: 340,
        description: 'Beloved terraced botanical gardens, family lawns, and shaded tea terrace',
        rating: 4.8
      },
      {
        name: 'Florida Road Artisan Coffee & Bistro Row',
        category: 'cafe',
        lat: -29.8332,
        lng: 31.0184,
        walkMinutes: 4,
        distanceMeters: 310,
        description: 'Durban’s iconic avenue of specialty roasters, bakeries, and heritage galleries',
        rating: 4.7
      },
      {
        name: 'Clifton School',
        category: 'school',
        lat: -29.8321,
        lng: 31.0148,
        walkMinutes: 6,
        distanceMeters: 460,
        description: 'Prestigious independent boys school in Morningside',
        rating: 4.9
      },
      {
        name: 'Windermere Centre & Organic Grocer',
        category: 'grocery',
        lat: -29.8351,
        lng: 31.0209,
        walkMinutes: 6,
        distanceMeters: 490,
        description: 'Convenient daily grocery shopping, pharmacies, and neighborhood essentials',
        rating: 4.6
      }
    ],
    realtor: {
      name: 'Siphesihle Zulu',
      agency: 'Berea & Coast Properties',
      quote: 'Breezy wide verandahs overlooking the city skyline with Mitchell Park and Clifton right around the corner.'
    },
    hero: 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1000&q=80'
    ]
  },
  {
    name: 'Ballito',
    subLoc: 'Dolphin Coast & Zimbali Belt',
    exactLat: -29.5392,
    exactLng: 31.2144,
    street: '15 Compensation Beach Road, Ballito',
    title: 'Modern Coastal Eco-Estate Villa with Ocean Deck',
    priceCents: 585000000n,
    beds: 4,
    baths: 3.5,
    sqft: 3020,
    type: 'Single Family',
    vibe: 'family-friendly',
    vibeLabel: 'Dolphin Coast Surf, Eco-Estates & Family Lifestyle',
    vibeTags: ['DolphinCoast', 'EcoEstates', 'KingShaka15m', 'SurfLifestyle'],
    vibeDesc:
      'Fast-growing North Coast family haven famous for warm tidal pools, gated eco-estates, artisan lifestyle markets, and 15-minute access to King Shaka International Airport.',
    school: {
      name: 'Ashton International College Ballito',
      type: 'Private',
      rating: 9.4,
      distanceWalkMins: 7,
      district: 'Independent (Cambridge & IEB)',
      highlights: ['Cambridge International & IEB', 'Modern Campus', 'Strong Coastal Sports'],
      lat: -29.5276,
      lng: 31.2015,
      address: 'Albertina Way, Ballito'
    },
    transit: {
      name: 'N2 North Coast & King Shaka Airport Corridor',
      lat: -29.5318,
      lng: 31.1992,
      walkMins: 6,
      address: 'Ballito Drive, Ballito'
    },
    pois: [
      {
        name: 'Ballito Lifestyle Centre & The Market',
        category: 'cafe',
        lat: -29.5311,
        lng: 31.2054,
        walkMinutes: 5,
        distanceMeters: 420,
        description: 'Open-air coastal artisan food hall, specialty roasters, and boutique shopping',
        rating: 4.9
      },
      {
        name: 'Willard Beach & Coastal Boardwalk',
        category: 'park',
        lat: -29.5382,
        lng: 31.2211,
        walkMinutes: 4,
        distanceMeters: 310,
        description: 'Blue Flag surf beach, tidal pools, and dolphin-spotting coastal trail',
        rating: 4.9
      },
      {
        name: 'Ashton International College',
        category: 'school',
        lat: -29.5276,
        lng: 31.2015,
        walkMinutes: 7,
        distanceMeters: 620,
        description: 'Top North Coast Cambridge & IEB college',
        rating: 4.8
      },
      {
        name: 'Ballito Junction Regional Mall',
        category: 'grocery',
        lat: -29.5284,
        lng: 31.2031,
        walkMinutes: 6,
        distanceMeters: 540,
        description: 'Full-service coastal shopping, cinemas, and fresh grocers',
        rating: 4.7
      }
    ],
    realtor: {
      name: 'Marius Fourie',
      agency: 'Dolphin Coast Signature Living',
      quote: 'Morning swims at Willard Beach, coffee at The Market, and just fifteen minutes to King Shaka Airport.'
    },
    hero: 'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80'
    ]
  }
];
