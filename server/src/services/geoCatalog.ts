export interface GeoHub {
  country: string;
  iso2: string;
  lat: number;
  lon: number;
  aliases: string[];
}

export const GEO_HUBS: GeoHub[] = [
  { country: 'India', iso2: 'IN', lat: 20.5937, lon: 78.9629, aliases: ['india', 'indian', 'delhi', 'mumbai', 'modi'] },
  { country: 'United States', iso2: 'US', lat: 38.9072, lon: -77.0369, aliases: ['united states', 'u.s.', 'usa', 'america', 'american', 'washington', 'trump', 'biden', 'wall street'] },
  { country: 'China', iso2: 'CN', lat: 39.9042, lon: 116.4074, aliases: ['china', 'chinese', 'beijing', 'shanghai', 'xi jinping'] },
  { country: 'Japan', iso2: 'JP', lat: 35.6762, lon: 139.6503, aliases: ['japan', 'japanese', 'tokyo', 'yen'] },
  { country: 'United Kingdom', iso2: 'GB', lat: 51.5072, lon: -0.1276, aliases: ['uk', 'britain', 'british', 'london', 'england'] },
  { country: 'Germany', iso2: 'DE', lat: 52.52, lon: 13.405, aliases: ['germany', 'german', 'berlin'] },
  { country: 'France', iso2: 'FR', lat: 48.8566, lon: 2.3522, aliases: ['france', 'french', 'paris'] },
  { country: 'Russia', iso2: 'RU', lat: 55.7558, lon: 37.6173, aliases: ['russia', 'russian', 'moscow', 'kremlin', 'putin'] },
  { country: 'Ukraine', iso2: 'UA', lat: 50.4501, lon: 30.5234, aliases: ['ukraine', 'ukrainian', 'kyiv'] },
  { country: 'United Arab Emirates', iso2: 'AE', lat: 25.2048, lon: 55.2708, aliases: ['uae', 'dubai', 'abu dhabi', 'emirates'] },
  { country: 'Saudi Arabia', iso2: 'SA', lat: 24.7136, lon: 46.6753, aliases: ['saudi', 'riyadh'] },
  { country: 'Australia', iso2: 'AU', lat: -33.8688, lon: 151.2093, aliases: ['australia', 'australian', 'sydney', 'canberra'] },
  { country: 'Brazil', iso2: 'BR', lat: -23.5505, lon: -46.6333, aliases: ['brazil', 'brazilian', 'sao paulo', 'brasilia'] },
  { country: 'South Korea', iso2: 'KR', lat: 37.5665, lon: 126.978, aliases: ['south korea', 'korean', 'seoul'] },
  { country: 'Singapore', iso2: 'SG', lat: 1.3521, lon: 103.8198, aliases: ['singapore'] },
  { country: 'Pakistan', iso2: 'PK', lat: 33.6844, lon: 73.0479, aliases: ['pakistan', 'pakistani', 'islamabad', 'karachi', 'lahore'] },
  { country: 'Canada', iso2: 'CA', lat: 45.4215, lon: -75.6972, aliases: ['canada', 'canadian', 'ottawa', 'toronto'] },
  { country: 'Israel', iso2: 'IL', lat: 31.7683, lon: 35.2137, aliases: ['israel', 'israeli', 'jerusalem', 'tel aviv'] },
  { country: 'Iran', iso2: 'IR', lat: 35.6892, lon: 51.389, aliases: ['iran', 'iranian', 'tehran'] },
  { country: 'Turkey', iso2: 'TR', lat: 41.0082, lon: 28.9784, aliases: ['turkey', 'turkish', 'ankara', 'istanbul'] },
  { country: 'Indonesia', iso2: 'ID', lat: -6.2088, lon: 106.8456, aliases: ['indonesia', 'jakarta'] },
  { country: 'South Africa', iso2: 'ZA', lat: -26.2041, lon: 28.0473, aliases: ['south africa', 'johannesburg'] },
];

export function findGeoHub(countryOrIso: string): GeoHub | undefined {
  const q = countryOrIso.trim().toLowerCase();
  return GEO_HUBS.find(
    (h) => h.country.toLowerCase() === q || h.iso2.toLowerCase() === q
  );
}
