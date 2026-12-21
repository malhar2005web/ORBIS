import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAllLandmarks, LandmarkRecord } from './landmarkDb.js';
import {
  getAllSovereignCountries,
  getArcadeKnowledge,
  getNameThemAllSets,
  matchesCandidate,
  normalizeGeoText,
} from './arcadeDb.js';
import { fetchLiveInternetQuestions } from './liveQuizFetcher.js';

export function hashCountryToken(name: string): string {
  const s = name.trim().toLowerCase();
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export type ArcadeMode =
  | 'name-them-all'
  | 'where-am-i'
  | 'river-master'
  | 'landmark-hunter'
  | 'who-runs-world'
  | 'map-challenge'
  | 'daily';

export type ArcadeDifficulty =
  | 'Explorer'
  | 'Adventurer'
  | 'Geographer'
  | 'Historian'
  | 'World Master';

export interface ProgressiveAnswerSpec {
  city: string;
  cityAliases?: string[];
  stateOrProvince: string;
  stateAliases?: string[];
  country: string;
  countryAliases?: string[];
}

export interface FamilyFeudBoardSpec {
  boardId: string;
  prompt: string;
  slotsTotal: number;
  acceptedItems: Array<{ canonical: string; aliases: string[]; hint?: string; points: number }>;
  hintText: string;
}

export interface NameThemAllChallenge {
  id: string;
  category: 'continent' | 'world' | 'states' | 'rivers' | 'capitals' | 'borders';
  title: string;
  subtitle: string;
  standardNote?: string;
  timerSec: number;
  focusCenter: { lat: number; lon: number; dist?: number };
  focusCountry?: string;
  colorOnGlobe: 'country' | 'river' | 'state-in-country';
  items: Array<{
    canonical: string;
    globeName?: string;
    aliases: string[];
    hint?: string;
    territoryStatus?: string;
    riverPoints?: Array<[number, number]>;
  }>;
}

export interface ClientNameThemAllMeta {
  id: string;
  category: NameThemAllChallenge['category'];
  title: string;
  subtitle: string;
  standardNote?: string;
  totalCount: number;
  timerSec: number;
  focusCenter: { lat: number; lon: number; dist?: number };
  focusCountry?: string;
  colorOnGlobe: 'country' | 'river' | 'state-in-country';
}

export interface ClientArcadeQuestion {
  id: string;
  mode: ArcadeMode;
  subModeTag?: string;
  subType: ArcadeQuestion['subType'];
  difficulty: ArcadeDifficulty;
  timerSec: number;
  prompt: string;
  clue?: string;
  badge: string;
  sourceAttribution?: string;
  asOfDate?: string;
  isHistoricalOfficeholder?: boolean;
  options?: string[];
  /** Opaque FNV-1a hash of highlight country so DevTools cannot read target country name before submit */
  highlightCountryHash?: string;
  eraYearOverride?: number;
  riverOverlay?: ArcadeQuestion['riverOverlay'];
  /** Scrambled stages for route-order questions so order never leaks */
  routeStagesPool?: string[];
  exploreLandmarkName?: string;
}

export interface RareCup {
  id: string;
  name: string;
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Krilion Mythic';
  color: string;
  requirement: string;
}

export const KRILION_CUPS: RareCup[] = [
  { id: 'cup-pataliputra', name: 'Pataliputra Heritage Chalice', rarity: 'Common', color: '#cd7f32', requirement: 'Answer a Historical Geography or Cultural question correctly' },
  { id: 'cup-deccan', name: 'Deccan Precision Compass', rarity: 'Uncommon', color: '#068d89', requirement: 'Earn City-level precision (10 pts) in Where Am I? or Landmark Hunter' },
  { id: 'cup-sahyadri', name: 'Sahyadri Ember Goblet', rarity: 'Rare', color: '#d95700', requirement: 'Hit a 5-answer winning streak (1.5x multiplier)' },
  { id: 'cup-abyssal', name: 'Abyssal Ocean Cup', rarity: 'Epic', color: '#009ab3', requirement: 'Solve GLOBLE in <= 5 guesses or master a 3D River Route' },
  { id: 'cup-krilion', name: 'Krilion Celestial Globe Cup', rarity: 'Krilion Mythic', color: '#4b8300', requirement: 'Achieve 2.0x MAX streak (10+), 90%+ Daily Geo Challenge, or win a 2–8P World Battle' },
];

export interface ArcadeQuestion {
  id: string;
  mode: ArcadeMode;
  subModeTag?: string;
  subType:
    | 'progressive-text'
    | 'multiple-choice'
    | 'text-input'
    | 'globe-click'
    | 'river-challenge'
    | 'route-order'
    | 'border-match';
  difficulty: ArcadeDifficulty;
  timerSec: number;
  prompt: string;
  clue?: string;
  badge: string;
  sourceAttribution?: string;
  asOfDate?: string;
  isHistoricalOfficeholder?: boolean;
  options?: string[];
  canonicalAnswer: string;
  acceptedAliases: string[];
  progressive?: ProgressiveAnswerSpec;
  targetCoords?: { lat: number; lon: number; label: string; country: string; state?: string };
  highlightCountry?: string;
  eraYearOverride?: number;
  riverOverlay?: {
    id: string;
    name: string;
    points: Array<[number, number]>;
    fact: string;
  };
  routeOrderCorrect?: string[];
  exploreLandmarkName?: string;
  explanation: string;
}

export interface ValidationRequest {
  questionId: string;
  answerText?: string;
  pickedCoords?: { lat: number; lon: number; country?: string; nearestCity?: string };
  orderedRoute?: string[];
  streakBefore?: number;
}

export interface ValidationResult {
  correct: boolean;
  tier: 'city' | 'state' | 'country' | 'exact' | 'close' | 'wrong';
  basePoints: number;
  multiplier: number;
  awardedPoints: number;
  newStreak: number;
  distanceKm?: number;
  canonicalAnswer: string;
  explanation: string;
  targetCoords?: { lat: number; lon: number; label: string; country: string; state?: string };
  sourceAttribution?: string;
}

export interface RoomParticipant {
  playerName: string;
  score: number;
  bestStreak: number;
  accuracyPct: number;
  finished: boolean;
  updatedAt: string;
}

export interface ArcadeRoom {
  code: string;
  hostName: string;
  mode: ArcadeMode;
  difficulty: ArcadeDifficulty;
  maxPlayers: number;
  timerPerQuestionSec: number;
  questions: ClientArcadeQuestion[];
  players: RoomParticipant[];
  createdAt: string;
}

export interface LeaderboardEntry {
  playerName: string;
  region: 'India' | 'Asia' | 'Africa' | 'Worldwide';
  score: number;
  mode: ArcadeMode;
  difficulty: ArcadeDifficulty;
  titleBadge: string;
  recordedAt: string;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r;
  const dLon = (lon2 - lon1) * r;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a))));
}

export function calculateStreakMultiplier(consecutiveCorrect: number): number {
  // Exact PDF streak multiplier hierarchy capped at 2.0x
  if (consecutiveCorrect >= 10) return 2.0;
  if (consecutiveCorrect >= 5) return 1.5;
  if (consecutiveCorrect >= 3) return 1.2;
  return 1.0;
}

function landmarkCityName(lm: LandmarkRecord): string {
  if (lm.city) return lm.city;
  const r = lm.region.split(',')[0].trim();
  if (
    lm.id.includes('pune') ||
    lm.id.includes('sinhagad') ||
    lm.id.includes('shaniwar-wada') ||
    lm.id.includes('aga-khan-palace') ||
    lm.id.includes('koregaon-park')
  ) {
    return 'Pune';
  }
  if (lm.id.includes('raigad')) return 'Mahad';
  if (lm.id.includes('shivneri')) return 'Junnar';
  if (lm.id.includes('kalsubai')) return 'Bhandardara';
  if (lm.id.includes('gateway')) return 'Mumbai';
  if (lm.id.includes('ajanta') || lm.id.includes('ellora')) return 'Chhatrapati Sambhajinagar';
  if (lm.id.includes('taj-mahal')) return 'Agra';
  if (lm.id.includes('red-fort')) return 'New Delhi';
  if (lm.id.includes('hampi')) return 'Hampi';
  if (lm.id.includes('kaziranga')) return 'Golaghat';
  if (lm.id.includes('rishikesh')) return 'Rishikesh';
  if (lm.id.includes('great-wall') || lm.id.includes('forbidden')) return 'Beijing';
  if (lm.id.includes('terracotta')) return 'Xi’an';
  if (lm.id.includes('the-bund')) return 'Shanghai';
  if (lm.id.includes('zhangjiajie')) return 'Zhangjiajie';
  if (lm.id.includes('potala')) return 'Lhasa';
  if (lm.id.includes('shibuya')) return 'Tokyo';
  if (lm.id.includes('mount-fuji')) return 'Fujinomiya';
  if (lm.id.includes('kyoto') || lm.id.includes('nijo')) return 'Kyoto';
  if (lm.id.includes('himeji')) return 'Himeji';
  if (lm.id.includes('statue-of-liberty') || lm.id.includes('central-park')) return 'New York';
  if (lm.id.includes('independence')) return 'Philadelphia';
  if (lm.id.includes('grand-canyon')) return 'Grand Canyon Village';
  if (lm.id.includes('tower-of-london') || lm.id.includes('british-museum')) return 'London';
  if (lm.id.includes('stonehenge')) return 'Salisbury';
  if (lm.id.includes('highlands')) return 'Inverness';
  return r;
}

function buildAllQuestionsPool(): ArcadeQuestion[] {
  const db = getArcadeKnowledge();
  const landmarks = getAllLandmarks();
  const pool: ArcadeQuestion[] = [];

  // 1. Mode 2: Where Am I? (Progressive 10 / 5 / 3 Geography Scoring backed by Landmarks DB)
  for (const lm of landmarks) {
    const city = landmarkCityName(lm);
    const state = lm.region;
    const extraCityAliases = city === 'Chhatrapati Sambhajinagar' ? ['Aurangabad'] : city === 'Pune' ? ['Poona'] : [];
    const extraStateAliases =
      state === 'Maharashtra' ? ['MH', 'Deccan'] : state === 'Uttar Pradesh' ? ['UP'] : [];

    pool.push({
      id: `where-${lm.id}`,
      mode: 'where-am-i',
      subType: 'progressive-text',
      difficulty: lm.group === 'history' ? 'Historian' : 'Adventurer',
      timerSec: 20,
      prompt: `Where is ${lm.name} located?`,
      clue: `${lm.category} (${lm.year}) · ${lm.historicalPeriod} · ${lm.description}`,
      badge: 'WHERE AM I? · PROGRESSIVE 10/5/3',
      sourceAttribution: `${lm.dataSource} (Verified ${lm.verifiedAt})`,
      canonicalAnswer: `${city}, ${state}, ${lm.country}`,
      acceptedAliases: [city, state, lm.country],
      progressive: {
        city,
        cityAliases: extraCityAliases,
        stateOrProvince: state,
        stateAliases: extraStateAliases,
        country: lm.country,
        countryAliases: lm.country === 'United States' ? ['USA', 'US', 'America'] : lm.country === 'United Kingdom' ? ['UK', 'Britain'] : [],
      },
      targetCoords: { lat: lm.lat, lon: lm.lon, label: lm.name, country: lm.country, state },
      exploreLandmarkName: lm.name,
      explanation: `${lm.name} is situated in ${city} (${state}, ${lm.country}). Known figures: ${lm.associatedPeople.slice(0, 2).join(', ') || lm.historicalPeriod}.`,
    });
  }

  // 2. Mode 3: River Master (Origins, Termination, Basin, Tributaries, Ordered Route + 3D Globe Route!)
  for (const r of db.rivers) {
    const otherSeas = ['Bay of Bengal', 'Mediterranean Sea', 'Atlantic Ocean', 'Arabian Sea', 'Black Sea', 'North Sea', 'Gulf of Mexico', 'East China Sea', 'South China Sea']
      .filter((s) => normalizeGeoText(s) !== normalizeGeoText(r.termination))
      .slice(0, 3);

    pool.push({
      id: `river-origin-${r.id}`,
      mode: 'river-master',
      subType: 'river-challenge',
      difficulty: 'Adventurer',
      timerSec: 20,
      prompt: `Where does the ${r.name} originate?`,
      clue: `Length: ${r.lengthKm.toLocaleString()} km · Crosses: ${r.countriesCrossed.slice(0, 4).join(', ')}`,
      badge: 'RIVER MASTER · HEADWATERS',
      sourceAttribution: 'HydroSHEDS & Global Drainage Atlas',
      canonicalAnswer: r.origin,
      acceptedAliases: [r.headwaterLakeOrSource, ...r.originAliases],
      riverOverlay: { id: r.id, name: r.name, points: r.points, fact: r.fact },
      explanation: `${r.name} originates at ${r.origin}. ${r.fact}`,
    });

    pool.push({
      id: `river-mouth-${r.id}`,
      mode: 'river-master',
      subType: 'multiple-choice',
      difficulty: 'Adventurer',
      timerSec: 18,
      prompt: `Which sea or ocean does the ${r.name} empty into?`,
      clue: `Major tributaries include ${r.tributaries.slice(0, 3).join(', ')}.`,
      badge: 'RIVER MASTER · TERMINATION',
      options: [r.termination, ...otherSeas],
      canonicalAnswer: r.termination,
      acceptedAliases: r.terminationAliases,
      riverOverlay: { id: r.id, name: r.name, points: r.points, fact: r.fact },
      explanation: `${r.name} drains into the ${r.termination}.`,
    });

    pool.push({
      id: `river-route-${r.id}`,
      mode: 'river-master',
      subType: 'route-order',
      difficulty: 'Geographer',
      timerSec: 25,
      prompt: `Arrange the ${r.name}'s flow order from source to mouth:`,
      clue: `Click stages from headwaters to ${r.termination}. Countries: ${r.countriesCrossed.join(' → ')}`,
      badge: 'RIVER MASTER · ROUTE ORDER',
      routeOrderCorrect: r.routeOrder,
      canonicalAnswer: r.routeOrder.join(' → '),
      acceptedAliases: [r.routeOrder.join(' -> '), r.routeOrder.join(', ')],
      riverOverlay: { id: r.id, name: r.name, points: r.points, fact: r.fact },
      explanation: `Downstream sequence: ${r.routeOrder.join(' → ')}.`,
    });
  }

  // 3. Mode 4: Landmark Hunter (Click directly on the 3D Globe!)
  for (const lm of landmarks.slice(0, 18)) {
    pool.push({
      id: `locate-${lm.id}`,
      mode: 'landmark-hunter',
      subType: 'globe-click',
      difficulty: lm.group === 'history' ? 'Historian' : 'Adventurer',
      timerSec: 25,
      prompt: `Locate "${lm.name}" directly on the 3D globe!`,
      clue: `Click the country/region where this ${lm.category} stands (${lm.historicalPeriod}).`,
      badge: 'LANDMARK HUNTER · CLICK THE GLOBE',
      sourceAttribution: `${lm.dataSource} · ${lm.verifiedAt}`,
      canonicalAnswer: `${lm.name} (${lm.region}, ${lm.country})`,
      acceptedAliases: [lm.country, lm.region, lm.name],
      targetCoords: { lat: lm.lat, lon: lm.lon, label: lm.name, country: lm.country, state: lm.region },
      exploreLandmarkName: lm.name,
      explanation: `${lm.name} sits at ${lm.lat.toFixed(2)}°, ${lm.lon.toFixed(2)}° in ${lm.region}, ${lm.country}.`,
    });
  }

  // Mountain Climber & World Records inside Landmark Hunter
  for (const rec of db.recordsAndFacts) {
    pool.push({
      id: `record-${rec.id}`,
      mode: 'landmark-hunter',
      subType: 'text-input',
      difficulty: (rec.difficulty as ArcadeDifficulty) || 'Geographer',
      timerSec: 20,
      prompt: rec.prompt,
      clue: `Topic: ${rec.topic}`,
      badge: `${rec.topic.toUpperCase()} · WORLD RECORDS`,
      canonicalAnswer: rec.answer,
      acceptedAliases: rec.aliases,
      targetCoords: { lat: rec.lat, lon: rec.lon, label: rec.answer, country: '' },
      explanation: `${rec.answer} — ${rec.fact}`,
    });
  }

  // 4. Mode 5: Who Runs the World? (Hard Mode · Strict Verified "As Of" Date & Historical Separation)
  for (const ldr of db.leaders) {
    pool.push({
      id: `leader-${ldr.id}`,
      mode: 'who-runs-world',
      subType: 'text-input',
      difficulty: ldr.isHistorical ? 'Historian' : 'World Master',
      timerSec: 20,
      prompt: ldr.isHistorical
        ? `[HISTORICAL] Who served as ${ldr.office} of ${ldr.country}?`
        : `Who serves as the ${ldr.office} of ${ldr.country}?`,
      clue: `Seat/Capital: ${ldr.capital} · Verified as of ${ldr.asOf}`,
      badge: ldr.isHistorical ? 'HISTORICAL OFFICEHOLDER' : 'CURRENT AFFAIRS · HARD MODE',
      sourceAttribution: ldr.source,
      asOfDate: ldr.asOf,
      isHistoricalOfficeholder: ldr.isHistorical,
      canonicalAnswer: ldr.name,
      acceptedAliases: ldr.aliases,
      highlightCountry: ldr.isHistorical ? undefined : ldr.country,
      explanation: `${ldr.name} — ${ldr.eraNote} (Source: ${ldr.source}, As of ${ldr.asOf}).`,
    });
  }

  // Political Systems & Orgs
  for (const c of db.countries.slice(0, 14)) {
    pool.push({
      id: `capital-${c.id}`,
      mode: 'who-runs-world',
      subType: 'text-input',
      difficulty: 'Explorer',
      timerSec: 18,
      prompt: `What is the capital city of ${c.name} (${c.flagEmoji})?`,
      clue: `Region: ${c.continent} · Organizations: ${c.organizations.slice(0, 3).join(', ')}`,
      badge: 'CAPITAL RUSH',
      canonicalAnswer: c.capital,
      acceptedAliases: c.capitalAliases,
      highlightCountry: c.name,
      explanation: `${c.capital} is the capital of ${c.name}. System: ${c.politicalSystem}.`,
    });
  }

  // 5. Mode 6: Map Challenge (Earth Quiz Highlighted Country MC + Farther North + Historical Empire + Border Battle + Flag Frenzy)
  const countriesByCont = (cont: string) =>
    db.countries.filter((x) => x.continent === cont).map((x) => x.name);

  for (const c of db.countries) {
    const sameContDistractors = countriesByCont(c.continent).filter((n) => n !== c.name);
    const fallbackDistractors = db.countries.map((x) => x.name).filter((n) => n !== c.name);
    const distractors = (sameContDistractors.length >= 3 ? sameContDistractors : fallbackDistractors).slice(0, 3);

    // Classic PDF Page 1 Earth Quiz: Highlighted Country on Globe + 4 choices + 12s timer
    pool.push({
      id: `map-mc-${c.id}`,
      mode: 'map-challenge',
      subModeTag: 'map-quiz',
      subType: 'multiple-choice',
      difficulty: 'Explorer',
      timerSec: 12,
      prompt: `What country is highlighted on the 3D globe?`,
      clue: `Continent: ${c.continent} · Inspect coastline, borders & neighbors (hover tooltips locked!)`,
      badge: 'MAP CHALLENGE · WHAT COUNTRY IS IT?',
      options: [c.name, ...distractors],
      highlightCountry: c.name === 'United States' ? 'United States of America' : c.name,
      canonicalAnswer: c.name,
      acceptedAliases: c.aliases,
      explanation: `${c.name} ${c.flagEmoji} — Capital: ${c.capital} (${c.continent}).`,
    });

    // Hard Map Challenge typing
    pool.push({
      id: `map-country-${c.id}`,
      mode: 'map-challenge',
      subModeTag: 'map-quiz',
      subType: 'text-input',
      difficulty: 'Geographer',
      timerSec: 18,
      prompt: `Type the name of the country highlighted in neon orange on the 3D globe:`,
      clue: `Region: ${c.continent} · Capital starts with "${c.capital[0]}"`,
      badge: 'MAP CHALLENGE · TYPE NATION',
      highlightCountry: c.name === 'United States' ? 'United States of America' : c.name,
      canonicalAnswer: c.name,
      acceptedAliases: c.aliases,
      explanation: `${c.name} ${c.flagEmoji} — Capital: ${c.capital}.`,
    });

    if (c.borders.length >= 2) {
      pool.push({
        id: `border-${c.id}`,
        mode: 'map-challenge',
        subModeTag: 'border-battle',
        subType: 'border-match',
        difficulty: 'Geographer',
        timerSec: 20,
        prompt: `Border Battle: Name any sovereign country sharing a land border with ${c.name} (${c.flagEmoji}):`,
        clue: `${c.name} borders ${c.borders.length} neighbors.`,
        badge: 'BORDER BATTLE · NEIGHBORS',
        highlightCountry: c.name === 'United States' ? 'United States of America' : c.name,
        canonicalAnswer: c.borders[0],
        acceptedAliases: c.borders.slice(1),
        explanation: `${c.name} shares land borders with: ${c.borders.join(', ')}.`,
      });
    }

    pool.push({
      id: `flag-${c.id}`,
      mode: 'map-challenge',
      subModeTag: 'flag-frenzy',
      subType: 'text-input',
      difficulty: 'Explorer',
      timerSec: 15,
      prompt: `Flag Frenzy: Which country does this flag belong to?  ${c.flagEmoji}`,
      clue: `Continent: ${c.continent}`,
      badge: 'FLAG FRENZY',
      canonicalAnswer: c.name,
      acceptedAliases: c.aliases,
      targetCoords: { lat: c.lat, lon: c.lon, label: c.name, country: c.name },
      explanation: `${c.flagEmoji} is the national flag of ${c.name} (Capital: ${c.capital}).`,
    });
  }

  // PDF Page 5: "Show two cities and ask which is farther north"
  const northPairs: Array<[string, number, string, number, string]> = [
    ['Rome, Italy', 41.9, 'New York, USA', 40.71, 'Rome is at 41.9° N, slightly north of New York at 40.7° N!'],
    ['London, UK', 51.5, 'Calgary, Canada', 51.04, 'London (51.5° N) sits just north of Calgary (51.0° N).'],
    ['Beijing, China', 39.9, 'Lisbon, Portugal', 38.72, 'Beijing (39.9° N) lies farther north than Lisbon (38.7° N).'],
    ['Astana, Kazakhstan', 51.17, 'Berlin, Germany', 52.52, 'Berlin (52.5° N) is farther north than Astana (51.2° N).'],
    ['Tokyo, Japan', 35.67, 'Tehran, Iran', 35.69, 'Tehran (35.69° N) edges Tokyo (35.67° N) by ~2 km!'],
    ['New Delhi, India', 28.61, 'Cairo, Egypt', 30.04, 'Cairo (30.0° N) is ~160 km farther north than New Delhi (28.6° N).'],
    ['Venice, Italy', 45.44, 'Toronto, Canada', 43.65, 'Venice (45.4° N) is significantly farther north than Toronto (43.7° N).'],
    ['Moscow, Russia', 55.75, 'Edinburgh, UK', 55.95, 'Edinburgh (55.95° N) lies slightly north of Moscow (55.75° N).'],
  ];
  northPairs.forEach(([cityA, latA, cityB, latB, fact], idx) => {
    const winner = latA >= latB ? cityA : cityB;
    pool.push({
      id: `north-${idx}`,
      mode: 'map-challenge',
      subModeTag: 'farther-north',
      subType: 'multiple-choice',
      difficulty: 'Geographer',
      timerSec: 15,
      prompt: `Which city is farther NORTH in latitude?`,
      clue: `Compare northern latitudes across continents without peeking!`,
      badge: 'MAP CHALLENGE · FARTHER NORTH?',
      options: [cityA, cityB],
      canonicalAnswer: winner,
      acceptedAliases: [winner.split(',')[0].trim()],
      explanation: fact,
    });
  });

  // PDF Page 5 & Page 6 & Next-Level 3: Historical Geography Battle (1674, 1850, 300 BCE with provenance)
  const historicalMapQs: Array<{
    id: string;
    eraYear: number;
    prompt: string;
    clue: string;
    source: string;
    answer: string;
    aliases: string[];
    options: string[];
    explanation: string;
  }> = [
    {
      id: 'histmap-maratha-1674',
      eraYear: 1674,
      prompt: '1674 Historical Battle: Which sovereign empire controlled the highlighted Western Deccan & Konkan hill forts centered at Raigad?',
      clue: 'Era: 1674 CE · Confidence: Medium (Scholarly Consensus)',
      source: 'Schwartzberg Historical Atlas · Maratha State Chronicles (1674–1700 CE)',
      answer: 'Maratha Swarajya',
      aliases: ['Maratha', 'Maratha Empire', 'Marathas'],
      options: ['Maratha Swarajya', 'Mughal Empire', 'Vijayanagara Empire', 'Qing Empire'],
      explanation: 'On 6 June 1674, Chhatrapati Shivaji Maharaj was crowned sovereign of Maratha Swarajya at Raigad Fort.',
    },
    {
      id: 'histmap-qing-1674',
      eraYear: 1674,
      prompt: '1674 Historical Battle: Which imperial dynasty ruled Beijing, Manchuria, and the Yangtze Valley in 1674?',
      clue: 'Era: 1674 CE · Confidence: Medium (Scholarly Consensus)',
      source: 'Tan Qixiang Historical Atlas of China (1644–1912 CE)',
      answer: 'Qing Empire',
      aliases: ['Qing Dynasty', 'Qing', 'Manchu Qing'],
      options: ['Qing Empire', 'Ming Dynasty', 'Tang Dynasty', 'Tokugawa Shogunate'],
      explanation: 'The Qing Dynasty consolidated rule across China from 1644 under emperors Shunzhi and Kangxi.',
    },
    {
      id: 'histmap-india-1850',
      eraYear: 1850,
      prompt: '1850 Historical Battle: Before the 1857 Uprising and 1858 Crown Rule, which chartered power & subsidiary alliances administered this South Asian sphere?',
      clue: 'Era: 1850 CE · Confidence: High (Treaty/Cartographic Record)',
      source: 'Imperial Gazetteer of India (1849–1857 CE)',
      answer: 'East India Company',
      aliases: ['British East India Company', 'East India Company and Princely Spheres', 'EIC'],
      options: ['East India Company', 'Mughal Imperial Peak', 'Maratha Confederacy', 'Republic of India'],
      explanation: 'In 1850, Britain governed Indian Presidencies through the East India Company alongside autonomous subsidiary-alliance princely states until 1858.',
    },
    {
      id: 'histmap-usa-1850',
      eraYear: 1850,
      prompt: '1850 Historical Battle: Which North American state was newly admitted under the Compromise of 1850 on this continental map?',
      clue: 'Era: 1850 CE · Confidence: High (Treaty/Cartographic Record)',
      source: 'U.S. Geological Survey Territorial Evolution Dataset (1848–1853 CE)',
      answer: 'California',
      aliases: ['State of California'],
      options: ['California', 'Alaska', 'Hawaii', 'Arizona'],
      explanation: 'California entered the Union as the 31st state in September 1850 following the Treaty of Guadalupe Hidalgo (1848).',
    },
    {
      id: 'histmap-qing-1850',
      eraYear: 1850,
      prompt: '1850 Historical Battle: Which empire still held Outer Manchuria and Taiwan on 1850 treaty borders prior to 1858 Aigun cessions?',
      clue: 'Era: 1850 CE · Confidence: High (Treaty/Cartographic Record)',
      source: 'Tan Qixiang Historical Atlas (1820–1858 CE)',
      answer: 'Qing Empire',
      aliases: ['Qing Dynasty', 'Qing'],
      options: ['Qing Empire', 'Russian Empire', 'British Empire', 'Tokugawa Shogunate'],
      explanation: 'The Qing Empire reached maximum territorial continuity around 1820–1850 before treaties of Aigun (1858) and Peking (1860).',
    },
    {
      id: 'histmap-maurya-300bce',
      eraYear: -300,
      prompt: '300 BCE Historical Battle: Which empire unified most of the Indian subcontinent from Pataliputra in 300 BCE?',
      clue: 'Era: c. 300 BCE · Confidence: Approximate (Archaeological Reconstruction)',
      source: 'Classical Numismatic & Mauryan Epigraphic Records (c. 322–185 BCE)',
      answer: 'Maurya Empire',
      aliases: ['Mauryan Empire', 'Maurya', 'Mauryans'],
      options: ['Maurya Empire', 'Seleucid Empire', 'Gupta Empire', 'Sangam Kingdoms'],
      explanation: 'Chandragupta Maurya founded the Maurya Empire (322–185 BCE), unifying northern and central India.',
    },
    {
      id: 'histmap-seleucid-300bce',
      eraYear: -300,
      prompt: '300 BCE Historical Battle: Which Hellenistic successor empire stretched from Syria and Mesopotamia across Persia to Bactria?',
      clue: 'Era: c. 300 BCE · Confidence: Approximate (Archaeological Reconstruction)',
      source: 'Hellenistic Epigraphic & Coinage Reconstructions (312–63 BCE)',
      answer: 'Seleucid Empire',
      aliases: ['Seleucids', 'Seleucid'],
      options: ['Seleucid Empire', 'Ptolemaic Kingdom', 'Roman Republic', 'Carthaginian Republic'],
      explanation: 'Founded by Seleucus I Nicator after Alexander the Great, linking Mediterranean and Central Asian trade.',
    },
  ];
  for (const hq of historicalMapQs) {
    pool.push({
      id: hq.id,
      mode: 'map-challenge',
      subModeTag: 'time-traveller',
      subType: 'multiple-choice',
      difficulty: 'Historian',
      timerSec: 20,
      prompt: hq.prompt,
      clue: hq.clue,
      badge: 'HISTORICAL GEOGRAPHY BATTLE',
      sourceAttribution: hq.source,
      options: hq.options,
      eraYearOverride: hq.eraYear,
      canonicalAnswer: hq.answer,
      acceptedAliases: hq.aliases,
      explanation: hq.explanation,
    });
  }

  // Page 6: Geo Connections
  const geoConnections: Array<{ id: string; prompt: string; answer: string; aliases: string[]; options: string[]; exp: string }> = [
    { id: 'conn-1', prompt: 'Geo Connections: Which country connects the Yangtze River, Terracotta Army, and Forbidden City?', answer: 'China', aliases: ['PRC'], options: ['China', 'Japan', 'Mongolia', 'South Korea'], exp: 'All three iconic landmarks & river basins are in China.' },
    { id: 'conn-2', prompt: 'Geo Connections: Which continent links the Nile River, Serengeti Plains, and Table Mountain?', answer: 'Africa', aliases: [], options: ['Africa', 'South America', 'Asia', 'Australia'], exp: 'All three span Eastern, Northern, and Southern Africa.' },
    { id: 'conn-3', prompt: 'Geo Connections: Which river connects Black Forest (Germany), Vienna, Budapest, and Belgrade to the Black Sea?', answer: 'Danube', aliases: ['Danube River'], options: ['Danube', 'Rhine', 'Volga', 'Rhone'], exp: 'The Danube connects 10 European nations on its path to the Black Sea.' },
  ];
  for (const gc of geoConnections) {
    pool.push({
      id: gc.id,
      mode: 'map-challenge',
      subModeTag: 'geo-connections',
      subType: 'multiple-choice',
      difficulty: 'Adventurer',
      timerSec: 18,
      prompt: gc.prompt,
      badge: 'GEO CONNECTIONS',
      options: gc.options,
      canonicalAnswer: gc.answer,
      acceptedAliases: gc.aliases,
      explanation: gc.exp,
    });
  }

  return pool;
}

export function getNameThemAllChallenges(): NameThemAllChallenge[] {
  const sets = getNameThemAllSets();
  const db = getArcadeKnowledge();

  const makeCountryItems = (list: typeof sets.continents.Africa) =>
    list.map((c) => ({
      canonical: c.canonical,
      globeName: c.globeName ?? c.canonical,
      aliases: [...c.aliases, ...(c.globeName && c.globeName !== c.canonical ? [c.globeName] : [])],
      hint: c.capital,
    }));

  const worldList = getAllSovereignCountries();
  const china = db.countries.find((c) => c.name === 'China');
  const territoryStatusMap = new Map(
    sets.territoriesAndDisputed.map((t) => [normalizeGeoText(t.canonical), t.status])
  );

  return [
    {
      id: 'all-africa',
      category: 'continent',
      title: 'Countries in Africa',
      subtitle: `Name all ${sets.continents.Africa.length} African countries — guessed territories fill live on the globe!`,
      standardNote: 'Validated against African UN member polygons in Natural Earth 110m (excludes Western Sahara & Somaliland, tracked as disputed territories).',
      timerSec: 360,
      focusCenter: { lat: 4, lon: 20, dist: 2.3 },
      colorOnGlobe: 'country',
      items: makeCountryItems(sets.continents.Africa),
    },
    {
      id: 'all-asia',
      category: 'continent',
      title: 'Countries in Asia',
      subtitle: `Name all ${sets.continents.Asia.length} Asian entities in the Natural Earth 110m dataset.`,
      standardNote: 'Includes UN members in Asia + Taiwan & Palestine (labeled separately from sovereign UN members; Singapore <110m scale excluded).',
      timerSec: 360,
      focusCenter: { lat: 31, lon: 88, dist: 2.45 },
      colorOnGlobe: 'country',
      items: makeCountryItems(sets.continents.Asia).map((it) => ({
        ...it,
        territoryStatus: territoryStatusMap.get(normalizeGeoText(it.canonical)),
      })),
    },
    {
      id: 'all-europe',
      category: 'continent',
      title: 'Countries in Europe',
      subtitle: `Name all ${sets.continents.Europe.length} European nations on the 3D globe.`,
      standardNote: 'Natural Earth 110m scale Europe set (excludes sub-110m microstates Monaco, Vatican, Andorra, San Marino, Liechtenstein, Malta). Kosovo status noted.',
      timerSec: 300,
      focusCenter: { lat: 51, lon: 14, dist: 1.92 },
      colorOnGlobe: 'country',
      items: makeCountryItems(sets.continents.Europe).map((it) => ({
        ...it,
        territoryStatus: territoryStatusMap.get(normalizeGeoText(it.canonical)),
      })),
    },
    {
      id: 'all-north-america',
      category: 'continent',
      title: 'North & Central America',
      subtitle: `Name all ${sets.continents['North America'].length} nations across North & Central America & Caribbean.`,
      timerSec: 210,
      focusCenter: { lat: 28, lon: -92, dist: 2.25 },
      colorOnGlobe: 'country',
      items: makeCountryItems(sets.continents['North America']),
    },
    {
      id: 'all-south-america',
      category: 'continent',
      title: 'Countries in South America',
      subtitle: `Name all ${sets.continents['South America'].length} sovereign South American nations.`,
      timerSec: 150,
      focusCenter: { lat: -16, lon: -60, dist: 2.15 },
      colorOnGlobe: 'country',
      items: makeCountryItems(sets.continents['South America']),
    },
    {
      id: 'all-oceania',
      category: 'continent',
      title: 'Countries in Oceania',
      subtitle: `Name all ${sets.continents.Oceania.length} Oceania 110m-scale nations.`,
      timerSec: 120,
      focusCenter: { lat: -22, lon: 145, dist: 2.2 },
      colorOnGlobe: 'country',
      items: makeCountryItems(sets.continents.Oceania),
    },
    {
      id: 'all-world',
      category: 'world',
      title: `Natural Earth 110m Polygons (${worldList.length})`,
      subtitle: 'Name every polygon nation in the Natural Earth 110m dataset & watch the planet color in!',
      standardNote: 'UN Sovereign & Natural Earth 110m Polygons (excludes microstates <110m resolution; Taiwan, Kosovo & Palestine noted as contested/observer territories).',
      timerSec: 900,
      focusCenter: { lat: 20, lon: 25, dist: 2.95 },
      colorOnGlobe: 'country',
      items: makeCountryItems(worldList).map((it) => ({
        ...it,
        territoryStatus: territoryStatusMap.get(normalizeGeoText(it.canonical)),
      })),
    },
    {
      id: 'india-all-36',
      category: 'states',
      title: `India: 28 States + 8 UTs (${db.indianStates.length + sets.indianUnionTerritories.length})`,
      subtitle: 'Complete Indian Administrative Challenge: all 28 States AND all 8 official Union Territories!',
      standardNote: 'Official 28 States & 8 Union Territories of India (Ministry of Home Affairs / Census standard).',
      timerSec: 300,
      focusCenter: { lat: 22, lon: 79, dist: 1.88 },
      focusCountry: 'India',
      colorOnGlobe: 'state-in-country',
      items: [
        ...db.indianStates.map((s) => ({
          canonical: s.name,
          globeName: 'India',
          aliases: s.aliases,
          hint: `State · ${s.capital}`,
        })),
        ...sets.indianUnionTerritories.map((ut) => ({
          canonical: ut.canonical,
          globeName: 'India',
          aliases: ut.aliases,
          hint: `Union Territory · ${ut.capital}`,
          territoryStatus: 'Union Territory',
        })),
      ],
    },
    {
      id: 'states-india',
      category: 'states',
      title: `Indian States Only (${db.indianStates.length})`,
      subtitle: 'Name all 28 States of India.',
      timerSec: 240,
      focusCenter: { lat: 22, lon: 79, dist: 1.88 },
      focusCountry: 'India',
      colorOnGlobe: 'state-in-country',
      items: db.indianStates.map((s) => ({
        canonical: s.name,
        globeName: 'India',
        aliases: s.aliases,
        hint: s.capital,
      })),
    },
    {
      id: 'states-usa',
      category: 'states',
      title: `All U.S. States (${sets.usStates.length})`,
      subtitle: 'Inside-country challenge: name all 50 United States.',
      timerSec: 360,
      focusCenter: { lat: 39, lon: -97, dist: 1.98 },
      focusCountry: 'United States of America',
      colorOnGlobe: 'state-in-country',
      items: sets.usStates.map((s) => ({
        canonical: s.canonical,
        globeName: 'United States of America',
        aliases: s.aliases,
      })),
    },
    {
      id: 'world-rivers',
      category: 'rivers',
      title: `Major World Rivers (${db.rivers.length})`,
      subtitle: 'Type each major river — every correct answer draws that river live in glowing cyan across the 3D globe!',
      timerSec: 180,
      focusCenter: { lat: 24, lon: 42, dist: 2.75 },
      colorOnGlobe: 'river',
      items: db.rivers.map((r) => ({
        canonical: r.name,
        aliases: r.aliases,
        hint: `${r.origin} → ${r.termination}`,
        riverPoints: r.points,
      })),
    },
    {
      id: 'china-borders',
      category: 'borders',
      title: `Countries Bordering China (${china?.borders.length ?? 14})`,
      subtitle: 'Name every single sovereign country sharing a land border with China.',
      timerSec: 180,
      focusCenter: { lat: 36, lon: 100, dist: 2.1 },
      focusCountry: 'China',
      colorOnGlobe: 'country',
      items: (china?.borders ?? []).map((bName) => {
        const cObj = worldList.find((x) => x.canonical === bName || x.aliases.includes(bName));
        return {
          canonical: bName,
          globeName: cObj?.globeName ?? bName,
          aliases: cObj?.aliases ?? [],
        };
      }),
    },
    {
      id: 'europe-capitals',
      category: 'capitals',
      title: `All European Capitals (${sets.continents.Europe.length})`,
      subtitle: 'Name European national capitals — each solved capital highlights its nation in Europe!',
      timerSec: 300,
      focusCenter: { lat: 51, lon: 14, dist: 1.92 },
      colorOnGlobe: 'country',
      items: sets.continents.Europe.map((c) => {
        const dbC = db.countries.find((x) => x.name === c.canonical);
        return {
          canonical: c.capital ?? c.canonical,
          globeName: c.globeName ?? c.canonical,
          aliases: [...(dbC?.capitalAliases ?? []), c.canonical === 'Moldova' ? 'Chisinau' : ''].filter(Boolean),
          hint: c.canonical,
        };
      }),
    },
  ];
}

// Deterministic GLOBLE-style Mystery Country Proximity Game
const globleGames = new Map<string, { target: { canonical: string; globeName: string; continent: string; lat: number; lon: number }; guesses: string[] }>();

export function startGlobleGame() {
  const db = getArcadeKnowledge();
  const pick = db.countries[Math.floor(Math.random() * db.countries.length)];
  const gameId = `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const globeName = pick.name === 'United States' ? 'United States of America' : pick.name;
  globleGames.set(gameId, {
    target: {
      canonical: pick.name,
      globeName,
      continent: pick.continent,
      lat: pick.lat,
      lon: pick.lon,
    },
    guesses: [],
  });
  return { gameId, totalCountries: db.countries.length };
}

export function guessGlobleCountry(gameId: string, rawGuess: string) {
  const game = globleGames.get(gameId);
  if (!game) return { error: 'Game session expired' };
  const db = getArcadeKnowledge();
  const sets = getNameThemAllSets();
  const worldAll = getAllSovereignCountries();

  // Match against rich db first, then full NameThemAll world list
  const dbMatch = db.countries.find((c) => matchesCandidate(rawGuess, c.name, c.aliases));
  const worldMatch = worldAll.find((c) => matchesCandidate(rawGuess, c.canonical, c.aliases));
  if (!dbMatch && !worldMatch) {
    return { valid: false, reason: 'Unrecognized country name' };
  }

  const guessName = dbMatch?.name ?? worldMatch!.canonical;
  const guessGlobeName =
    worldMatch?.globeName ??
    (guessName === 'United States' ? 'United States of America' : guessName);

  const gLat = dbMatch?.lat ?? 15;
  const gLon = dbMatch?.lon ?? 15;
  const won = normalizeGeoText(guessName) === normalizeGeoText(game.target.canonical);
  const km = won ? 0 : haversineKm(gLat, gLon, game.target.lat, game.target.lon);
  const continentObj = Object.entries(sets.continents).find(([, list]) =>
    list.some((x) => normalizeGeoText(x.canonical) === normalizeGeoText(guessName))
  )?.[0];

  const heatColor = won
    ? '#22c55e'
    : km <= 900
      ? '#dc2626'
      : km <= 2400
        ? '#ff7300'
        : km <= 4800
          ? '#eab308'
          : '#38bdf8';

  if (!game.guesses.includes(guessName)) game.guesses.push(guessName);
  return {
    valid: true,
    won,
    guessName,
    globeName: guessGlobeName,
    distanceKm: km,
    heatColor,
    sameContinent: continentObj === game.target.continent,
    targetReveal: won ? game.target : undefined,
    guessesCount: game.guesses.length,
  };
}

const QUESTION_MAP = new Map<string, ArcadeQuestion>();
function ensurePool(): ArcadeQuestion[] {
  const pool = buildAllQuestionsPool();
  for (const q of pool) QUESTION_MAP.set(q.id, q);
  return pool;
}

export function getFamilyFeudBoards(): FamilyFeudBoardSpec[] {
  const db = getArcadeKnowledge();
  const china = db.countries.find((c) => c.name === 'China');
  const asiaCountries = db.countries.filter((c) => c.continent === 'Asia');
  const africaCountries = db.countries.filter((c) => c.continent === 'Africa');
  const europeCountries = db.countries.filter((c) => c.continent === 'Europe');

  return [
    {
      boardId: 'board-africa-5',
      prompt: 'Name countries in Africa',
      slotsTotal: 8,
      hintText: 'Any sovereign African country (e.g. Kenya, Morocco, Nigeria, Tanzania...)',
      acceptedItems: africaCountries.map((c, idx) => ({
        canonical: c.name,
        aliases: c.aliases,
        hint: c.capital,
        points: 10 + (idx % 3) * 5,
      })),
    },
    {
      boardId: 'board-asia-8',
      prompt: 'Name countries in Asia',
      slotsTotal: 10,
      hintText: 'Include East, South, Southeast, Central or West Asia (Türkiye/Turkey alias supported)',
      acceptedItems: asiaCountries.map((c, idx) => ({
        canonical: c.name,
        aliases: c.aliases,
        hint: c.capital,
        points: 10 + (idx % 3) * 5,
      })),
    },
    {
      boardId: 'board-india-states',
      prompt: 'Name Indian States',
      slotsTotal: 10,
      hintText: 'Enter any of the 28 states of India (e.g. Maharashtra, Karnataka, Odisha/Orissa)',
      acceptedItems: db.indianStates.map((s) => ({
        canonical: s.name,
        aliases: s.aliases,
        hint: s.capital,
        points: 15,
      })),
    },
    {
      boardId: 'board-china-borders',
      prompt: 'Name countries bordering China',
      slotsTotal: 8,
      hintText: 'China shares land borders with 14 neighbors across East, South, and Central Asia.',
      acceptedItems: (china?.borders ?? []).map((bName) => {
        const found = db.countries.find((c) => c.name === bName);
        return {
          canonical: bName,
          aliases: found?.aliases ?? [],
          hint: found?.capital,
          points: 20,
        };
      }),
    },
    {
      boardId: 'board-europe-capitals',
      prompt: 'Name European Capitals',
      slotsTotal: 8,
      hintText: 'Enter European national capitals (e.g. Paris, Warsaw, Vienna, Kyiv/Kiev)',
      acceptedItems: europeCountries.map((c) => ({
        canonical: c.capital,
        aliases: c.capitalAliases,
        hint: c.name,
        points: 15,
      })),
    },
  ];
}

export function sanitizeQuestionForClient(q: ArcadeQuestion): ClientArcadeQuestion {
  // Server-side anti-cheat: strip canonicalAnswer, acceptedAliases, progressive breakdown, targetCoords & explanation!
  let routeStagesPool: string[] | undefined;
  if (q.routeOrderCorrect) {
    routeStagesPool = shuffleWithRng(q.routeOrderCorrect, mulberry32(hashSeed(q.id + '-route')));
  }
  return {
    id: q.id,
    mode: q.mode,
    subModeTag: q.subModeTag,
    subType: q.subType,
    difficulty: q.difficulty,
    timerSec: q.timerSec,
    prompt: q.prompt,
    clue: q.clue,
    badge: q.badge,
    sourceAttribution: q.sourceAttribution,
    asOfDate: q.asOfDate,
    isHistoricalOfficeholder: q.isHistoricalOfficeholder,
    options: q.options,
    highlightCountryHash: q.highlightCountry ? hashCountryToken(q.highlightCountry) : undefined,
    eraYearOverride: q.eraYearOverride,
    riverOverlay: q.riverOverlay,
    routeStagesPool,
    exploreLandmarkName: q.exploreLandmarkName,
  };
}

export function getClientNameThemAllMeta(): ClientNameThemAllMeta[] {
  return getNameThemAllChallenges().map((ch) => ({
    id: ch.id,
    category: ch.category,
    title: ch.title,
    subtitle: ch.subtitle,
    standardNote: ch.standardNote,
    totalCount: ch.items.length,
    timerSec: ch.timerSec,
    focusCenter: ch.focusCenter,
    focusCountry: ch.focusCountry,
    colorOnGlobe: ch.colorOnGlobe,
  }));
}

// Server-Side Validated Name-Them-All Sessions (never ships full answer array to browser)
interface ServerNtaSession {
  sessionId: string;
  challenge: NameThemAllChallenge;
  guessedIndices: Set<number>;
}
const ntaSessions = new Map<string, ServerNtaSession>();

export function startNtaSession(challengeId: string) {
  const ch = getNameThemAllChallenges().find((c) => c.id === challengeId) ?? getNameThemAllChallenges()[0];
  const sessionId = `nta-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  ntaSessions.set(sessionId, {
    sessionId,
    challenge: ch,
    guessedIndices: new Set<number>(),
  });
  return {
    sessionId,
    meta: {
      id: ch.id,
      category: ch.category,
      title: ch.title,
      subtitle: ch.subtitle,
      standardNote: ch.standardNote,
      totalCount: ch.items.length,
      timerSec: ch.timerSec,
      focusCenter: ch.focusCenter,
      focusCountry: ch.focusCountry,
      colorOnGlobe: ch.colorOnGlobe,
    } satisfies ClientNameThemAllMeta,
  };
}

export function guessNtaItem(sessionId: string, rawGuess: string) {
  const sess = ntaSessions.get(sessionId);
  if (!sess) return { error: 'Session expired' };
  const idx = sess.challenge.items.findIndex((item) =>
    matchesCandidate(rawGuess, item.canonical, item.aliases)
  );
  if (idx === -1) return { matched: false, duplicate: false };
  if (sess.guessedIndices.has(idx)) {
    return {
      matched: false,
      duplicate: true,
      canonical: sess.challenge.items[idx].canonical,
    };
  }
  sess.guessedIndices.add(idx);
  const item = sess.challenge.items[idx];
  return {
    matched: true,
    duplicate: false,
    index: idx,
    canonical: item.canonical,
    globeName: item.globeName,
    hint: item.hint,
    territoryStatus: item.territoryStatus,
    riverPoints: item.riverPoints,
    solvedCount: sess.guessedIndices.size,
    totalCount: sess.challenge.items.length,
  };
}

export function revealNtaMissed(sessionId: string) {
  const sess = ntaSessions.get(sessionId);
  if (!sess) return { error: 'Session expired', missed: [] };
  const missed = sess.challenge.items
    .map((item, idx) => ({ idx, item }))
    .filter(({ idx }) => !sess.guessedIndices.has(idx))
    .map(({ idx, item }) => ({
      index: idx,
      canonical: item.canonical,
      globeName: item.globeName,
      territoryStatus: item.territoryStatus,
      riverPoints: item.riverPoints,
    }));
  return { missed };
}

export async function generateDynamicDeck(params: {
  mode: ArcadeMode;
  subMode?: string;
  difficulty?: ArcadeDifficulty;
  seedKey?: string;
  count?: number;
  seenIds?: string[];
  includeLiveInternet?: boolean;
}): Promise<ClientArcadeQuestion[]> {
  const pool = ensurePool();
  const seen = new Set(params.seenIds ?? []);
  const targetCount = params.count ?? 10;
  const rng = mulberry32(
    hashSeed(`${params.mode}-${params.subMode ?? 'all'}-${params.difficulty ?? 'all'}-${params.seedKey ?? Date.now()}`)
  );

  // Pull fresh non-repeating live internet questions (OpenTDB, TheTriviaAPI, REST Countries)
  let liveQuestions: ArcadeQuestion[] = [];
  const shouldFetchLive =
    params.includeLiveInternet !== false &&
    params.subMode !== 'time-traveller' &&
    params.subMode !== 'farther-north' &&
    params.subMode !== 'border-battle' &&
    params.mode !== 'where-am-i' &&
    params.mode !== 'river-master' &&
    params.mode !== 'landmark-hunter';

  if (shouldFetchLive) {
    try {
      liveQuestions = await fetchLiveInternetQuestions({
        mode: params.mode,
        subMode: params.subMode,
        difficulty: params.difficulty,
        count: params.subMode === 'flag-frenzy' ? 6 : 6,
        seenIds: seen,
      });
      for (const lq of liveQuestions) {
        QUESTION_MAP.set(lq.id, lq);
      }
    } catch {
      liveQuestions = [];
    }
  }

  let localCandidates = pool.filter((q) => !seen.has(q.id));
  if (localCandidates.length < 4) localCandidates = pool; // wrap gracefully once every question has been played

  if (params.subMode) {
    const subMatches = localCandidates.filter((q) => q.subModeTag === params.subMode);
    if (subMatches.length >= 2) localCandidates = subMatches;
  } else {
    if (params.mode !== 'daily') {
      localCandidates = localCandidates.filter((q) => q.mode === params.mode);
    }
    if (params.difficulty && params.mode !== 'daily') {
      const diffMatches = localCandidates.filter((q) => q.difficulty === params.difficulty);
      if (diffMatches.length >= 4) localCandidates = diffMatches;
    }
  }

  const orderedLocal = shuffleWithRng(localCandidates, rng).map((q) =>
    q.options ? { ...q, options: shuffleWithRng(q.options, rng) } : q
  );

  // Blend live fresh internet questions + curated 3D globe questions without duplicates
  const combined: ArcadeQuestion[] = [];
  const usedIds = new Set<string>();
  const maxLive = Math.min(liveQuestions.length, Math.ceil(targetCount * 0.6));
  for (const lq of liveQuestions.slice(0, maxLive)) {
    if (!usedIds.has(lq.id)) {
      usedIds.add(lq.id);
      combined.push(lq);
    }
  }
  for (const locQ of orderedLocal) {
    if (combined.length >= targetCount) break;
    if (!usedIds.has(locQ.id)) {
      usedIds.add(locQ.id);
      combined.push(locQ);
    }
  }

  return shuffleWithRng(combined, rng).slice(0, targetCount).map(sanitizeQuestionForClient);
}

export function generateSeededDeck(params: {
  mode: ArcadeMode;
  subMode?: string;
  difficulty?: ArcadeDifficulty;
  seedKey?: string;
  count?: number;
}): ClientArcadeQuestion[] {
  const pool = ensurePool();
  const rng = mulberry32(
    hashSeed(`${params.mode}-${params.subMode ?? 'all'}-${params.difficulty ?? 'all'}-${params.seedKey ?? Date.now()}`)
  );

  let candidates = pool;
  if (params.mode !== 'daily') {
    candidates = pool.filter((q) => q.mode === params.mode);
  }
  if (params.subMode) {
    const subMatches = pool.filter((q) => q.subModeTag === params.subMode);
    if (subMatches.length >= 2) candidates = subMatches;
  } else if (params.difficulty && params.mode !== 'daily') {
    const diffMatches = candidates.filter((q) => q.difficulty === params.difficulty);
    if (diffMatches.length >= 4) candidates = diffMatches;
  }

  const ordered = shuffleWithRng(candidates, rng).slice(0, params.count ?? 10);
  return ordered
    .map((q) => (q.options ? { ...q, options: shuffleWithRng(q.options, rng) } : q))
    .map(sanitizeQuestionForClient);
}

export function validateArcadeAnswer(req: ValidationRequest): ValidationResult {
  if (QUESTION_MAP.size === 0) ensurePool();
  const q = QUESTION_MAP.get(req.questionId);
  if (!q) {
    return {
      correct: false,
      tier: 'wrong',
      basePoints: 0,
      multiplier: 1,
      awardedPoints: 0,
      newStreak: 0,
      canonicalAnswer: 'Unknown',
      explanation: 'Question not found in deterministic validator.',
    };
  }

  const prevStreak = Math.max(0, req.streakBefore ?? 0);
  const input = (req.answerText ?? '').trim();

  // Case A: Globe Click Validation (Landmark Hunter / Map Click)
  if (q.subType === 'globe-click' && q.targetCoords && req.pickedCoords) {
    const km = haversineKm(
      req.pickedCoords.lat,
      req.pickedCoords.lon,
      q.targetCoords.lat,
      q.targetCoords.lon
    );
    const countryMatch =
      req.pickedCoords.country &&
      matchesCandidate(req.pickedCoords.country, q.targetCoords.country, q.acceptedAliases);

    let tier: ValidationResult['tier'] = 'wrong';
    let basePoints = 0;
    if (km <= 350) {
      tier = 'city';
      basePoints = 10;
    } else if (km <= 1100) {
      tier = 'state';
      basePoints = 5;
    } else if (countryMatch) {
      tier = 'country';
      basePoints = 3;
    }

    const correct = basePoints > 0;
    const newStreak = correct ? prevStreak + 1 : 0;
    const mult = correct ? calculateStreakMultiplier(newStreak) : 1;
    return {
      correct,
      tier,
      basePoints,
      multiplier: mult,
      awardedPoints: Math.round(basePoints * mult),
      newStreak,
      distanceKm: km,
      canonicalAnswer: q.canonicalAnswer,
      explanation: `${q.explanation} (Click distance: ${km.toLocaleString()} km away)`,
      targetCoords: q.targetCoords,
      sourceAttribution: q.sourceAttribution,
    };
  }

  // Case B: Route Order Sequence Validation
  if (q.subType === 'route-order' && q.routeOrderCorrect) {
    const userSeq = (req.orderedRoute ?? []).map(normalizeGeoText);
    const expectedSeq = q.routeOrderCorrect.map(normalizeGeoText);
    const exactMatch =
      userSeq.length === expectedSeq.length &&
      userSeq.every((item, idx) => item === expectedSeq[idx]);

    const newStreak = exactMatch ? prevStreak + 1 : 0;
    const mult = exactMatch ? calculateStreakMultiplier(newStreak) : 1;
    const basePoints = exactMatch ? 12 : 0;
    return {
      correct: exactMatch,
      tier: exactMatch ? 'exact' : 'wrong',
      basePoints,
      multiplier: mult,
      awardedPoints: Math.round(basePoints * mult),
      newStreak,
      canonicalAnswer: q.canonicalAnswer,
      explanation: q.explanation,
      targetCoords: q.targetCoords,
      sourceAttribution: q.sourceAttribution,
    };
  }

  // Case C: Progressive Geography Text Scoring (City = 10, State/Province = 5, Country = 3)
  if (q.subType === 'progressive-text' && q.progressive) {
    let tier: ValidationResult['tier'] = 'wrong';
    let basePoints = 0;

    if (matchesCandidate(input, q.progressive.city, q.progressive.cityAliases ?? [])) {
      tier = 'city';
      basePoints = 10;
    } else if (
      matchesCandidate(input, q.progressive.stateOrProvince, q.progressive.stateAliases ?? [])
    ) {
      tier = 'state';
      basePoints = 5;
    } else if (
      matchesCandidate(input, q.progressive.country, q.progressive.countryAliases ?? [])
    ) {
      tier = 'country';
      basePoints = 3;
    }

    const correct = basePoints > 0;
    const newStreak = correct ? prevStreak + 1 : 0;
    const mult = correct ? calculateStreakMultiplier(newStreak) : 1;
    return {
      correct,
      tier,
      basePoints,
      multiplier: mult,
      awardedPoints: Math.round(basePoints * mult),
      newStreak,
      canonicalAnswer: q.canonicalAnswer,
      explanation: q.explanation,
      targetCoords: q.targetCoords,
      sourceAttribution: q.sourceAttribution,
    };
  }

  // Case D: Canonical ID / Alias Deterministic Text Match
  const matched = matchesCandidate(input, q.canonicalAnswer, q.acceptedAliases);
  const newStreak = matched ? prevStreak + 1 : 0;
  const mult = matched ? calculateStreakMultiplier(newStreak) : 1;
  const basePoints = matched ? 10 : 0;

  return {
    correct: matched,
    tier: matched ? 'exact' : 'wrong',
    basePoints,
    multiplier: mult,
    awardedPoints: Math.round(basePoints * mult),
    newStreak,
    canonicalAnswer: q.canonicalAnswer,
    explanation: q.explanation,
    targetCoords: q.targetCoords,
    sourceAttribution: q.sourceAttribution,
  };
}

// Shared Multiplayer Rooms & Regional Leaderboards
const rooms = new Map<string, ArcadeRoom>();
const leaderboards: LeaderboardEntry[] = [
  { playerName: 'Aarav (Pune)', region: 'India', score: 145, mode: 'where-am-i', difficulty: 'Historian', titleBadge: 'Historian', recordedAt: '2026-12-16' },
  { playerName: 'Meera_Geo', region: 'Asia', score: 162, mode: 'river-master', difficulty: 'Geographer', titleBadge: 'World Master', recordedAt: '2026-12-16' },
  { playerName: 'KwameAtlas', region: 'Africa', score: 138, mode: 'map-challenge', difficulty: 'Geographer', titleBadge: 'Geographer', recordedAt: '2026-12-16' },
  { playerName: 'Elena_Orbit', region: 'Worldwide', score: 175, mode: 'daily', difficulty: 'World Master', titleBadge: 'World Master', recordedAt: '2026-12-16' },
];

export function createArcadeRoom(
  hostName: string,
  mode: ArcadeMode,
  difficulty: ArcadeDifficulty
): ArcadeRoom {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];

  const questions = generateSeededDeck({
    mode,
    difficulty,
    seedKey: `room-${code}`,
    count: 10,
  }).map((q) => ({ ...q, timerSec: 15 })); // PDF Room Rule: 15s per question!

  const room: ArcadeRoom = {
    code,
    hostName: hostName.trim() || 'Player 1',
    mode,
    difficulty,
    maxPlayers: 8,
    timerPerQuestionSec: 15,
    questions,
    players: [
      {
        playerName: hostName.trim() || 'Player 1',
        score: 0,
        bestStreak: 0,
        accuracyPct: 0,
        finished: false,
        updatedAt: new Date().toISOString(),
      },
    ],
    createdAt: new Date().toISOString(),
  };

  rooms.set(code, room);
  return room;
}

export function joinArcadeRoom(code: string, playerName: string): { room?: ArcadeRoom; error?: string } {
  const room = rooms.get(code.toUpperCase().trim());
  if (!room) return { error: 'Room code not found' };
  const cleanName = playerName.trim() || 'Explorer';
  const existing = room.players.some((p) => p.playerName.toLowerCase() === cleanName.toLowerCase());
  if (!existing && room.players.length >= room.maxPlayers) {
    return { error: `World Battle room is full (${room.maxPlayers}/${room.maxPlayers} players max).` };
  }
  if (!existing) {
    room.players.push({
      playerName: cleanName,
      score: 0,
      bestStreak: 0,
      accuracyPct: 0,
      finished: false,
      updatedAt: new Date().toISOString(),
    });
  }
  return { room };
}

export function getArcadeRoom(code: string): ArcadeRoom | null {
  return rooms.get(code.toUpperCase().trim()) ?? null;
}

export function submitRoomScore(
  code: string,
  playerName: string,
  score: number,
  bestStreak: number,
  accuracyPct: number,
  region: LeaderboardEntry['region'] = 'Worldwide'
): ArcadeRoom | null {
  const room = rooms.get(code.toUpperCase().trim());
  if (!room) return null;
  const cleanName = playerName.trim() || 'Explorer';
  let participant = room.players.find((p) => p.playerName.toLowerCase() === cleanName.toLowerCase());
  if (!participant) {
    participant = {
      playerName: cleanName,
      score,
      bestStreak,
      accuracyPct,
      finished: true,
      updatedAt: new Date().toISOString(),
    };
    room.players.push(participant);
  } else {
    participant.score = score;
    participant.bestStreak = bestStreak;
    participant.accuracyPct = accuracyPct;
    participant.finished = true;
    participant.updatedAt = new Date().toISOString();
  }
  room.players.sort((a, b) => b.score - a.score);

  recordLeaderboardScore({
    playerName: cleanName,
    region,
    score,
    mode: room.mode,
    difficulty: room.difficulty,
  });
  return room;
}

export function recordLeaderboardScore(params: {
  playerName: string;
  region: LeaderboardEntry['region'];
  score: number;
  mode: ArcadeMode;
  difficulty: ArcadeDifficulty;
}): LeaderboardEntry[] {
  const titleBadge =
    params.score >= 140
      ? 'World Master'
      : params.score >= 95
        ? 'Historian'
        : params.score >= 60
          ? 'Geographer'
          : 'Adventurer';

  leaderboards.push({
    playerName: params.playerName.trim() || 'Explorer',
    region: params.region,
    score: params.score,
    mode: params.mode,
    difficulty: params.difficulty,
    titleBadge,
    recordedAt: new Date().toISOString().slice(0, 10),
  });
  leaderboards.sort((a, b) => b.score - a.score);
  return leaderboards.slice(0, 25);
}

export function getLeaderboards(region?: string): LeaderboardEntry[] {
  const filtered =
    region && region !== 'Worldwide'
      ? leaderboards.filter((e) => e.region.toLowerCase() === region.toLowerCase())
      : leaderboards;
  return [...filtered].sort((a, b) => b.score - a.score).slice(0, 20);
}

// --- State Explorer Challenge (India States & U.S. States) ---
export interface StateExplorerRecord {
  name: string;
  country: 'India' | 'United States';
  capital: string;
  majorCities: string[];
  aliases: string[];
  neighbors: string[];
  bonusNeighbors: string[];
  lat: number;
  lon: number;
  summary: string;
}

export interface StateExplorerRevealCard {
  name: string;
  country: 'India' | 'United States';
  capital: string;
  majorCities: string[];
  lat: number;
  lon: number;
  summary: string;
  isBonus?: boolean;
}

interface StateExplorerSession {
  sessionId: string;
  country: 'India' | 'United States';
  target: StateExplorerRecord;
  discoveredNames: Set<string>;
  revealed: boolean;
}

const STATE_EXPLORER_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../data/stateExplorerData.json'
);

let cachedStateRecords: StateExplorerRecord[] | null = null;
const stateExplorerSessions = new Map<string, StateExplorerSession>();

function getStateExplorerRecords(): StateExplorerRecord[] {
  if (cachedStateRecords) return cachedStateRecords;
  const raw = fs.readFileSync(STATE_EXPLORER_PATH, 'utf8');
  const parsed = JSON.parse(raw) as { states: StateExplorerRecord[] };
  cachedStateRecords = parsed.states;
  return cachedStateRecords;
}

function toSafeStateCard(rec: StateExplorerRecord, isBonus = false): StateExplorerRevealCard {
  return {
    name: rec.name,
    country: rec.country,
    capital: rec.capital,
    majorCities: rec.majorCities,
    lat: rec.lat,
    lon: rec.lon,
    summary: rec.summary,
    isBonus,
  };
}

export function startStateExplorerSession(
  country: 'India' | 'United States',
  seenStates: string[] = []
) {
  const records = getStateExplorerRecords().filter(
    (s) => s.country === country && s.neighbors.length >= 2
  );
  const seenSet = new Set(seenStates.map((n) => n.trim().toLowerCase()));
  const unseen = records.filter((s) => !seenSet.has(s.name.toLowerCase()));
  const pool = unseen.length > 0 ? unseen : records;
  const target = pool[Math.floor(Math.random() * pool.length)];

  const sessionId = `se-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  stateExplorerSessions.set(sessionId, {
    sessionId,
    country,
    target,
    discoveredNames: new Set<string>(),
    revealed: false,
  });

  if (stateExplorerSessions.size > 500) {
    const oldestKey = stateExplorerSessions.keys().next().value;
    if (oldestKey) stateExplorerSessions.delete(oldestKey);
  }

  return {
    sessionId,
    country: target.country,
    target: toSafeStateCard(target),
    totalNeighbors: target.neighbors.length,
    bonusCount: target.bonusNeighbors.length,
    standardNote:
      target.country === 'India'
        ? 'Natural Earth 50m Admin-1 boundaries · Neighbouring States required (bordering Union Territories count as bonus). Note: small islands & enclaves simplify under 50m; 10m dataset planned for zoom-in precision.'
        : 'Natural Earth 50m Admin-1 boundaries · Land-bordering U.S. States required (Four Corners / water-adjacent pairs & D.C. count as bonus). Note: small islands & coastal enclaves simplify under 50m; 10m dataset planned for zoom-in precision.',
  };
}

export function guessStateExplorerNeighbor(
  sessionId: string,
  rawGuess: string,
  streakBefore = 0
) {
  const session = stateExplorerSessions.get(sessionId);
  if (!session) {
    return {
      matched: false,
      duplicate: false,
      alreadyTarget: false,
      error: 'State Explorer session expired — start a new state round.',
    };
  }

  const countryStates = getStateExplorerRecords().filter((s) => s.country === session.country);
  const target = session.target;

  if (matchesCandidate(rawGuess, target.name, target.aliases)) {
    return {
      matched: false,
      duplicate: false,
      alreadyTarget: true,
      isBonus: false,
      neighbor: null,
      recognizedName: target.name,
      discoveredCount: target.neighbors.filter((n) => session.discoveredNames.has(n)).length,
      totalNeighbors: target.neighbors.length,
      allFound: false,
      awardedPoints: 0,
      newStreak: streakBefore,
      multiplier: calculateStreakMultiplier(streakBefore),
    };
  }

  const matchRecord = (nameList: string[]): StateExplorerRecord | undefined => {
    for (const nbName of nameList) {
      const rec = countryStates.find((s) => s.name === nbName);
      if (rec && matchesCandidate(rawGuess, rec.name, rec.aliases)) {
        return rec;
      }
      if (!rec && matchesCandidate(rawGuess, nbName)) {
        return {
          name: nbName,
          country: session.country,
          capital: nbName,
          majorCities: [],
          aliases: [],
          neighbors: [],
          bonusNeighbors: [],
          lat: target.lat,
          lon: target.lon,
          summary: `${nbName} (${session.country})`,
        };
      }
    }
    return undefined;
  };

  let isBonus = false;
  let found = matchRecord(target.neighbors);
  if (!found) {
    found = matchRecord(target.bonusNeighbors);
    if (found) isBonus = true;
  }

  if (!found) {
    const validElsewhere = countryStates.find((s) => matchesCandidate(rawGuess, s.name, s.aliases));
    return {
      matched: false,
      duplicate: false,
      alreadyTarget: false,
      isBonus: false,
      neighbor: null,
      recognizedName: validElsewhere?.name ?? null,
      discoveredCount: target.neighbors.filter((n) => session.discoveredNames.has(n)).length,
      totalNeighbors: target.neighbors.length,
      allFound: false,
      awardedPoints: 0,
      newStreak: 0,
      multiplier: 1,
    };
  }

  if (session.discoveredNames.has(found.name)) {
    return {
      matched: false,
      duplicate: true,
      alreadyTarget: false,
      isBonus,
      neighbor: toSafeStateCard(found, isBonus),
      recognizedName: found.name,
      discoveredCount: target.neighbors.filter((n) => session.discoveredNames.has(n)).length,
      totalNeighbors: target.neighbors.length,
      allFound:
        target.neighbors.filter((n) => session.discoveredNames.has(n)).length >=
        target.neighbors.length,
      awardedPoints: 0,
      newStreak: streakBefore,
      multiplier: calculateStreakMultiplier(streakBefore),
    };
  }

  session.discoveredNames.add(found.name);
  const discoveredCount = target.neighbors.filter((n) => session.discoveredNames.has(n)).length;
  const newStreak = streakBefore + 1;
  const multiplier = calculateStreakMultiplier(newStreak);
  const awardedPoints = Math.round(10 * multiplier);

  return {
    matched: true,
    duplicate: false,
    alreadyTarget: false,
    isBonus,
    neighbor: toSafeStateCard(found, isBonus),
    recognizedName: found.name,
    discoveredCount,
    totalNeighbors: target.neighbors.length,
    allFound: discoveredCount >= target.neighbors.length,
    awardedPoints,
    newStreak,
    multiplier,
  };
}

export function revealStateExplorerMissed(sessionId: string) {
  const session = stateExplorerSessions.get(sessionId);
  if (!session) return { missed: [], bonusMissed: [] };
  session.revealed = true;
  const countryStates = getStateExplorerRecords().filter((s) => s.country === session.country);
  const resolveList = (names: string[], isBonus: boolean): StateExplorerRevealCard[] =>
    names
      .filter((n) => !session.discoveredNames.has(n))
      .map((nbName) => {
        const rec = countryStates.find((s) => s.name === nbName);
        if (rec) return toSafeStateCard(rec, isBonus);
        return {
          name: nbName,
          country: session.country,
          capital: nbName,
          majorCities: [],
          lat: session.target.lat,
          lon: session.target.lon,
          summary: `${nbName} (${session.country})`,
          isBonus,
        };
      });

  return {
    missed: resolveList(session.target.neighbors, false),
    bonusMissed: resolveList(session.target.bonusNeighbors, true),
  };
}
