import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface LandmarkRecord {
  id: string;
  name: string;
  group: 'history' | 'travel';
  category: string;
  lat: number;
  lon: number;
  city?: string;
  country: string;
  iso2: string;
  region: string;
  historicalPeriod: string;
  year: string;
  eraYearMin: number;
  eraYearMax: number;
  associatedPeople: string[];
  associatedEvents: string[];
  unescoStatus: string;
  visitorInfo: {
    hours: string;
    feeNote: string;
    bestSeason: string;
    transportTip: string;
  };
  travelIntel?: {
    difficulty: string;
    distanceKm: number;
    elevationM: number;
    durationHours: string;
    routeSummary: string;
  };
  relatedLandmarkIds: string[];
  description: string;
  dataSource: string;
  verifiedAt: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.resolve(__dirname, '../../data/landmarks.json');

let cachedLandmarks: LandmarkRecord[] | null = null;
let cachedMtime = 0;

export function getAllLandmarks(): LandmarkRecord[] {
  const mtime = fs.statSync(DB_PATH).mtimeMs;
  if (cachedLandmarks && mtime === cachedMtime) return cachedLandmarks;
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  cachedLandmarks = JSON.parse(raw) as LandmarkRecord[];
  cachedMtime = mtime;
  return cachedLandmarks;
}

export function findLandmarkByIdOrName(idOrName: string): LandmarkRecord | undefined {
  const q = idOrName.toLowerCase().trim();
  return getAllLandmarks().find(
    (l) => l.id.toLowerCase() === q || l.name.toLowerCase() === q
  );
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getKnowledgeGraphForLandmark(idOrName: string) {
  const all = getAllLandmarks();
  const center = findLandmarkByIdOrName(idOrName);
  if (!center) return null;

  const explicitRelated = center.relatedLandmarkIds
    .map((rid) => all.find((l) => l.id === rid))
    .filter((x): x is LandmarkRecord => Boolean(x));

  const nearby = all
    .filter((l) => l.id !== center.id && !center.relatedLandmarkIds.includes(l.id))
    .map((l) => ({
      landmark: l,
      distanceKm: Math.round(haversineKm(center.lat, center.lon, l.lat, l.lon)),
    }))
    .filter((x) => x.distanceKm <= 350)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 3)
    .map((x) => x.landmark);

  const connectedLandmarks = [...explicitRelated, ...nearby].map((l) => ({
    id: l.id,
    name: l.name,
    group: l.group,
    category: l.category,
    year: l.year,
    lat: l.lat,
    lon: l.lon,
    distanceKm: Math.round(haversineKm(center.lat, center.lon, l.lat, l.lon)),
  }));

  return {
    landmark: center,
    connectedLandmarks,
  };
}
