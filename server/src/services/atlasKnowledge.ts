export interface HistoricalMilestone {
  year: string;
  era: string;
  title: string;
  summary: string;
  dynastyOrPower: string;
  lat?: number;
  lon?: number;
}

export interface HistoricalSite {
  name: string;
  kind: 'fort' | 'monument' | 'unesco' | 'ruins';
  year: string;
  lat: number;
  lon: number;
  description: string;
}

export interface TravelAttraction {
  name: string;
  category: 'Heritage' | 'Nature' | 'Adventure' | 'City Guide';
  lat: number;
  lon: number;
  rating: string;
  hours: string;
  feeNote: string;
  description: string;
  source: string;
}

export interface EraStop {
  year: number;
  label: string;
  eraTitle: string;
  summary: string;
}

export interface RegionalDossier {
  key: string;
  label: string;
  eraStops: EraStop[];
  history: {
    note: string;
    milestones: HistoricalMilestone[];
    famousPeople: string[];
    sites: HistoricalSite[];
  };
  travel: {
    currency: string;
    language: string;
    bestSeason: string;
    visaNote: string;
    budgetPerDayUsd: string;
    attractions: TravelAttraction[];
  };
}

export interface InfrastructureNetwork {
  cables: Array<{
    id: string;
    name: string;
    capacityTbps: string;
    points: Array<[number, number]>;
  }>;
  shippingLanes: Array<{
    id: string;
    name: string;
    corridor: string;
    points: Array<[number, number]>;
  }>;
}

export const GLOBAL_INFRASTRUCTURE: InfrastructureNetwork = {
  cables: [
    {
      id: 'sea-me-we-5',
      name: 'SEA-ME-WE 5 Submarine Cable',
      capacityTbps: '24 Tbps',
      points: [
        [43.296, 5.369], [37.5, 15.1], [31.26, 32.3], [21.48, 39.19],
        [12.78, 45.01], [19.07, 72.87], [6.92, 79.86], [1.35, 103.82],
      ],
    },
    {
      id: 'marea',
      name: 'MAREA Transatlantic Cable',
      capacityTbps: '200 Tbps',
      points: [[36.85, -75.97], [40.0, -52.0], [43.26, -2.93]],
    },
    {
      id: 'faster',
      name: 'FASTER Transpacific Cable',
      capacityTbps: '60 Tbps',
      points: [[45.5, -123.9], [43.0, -165.0], [38.0, 165.0], [35.0, 139.9]],
    },
    {
      id: '2africa',
      name: '2Africa Subsea Ring (East–West Segment)',
      capacityTbps: '180 Tbps',
      points: [
        [51.5, -0.12], [38.7, -9.14], [6.52, 3.37], [-33.9, 18.4],
        [-4.04, 39.66], [25.2, 55.27], [19.07, 72.87],
      ],
    },
  ],
  shippingLanes: [
    {
      id: 'malacca-suez',
      name: 'Indo-European Maritime Trade Lane',
      corridor: 'Singapore → Malacca → Suez → Rotterdam',
      points: [[1.26, 103.82], [6.0, 95.0], [6.9, 79.8], [12.6, 43.3], [30.0, 32.5], [36.0, 14.0], [51.9, 4.47]],
    },
    {
      id: 'transpacific-cargo',
      name: 'East Asia – North America Container Corridor',
      corridor: 'Shanghai → Tokyo → Los Angeles',
      points: [[31.23, 121.47], [35.4, 139.7], [38.5, 175.0], [33.74, -118.27]],
    },
  ],
};

export interface HistoricalEmpireEra {
  year: number;
  label: string;
  disclaimer: string;
  polities: Array<{
    name: string;
    region: string;
    lat: number;
    lon: number;
    radiusDeg: number;
    color: string;
    summary: string;
    dateRange?: string;
    source?: string;
    confidenceLevel?: 'High (Treaty/Cartographic Record)' | 'Medium (Scholarly Consensus)' | 'Approximate (Archaeological Reconstruction)';
    boundary?: Array<[number, number]>; // [lat, lon] polygon outline
  }>;
}

const RAW_HISTORICAL_ERAS: HistoricalEmpireEra[] = [
  {
    year: 2026,
    label: '2026 CE — Modern Nation-States',
    disclaimer: 'Contemporary sovereign boundaries (Natural Earth 110m).',
    polities: [],
  },
  {
    year: 1947,
    label: 'Mid-20th Century Transitions (1945–1958)',
    disclaimer: 'Approximate mid-20th century sovereign & colonial territories during post-WWII reconstruction and decolonization.',
    polities: [
      {
        name: 'Dominion of India (1947)',
        region: 'South Asia',
        lat: 21.5,
        lon: 78.5,
        radiusDeg: 13,
        color: '#ff7300',
        summary: 'August 15, 1947 independence & integration of 560+ princely states; prior to 1956 States Reorganization.',
        boundary: [
          [34.5, 74.0], [34.2, 77.5], [32.3, 75.5], [31.1, 74.5], [29.8, 73.5], [27.5, 70.0],
          [24.5, 68.8], [22.8, 69.0], [20.7, 70.5], [21.5, 72.5], [18.9, 72.8], [15.4, 73.8],
          [12.8, 74.8], [8.1, 77.5], [9.3, 79.3], [13.1, 80.3], [16.5, 82.0], [19.8, 86.2],
          [21.9, 88.2], [24.2, 88.4], [26.3, 89.2], [27.4, 92.5], [28.2, 96.5], [25.2, 94.5],
          [23.8, 92.8], [26.2, 90.0], [27.2, 87.5], [28.0, 81.5], [30.8, 79.0], [32.8, 76.8], [34.5, 74.0],
        ],
      },
      {
        name: 'Dominion of Pakistan (West & East Bengal, 1947)',
        region: 'Indus Basin & East Bengal',
        lat: 29.8,
        lon: 69.2,
        radiusDeg: 9,
        color: '#a3ff12',
        summary: 'Created in August 1947 across West Punjab/Sindh/Balochistan and East Bengal (until 1971).',
        boundary: [
          [36.8, 73.5], [34.5, 74.0], [31.5, 74.5], [29.5, 73.0], [27.0, 69.8], [24.2, 68.4],
          [25.1, 62.0], [27.0, 62.8], [29.8, 61.5], [31.4, 66.5], [34.0, 70.1], [36.8, 73.5],
        ],
      },
      {
        name: 'Soviet Union (USSR, 1945–1991)',
        region: 'Eurasia',
        lat: 57.5,
        lon: 72.0,
        radiusDeg: 28,
        color: '#e11d48',
        summary: '15 Soviet Socialist Republics stretching from Eastern Europe & Ukraine across Siberia to Kamchatka.',
        boundary: [
          [69.5, 31.0], [60.2, 27.8], [59.5, 22.0], [54.8, 20.0], [51.0, 23.8], [48.2, 22.8],
          [45.5, 28.5], [46.2, 33.5], [44.4, 34.0], [41.5, 41.6], [39.0, 48.8], [41.5, 53.0],
          [38.0, 58.0], [37.2, 67.5], [39.5, 73.8], [42.5, 80.2], [49.0, 87.2], [50.2, 105.0],
          [49.5, 118.0], [53.2, 121.0], [48.5, 134.8], [43.1, 131.9], [52.0, 141.0], [60.0, 165.0],
          [66.0, 178.0], [70.5, 160.0], [73.0, 120.0], [72.5, 72.0], [68.8, 44.0], [69.5, 31.0],
        ],
      },
      {
        name: 'Republic of China / 1947–1949 Civil War Era',
        region: 'East Asia',
        lat: 34.5,
        lon: 108.5,
        radiusDeg: 18,
        color: '#00f0ff',
        summary: 'Transition from Nationalist Republic of China to the 1949 establishment of the PRC.',
        boundary: [
          [53.0, 121.5], [49.0, 134.5], [42.8, 130.5], [39.8, 124.2], [37.5, 122.0], [34.8, 119.5],
          [31.2, 121.8], [26.0, 119.8], [22.3, 114.2], [20.2, 110.2], [21.5, 108.0], [22.8, 103.5],
          [24.0, 97.8], [28.2, 96.5], [29.2, 87.0], [32.8, 79.0], [37.2, 74.8], [41.5, 80.2],
          [47.2, 85.8], [45.0, 96.0], [43.5, 112.0], [49.5, 118.5], [53.0, 121.5],
        ],
      },
      {
        name: 'Western Europe (Allied Reconstruction Zones, 1947)',
        region: 'Western Europe',
        lat: 48.8,
        lon: 5.5,
        radiusDeg: 12,
        color: '#1fe4d7',
        summary: 'Post-WWII reconstruction, Four-Power German occupation zones, and origins of European integration.',
        boundary: [
          [58.5, -5.5], [57.5, -1.8], [51.0, 1.5], [54.2, 8.6], [54.8, 13.8], [50.2, 12.2],
          [47.5, 16.5], [45.5, 13.8], [40.2, 18.4], [38.0, 15.6], [42.0, 12.0], [43.8, 7.5],
          [42.5, 3.1], [36.8, -2.2], [37.0, -8.8], [43.5, -9.2], [48.4, -4.7], [51.5, -5.0], [58.5, -5.5],
        ],
      },
      {
        name: 'United States & Bretton Woods Sphere',
        region: 'North America',
        lat: 39.2,
        lon: -97.0,
        radiusDeg: 17,
        color: '#068d89',
        summary: 'Post-1945 industrial, scientific, and Marshall Plan diplomatic expansion.',
        boundary: [
          [49.0, -124.7], [49.0, -95.1], [47.2, -83.5], [43.6, -79.0], [45.0, -71.5], [47.3, -68.0],
          [44.8, -67.0], [40.7, -74.0], [35.2, -75.5], [25.2, -80.4], [29.5, -85.0], [29.2, -94.8],
          [26.0, -97.2], [31.7, -106.5], [32.5, -117.1], [37.8, -122.5], [46.2, -124.0], [49.0, -124.7],
        ],
      },
      {
        name: 'French Union & African Colonial Borders (1947)',
        region: 'West & North Africa',
        lat: 16.5,
        lon: 2.0,
        radiusDeg: 18,
        color: '#f59e0b',
        summary: 'Pre-1960 French West Africa, Maghreb & Equatorial territories prior to African independence.',
        boundary: [
          [37.0, 10.5], [35.5, -5.5], [27.5, -13.0], [14.7, -17.5], [5.2, -4.0], [4.0, 9.5],
          [-4.8, 11.8], [-2.5, 16.5], [4.5, 22.0], [12.0, 23.0], [22.0, 24.5], [32.5, 12.0], [37.0, 10.5],
        ],
      },
    ],
  },
  {
    year: 1850,
    label: 'Mid-19th Century Empires (1850 CE)',
    disclaimer: 'Mid-19th century treaty borders & imperial spheres of influence; autonomous princely states & indigenous territories coexisted inside sphere boundaries.',
    polities: [
      {
        name: 'East India Company & Princely Spheres (1850)',
        region: 'South Asia (Pre-1857 Administration)',
        lat: 22.5,
        lon: 79.0,
        radiusDeg: 14,
        color: '#ff7300',
        summary: 'Presidencies of Bengal, Bombay & Madras alongside subsidiary-alliance princely states (Hyderabad, Mysore, Gwalior, Rajputana) prior to the 1857 Uprising.',
        dateRange: '1849–1857 CE',
        source: 'Imperial Gazetteer of India / Pre-1858 Treaty Compendiums',
        confidenceLevel: 'High (Treaty/Cartographic Record)',
        boundary: [
          [34.2, 71.0], [34.5, 76.5], [30.5, 79.5], [27.0, 88.2], [26.8, 95.5], [22.5, 92.2],
          [20.2, 86.5], [13.1, 80.3], [8.1, 77.5], [15.4, 73.8], [20.5, 72.5], [23.8, 68.5],
          [25.2, 67.0], [30.5, 69.8], [34.2, 71.0],
        ],
      },
      {
        name: 'Qing Empire at Mid-19th Century Peak (1850)',
        region: 'China, Manchuria, Mongolia & Xinjiang',
        lat: 38.0,
        lon: 105.0,
        radiusDeg: 20,
        color: '#00f0ff',
        summary: 'Pre-1858 Treaty of Aigun Qing extent including Outer Manchuria prior to Taiping & Second Opium War upheavals.',
        dateRange: '1820–1858 CE',
        source: 'Tan Qixiang Historical Atlas of China',
        confidenceLevel: 'High (Treaty/Cartographic Record)',
        boundary: [
          [55.0, 122.0], [54.5, 138.0], [43.0, 134.5], [37.5, 122.0], [31.2, 121.8], [22.2, 114.2],
          [21.5, 108.0], [23.2, 100.5], [28.0, 89.0], [35.0, 76.0], [45.0, 80.0], [51.0, 92.0],
          [52.5, 112.0], [55.0, 122.0],
        ],
      },
      {
        name: 'Russian Empire (1850)',
        region: 'Eastern Europe, Caucasus, Steppe & Siberia',
        lat: 58.0,
        lon: 68.0,
        radiusDeg: 28,
        color: '#22c55e',
        summary: 'Nicholas I era Russian Empire spanning Congress Poland, Finland, and Siberia prior to Central Asian campaigns.',
        dateRange: '1830–1855 CE',
        source: 'Perry-Castañeda Historical Maps / Russian Imperial Atlas',
        confidenceLevel: 'High (Treaty/Cartographic Record)',
        boundary: [
          [70.0, 29.0], [60.2, 22.0], [54.8, 20.5], [51.0, 19.0], [46.0, 29.0], [41.5, 41.6],
          [39.5, 48.5], [46.5, 52.0], [50.0, 75.0], [55.0, 122.0], [60.0, 165.0], [68.0, 175.0],
          [72.5, 120.0], [72.0, 70.0], [70.0, 29.0],
        ],
      },
      {
        name: 'United States (Compromise of 1850)',
        region: 'Continental North America',
        lat: 38.5,
        lon: -97.0,
        radiusDeg: 17,
        color: '#1fe4d7',
        summary: 'Newly admitted California (1850) & post-1848 continental borders prior to 1853 Gadsden Purchase & 1867 Alaska Purchase.',
        dateRange: '1848–1853 CE',
        source: 'U.S. Geological Survey Territorial Evolution Dataset',
        confidenceLevel: 'High (Treaty/Cartographic Record)',
        boundary: [
          [49.0, -124.7], [49.0, -95.1], [47.2, -83.5], [45.0, -71.5], [44.8, -67.0], [25.2, -80.4],
          [26.0, -97.2], [32.3, -106.5], [32.7, -117.1], [37.8, -122.5], [49.0, -124.7],
        ],
      },
      {
        name: 'Ottoman Empire (Tanzimat Era, 1850)',
        region: 'Balkans, Anatolia, Levant & Hejaz',
        lat: 39.0,
        lon: 31.0,
        radiusDeg: 14,
        color: '#ef4444',
        summary: 'Tanzimat reform era spanning Rumelia/Balkans, Anatolia, Iraq, Syria, and autonomous Egypt vassalage.',
        dateRange: '1839–1876 CE',
        source: 'Historical Atlas of the Ottoman Empire (Pitcher)',
        confidenceLevel: 'High (Treaty/Cartographic Record)',
        boundary: [
          [45.5, 16.5], [44.8, 28.5], [41.5, 41.5], [30.5, 48.0], [21.5, 39.2], [29.8, 32.5],
          [32.5, 13.0], [39.5, 20.0], [45.5, 16.5],
        ],
      },
      {
        name: 'Empire of Brazil (1850)',
        region: 'South America',
        lat: -11.5,
        lon: -52.0,
        radiusDeg: 16,
        color: '#a3ff12',
        summary: 'Constitutional monarchy under Emperor Pedro II across the Amazon basin and Atlantic provinces.',
        dateRange: '1822–1889 CE',
        source: 'IBGE Historical Boundaries of Brazil',
        confidenceLevel: 'High (Treaty/Cartographic Record)',
        boundary: [
          [4.2, -60.5], [4.5, -51.5], [-5.8, -35.2], [-22.9, -43.1], [-33.5, -53.3],
          [-25.6, -54.5], [-17.5, -57.6], [-10.0, -69.5], [1.5, -69.0], [4.2, -60.5],
        ],
      },
    ],
  },
  {
    year: 1674,
    label: '17th Century Early Modern World (1644–1700)',
    disclaimer: 'Approximate early modern imperial frontiers around the 1674 Raigad coronation; historical borders were dynamic and contested.',
    polities: [
      {
        name: 'Maratha Swarajya (1674 Coronation)',
        region: 'Western Deccan & Konkan Coast',
        lat: 18.23,
        lon: 73.65,
        radiusDeg: 6.5,
        color: '#ff7300',
        summary: 'Sovereign Maratha state crowned at Raigad in June 1674 under Chhatrapati Shivaji Maharaj spanning Konkan ports and Sahyadri hill forts.',
        boundary: [
          [20.4, 72.8], [20.2, 74.6], [19.4, 75.2], [18.4, 75.5], [17.4, 75.2], [16.5, 74.6],
          [15.4, 74.2], [15.5, 73.7], [17.0, 73.2], [18.9, 72.8], [19.8, 72.7], [20.4, 72.8],
        ],
      },
      {
        name: 'Mughal Empire (c. 1674)',
        region: 'Northern & Central Subcontinent',
        lat: 26.8,
        lon: 77.8,
        radiusDeg: 13,
        color: '#a3ff12',
        summary: 'Empire spanning Kabul, Punjab, Gangetic plain, Gujarat, Malwa, and Bengal.',
        boundary: [
          [35.2, 69.0], [34.5, 74.5], [31.5, 78.2], [28.5, 84.0], [26.5, 89.8], [24.8, 92.2],
          [22.0, 91.5], [21.8, 87.5], [20.0, 85.8], [19.8, 80.5], [20.5, 75.8], [21.2, 72.6],
          [22.5, 69.2], [24.8, 67.0], [26.8, 66.2], [30.5, 66.8], [34.2, 69.2], [35.2, 69.0],
        ],
      },
      {
        name: 'Bijapur & Golconda Deccan Sultanates',
        region: 'Southern Deccan & Eastern Coast',
        lat: 16.5,
        lon: 77.6,
        radiusDeg: 6,
        color: '#eab308',
        summary: 'Deccan kingdoms controlling the Krishna–Tungabhadra plateau and Coromandel ports prior to 1686–87 Mughal conquest.',
        boundary: [
          [19.5, 75.8], [19.4, 80.5], [17.2, 82.4], [13.4, 80.3], [13.2, 77.2],
          [15.2, 74.8], [17.4, 75.2], [19.5, 75.8],
        ],
      },
      {
        name: 'Qing Empire (1644–1912)',
        region: 'China, Manchuria & Taiwan',
        lat: 36.5,
        lon: 112.0,
        radiusDeg: 16,
        color: '#1fe4d7',
        summary: 'Early Qing consolidation under Kangxi across Beijing, Yangtze Valley, and southern provinces.',
        boundary: [
          [52.8, 122.0], [50.2, 136.0], [43.0, 131.5], [39.8, 124.2], [37.5, 122.0], [31.2, 121.8],
          [26.0, 119.8], [22.2, 114.2], [21.5, 108.0], [23.2, 100.5], [27.5, 98.5], [33.5, 102.5],
          [38.5, 101.0], [42.5, 108.0], [48.0, 117.5], [52.8, 122.0],
        ],
      },
      {
        name: 'Tokugawa Shogunate (1603–1868)',
        region: 'Japanese Archipelago',
        lat: 35.68,
        lon: 138.2,
        radiusDeg: 6,
        color: '#00f0ff',
        summary: 'Edo period unified shogunal rule governing Honshu, Kyushu, and Shikoku.',
        boundary: [
          [41.4, 140.8], [39.5, 142.0], [36.0, 140.8], [34.4, 138.0], [33.2, 134.5], [31.2, 130.6],
          [33.8, 130.0], [35.6, 133.5], [37.8, 138.8], [41.4, 140.8],
        ],
      },
      {
        name: 'Ottoman Empire (c. 1674 Peak)',
        region: 'Anatolia, Balkans, Levant & North Africa',
        lat: 38.5,
        lon: 31.0,
        radiusDeg: 15,
        color: '#ef4444',
        summary: 'Imperial extent from Hungary & Crimea across Anatolia, Baghdad, Levant, Cairo, and Tripoli.',
        boundary: [
          [47.5, 18.2], [46.5, 29.0], [44.8, 35.0], [42.0, 41.8], [37.5, 44.5], [31.0, 47.8],
          [26.0, 38.0], [21.5, 39.2], [24.0, 32.8], [30.5, 30.8], [32.0, 20.0], [32.8, 13.0],
          [37.2, 10.2], [38.0, 22.0], [43.5, 16.5], [47.5, 18.2],
        ],
      },
      {
        name: 'Safavid Empire of Persia (1501–1736)',
        region: 'Iranian Plateau & Caucasus',
        lat: 32.6,
        lon: 52.5,
        radiusDeg: 10,
        color: '#a855f7',
        summary: 'Persian gunpowder empire centered in Isfahan bordering the Ottoman and Mughal realms.',
        boundary: [
          [41.2, 44.5], [39.8, 49.0], [37.5, 55.5], [36.5, 62.5], [31.5, 64.5], [27.0, 62.0],
          [25.5, 57.5], [29.8, 50.2], [31.5, 47.5], [37.5, 44.5], [41.2, 44.5],
        ],
      },
      {
        name: 'Tsardom of Russia (1674)',
        region: 'Eastern Europe & Siberia',
        lat: 57.0,
        lon: 45.0,
        radiusDeg: 18,
        color: '#22c55e',
        summary: 'Pre-Petrine Tsardom centered at Moscow expanding eastward beyond the Urals.',
        boundary: [
          [66.0, 32.0], [59.8, 30.5], [54.5, 31.2], [50.2, 34.5], [47.5, 40.0], [46.2, 48.2],
          [52.0, 56.0], [60.0, 82.0], [66.5, 80.0], [68.0, 44.0], [66.0, 32.0],
        ],
      },
      {
        name: 'Kingdom of France & Spanish Western Europe (1674)',
        region: 'Western Europe',
        lat: 45.2,
        lon: -0.5,
        radiusDeg: 11,
        color: '#38bdf8',
        summary: 'Louis XIV France and Habsburg Spain dividing Western Europe and New World viceroyalties.',
        boundary: [
          [51.0, 2.5], [49.0, 8.1], [46.2, 6.2], [43.5, 7.2], [42.5, 3.1], [37.0, -2.0],
          [36.1, -5.6], [38.7, -9.3], [43.5, -9.2], [48.4, -4.7], [51.0, 2.5],
        ],
      },
    ],
  },
  {
    year: -300,
    label: 'Classical Antiquity (c. 300 BCE)',
    disclaimer: 'Approximate 300 BCE spheres after Alexander’s successors and Chandragupta Maurya’s unification.',
    polities: [
      {
        name: 'Maurya Empire (322–185 BCE)',
        region: 'Indian Subcontinent & Gandhara',
        lat: 25.6,
        lon: 83.2,
        radiusDeg: 13,
        color: '#ff7300',
        summary: 'First pan-Indian imperial state centered at Pataliputra under Chandragupta Maurya & later Ashoka.',
        boundary: [
          [34.8, 66.8], [34.5, 74.0], [31.0, 78.0], [27.5, 85.0], [26.0, 90.0], [22.2, 88.4],
          [19.8, 86.0], [16.5, 82.0], [14.2, 80.0], [13.8, 74.5], [17.0, 73.2], [20.5, 72.5],
          [22.5, 69.0], [25.0, 66.2], [30.0, 65.5], [34.8, 66.8],
        ],
      },
      {
        name: 'Sangam Kingdoms (Chera, Chola & Pandya, 300 BCE)',
        region: 'Tamilakam & Southern Tip',
        lat: 10.6,
        lon: 77.8,
        radiusDeg: 4.5,
        color: '#a3ff12',
        summary: 'Independent classical Tamil dynasties beyond the southern Mauryan frontier famed for maritime spice & pearl trade.',
        boundary: [
          [13.4, 80.3], [10.8, 79.8], [8.1, 77.5], [9.9, 76.2], [12.5, 75.0], [13.5, 77.6], [13.4, 80.3],
        ],
      },
      {
        name: 'Warring States China (Qin, Chu & Qi, 300 BCE)',
        region: 'Yellow & Yangtze River Basins',
        lat: 33.8,
        lon: 111.5,
        radiusDeg: 11,
        color: '#1fe4d7',
        summary: 'Seven major contending kingdoms prior to Qin Shi Huang’s 221 BCE unification.',
        boundary: [
          [40.6, 117.8], [39.0, 121.5], [35.5, 120.0], [31.2, 121.6], [27.5, 118.0], [26.8, 108.0],
          [30.5, 103.5], [34.8, 103.8], [38.5, 106.5], [40.6, 113.0], [40.6, 117.8],
        ],
      },
      {
        name: 'Seleucid Empire (312–63 BCE)',
        region: 'Mesopotamia, Persia, Syria & Bactria',
        lat: 33.4,
        lon: 49.5,
        radiusDeg: 15,
        color: '#00f0ff',
        summary: 'Eastern Hellenistic empire founded by Seleucus I connecting Mediterranean trade with Central Asia and the Indus border.',
        boundary: [
          [39.8, 27.5], [39.5, 42.0], [37.0, 56.0], [36.8, 66.5], [33.5, 65.5], [27.5, 62.5],
          [26.5, 55.0], [30.0, 48.2], [31.8, 35.5], [36.2, 36.1], [36.5, 29.0], [39.8, 27.5],
        ],
      },
      {
        name: 'Ptolemaic Kingdom of Egypt (305–30 BCE)',
        region: 'Nile Valley, Alexandria & Cyrenaica',
        lat: 27.5,
        lon: 30.2,
        radiusDeg: 7.5,
        color: '#f59e0b',
        summary: 'Hellenistic kingdom anchored at Alexandria and the Library/Lighthouse.',
        boundary: [
          [32.5, 20.0], [31.6, 25.0], [31.5, 34.5], [29.5, 35.0], [24.0, 35.5],
          [22.5, 31.5], [25.5, 25.0], [31.2, 20.5], [32.5, 20.0],
        ],
      },
      {
        name: 'Roman Republic (300 BCE Peninsula Sphere)',
        region: 'Central & Southern Italy',
        lat: 41.9,
        lon: 13.4,
        radiusDeg: 4.5,
        color: '#e11d48',
        summary: 'Expanding Italian republic in 300 BCE during the Samnite Wars prior to the Punic Wars.',
        boundary: [
          [44.1, 10.2], [43.5, 13.8], [41.2, 16.8], [39.8, 16.5], [40.8, 14.0], [42.1, 11.8], [44.1, 10.2],
        ],
      },
      {
        name: 'Carthaginian Maritime Republic (300 BCE)',
        region: 'Tunisia, Western Mediterranean & Southern Iberia',
        lat: 36.2,
        lon: 6.5,
        radiusDeg: 8,
        color: '#8b5cf6',
        summary: 'Phoenician-origin maritime trade power dominating North African harbors and Sardinia.',
        boundary: [
          [38.2, -5.8], [38.0, 0.2], [40.8, 8.8], [37.6, 12.6], [34.5, 11.2],
          [33.8, 5.0], [35.8, -5.5], [38.2, -5.8],
        ],
      },
    ],
  },
];

const ERA_DEFAULT_PROVENANCE: Record<
  number,
  {
    dateRange: string;
    source: string;
    confidenceLevel: 'High (Treaty/Cartographic Record)' | 'Medium (Scholarly Consensus)' | 'Approximate (Archaeological Reconstruction)';
  }
> = {
  1947: {
    dateRange: '1945–1958 CE',
    source: 'UN Cartographic Archives & Post-WWII Decolonization Treaties',
    confidenceLevel: 'High (Treaty/Cartographic Record)',
  },
  1850: {
    dateRange: 'c. 1850 CE',
    source: '19th-Century Imperial Surveys & Diplomatic Treaties',
    confidenceLevel: 'High (Treaty/Cartographic Record)',
  },
  1674: {
    dateRange: '1644–1700 CE',
    source: 'Schwartzberg Historical Atlas & Early Modern State Chronicles',
    confidenceLevel: 'Medium (Scholarly Consensus)',
  },
  '-300': {
    dateRange: 'c. 322–221 BCE',
    source: 'Classical Numismatic, Epigraphic & Archaeological Reconstructions',
    confidenceLevel: 'Approximate (Archaeological Reconstruction)',
  },
};

export const HISTORICAL_ERAS: HistoricalEmpireEra[] = RAW_HISTORICAL_ERAS.map((era) => {
  const prov = ERA_DEFAULT_PROVENANCE[era.year];
  if (!prov) return era;
  return {
    ...era,
    polities: era.polities.map((p) => ({
      ...p,
      dateRange: p.dateRange ?? prov.dateRange,
      source: p.source ?? prov.source,
      confidenceLevel: p.confidenceLevel ?? prov.confidenceLevel,
    })),
  };
});

export const DEFAULT_ERA_STOPS: EraStop[] = [
  { year: 2026, label: '2026', eraTitle: 'Modern Era', summary: 'Contemporary nation-states and global economy.' },
  { year: 1947, label: '1947', eraTitle: 'Mid-20th Century', summary: 'Post-WWII reconstruction and independence movements.' },
  { year: 1850, label: '1850', eraTitle: '19th Century Empires', summary: 'Mid-19th century treaties, Qing peak & pre-1857 South Asia.' },
  { year: 1674, label: '1674', eraTitle: 'Early Modern', summary: 'Maratha coronation, Mughal, Qing, Tokugawa & Ottoman realms.' },
  { year: -300, label: '300 BCE', eraTitle: 'Ancient Civilizations', summary: 'Mauryan, Warring States, Seleucid & classical Mediterranean.' },
];

export const REGIONAL_DOSSIERS: RegionalDossier[] = [
  {
    key: 'pune',
    label: 'Pune & Maharashtra, India',
    eraStops: [
      { year: 2026, label: '2026', eraTitle: 'Modern Maharashtra', summary: 'IT, automotive, and cultural hub of Western India.' },
      { year: 1947, label: '1947', eraTitle: 'Independence & 1960 Statehood', summary: 'Freedom movement leadership and formation of Maharashtra.' },
      { year: 1674, label: '1674', eraTitle: 'Maratha Swarajya', summary: 'Coronation of Chhatrapati Shivaji Maharaj at Raigad.' },
      { year: -300, label: '230 BCE', eraTitle: 'Satavahana Deccan', summary: 'Naneghat-Junnar trade passes linking Deccan to ports.' },
    ],
    history: {
      note: 'Historical eras reflect documented Deccan inscriptions, Maratha chronicles, and Gazetteer records.',
      milestones: [
        { year: 'c. 230 BCE – 220 CE', era: 'Ancient', title: 'Satavahana Trade Corridor', summary: 'Junnar and Naneghat passes near Pune connected inland Deccan markets to Arabian Sea ports.', dynastyOrPower: 'Satavahana Dynasty', lat: 19.2, lon: 73.87 },
        { year: '753 – 982 CE', era: 'Early Medieval', title: 'Rashtrakuta Pataleshwar & Deccan Patronage', summary: 'Rock-cut architecture in Pune (Pataleshwar Cave Temple) and Ellora flourished under Rashtrakuta rule.', dynastyOrPower: 'Rashtrakuta Dynasty', lat: 18.526, lon: 73.843 },
        { year: '1645 – 1680', era: 'Maratha Era', title: 'Rise of Chhatrapati Shivaji Maharaj', summary: 'Oath of Swarajya near Pune (Raireshwar) and captures of Sinhagad, Torna, Purandar, and Rajgad.', dynastyOrPower: 'Maratha Empire', lat: 18.366, lon: 73.755 },
        { year: '1674', era: 'Maratha Empire', title: 'Coronation at Raigad Fort', summary: 'Chhatrapati Shivaji Maharaj crowned sovereign ruler, establishing Maratha administrative & naval systems.', dynastyOrPower: 'Maratha Empire', lat: 18.234, lon: 73.446 },
        { year: '1720 – 1818', era: 'Peshwa Period', title: 'Shaniwar Wada & Pune Capital', summary: 'Pune served as the political nerve center of the Maratha Confederacy until the Third Anglo-Maratha War.', dynastyOrPower: 'Maratha Confederacy', lat: 18.519, lon: 73.855 },
        { year: '1880s – 1947', era: 'Independence', title: 'Social Reform & Freedom Movement', summary: 'Bal Gangadhar Tilak, Savitribai & Jyotirao Phule, and Gopal Krishna Gokhale led education and Swaraj movements.', dynastyOrPower: 'Indian Independence Movement', lat: 18.516, lon: 73.852 },
        { year: '1 May 1960', era: 'Modern', title: 'Formation of Maharashtra State', summary: 'Reorganization of Bombay State created Marathi-speaking Maharashtra with Mumbai as capital and Pune as cultural hub.', dynastyOrPower: 'Republic of India', lat: 18.52, lon: 73.856 },
      ],
      famousPeople: ['Shivaji', 'Savitribai Phule', 'Jyotirao Phule', 'Bal Gangadhar Tilak', 'B. R. Ambedkar'],
      sites: [
        { name: 'Sinhagad', kind: 'fort', year: '17th Century', lat: 18.366, lon: 73.755, description: 'Hill fortress famed for Tanaji Malusare’s 1670 battle.' },
        { name: 'Shaniwar Wada', kind: 'monument', year: '1732', lat: 18.519, lon: 73.855, description: 'Fortified palace complex of the Peshwas in central Pune.' },
        { name: 'Aga Khan Palace', kind: 'monument', year: '1892', lat: 18.552, lon: 73.901, description: 'National memorial where Mahatma Gandhi and Kasturba Gandhi were interned during 1942.' },
        { name: 'Ajanta Caves', kind: 'unesco', year: '2nd BCE – 5th CE', lat: 20.551, lon: 75.703, description: 'UNESCO World Heritage rock-cut Buddhist cave monuments in Maharashtra.' },
      ],
    },
    travel: {
      currency: 'INR (₹)',
      language: 'Marathi, Hindi, English',
      bestSeason: 'Oct – Feb (cool & clear)',
      visaNote: 'Indian e-Visa available for 160+ nationalities',
      budgetPerDayUsd: '$30 – $95 / day',
      attractions: [
        { name: 'Sinhagad Fort', category: 'Adventure', lat: 18.366, lon: 73.755, rating: '4.6 / 5', hours: '06:00 – 18:00', feeNote: '₹20–₹50 entry (verify at gate)', description: 'Classic Sahyadri ridge trek with panoramic Western Ghats views and local pitla-bhakri.', source: 'Maharashtra Tourism' },
        { name: 'Shaniwar Wada', category: 'Heritage', lat: 18.519, lon: 73.855, rating: '4.4 / 5', hours: '09:30 – 17:30', feeNote: '₹25 Indian / ₹300 Foreign (ASI)', description: '18th-century Maratha citadel surrounded by Kasba Peth, Tulsi Baug, and historic wadas.', source: 'Archaeological Survey of India' },
        { name: 'Kalsubai', category: 'Nature', lat: 19.601, lon: 73.709, rating: '4.8 / 5', hours: '24 Hours', feeNote: 'Forest checkpost fee', description: 'Highest peak in Maharashtra with monsoon waterfalls and cloud forests.', source: 'Sahyadri Eco-Guide' },
        { name: 'Koregaon Park, Pune', category: 'City Guide', lat: 18.536, lon: 73.893, rating: '4.7 / 5', hours: '08:00 – 23:30', feeNote: 'A la carte', description: 'Tree-lined avenues, Osho Teerth Park, cafes, and Pune dining culture.', source: 'Local City Guide' },
      ],
    },
  },
  {
    key: 'india',
    label: 'India',
    eraStops: [
      { year: 2026, label: '2026', eraTitle: 'Republic of India', summary: 'Modern digital & industrial economy.' },
      { year: 1947, label: '1947', eraTitle: 'Independence', summary: 'End of British Raj & Adoption of Constitution (1950).' },
      { year: 1674, label: '1674', eraTitle: 'Maratha & Mughal Era', summary: 'Maratha Swarajya and late Mughal imperial period.' },
      { year: -300, label: '300 BCE', eraTitle: 'Mauryan Empire', summary: 'Subcontinental empire from Pataliputra.' },
    ],
    history: {
      note: 'Covers major pan-Indian eras documented by ASI and historical consensus.',
      milestones: [
        { year: '2600 – 1900 BCE', era: 'Bronze Age', title: 'Indus Valley Civilization', summary: 'Planned urban centers at Dholavira, Lothal, and Rakhigarhi.', dynastyOrPower: 'Harappan Civilization', lat: 23.88, lon: 70.21 },
        { year: '322 – 185 BCE', era: 'Classical', title: 'Mauryan Empire & Ashokan Edicts', summary: 'Subcontinental empire unified under Chandragupta and Ashoka.', dynastyOrPower: 'Mauryan Empire', lat: 25.6, lon: 85.13 },
        { year: '1674 – 1818', era: 'Early Modern', title: 'Maratha Confederacy', summary: 'Major indigenous power across Western, Central, and Northern India.', dynastyOrPower: 'Maratha Empire', lat: 18.52, lon: 73.85 },
        { year: '15 Aug 1947', era: 'Independence', title: 'Indian Independence & Republic (1950)', summary: 'End of British Raj and adoption of the Constitution of India.', dynastyOrPower: 'Republic of India', lat: 28.61, lon: 77.2 },
      ],
      famousPeople: ['Shivaji', 'Mahatma Gandhi', 'B. R. Ambedkar', 'A. P. J. Abdul Kalam', 'C. V. Raman'],
      sites: [
        { name: 'Taj Mahal', kind: 'unesco', year: '1648', lat: 27.175, lon: 78.042, description: 'UNESCO World Heritage marble mausoleum on the Yamuna bank.' },
        { name: 'Red Fort', kind: 'unesco', year: '1648', lat: 28.656, lon: 77.241, description: 'UNESCO Citadel and site of India’s annual Independence Day address.' },
        { name: 'Hampi', kind: 'unesco', year: '14th–16th CE', lat: 15.335, lon: 76.46, description: 'Capital ruins of the Vijayanagara Empire along the Tungabhadra river.' },
      ],
    },
    travel: {
      currency: 'INR (₹)',
      language: '22 scheduled languages + English',
      bestSeason: 'Oct – Mar (Plains) / May – Sep (Himalayas)',
      visaNote: 'e-Visa portal via indianvisaonline.gov.in',
      budgetPerDayUsd: '$35 – $120 / day',
      attractions: [
        { name: 'Taj Mahal', category: 'Heritage', lat: 27.175, lon: 78.042, rating: '4.9 / 5', hours: '06:00 – 18:30 (Closed Fri)', feeNote: '₹50 + ₹200 mausoleum / ₹1,300 Foreign (ASI)', description: 'Iconic UNESCO heritage architecture at sunrise.', source: 'UNESCO / ASI' },
        { name: 'Kaziranga National Park', category: 'Nature', lat: 26.577, lon: 93.171, rating: '4.8 / 5', hours: 'Nov – Apr Safaris', feeNote: 'Park jeep permit', description: 'UNESCO Biosphere home to the greater one-horned rhinoceros.', source: 'UNESCO WHC' },
        { name: 'Rishikesh', category: 'Adventure', lat: 30.086, lon: 78.267, rating: '4.7 / 5', hours: 'Sep – Jun', feeNote: 'Operator dependent', description: 'Ganga Grade III–IV rafting, bungee jumping, and Himalayan foothills.', source: 'Adventure Directory' },
      ],
    },
  },
  {
    key: 'china',
    label: 'China',
    eraStops: [
      { year: 2026, label: '2026', eraTitle: 'Modern China', summary: 'Global manufacturing, tech & urban corridor era.' },
      { year: 1947, label: '1949', eraTitle: 'Founding of PRC', summary: '1949 proclamation and late-20th century economic reforms.' },
      { year: 1674, label: '1644', eraTitle: 'Qing Dynasty', summary: 'Imperial Qing rule from Beijing & Jiangnan port growth.' },
      { year: -300, label: '221 BCE', eraTitle: 'Qin Unification', summary: 'First unified Chinese empire, Great Wall & Terracotta Army.' },
    ],
    history: {
      note: 'Chronology follows standard Chinese dynastic and modern archival records.',
      milestones: [
        { year: '221 – 206 BCE', era: 'Imperial Origin', title: 'Qin Shi Huang Unifies China', summary: 'Standardized script, currency, roads, and linked northern frontier walls.', dynastyOrPower: 'Qin Dynasty', lat: 34.38, lon: 109.27 },
        { year: '618 – 907 CE', era: 'Golden Age', title: 'Tang Dynasty & Silk Road Trade', summary: 'Cosmopolitan Chang’an (Xi’an), poetry, and trans-Eurasian Silk Road commerce.', dynastyOrPower: 'Tang Dynasty', lat: 34.26, lon: 108.94 },
        { year: '1368 – 1644', era: 'Ming Era', title: 'Forbidden City & Maritime Voyages', summary: 'Construction of Beijing’s Forbidden City and Zheng He’s Indian Ocean expeditions.', dynastyOrPower: 'Ming Dynasty', lat: 39.916, lon: 116.397 },
        { year: '1644 – 1912', era: 'Qing Era', title: 'Qing Empire & Shanghai Treaty Port Rise', summary: 'Territorial peak in the 18th century followed by 19th-century port transformations in Shanghai.', dynastyOrPower: 'Qing Dynasty', lat: 31.23, lon: 121.47 },
        { year: '1949 – Present', era: 'Modern', title: 'PRC & Reform and Opening-Up (1978)', summary: 'Founding of the People’s Republic of China and rapid urbanization across Shanghai, Beijing & Shenzhen.', dynastyOrPower: 'People’s Republic of China', lat: 39.9, lon: 116.4 },
      ],
      famousPeople: ['Confucius', 'Qin Shi Huang', 'Zheng He', 'Sun Yat-sen', 'Tu Youyou'],
      sites: [
        { name: 'Forbidden City', kind: 'unesco', year: '1420', lat: 39.916, lon: 116.397, description: 'UNESCO imperial palace complex of the Ming and Qing dynasties in Beijing.' },
        { name: 'Great Wall of China', kind: 'unesco', year: '7th BCE – 17th CE', lat: 40.431, lon: 116.57, description: 'Monumental frontier fortification system across northern China.' },
        { name: 'Terracotta Army', kind: 'unesco', year: '210 BCE', lat: 34.384, lon: 109.278, description: 'Thousands of life-sized clay soldiers guarding Qin Shi Huang’s mausoleum.' },
      ],
    },
    travel: {
      currency: 'CNY (¥)',
      language: 'Mandarin Chinese',
      bestSeason: 'Apr – May & Sep – Nov',
      visaNote: 'Check 240-hour visa-free transit or tourist visa policies',
      budgetPerDayUsd: '$60 – $160 / day',
      attractions: [
        { name: 'The Bund', category: 'City Guide', lat: 31.24, lon: 121.49, rating: '4.8 / 5', hours: '24 Hours (Lights till 22:00)', feeNote: 'Free waterfront promenade', description: 'Shanghai’s iconic historic waterfront facing Pudong’s futuristic skyline.', source: 'Shanghai Tourism' },
        { name: 'Great Wall at Mutianyu', category: 'Heritage', lat: 40.431, lon: 116.56, rating: '4.9 / 5', hours: '07:30 – 18:00', feeNote: '¥40–¥60 entry + cableway optional', description: 'Well-preserved Ming watchtowers winding along forested mountain ridges.', source: 'UNESCO WHC' },
        { name: 'Zhangjiajie National Forest Park', category: 'Nature', lat: 29.325, lon: 110.434, rating: '4.9 / 5', hours: '07:00 – 17:30', feeNote: 'Multi-day park pass ~¥227', description: 'Towering quartz-sandstone pillars rising through cloud valleys.', source: 'UNESCO Global Geopark' },
      ],
    },
  },
  {
    key: 'japan',
    label: 'Japan',
    eraStops: [
      { year: 2026, label: '2026', eraTitle: 'Modern Japan', summary: 'Shinkansen, robotics, and Pacific cultural hub.' },
      { year: 1947, label: '1945', eraTitle: 'Post-War Constitution', summary: '1947 Constitution & postwar economic miracle.' },
      { year: 1674, label: '1603', eraTitle: 'Edo / Tokugawa', summary: 'Tokugawa Shogunate & 260 years of Edo stability.' },
      { year: -300, label: '794 CE', eraTitle: 'Heian Kyoto', summary: 'Imperial court culture in Heian-kyo (Kyoto).' },
    ],
    history: {
      note: 'Historical periods from Yayoi/Yamato through Edo and modern Japan.',
      milestones: [
        { year: '794 – 1185', era: 'Classical', title: 'Heian Period (Kyoto)', summary: 'Court culture, literature (Tale of Genji), and imperial capital at Heian-kyo.', dynastyOrPower: 'Imperial Court', lat: 35.01, lon: 135.76 },
        { year: '1603 – 1868', era: 'Edo Period', title: 'Tokugawa Shogunate', summary: '260+ years of peace centered in Edo (modern Tokyo).', dynastyOrPower: 'Tokugawa Shogunate', lat: 35.68, lon: 139.75 },
        { year: '1868', era: 'Modern', title: 'Meiji Restoration', summary: 'Rapid industrialization and constitutional modernization.', dynastyOrPower: 'Japan', lat: 35.68, lon: 139.75 },
      ],
      famousPeople: ['Tokugawa Ieyasu', 'Murasaki Shikibu', 'Katsushika Hokusai', 'Hayao Miyazaki'],
      sites: [
        { name: 'Himeji Castle', kind: 'unesco', year: '1609', lat: 34.839, lon: 134.693, description: 'UNESCO White Heron feudal fortress.' },
        { name: 'Nijō Castle', kind: 'unesco', year: '1603', lat: 35.014, lon: 135.748, description: 'UNESCO shogunal palace in Kyoto.' },
      ],
    },
    travel: {
      currency: 'JPY (¥)',
      language: 'Japanese',
      bestSeason: 'Mar – May (Sakura) & Oct – Nov (Autumn)',
      visaNote: 'Visa-exempt for many passports; Visit Japan Web QR recommended',
      budgetPerDayUsd: '$90 – $210 / day',
      attractions: [
        { name: 'Mount Fuji', category: 'Nature', lat: 35.36, lon: 138.727, rating: '4.9 / 5', hours: 'Climbing Jul – Sep', feeNote: '¥2,000–¥4,000 trail fee', description: 'Iconic stratovolcano, volcanic hot springs, and Lake Ashi.', source: 'UNESCO / JNTO' },
        { name: 'Shibuya', category: 'City Guide', lat: 35.659, lon: 139.7, rating: '4.8 / 5', hours: '06:00 – 23:00', feeNote: 'Free / Transit IC card', description: 'Tokyo cultural district, Scramble Crossing, dining, and skyline views.', source: 'Tokyo Guide' },
      ],
    },
  },
  {
    key: 'united states',
    label: 'United States',
    eraStops: [
      { year: 2026, label: '2026', eraTitle: 'Modern USA', summary: 'Digital, aerospace, and global financial network.' },
      { year: 1947, label: '1969', eraTitle: 'Apollo & Civil Rights', summary: 'Space Race Moon landing & mid-century transformation.' },
      { year: 1674, label: '1776', eraTitle: 'American Independence', summary: 'Declaration of Independence & Constitutional Republic.' },
      { year: -300, label: 'Pre-1492', eraTitle: 'Indigenous Nations', summary: 'Ancestral Puebloan, Mississippian & Haudenosaunee nations.' },
    ],
    history: {
      note: 'Covers Indigenous civilizations, colonial era, independence, and modern US history.',
      milestones: [
        { year: 'c. 1050 – 1350 CE', era: 'Indigenous', title: 'Cahokia & Puebloan Networks', summary: 'Large urban mound complexes along the Mississippi and Ancestral Puebloan towns in the Southwest.', dynastyOrPower: 'Mississippian & Puebloan Cultures', lat: 38.65, lon: -90.06 },
        { year: '4 Jul 1776', era: 'Founding', title: 'Declaration of Independence', summary: 'Thirteen colonies declared sovereignty and adopted the US Constitution in 1787.', dynastyOrPower: 'United States', lat: 39.948, lon: -75.15 },
        { year: '1861 – 1865', era: 'Reconstruction', title: 'Civil War & Abolition of Slavery', summary: 'Preservation of the Union and 13th Amendment ending slavery.', dynastyOrPower: 'United States', lat: 38.89, lon: -77.03 },
        { year: '20 Jul 1969', era: 'Space Age', title: 'Apollo 11 Lunar Landing', summary: 'First crewed landing on the Moon led by NASA from Cape Canaveral and Houston.', dynastyOrPower: 'NASA / United States', lat: 28.57, lon: -80.64 },
      ],
      famousPeople: ['Abraham Lincoln', 'Martin Luther King Jr.', 'Katherine Johnson', 'Harriet Tubman'],
      sites: [
        { name: 'Statue of Liberty', kind: 'unesco', year: '1886', lat: 40.689, lon: -74.044, description: 'UNESCO monument in New York Harbor.' },
        { name: 'Independence Hall', kind: 'unesco', year: '1753', lat: 39.948, lon: -75.15, description: 'Site where the Declaration of Independence and US Constitution were debated.' },
      ],
    },
    travel: {
      currency: 'USD ($)',
      language: 'English (plus Spanish & regional languages)',
      bestSeason: 'Apr – Jun & Sep – Oct',
      visaNote: 'ESTA for Visa Waiver countries or B1/B2 visa',
      budgetPerDayUsd: '$130 – $290 / day',
      attractions: [
        { name: 'Grand Canyon National Park', category: 'Nature', lat: 36.106, lon: -112.112, rating: '4.9 / 5', hours: '24 Hours', feeNote: '$35 per vehicle (7 days)', description: 'UNESCO-listed mile-deep gorge carved by the Colorado River.', source: 'US National Park Service' },
        { name: 'Central Park', category: 'City Guide', lat: 40.782, lon: -73.965, rating: '4.8 / 5', hours: '06:00 – 01:00', feeNote: 'Free public park', description: '843-acre green heart of Manhattan surrounded by museums.', source: 'NYC Guide' },
      ],
    },
  },
  {
    key: 'united kingdom',
    label: 'United Kingdom',
    eraStops: [
      { year: 2026, label: '2026', eraTitle: 'Modern UK', summary: 'Contemporary parliamentary democracy & global finance.' },
      { year: 1947, label: '1945', eraTitle: 'Post-WWII & NHS', summary: 'Post-war welfare state & Commonwealth transition.' },
      { year: 1674, label: '1760', eraTitle: 'Industrial Revolution', summary: 'Steam power, railways & maritime expansion.' },
      { year: -300, label: '1066 CE', eraTitle: 'Norman & Medieval', summary: 'Tower of London & Magna Carta (1215).' },
    ],
    history: {
      note: 'Traces British history from Roman Britannia and Magna Carta to the Industrial Revolution and modern UK.',
      milestones: [
        { year: '1215', era: 'Medieval', title: 'Magna Carta at Runnymede', summary: 'Foundational constitutional charter limiting royal authority under law.', dynastyOrPower: 'Kingdom of England', lat: 51.44, lon: -0.56 },
        { year: '1760 – 1840', era: 'Industrial', title: 'First Industrial Revolution', summary: 'Mechanized textiles, steam engines, and railways reshaped global manufacturing.', dynastyOrPower: 'United Kingdom', lat: 53.48, lon: -2.24 },
        { year: '1940 – 1948', era: 'Modern', title: 'WWII & Founding of the NHS', summary: 'Post-war reconstruction and establishment of universal healthcare.', dynastyOrPower: 'United Kingdom', lat: 51.5, lon: -0.12 },
      ],
      famousPeople: ['William Shakespeare', 'Isaac Newton', 'Ada Lovelace', 'Alan Turing'],
      sites: [
        { name: 'Tower of London', kind: 'unesco', year: '1078', lat: 51.508, lon: -0.075, description: 'Historic royal castle and UNESCO site on the Thames.' },
        { name: 'Stonehenge', kind: 'unesco', year: 'c. 2500 BCE', lat: 51.178, lon: -1.826, description: 'Prehistoric Neolithic stone circle on Salisbury Plain.' },
      ],
    },
    travel: {
      currency: 'GBP (£)',
      language: 'English (plus Welsh, Scots Gaelic)',
      bestSeason: 'May – Sep',
      visaNote: 'UK ETA or visitor visa depending on nationality',
      budgetPerDayUsd: '$120 – $260 / day',
      attractions: [
        { name: 'British Museum', category: 'Heritage', lat: 51.519, lon: -0.126, rating: '4.8 / 5', hours: '10:00 – 17:00', feeNote: 'Free general entry', description: 'World history, Rosetta Stone, and Enlightenment gallery in Bloomsbury.', source: 'London Culture' },
        { name: 'Scottish Highlands', category: 'Nature', lat: 57.12, lon: -4.71, rating: '4.9 / 5', hours: '24 Hours', feeNote: 'Free / Trail dependent', description: 'Dramatic glens, lochs, and Ben Nevis mountain trails.', source: 'VisitScotland' },
      ],
    },
  },
];

export function matchRegionalDossier(country: string, city?: string): RegionalDossier | null {
  const c = (city ?? '').toLowerCase();
  const co = country.toLowerCase();
  if (c.includes('pune') || c.includes('mumbai')) return REGIONAL_DOSSIERS.find((d) => d.key === 'pune') ?? null;
  if (co.includes('india')) return REGIONAL_DOSSIERS.find((d) => d.key === 'india') ?? null;
  if (co.includes('china') || c.includes('shanghai') || c.includes('beijing')) return REGIONAL_DOSSIERS.find((d) => d.key === 'china') ?? null;
  if (co.includes('japan') || c.includes('tokyo')) return REGIONAL_DOSSIERS.find((d) => d.key === 'japan') ?? null;
  if (co.includes('united states') || c.includes('new york') || c.includes('san francisco')) return REGIONAL_DOSSIERS.find((d) => d.key === 'united states') ?? null;
  if (co.includes('united kingdom') || c.includes('london')) return REGIONAL_DOSSIERS.find((d) => d.key === 'united kingdom') ?? null;
  return null;
}
