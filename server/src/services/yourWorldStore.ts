import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_PATH = path.resolve(__dirname, '../../data/yourWorldUserStore.json');

export const ALL_INTEREST_TOPICS = [
  'Technology & AI',
  'Startups',
  'Formula 1',
  'Cricket',
  'Football',
  'Running & Fitness',
  'Travel',
  'Geopolitics',
  'Memes & Internet',
  'Music & Concerts',
  'Food & Cafes',
  'Art & Workshops',
] as const;

export interface UserProfileRecord {
  id: string;
  name: string;
  email?: string;
  authMode: 'local' | 'google-oauth';
  avatarUrl?: string;
  homeCity: string;
  homeCountry: string;
  homeLat: number;
  homeLon: number;
  interests: string[];
  disabledCategories: string[];
  updatedAt: string;
}

export interface UserInteractionRecord {
  itemId: string;
  kind: 'news' | 'culture' | 'around-you' | 'weekend';
  title: string;
  tags: string[];
  domain?: string;
  action: 'more' | 'less' | 'save' | 'hide_source' | 'open';
  createdAt: string;
}

export interface SavedYourWorldItem {
  id: string;
  kind: 'news' | 'culture' | 'around-you' | 'weekend';
  title: string;
  subtitle?: string;
  city?: string;
  country?: string;
  lat?: number;
  lon?: number;
  url?: string;
  tags: string[];
  source?: string;
  savedAt: string;
}

export interface ItineraryBlock {
  id: string;
  day: 'Saturday' | 'Sunday' | 'Day 1' | 'Day 2';
  slot: string;
  activity: string;
  notes?: string;
}

export interface SavedTrip {
  id: string;
  title: string;
  startCity: string;
  destinationName: string;
  country: string;
  lat: number;
  lon: number;
  durationDays: 1 | 2;
  travelStyle: 'Bike' | 'Car' | 'Public Transport';
  budgetLabel: string;
  estimatedCostLabel: string;
  roadDistanceKm: number;
  blocks: ItineraryBlock[];
  createdAt: string;
}

export interface YourWorldUserStore {
  user_profiles: Record<string, UserProfileRecord>;
  user_interactions: Record<string, UserInteractionRecord[]>;
  hidden_sources: Record<string, string[]>;
  saved_places: Record<string, SavedYourWorldItem[]>;
  trips: Record<string, SavedTrip[]>;
  recommendation_impressions: Record<string, number>;
}

const DEFAULT_PROFILE: UserProfileRecord = {
  id: 'default-explorer',
  name: 'Explorer',
  authMode: 'local',
  homeCity: 'Pune',
  homeCountry: 'India',
  homeLat: 18.5204,
  homeLon: 73.8567,
  interests: [
    'Technology & AI',
    'Formula 1',
    'Travel',
    'Food & Cafes',
    'Running & Fitness',
    'Music & Concerts',
  ],
  disabledCategories: [],
  updatedAt: new Date().toISOString(),
};

function readStore(): YourWorldUserStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<YourWorldUserStore>;
      return {
        user_profiles: parsed.user_profiles ?? { 'default-explorer': DEFAULT_PROFILE },
        user_interactions: parsed.user_interactions ?? {},
        hidden_sources: parsed.hidden_sources ?? {},
        saved_places: parsed.saved_places ?? {},
        trips: parsed.trips ?? {},
        recommendation_impressions: parsed.recommendation_impressions ?? {},
      };
    }
  } catch {
    // initialize fresh store on parse fallback
  }
  return {
    user_profiles: { 'default-explorer': { ...DEFAULT_PROFILE } },
    user_interactions: {},
    hidden_sources: {},
    saved_places: {},
    trips: {},
    recommendation_impressions: {},
  };
}

function writeStore(store: YourWorldUserStore): void {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // non-fatal if read-only fs
  }
}

export function getOrCreateProfile(userId = 'default-explorer'): UserProfileRecord {
  const store = readStore();
  if (!store.user_profiles[userId]) {
    store.user_profiles[userId] = {
      ...DEFAULT_PROFILE,
      id: userId,
      updatedAt: new Date().toISOString(),
    };
    writeStore(store);
  }
  return store.user_profiles[userId];
}

export function updateProfile(
  userId: string,
  patch: Partial<UserProfileRecord>
): UserProfileRecord {
  const store = readStore();
  const current = store.user_profiles[userId] ?? { ...DEFAULT_PROFILE, id: userId };
  const next: UserProfileRecord = {
    ...current,
    ...patch,
    id: userId,
    updatedAt: new Date().toISOString(),
  };
  store.user_profiles[userId] = next;
  writeStore(store);
  return next;
}

export function getUserInteractions(userId = 'default-explorer'): UserInteractionRecord[] {
  const store = readStore();
  return store.user_interactions[userId] ?? [];
}

export function getHiddenSources(userId = 'default-explorer'): string[] {
  const store = readStore();
  return store.hidden_sources[userId] ?? [];
}

export function getSavedItems(userId = 'default-explorer'): SavedYourWorldItem[] {
  const store = readStore();
  return store.saved_places[userId] ?? [];
}

export function getSavedTrips(userId = 'default-explorer'): SavedTrip[] {
  const store = readStore();
  return store.trips[userId] ?? [];
}

export function recordImpressionCount(userId = 'default-explorer', count = 1): number {
  const store = readStore();
  const next = (store.recommendation_impressions[userId] ?? 0) + count;
  store.recommendation_impressions[userId] = next;
  writeStore(store);
  return next;
}

export function recordInteraction(
  userId: string,
  interaction: Omit<UserInteractionRecord, 'createdAt'>,
  savedItemPayload?: Omit<SavedYourWorldItem, 'savedAt'>
) {
  const store = readStore();
  const list = store.user_interactions[userId] ?? [];
  list.unshift({ ...interaction, createdAt: new Date().toISOString() });
  store.user_interactions[userId] = list.slice(0, 120);

  if (interaction.action === 'hide_source' && interaction.domain) {
    const hidden = new Set(store.hidden_sources[userId] ?? []);
    hidden.add(interaction.domain.toLowerCase());
    store.hidden_sources[userId] = Array.from(hidden);
  }

  if (interaction.action === 'save' && savedItemPayload) {
    const saved = store.saved_places[userId] ?? [];
    if (!saved.some((s) => s.id === savedItemPayload.id)) {
      saved.unshift({ ...savedItemPayload, savedAt: new Date().toISOString() });
      store.saved_places[userId] = saved.slice(0, 100);
    }
  }

  writeStore(store);
  return {
    interactionsCount: store.user_interactions[userId].length,
    hiddenSources: store.hidden_sources[userId] ?? [],
    savedItems: store.saved_places[userId] ?? [],
  };
}

export function removeSavedItem(userId: string, itemId: string): SavedYourWorldItem[] {
  const store = readStore();
  const saved = (store.saved_places[userId] ?? []).filter((s) => s.id !== itemId);
  store.saved_places[userId] = saved;
  writeStore(store);
  return saved;
}

export function unhideSource(userId: string, domain: string): string[] {
  const store = readStore();
  const hidden = (store.hidden_sources[userId] ?? []).filter(
    (d) => d.toLowerCase() !== domain.toLowerCase()
  );
  store.hidden_sources[userId] = hidden;
  writeStore(store);
  return hidden;
}

export function resetPersonalization(userId: string) {
  const store = readStore();
  store.user_interactions[userId] = [];
  store.hidden_sources[userId] = [];
  store.recommendation_impressions[userId] = 0;
  if (store.user_profiles[userId]) {
    store.user_profiles[userId].disabledCategories = [];
    store.user_profiles[userId].updatedAt = new Date().toISOString();
  }
  writeStore(store);
  return getOrCreateProfile(userId);
}

export function saveTrip(userId: string, trip: Omit<SavedTrip, 'id' | 'createdAt'>): SavedTrip[] {
  const store = readStore();
  const trips = store.trips[userId] ?? [];
  const created: SavedTrip = {
    ...trip,
    id: `trip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  trips.unshift(created);
  store.trips[userId] = trips.slice(0, 40);
  writeStore(store);
  return store.trips[userId];
}

export function deleteTrip(userId: string, tripId: string): SavedTrip[] {
  const store = readStore();
  store.trips[userId] = (store.trips[userId] ?? []).filter((t) => t.id !== tripId);
  writeStore(store);
  return store.trips[userId];
}

export function getStoreSnapshot(userId = 'default-explorer') {
  const store = readStore();
  return {
    profile: getOrCreateProfile(userId),
    hiddenSources: store.hidden_sources[userId] ?? [],
    savedItems: store.saved_places[userId] ?? [],
    trips: store.trips[userId] ?? [],
    impressions: store.recommendation_impressions[userId] ?? 0,
    recentInteractionsCount: (store.user_interactions[userId] ?? []).length,
  };
}
