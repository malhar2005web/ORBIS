import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.resolve(__dirname, '../../data/arcadeKnowledge.json');
const SETS_PATH = path.resolve(__dirname, '../../data/nameThemAllSets.json');

export interface NameThemAllEntry {
  canonical: string;
  globeName?: string;
  aliases: string[];
  capital?: string;
}

export interface NameThemAllSetsData {
  continents: Record<string, NameThemAllEntry[]>;
  usStates: NameThemAllEntry[];
  indianUnionTerritories: NameThemAllEntry[];
  territoriesAndDisputed: Array<{ canonical: string; globeName: string; status: string }>;
}

export interface ArcadeCountry {
  id: string;
  name: string;
  continent: string;
  capital: string;
  capitalAliases: string[];
  aliases: string[];
  borders: string[];
  flagEmoji: string;
  politicalSystem: string;
  organizations: string[];
  lat: number;
  lon: number;
}

export interface ArcadeIndianState {
  name: string;
  capital: string;
  aliases: string[];
}

export interface ArcadeRiver {
  id: string;
  name: string;
  aliases: string[];
  continent: string;
  lengthKm: number;
  origin: string;
  originAliases: string[];
  termination: string;
  terminationAliases: string[];
  tributaries: string[];
  countriesCrossed: string[];
  routeOrder: string[];
  headwaterLakeOrSource: string;
  points: Array<[number, number]>;
  fact: string;
}

export interface ArcadeLeader {
  id: string;
  name: string;
  aliases: string[];
  office: string;
  country: string;
  capital: string;
  isHistorical: boolean;
  asOf: string;
  source: string;
  eraNote: string;
}

export interface ArcadeRecordFact {
  id: string;
  topic: string;
  prompt: string;
  answer: string;
  aliases: string[];
  difficulty: string;
  fact: string;
  lat: number;
  lon: number;
}

export interface ArcadeKnowledgeData {
  countries: ArcadeCountry[];
  indianStates: ArcadeIndianState[];
  rivers: ArcadeRiver[];
  leaders: ArcadeLeader[];
  recordsAndFacts: ArcadeRecordFact[];
}

let cachedData: ArcadeKnowledgeData | null = null;
let cachedSets: NameThemAllSetsData | null = null;

export function getArcadeKnowledge(): ArcadeKnowledgeData {
  if (cachedData) return cachedData;
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  cachedData = JSON.parse(raw) as ArcadeKnowledgeData;
  return cachedData;
}

export function getNameThemAllSets(): NameThemAllSetsData {
  if (cachedSets) return cachedSets;
  const raw = fs.readFileSync(SETS_PATH, 'utf-8');
  cachedSets = JSON.parse(raw) as NameThemAllSetsData;
  return cachedSets;
}

export function getAllSovereignCountries(): NameThemAllEntry[] {
  const sets = getNameThemAllSets();
  const seen = new Set<string>();
  const all: NameThemAllEntry[] = [];
  for (const list of Object.values(sets.continents)) {
    for (const c of list) {
      if (!seen.has(c.canonical)) {
        seen.add(c.canonical);
        all.push(c);
      }
    }
  }
  return all;
}

export function normalizeGeoText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\bst\b/g, 'saint')
    .replace(/\s+/g, ' ')
    .trim();
}

function editDistanceAtMostOne(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a === b) return true;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (edits === 1) return false;
    edits++;
    if (a.length > b.length) {
      i++;
    } else if (b.length > a.length) {
      j++;
    } else {
      // Check single swap (transposition) or substitution
      if (i + 1 < a.length && a[i + 1] === b[j] && a[i] === b[j + 1]) {
        i += 2;
        j += 2;
      } else {
        i++;
        j++;
      }
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

export function matchesCandidate(input: string, canonical: string, aliases: string[] = []): boolean {
  const normIn = normalizeGeoText(input);
  if (!normIn || normIn.length < 2) return false;
  const strippedIn = normIn.replace(/^the\s+/, '');
  const pool = [canonical, ...aliases].map(normalizeGeoText);

  for (const rawTarget of pool) {
    const strippedTarget = rawTarget.replace(/^the\s+/, '');
    if (rawTarget === normIn || strippedTarget === strippedIn) return true;
    // Allow 1-typo tolerance ONLY on longer geographic names (>= 6 chars) so short words like Iran/Iraq stay exact
    if (strippedTarget.length >= 6 && strippedIn.length >= 5 && editDistanceAtMostOne(strippedIn, strippedTarget)) {
      return true;
    }
  }
  return false;
}

export function resolveCanonicalCountry(input: string): ArcadeCountry | null {
  const db = getArcadeKnowledge();
  return db.countries.find((c) => matchesCandidate(input, c.name, c.aliases)) ?? null;
}

export function resolveIndianState(input: string): ArcadeIndianState | null {
  const db = getArcadeKnowledge();
  return db.indianStates.find((s) => matchesCandidate(input, s.name, s.aliases)) ?? null;
}
