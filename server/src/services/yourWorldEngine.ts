import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchWithTimeout, getOrFetch } from '../cache.js';
import { getActiveCommunityEvents, getEngagementForEvent } from './communityEventsStore.js';
import { getAllLandmarks } from './landmarkDb.js';
import {
  fetchIndiaRunningEvents,
  fetchKnowYourMemeLatest,
  fetchLiveCityEvents,
  fetchUpcomingMoviesAndGenZBuzz,
  LiveEventItem,
  LiveMemeItem,
} from './livePulseFetcher.js';
import { fetchLocationNews } from './newsIngestion.js';
import {
  getHiddenSources,
  getOrCreateProfile,
  getSavedItems,
  getUserInteractions,
  ItineraryBlock,
  recordImpressionCount,
  UserProfileRecord,
} from './yourWorldStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CATALOG_PATH = path.resolve(__dirname, '../../data/yourWorldCatalog.json');

export interface CulturePulseCatalogItem {
  id: string;
  category:
    | 'Internet Culture'
    | 'Music'
    | 'Food & Cafes'
    | 'Workshops'
    | 'Fitness'
    | 'Adventure'
    | 'Nightlife'
    | 'Fashion'
    | 'Gaming'
    | 'Community';
  title: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  venue: string;
  dateLabel: string;
  ticketStatus: string;
  priceLabel: string;
  bookingUrl: string;
  verificationStatus: 'VERIFIED EVENT' | 'CURATED LOCAL EVENT' | 'CURATED LOCAL SPOT' | 'SOCIAL TREND';
  originNote: string;
  summary: string;
  tags: string[];
  sourceAttribution: string;
}

export interface AroundYouSpotRecord {
  id: string;
  name: string;
  category:
    | 'Cafes & Restaurants'
    | 'Workshops'
    | 'Running Events'
    | 'Bike Rides'
    | 'Trekking'
    | 'Camping'
    | 'Music & Concerts'
    | 'Weekend Getaways';
  city: string;
  country: string;
  lat: number;
  lon: number;
  roadFactor: number;
  summary: string;
  bestTime: string;
  costHint: string;
  tags: string[];
  source: string;
}

export interface WeekendDestinationRecord {
  id: string;
  name: string;
  hubCities: string[];
  country: string;
  lat: number;
  lon: number;
  roadFactor: number;
  trekDifficulty: string;
  elevationM: number;
  bestSeason: string;
  roadRoute: string;
  fuelTollBikeInr: number;
  fuelTollCarInr: number;
  publicTransitInr: number;
  stayCostPerNightInr: number;
  budgetTierInr: string;
  interests: string[];
  nearbyAttractions: string[];
  campingStay: string;
  cafesFood: string[];
  safetyWarning: string;
  bookingUrl: string;
  summary: string;
  itineraryTemplate: Array<{ day: 'Saturday' | 'Sunday'; slot: string; activity: string }>;
}

interface CatalogData {
  culturePulse: CulturePulseCatalogItem[];
  aroundYouSpots: AroundYouSpotRecord[];
  weekendDestinations: WeekendDestinationRecord[];
}

let cachedCatalog: CatalogData | null = null;
function getCatalog(): CatalogData {
  if (cachedCatalog) return cachedCatalog;
  const raw = fs.readFileSync(CATALOG_PATH, 'utf8');
  cachedCatalog = JSON.parse(raw) as CatalogData;
  return cachedCatalog;
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r;
  const dLon = (lon2 - lon1) * r;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a))));
}

function estimateRoadAndTime(straightKm: number, roadFactor = 1.42): {
  straightLineKm: number;
  roadDistanceKm: number;
  travelTimeMin: number;
} {
  const roadKm = Math.max(1, Math.round(Math.max(1, straightKm) * roadFactor));
  const avgSpeedKmh = roadKm <= 18 ? 26 : roadKm <= 60 ? 38 : 48;
  const mins = Math.max(10, Math.round((roadKm / avgSpeedKmh) * 60));
  return {
    straightLineKm: straightKm,
    roadDistanceKm: roadKm,
    travelTimeMin: mins,
  };
}

const INTEREST_KEYWORDS: Record<string, string[]> = {
  'Technology & AI': ['ai', 'tech', 'llm', 'software', 'chip', 'robotics', 'developer', 'cyber', 'startup'],
  Startups: ['startup', 'founder', 'funding', 'venture', 'SaaS', 'product'],
  'Formula 1': ['formula 1', 'f1', 'verstappen', 'ferrari', 'mercedes', 'mclaren', 'paddock', 'grand prix', 'racing'],
  Cricket: ['cricket', 'ipl', 'bcci', 'test match', 'wicket', 'kohli', 'rohit'],
  Football: ['football', 'premier league', 'champions league', 'fifa', 'messi', 'goal'],
  'Running & Fitness': ['run', 'marathon', '5k', '10k', 'trail', 'cycling', 'fitness', 'workout'],
  Travel: ['travel', 'trek', 'camp', 'ghat', 'fort', 'mountain', 'waterfall', 'weekend', 'ride'],
  Geopolitics: ['election', 'treaty', 'summit', 'diplomacy', 'minister', 'border', 'trade'],
  'Memes & Internet': ['meme', 'viral', 'internet pulse', 'trend', 'reddit', 'social trend'],
  'Music & Concerts': ['music', 'concert', 'festival', 'dj', 'indie', 'vinyl', 'guitar', 'synth'],
  'Food & Cafes': ['cafe', 'coffee', 'espresso', 'matcha', 'bakery', 'sourdough', 'food', 'thali'],
  'Art & Workshops': ['pottery', 'workshop', 'art', 'painting', 'photography', 'ceramic', 'craft'],
  Gaming: ['gaming', 'esports', 'valorant', 'sim-racing', 'lan'],
  Fashion: ['fashion', 'streetwear', 'sneaker', 'pop-up'],
  Community: ['community', 'meetup', 'networking', 'club'],
};

function inferTagsFromText(text: string): string[] {
  const lower = text.toLowerCase();
  const matched: string[] = [];
  for (const [interest, kws] of Object.entries(INTEREST_KEYWORDS)) {
    if (kws.some((kw) => lower.includes(kw))) {
      matched.push(interest);
    }
  }
  return matched.length > 0 ? matched : ['Geopolitics'];
}

interface ScoreContext {
  profile: UserProfileRecord;
  tagAffinity: Record<string, number>;
  savedIds: Set<string>;
}

function buildScoreContext(userId: string): ScoreContext {
  const profile = getOrCreateProfile(userId);
  const interactions = getUserInteractions(userId);
  const savedIds = new Set(getSavedItems(userId).map((s) => s.id));
  const tagAffinity: Record<string, number> = {};

  for (const act of interactions) {
    const delta =
      act.action === 'more' ? 14 : act.action === 'save' ? 10 : act.action === 'open' ? 4 : act.action === 'less' ? -18 : 0;
    for (const t of act.tags) {
      tagAffinity[t] = (tagAffinity[t] ?? 0) + delta;
    }
  }

  return { profile, tagAffinity, savedIds };
}

function scoreRecommendation(
  ctx: ScoreContext,
  params: {
    id: string;
    tags: string[];
    title: string;
    lat?: number;
    lon?: number;
    isUpcomingSoon?: boolean;
    isFresh?: boolean;
    isViralPopularOnly?: boolean;
  }
): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 22;

  const userInterestsLower = new Set(ctx.profile.interests.map((x) => x.toLowerCase()));
  const matchedInterests = params.tags.filter((t) => userInterestsLower.has(t.toLowerCase()));
  if (matchedInterests.length > 0) {
    score += matchedInterests.length * 24;
    reasons.push(`Matches your interest: ${matchedInterests.slice(0, 2).join(' & ')}`);
  }

  // User feedback history boost / suppression
  let feedbackBoost = 0;
  for (const tag of params.tags) {
    feedbackBoost += ctx.tagAffinity[tag] ?? 0;
  }
  if (feedbackBoost > 0) {
    score += Math.min(30, feedbackBoost);
    reasons.push('Boosted by your saved & More Like This activity');
  } else if (feedbackBoost < 0) {
    score += Math.max(-35, feedbackBoost);
    reasons.push('Downranked from prior Less Like This feedback');
  }

  // Distance relevance
  if (params.lat !== undefined && params.lon !== undefined) {
    const km = haversineKm(ctx.profile.homeLat, ctx.profile.homeLon, params.lat, params.lon);
    if (km <= 35) {
      score += 22;
      reasons.push(`Within ${km} km of ${ctx.profile.homeCity}`);
    } else if (km <= 220) {
      score += 12;
      reasons.push(`Within weekend radius (${km} km straight-line)`);
    }
  }

  if (params.isUpcomingSoon) {
    score += 10;
    reasons.push('Happening this week / weekend');
  }
  if (params.isFresh) {
    score += 8;
    reasons.push('Fresh signal from last 24h');
  }

  // Crucial personal relevance safeguard: don't push unrelated popularity if interests don't align
  if (params.isViralPopularOnly && matchedInterests.length === 0 && feedbackBoost <= 0) {
    score -= 22;
  }

  if (reasons.length === 0) {
    reasons.push(`Regional pulse around ${ctx.profile.homeCity}, ${ctx.profile.homeCountry}`);
  }

  return { score: Math.max(1, Math.min(99, Math.round(score))), reasons };
}

const COUNTRY_ISO2: Record<string, string> = {
  India: 'IN',
  'United States': 'US',
  Japan: 'JP',
  'United Kingdom': 'GB',
  China: 'CN',
  Germany: 'DE',
  France: 'FR',
  Canada: 'CA',
  Australia: 'AU',
};

export async function getForYouFeed(userId = 'default-explorer') {
  const ctx = buildScoreContext(userId);
  const hiddenSet = new Set(getHiddenSources(userId).map((d) => d.toLowerCase()));
  const disabledSet = new Set(ctx.profile.disabledCategories.map((c) => c.toLowerCase()));
  const iso2 = COUNTRY_ISO2[ctx.profile.homeCountry] ?? 'IN';

  // Fetch primary home location live news
  const primaryNews = await fetchLocationNews({
    country: ctx.profile.homeCountry,
    city: ctx.profile.homeCity,
    iso2,
    timespan: '24h',
    category: 'all',
    scope: 'about',
  }).catch(() => null);

  // Also fetch live articles matching user's top interest categories (Tech/Sports/Culture)
  const wantTech = ctx.profile.interests.some((i) => /tech|ai|startup/i.test(i));
  const wantSports = ctx.profile.interests.some((i) => /formula|cricket|football|running/i.test(i));
  const [techNews, sportsNews] = await Promise.all([
    wantTech
      ? fetchLocationNews({
          country: ctx.profile.homeCountry,
          iso2,
          timespan: '24h',
          category: 'technology',
          scope: 'about',
        }).catch(() => null)
      : Promise.resolve(null),
    wantSports
      ? fetchLocationNews({
          country: ctx.profile.homeCountry,
          iso2,
          timespan: '24h',
          category: 'sports',
          scope: 'about',
        }).catch(() => null)
      : Promise.resolve(null),
  ]);

  const combined = [
    ...(primaryNews?.articles ?? []),
    ...(techNews?.articles ?? []),
    ...(sportsNews?.articles ?? []),
  ];

  const dedup = new Map<string, typeof combined[number]>();
  for (const art of combined) {
    const key = art.title.toLowerCase().slice(0, 58);
    if (!dedup.has(key)) dedup.set(key, art);
  }

  const providerLabel = primaryNews?.provider ?? 'GoogleNewsRSS';

  const feed = Array.from(dedup.values())
    .filter((art) => {
      if (hiddenSet.has((art.domain ?? '').toLowerCase())) return false;
      return true;
    })
    .map((art, idx) => {
      const tags = inferTagsFromText(`${art.title} ${art.category}`);
      const isDisabled = tags.some((t) => disabledSet.has(t.toLowerCase()));
      const ranked = scoreRecommendation(ctx, {
        id: `news-${idx}-${art.url.slice(-16)}`,
        tags,
        title: art.title,
        lat: ctx.profile.homeLat,
        lon: ctx.profile.homeLon,
        isFresh: true,
      });
      const itemId = `news-${crypto.createHash('sha1').update(art.url).digest('hex').slice(0, 16)}`;
      return {
        id: itemId,
        kind: 'news' as const,
        title: art.title,
        domain: art.domain,
        url: art.url,
        publishedAt: art.publishedAt,
        category: art.category,
        tags,
        sentiment: art.sentiment,
        provider: providerLabel,
        relevanceScore: isDisabled ? 0 : ranked.score,
        whySeeingThis: ranked.reasons,
        saved: ctx.savedIds.has(itemId),
        isDisabled,
      };
    })
    .filter((item) => !item.isDisabled)
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .slice(0, 18);

  recordImpressionCount(userId, feed.length);

  return {
    provider: primaryNews?.provider ?? 'GDELT / GoogleNewsRSS',
    homeCity: ctx.profile.homeCity,
    homeCountry: ctx.profile.homeCountry,
    items: feed,
  };
}

export interface CulturePulseFilterOpts {
  category?: string;
  source?: string;
  cityScope?: 'near-city' | 'all';
  windowDays?: number;
  interests?: string[];
  q?: string;
}

const INTEREST_MATCHERS: Record<string, (cat: string, text: string, status: string) => boolean> = {
  cycling: (cat, text) =>
    cat === 'cycling' || /(cyclothon|cycling|bicycle|duathlon|lavasa|tamhini|mulshi|bike ride|cyclist)/.test(text),
  running: (cat, text) =>
    cat === 'running' ||
    cat === 'running events' ||
    (/(marathon|10k|5k|half marathon|\brun\b|vetal tekdi)/.test(text) &&
      !/(cyclothon|cycling|duathlon)/.test(text)),
  movies: (cat, text) =>
    cat === 'movies & cinema' ||
    /(doomsday|avengers|movie|cinema|theatre|imax|eetha|dune|ramayana|box office)/.test(text),
  memes: (cat, _text, status) =>
    cat === 'internet culture' || status.includes('knowyourmeme'),
  trekking: (cat, text) =>
    cat === 'trekking' ||
    (/(trek|ridge traverse|gorge|camping|waterfall|pinnacle|kalsubai|rajmachi|harishchandragad|lohagad|sinhagad fort)/.test(
      text
    ) &&
      !/(cinema|city pride|theatre|showtimes|movie)/.test(text)),
  'cafes & food': (cat, text) =>
    cat === 'food & cafes' || cat === 'cafes & restaurants' || /(cafe|coffee|espresso|matcha|bakery|food|roastery|dining|pithla)/.test(text),
  music: (cat, text) =>
    cat === 'music' || cat === 'music & concerts' || cat === 'festivals' || /(music|concert|tour|festival|dj|papon|shreya|sonu|alan walker|sartaaj)/.test(text),
  comedy: (cat, text) =>
    cat === 'comedy' || /(comedy|standup|samay|jimmy carr|laughs)/.test(text),
  sports: (cat, text) =>
    cat === 'sports' || /(cricket|t20i|odi|tennis|football|ipl|f1|formula 1)/.test(text),
  workshops: (cat, text) =>
    cat === 'workshops' || /(workshop|pottery|art|painting|exhibition|craft)/.test(text),
};

function matchesSelectedInterests(
  item: { category?: string; title?: string; name?: string; summary?: string; tags?: string[]; verificationStatus?: string },
  interests: string[]
): boolean {
  const active = interests.map((s) => s.trim().toLowerCase()).filter((s) => s && s !== 'all');
  if (active.length === 0) return true;
  const cat = (item.category ?? '').toLowerCase();
  const status = (item.verificationStatus ?? '').toLowerCase();
  const text = `${item.title ?? item.name ?? ''} ${item.summary ?? ''}`.toLowerCase();
  return active.some((intKey) => {
    const fn = INTEREST_MATCHERS[intKey];
    return fn ? fn(cat, text, status) : cat.includes(intKey) || text.includes(intKey);
  });
}

export async function getCulturePulseFeed(
  userId = 'default-explorer',
  opts: string | CulturePulseFilterOpts = 'All'
) {
  const filterOpts: CulturePulseFilterOpts =
    typeof opts === 'string' ? { category: opts } : opts;
  const category = filterOpts.category ?? 'All';
  const source = (filterOpts.source ?? 'all').toLowerCase();
  const cityScope = filterOpts.cityScope ?? 'all';
  const windowDays = Math.min(365, Math.max(7, Number(filterOpts.windowDays ?? 60)));
  const selectedInterests = filterOpts.interests ?? [];
  const searchQ = (filterOpts.q ?? '').trim().toLowerCase();
  const nowMs = Date.now();
  const pastLimitMs = nowMs - Math.min(30, windowDays) * 86400000;
  const futureLimitMs = nowMs + windowDays * 86400000;

  const ctx = buildScoreContext(userId);
  const hiddenSet = new Set(getHiddenSources(userId).map((d) => d.toLowerCase()));
  const disabledSet = new Set(ctx.profile.disabledCategories.map((c) => c.toLowerCase()));

  const [irRaces, movieItems, liveEvents, kymMemes, communityItems, aroundOutdoor] = await Promise.all([
    fetchIndiaRunningEvents(
      ctx.profile.homeCity,
      ctx.profile.homeCountry,
      ctx.profile.homeLat,
      ctx.profile.homeLon
    ),
    fetchUpcomingMoviesAndGenZBuzz(
      ctx.profile.homeCity,
      ctx.profile.homeCountry,
      ctx.profile.homeLat,
      ctx.profile.homeLon
    ),
    fetchLiveCityEvents(
      ctx.profile.homeCity,
      ctx.profile.homeCountry,
      ctx.profile.homeLat,
      ctx.profile.homeLon
    ),
    fetchKnowYourMemeLatest(),
    Promise.resolve(
      getActiveCommunityEvents(false).map(
        (ev): LiveEventItem & { listingTier?: string; contributionType?: string; publicInstagramHandle?: string } => {
          const ms = Date.parse(`${ev.start_date}T${ev.start_time || '09:00'}:00`);
          const contribLabel =
            ev.contribution_type === 'organizing'
              ? `Organizer Listing${ev.organizer_name ? ` (${ev.organizer_name})` : ''}`
              : ev.contribution_type === 'attending'
                ? 'Shared by Attendee (Not Organizer)'
                : 'Discovered by Community';
          return {
            id: ev.id,
            category: (ev.category as LiveEventItem['category']) || 'Community',
            providerKey: 'community',
            title: `${ev.listing_tier === 'featured' ? '★ ' : ''}${ev.title}`,
            city: ev.city,
            country: ev.country,
            lat: ev.latitude,
            lon: ev.longitude,
            venue: ev.venue,
            dateLabel: `${ev.start_date} · ${ev.start_time}`,
            eventDateMs: Number.isNaN(ms) ? undefined : ms,
            ticketStatus: contribLabel,
            priceLabel: ev.price_label,
            bookingUrl:
              ev.registration_url ||
              ev.source_url ||
              `https://www.openstreetmap.org/#map=14/${ev.latitude}/${ev.longitude}`,
            image: ev.image,
            verificationStatus:
              ev.verification_status === 'verified_organizer' ? 'VERIFIED ORGANIZER' : 'COMMUNITY SHARED',
            originNote: `${ev.source} · Verified & Auto-geocoded (${ev.latitude.toFixed(3)}, ${ev.longitude.toFixed(3)})`,
            summary: ev.description,
            tags: [ev.category, 'Community'],
            sourceAttribution: ev.source,
            listingTier: ev.listing_tier,
            contributionType: ev.contribution_type,
            publicInstagramHandle: ev.instagram_public ? ev.public_instagram_handle : undefined,
          };
        }
      )
    ),
    Promise.resolve(
      getCatalog().aroundYouSpots
        .filter((s) => haversineKm(ctx.profile.homeLat, ctx.profile.homeLon, s.lat, s.lon) <= 180)
        .map(
          (s): LiveEventItem => ({
            id: `ay-cp-${s.id}`,
            category:
              s.category === 'Bike Rides'
                ? 'Cycling'
                : s.category === 'Trekking' || s.category === 'Camping'
                  ? 'Trekking'
                  : s.category === 'Cafes & Restaurants'
                    ? 'Food & Cafes'
                    : 'Running',
            providerKey: 'indiarunning',
            title: s.name,
            city: s.city,
            country: s.country,
            lat: s.lat,
            lon: s.lon,
            venue: s.city,
            dateLabel: s.bestTime,
            ticketStatus: 'Open Route / Trail',
            priceLabel: s.costHint,
            bookingUrl: `https://www.openstreetmap.org/#map=13/${s.lat}/${s.lon}`,
            verificationStatus: 'CURATED LOCAL SPOT' as unknown as LiveEventItem['verificationStatus'],
            originNote: `${s.source} · Verified regional trail/route.`,
            summary: s.summary,
            tags: s.tags,
            sourceAttribution: s.source,
          })
        )
    ),
  ]);

  const combined: Array<LiveMemeItem | LiveEventItem> = [];
  const maxLen = Math.max(
    communityItems.length,
    irRaces.length,
    movieItems.length,
    liveEvents.length,
    kymMemes.length,
    aroundOutdoor.length
  );
  for (let i = 0; i < maxLen; i++) {
    if (i < communityItems.length) combined.push(communityItems[i]);
    if (i < movieItems.length) combined.push(movieItems[i]);
    if (i < liveEvents.length) combined.push(liveEvents[i]);
    if (i < irRaces.length) combined.push(irRaces[i]);
    if (i < aroundOutdoor.length) combined.push(aroundOutdoor[i]);
    if (i < kymMemes.length) combined.push(kymMemes[i]);
  }

  const dedup = new Map<string, LiveMemeItem | LiveEventItem>();
  for (const item of combined) {
    if (!dedup.has(item.id)) dedup.set(item.id, item);
  }

  const items = Array.from(dedup.values())
    .filter((item) => {
      if (category !== 'All' && item.category.toLowerCase() !== category.toLowerCase()) return false;
      if (selectedInterests.length > 0 && !matchesSelectedInterests(item, selectedInterests)) return false;
      if (source !== 'all' && item.providerKey.toLowerCase() !== source) return false;
      if (hiddenSet.has(item.sourceAttribution.toLowerCase())) return false;
      if (disabledSet.has(item.category.toLowerCase())) return false;
      if (searchQ) {
        const haystack = `${item.title} ${item.venue} ${item.city} ${item.summary} ${item.sourceAttribution}`.toLowerCase();
        if (!haystack.includes(searchQ)) return false;
      }
      if (cityScope === 'near-city') {
        const isGlobal = item.providerKey === 'knowyourmeme' || item.providerKey === 'movies';
        if (!isGlobal) {
          const sameCity = item.city.toLowerCase().includes(ctx.profile.homeCity.toLowerCase());
          const km = haversineKm(ctx.profile.homeLat, ctx.profile.homeLon, item.lat, item.lon);
          if (!sameCity && km > 260) return false;
        }
      }
      // Strict Date-Bound Filtering: no stale memes/buzz, no year-away 2027 events on near-term window!
      if (item.eventDateMs !== undefined) {
        const isMemeOrNewsBuzz =
          item.providerKey === 'knowyourmeme' || item.verificationStatus === 'GEN-Z MOVIE BUZZ';
        if (isMemeOrNewsBuzz) {
          if (item.eventDateMs < pastLimitMs || item.eventDateMs > nowMs + 7 * 86400000) return false;
        } else {
          if (item.eventDateMs < nowMs - 86400000 || item.eventDateMs > futureLimitMs) return false;
        }
      }
      return true;
    })
    .map((item) => {
      const km = haversineKm(ctx.profile.homeLat, ctx.profile.homeLon, item.lat, item.lon);
      const dist = estimateRoadAndTime(km, 1.35);
      const isMeme = item.verificationStatus === 'KNOWYOURMEME LIVE';
      const ranked = scoreRecommendation(ctx, {
        id: item.id,
        tags: item.tags,
        title: item.title,
        lat: isMeme ? undefined : item.lat,
        lon: isMeme ? undefined : item.lon,
        isUpcomingSoon: true,
        isFresh: isMeme || item.providerKey === 'movies',
      });
      const eng = getEngagementForEvent(item.id);
      return {
        ...item,
        ...dist,
        relevanceScore: ranked.score,
        whySeeingThis: ranked.reasons,
        saved: ctx.savedIds.has(item.id),
        interestedCount: eng.interestedCount,
        goingCount: eng.goingCount,
        clickCount: eng.clickCount,
        isInterested: (eng.userInterestedIds ?? []).includes(userId),
        isGoing: (eng.userGoingIds ?? []).includes(userId),
        claimedByOrganizer: eng.claimedByOrganizer,
      };
    })
    .sort((a, b) => {
      const aMeme = a.verificationStatus === 'KNOWYOURMEME LIVE';
      const bMeme = b.verificationStatus === 'KNOWYOURMEME LIVE';
      if (aMeme && bMeme) return (b.eventDateMs ?? 0) - (a.eventDateMs ?? 0);
      if (!aMeme && !bMeme) {
        return (a.eventDateMs ?? Number.MAX_SAFE_INTEGER) - (b.eventDateMs ?? Number.MAX_SAFE_INTEGER);
      }
      return 0;
    });

  return {
    homeCity: ctx.profile.homeCity,
    windowDays,
    categories: [
      'All',
      'Cycling',
      'Running',
      'Trekking',
      'Movies & Cinema',
      'Internet Culture',
      'Food & Cafes',
      'Music',
      'Comedy',
      'Sports',
      'Festivals',
      'Workshops',
      'Community',
    ],
    sources: [
      { id: 'all', label: 'All Sources' },
      { id: 'community', label: 'Community' },
      { id: 'indiarunning', label: 'IndiaRunning' },
      { id: 'movies', label: 'Movies / Buzz' },
      { id: 'district', label: 'District.in' },
      { id: 'bookmyshow', label: 'BookMyShow' },
      { id: 'knowyourmeme', label: 'KnowYourMeme' },
    ],
    items,
  };
}

async function queryOverpassLocalPOIs(
  lat: number,
  lon: number,
  radiusMeters: number,
  city: string,
  country: string
): Promise<AroundYouSpotRecord[]> {
  const clampedR = Math.min(25000, Math.max(4000, radiusMeters));
  const key = `overpass-ay:${lat.toFixed(2)}:${lon.toFixed(2)}:${clampedR}`;
  const res = await getOrFetch(key, 1800, async () => {
    try {
      const q = `[out:json][timeout:6];(node["amenity"="cafe"](around:${clampedR},${lat},${lon});node["natural"="peak"](around:${clampedR},${lat},${lon});node["tourism"="viewpoint"](around:${clampedR},${lat},${lon}););out body 12;`;
      const res = await fetchWithTimeout(
        'https://overpass-api.de/api/interpreter',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `data=${encodeURIComponent(q)}`,
        },
        6000
      );
      if (!res.ok) return [];
      const json = (await res.json()) as {
        elements?: Array<{ id: number; lat?: number; lon?: number; tags?: Record<string, string> }>;
      };
      return (json.elements ?? [])
        .filter((el) => el.lat !== undefined && el.lon !== undefined && el.tags?.name)
        .slice(0, 10)
        .map((el) => {
          const t = el.tags ?? {};
          const isCafe = t.amenity === 'cafe';
          const isPeak = t.natural === 'peak';
          return {
            id: `osm-${el.id}`,
            name: t.name!,
            category: isCafe ? 'Cafes & Restaurants' : isPeak ? 'Trekking' : 'Weekend Getaways',
            city,
            country,
            lat: el.lat!,
            lon: el.lon!,
            roadFactor: isCafe ? 1.28 : 1.45,
            summary: isCafe
              ? `Live OpenStreetMap cafe POI near ${city}${t.cuisine ? ` (${t.cuisine})` : ''}.`
              : `${isPeak ? 'Natural peak / ridge trailhead' : 'Scenic viewpoint'} mapped in OpenStreetMap near ${city}.`,
            bestTime: isCafe ? '08:30 AM – 09:00 PM' : 'Morning / Golden Hour',
            costHint: isCafe ? 'Menu pricing on site' : 'Open trail / viewpoint',
            tags: isCafe ? ['Food & Cafes'] : ['Trekking', 'Travel'],
            source: 'OpenStreetMap Live Overpass API',
          } satisfies AroundYouSpotRecord;
        });
    } catch {
      return [];
    }
  });
  return res.data;
}

export async function getAroundYouFeed(
  userId = 'default-explorer',
  opts: { radiusKm?: number; category?: string; q?: string } = {}
) {
  const ctx = buildScoreContext(userId);
  const radiusKm = Math.min(300, Math.max(10, Number(opts.radiusKm ?? 100)));
  const category = opts.category ?? 'All';
  const searchQ = (opts.q ?? '').trim().toLowerCase();

  const curated = getCatalog().aroundYouSpots;
  const landmarkSpots: AroundYouSpotRecord[] = getAllLandmarks()
    .filter((lm) => haversineKm(ctx.profile.homeLat, ctx.profile.homeLon, lm.lat, lm.lon) <= radiusKm)
    .slice(0, 10)
    .map((lm) => ({
      id: `lm-${lm.id}`,
      name: lm.name,
      category: lm.travelIntel ? 'Trekking' : 'Weekend Getaways',
      city: lm.city ?? lm.region,
      country: lm.country,
      lat: lm.lat,
      lon: lm.lon,
      roadFactor: 1.45,
      summary: lm.description,
      bestTime: lm.visitorInfo?.bestSeason || 'Morning / Cool hours',
      costHint: lm.visitorInfo?.feeNote || 'See gate notice',
      tags: ['Travel', lm.group === 'history' ? 'Geopolitics' : 'Trekking'],
      source: lm.dataSource || 'EARTH//LIVE Landmarks DB',
    }));

  const [osmLive, liveEvents, irRaces] = await Promise.all([
    queryOverpassLocalPOIs(
      ctx.profile.homeLat,
      ctx.profile.homeLon,
      Math.min(radiusKm, 50) * 1000,
      ctx.profile.homeCity,
      ctx.profile.homeCountry
    ),
    fetchLiveCityEvents(
      ctx.profile.homeCity,
      ctx.profile.homeCountry,
      ctx.profile.homeLat,
      ctx.profile.homeLon
    ),
    fetchIndiaRunningEvents(
      ctx.profile.homeCity,
      ctx.profile.homeCountry,
      ctx.profile.homeLat,
      ctx.profile.homeLon
    ),
  ]);

  const nearbyIrRuns: Array<AroundYouSpotRecord & { bookingUrl?: string }> = irRaces
    .filter((ev) => {
      const withinKm = haversineKm(ctx.profile.homeLat, ctx.profile.homeLon, ev.lat, ev.lon) <= radiusKm;
      const within60d = !ev.eventDateMs || (ev.eventDateMs >= Date.now() - 86400000 && ev.eventDateMs <= Date.now() + 60 * 86400000);
      return withinKm && within60d;
    })
    .map((ev) => ({
      id: ev.id,
      name: ev.title,
      category: 'Running Events' as const,
      city: ev.city,
      country: ev.country,
      lat: ev.lat,
      lon: ev.lon,
      roadFactor: 1.25,
      summary: `${ev.venue} · ${ev.ticketStatus}`,
      bestTime: ev.dateLabel,
      costHint: ev.priceLabel,
      tags: ev.tags,
      source: ev.sourceAttribution,
      bookingUrl: ev.bookingUrl,
    }));

  // Include live District / BookMyShow city events nearby
  const nearbyLiveEvents: Array<AroundYouSpotRecord & { bookingUrl?: string }> = liveEvents
    .filter((ev) => {
      const withinKm = haversineKm(ctx.profile.homeLat, ctx.profile.homeLon, ev.lat, ev.lon) <= radiusKm;
      const within60d = !ev.eventDateMs || (ev.eventDateMs >= Date.now() - 86400000 && ev.eventDateMs <= Date.now() + 60 * 86400000);
      return withinKm && within60d;
    })
    .map((ev) => ({
      id: ev.id,
      name: ev.title,
      category:
        ev.category === 'Workshops'
          ? 'Workshops'
          : ev.category === 'Sports'
            ? 'Running Events'
            : ev.category === 'Food & Cafes'
              ? 'Cafes & Restaurants'
              : 'Music & Concerts',
      city: ev.city,
      country: ev.country,
      lat: ev.lat,
      lon: ev.lon,
      roadFactor: 1.28,
      summary: `${ev.venue} · ${ev.ticketStatus}`,
      bestTime: ev.dateLabel,
      costHint: ev.priceLabel,
      tags: ev.tags,
      source: ev.sourceAttribution,
      bookingUrl: ev.bookingUrl,
    }));

  const nearbyCommunity: Array<AroundYouSpotRecord & { bookingUrl?: string }> = getActiveCommunityEvents(false)
    .filter((ev) => haversineKm(ctx.profile.homeLat, ctx.profile.homeLon, ev.latitude, ev.longitude) <= radiusKm)
    .map((ev) => ({
      id: ev.id,
      name: ev.title,
      category:
        ev.category === 'Workshops'
          ? 'Workshops'
          : ev.category === 'Running'
            ? 'Running Events'
            : ev.category === 'Cycling'
              ? 'Bike Rides'
              : ev.category === 'Trekking'
                ? 'Trekking'
                : ev.category === 'Food & Cafes'
                  ? 'Cafes & Restaurants'
                  : 'Music & Concerts',
      city: ev.city,
      country: ev.country,
      lat: ev.latitude,
      lon: ev.longitude,
      roadFactor: 1.25,
      summary: `${ev.venue} · ${ev.description}`,
      bestTime: `${ev.start_date} · ${ev.start_time}`,
      costHint: ev.price_label,
      tags: [ev.category, 'Community'],
      source: ev.source,
      bookingUrl: ev.registration_url || ev.source_url,
    }));

  const allMerged: Array<AroundYouSpotRecord & { bookingUrl?: string }> = [
    ...nearbyCommunity,
    ...nearbyIrRuns,
    ...osmLive,
    ...nearbyLiveEvents,
    ...curated,
    ...landmarkSpots,
  ];
  const seen = new Set<string>();

  const enriched = allMerged
    .filter((spot) => {
      const k = spot.name.toLowerCase().slice(0, 28);
      if (seen.has(k)) return false;
      seen.add(k);
      if (category !== 'All' && spot.category.toLowerCase() !== category.toLowerCase()) return false;
      if (searchQ && !`${spot.name} ${spot.summary} ${spot.category} ${spot.source}`.toLowerCase().includes(searchQ)) {
        return false;
      }
      const straight = haversineKm(ctx.profile.homeLat, ctx.profile.homeLon, spot.lat, spot.lon);
      return straight <= radiusKm;
    })
    .map((spot) => {
      const straight = haversineKm(ctx.profile.homeLat, ctx.profile.homeLon, spot.lat, spot.lon);
      const dist = estimateRoadAndTime(straight, spot.roadFactor);
      const ranked = scoreRecommendation(ctx, {
        id: spot.id,
        tags: spot.tags,
        title: spot.name,
        lat: spot.lat,
        lon: spot.lon,
        isUpcomingSoon: true,
      });
      return {
        ...spot,
        ...dist,
        relevanceScore: ranked.score,
        whySeeingThis: ranked.reasons,
        saved: ctx.savedIds.has(spot.id),
      };
    })
    .sort((a, b) => a.straightLineKm - b.straightLineKm || b.relevanceScore - a.relevanceScore)
    .slice(0, 24);

  return {
    homeCity: ctx.profile.homeCity,
    homeCountry: ctx.profile.homeCountry,
    radiusKm,
    categories: [
      'All',
      'Cafes & Restaurants',
      'Workshops',
      'Running Events',
      'Bike Rides',
      'Trekking',
      'Camping',
      'Music & Concerts',
      'Weekend Getaways',
    ],
    items: enriched,
  };
}

async function fetchWeekendForecast(lat: number, lon: number) {
  const key = `wk-meteo:${lat.toFixed(2)}:${lon.toFixed(2)}`;
  const res = await getOrFetch(key, 1200, async () => {
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=temperature_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=3&timezone=auto`;
      const res = await fetchWithTimeout(url, {}, 5000);
      if (!res.ok) return null;
      const j = (await res.json()) as {
        current?: { temperature_2m?: number; wind_speed_10m?: number };
        daily?: {
          temperature_2m_max?: number[];
          temperature_2m_min?: number[];
          precipitation_probability_max?: number[];
        };
      };
      return {
        tempC: j.current?.temperature_2m ?? null,
        windKmh: j.current?.wind_speed_10m ?? null,
        maxC: j.daily?.temperature_2m_max?.[1] ?? j.daily?.temperature_2m_max?.[0] ?? null,
        minC: j.daily?.temperature_2m_min?.[1] ?? j.daily?.temperature_2m_min?.[0] ?? null,
        rainProbPct: j.daily?.precipitation_probability_max?.[1] ?? 0,
        source: 'Open-Meteo Live Forecast',
      };
    } catch {
      return null;
    }
  });
  return res.data;
}

export async function getWeekendPlanner(
  userId = 'default-explorer',
  opts: {
    radiusKm?: number;
    durationDays?: 1 | 2;
    budgetMaxInr?: number;
    travelStyle?: 'Bike' | 'Car' | 'Public Transport';
    interests?: string[];
  } = {}
) {
  const ctx = buildScoreContext(userId);
  const radiusKm = Math.min(350, Math.max(50, Number(opts.radiusKm ?? 220)));
  const durationDays: 1 | 2 = opts.durationDays === 1 ? 1 : 2;
  const budgetMax = Number(opts.budgetMaxInr ?? 10000);
  const travelStyle: 'Bike' | 'Car' | 'Public Transport' = opts.travelStyle ?? 'Bike';
  const filterInterests = opts.interests ?? [];

  let candidates = getCatalog().weekendDestinations.map((dest) => {
    const straight = haversineKm(ctx.profile.homeLat, ctx.profile.homeLon, dest.lat, dest.lon);
    return { dest, straight };
  });

  let matched = candidates.filter(({ dest, straight }) => {
    const est = estimateRoadAndTime(straight, dest.roadFactor);
    return est.roadDistanceKm <= radiusKm * 1.25;
  });

  // Fallback for cities outside curated weekend hubs: synthesize from Landmarks DB around homeCity
  if (matched.length === 0) {
    const fallbackLandmarks = getAllLandmarks()
      .map((lm) => ({
        lm,
        straight: haversineKm(ctx.profile.homeLat, ctx.profile.homeLon, lm.lat, lm.lon),
      }))
      .filter((x) => x.straight >= 8 && x.straight <= radiusKm)
      .sort((a, b) => a.straight - b.straight)
      .slice(0, 5);

    matched = fallbackLandmarks.map(({ lm, straight }) => ({
      straight,
      dest: {
        id: `wk-${lm.id}`,
        name: lm.name,
        hubCities: [ctx.profile.homeCity],
        country: lm.country,
        lat: lm.lat,
        lon: lm.lon,
        roadFactor: 1.4,
        trekDifficulty: lm.travelIntel?.difficulty ?? 'Scenic Walk / Easy',
        elevationM: lm.travelIntel?.elevationM ?? 250,
        bestSeason: lm.visitorInfo?.bestSeason ?? 'Spring & Autumn',
        roadRoute: lm.visitorInfo?.transportTip ?? `Regional highway corridor from ${ctx.profile.homeCity}`,
        fuelTollBikeInr: Math.max(250, straight * 6),
        fuelTollCarInr: Math.max(700, straight * 16),
        publicTransitInr: Math.max(150, straight * 4),
        stayCostPerNightInr: 2200,
        budgetTierInr: 'Regional pricing',
        interests: ['Nature', 'History', 'Trekking', 'Food'],
        nearbyAttractions: [lm.region, lm.category],
        campingStay: 'Local guesthouses & registered stays near trailhead.',
        cafesFood: ['Regional specialty kitchens & trailhead tea stops'],
        safetyWarning: 'Check local trail advisories & weather radar prior to departure.',
        bookingUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(lm.name)}`,
        summary: lm.description,
        itineraryTemplate: [
          { day: 'Saturday', slot: '07:00 AM', activity: `Depart ${ctx.profile.homeCity} via scenic regional route.` },
          { day: 'Saturday', slot: '10:30 AM', activity: `Explore ${lm.name} (${lm.historicalPeriod}).` },
          { day: 'Saturday', slot: '05:00 PM', activity: 'Local cafe & sunset overlook.' },
          { day: 'Sunday', slot: '08:00 AM', activity: 'Morning nature walk before return trip home.' },
        ],
      } satisfies WeekendDestinationRecord,
    }));
  }

  const enriched = await Promise.all(
    matched.map(async ({ dest, straight }) => {
      const dist = estimateRoadAndTime(straight, dest.roadFactor);
      const transportCost =
        travelStyle === 'Bike'
          ? dest.fuelTollBikeInr
          : travelStyle === 'Car'
            ? dest.fuelTollCarInr
            : dest.publicTransitInr;
      const estimatedTotalInr =
        transportCost + (durationDays === 2 ? dest.stayCostPerNightInr : 0) + durationDays * 650;
      const forecast = await fetchWeekendForecast(dest.lat, dest.lon);
      const interestOverlap =
        filterInterests.length === 0
          ? 1
          : dest.interests.filter((i) =>
              filterInterests.some((fi) => fi.toLowerCase() === i.toLowerCase())
            ).length;

      return {
        ...dest,
        ...dist,
        estimatedTransportInr: transportCost,
        estimatedTotalInr,
        withinBudget: ctx.profile.homeCountry === 'India' ? estimatedTotalInr <= budgetMax : true,
        interestOverlap,
        forecast,
        saved: ctx.savedIds.has(dest.id),
      };
    })
  );

  enriched.sort((a, b) => b.interestOverlap - a.interestOverlap || a.roadDistanceKm - b.roadDistanceKm);

  return {
    startCity: ctx.profile.homeCity,
    country: ctx.profile.homeCountry,
    radiusKm,
    durationDays,
    budgetMaxInr: budgetMax,
    travelStyle,
    destinations: enriched.slice(0, 8),
  };
}

export function buildWeekendItinerary(params: {
  destinationId: string;
  durationDays: 1 | 2;
  travelStyle: 'Bike' | 'Car' | 'Public Transport';
  startCity: string;
}) {
  const dest = getCatalog().weekendDestinations.find((d) => d.id === params.destinationId);
  const landmarks = getAllLandmarks();
  const lm = !dest ? landmarks.find((l) => `wk-${l.id}` === params.destinationId) : undefined;

  const destinationName = dest?.name ?? lm?.name ?? 'Weekend Escape';
  const baseBlocks = dest?.itineraryTemplate ?? [
    { day: 'Saturday' as const, slot: '06:30 AM', activity: `Depart ${params.startCity} by ${params.travelStyle}.` },
    { day: 'Saturday' as const, slot: '10:30 AM', activity: `Guided exploration & viewpoints at ${destinationName}.` },
    { day: 'Saturday' as const, slot: '05:30 PM', activity: 'Local cafe tasting & golden-hour lookout.' },
    { day: 'Sunday' as const, slot: '07:00 AM', activity: 'Sunrise hike & regional breakfast.' },
  ];

  const blocks: ItineraryBlock[] = baseBlocks
    .filter((b) => (params.durationDays === 1 ? b.day === 'Saturday' : true))
    .map((b, i) => ({
      id: `blk-${i + 1}`,
      day: b.day,
      slot: b.slot,
      activity:
        i === 0 && params.travelStyle === 'Public Transport'
          ? `Board early regional rail/bus from ${params.startCity} toward ${destinationName}.`
          : b.activity,
    }));

  if (params.durationDays === 1) {
    blocks.push({
      id: `blk-ret`,
      day: 'Saturday',
      slot: '06:00 PM',
      activity: `Wrap up evening chai/coffee & return home to ${params.startCity}.`,
    });
  }

  return {
    destinationId: params.destinationId,
    destinationName,
    country: dest?.country ?? lm?.country ?? 'India',
    lat: dest?.lat ?? lm?.lat ?? 18.52,
    lon: dest?.lon ?? lm?.lon ?? 73.85,
    durationDays: params.durationDays,
    travelStyle: params.travelStyle,
    blocks,
  };
}

export async function getMyDayBriefing(
  userId = 'default-explorer',
  opts: { windowDays?: number; category?: string; interests?: string[] } = {}
) {
  const ctx = buildScoreContext(userId);
  const windowDays = Math.min(365, Math.max(7, Number(opts.windowDays ?? 60)));
  const focusCategory = opts.category ?? 'All';
  const selectedInterests = (opts.interests ?? []).filter((s) => s && s.toLowerCase() !== 'all');
  const hasInterestFilter = selectedInterests.length > 0;

  const [forYou, aroundYou, pulse, weekend, forecast] = await Promise.all([
    getForYouFeed(userId),
    getAroundYouFeed(userId, { radiusKm: 150, category: 'All' }),
    getCulturePulseFeed(userId, {
      category: focusCategory,
      interests: selectedInterests,
      cityScope: 'all',
      windowDays,
    }),
    getWeekendPlanner(userId, {
      radiusKm: 220,
      durationDays: 2,
      budgetMaxInr: 10000,
      travelStyle: selectedInterests.some((x) => /cycling/i.test(x)) ? 'Bike' : 'Bike',
      interests: selectedInterests.length > 0 ? selectedInterests : undefined,
    }),
    fetchWeekendForecast(ctx.profile.homeLat, ctx.profile.homeLon),
  ]);

  const filteredNews = hasInterestFilter
    ? forYou.items.filter((n) => matchesSelectedInterests({ title: n.title, category: n.category, tags: n.tags }, selectedInterests))
    : forYou.items;

  const trendingTopics = pulse.items
    .filter((x) => {
      const isTrendItem = x.verificationStatus === 'KNOWYOURMEME LIVE' || x.verificationStatus === 'GEN-Z MOVIE BUZZ';
      if (!isTrendItem) return false;
      return !hasInterestFilter || matchesSelectedInterests(x, selectedInterests);
    })
    .slice(0, hasInterestFilter ? 5 : 2);

  // Pick soonest date-bound upcoming events/runs/cycling/movies/treks matching selected interests!
  const localPulseEvents = pulse.items.filter((x) => {
    const isMeme = x.verificationStatus === 'KNOWYOURMEME LIVE';
    if (isMeme) return false;
    if (hasInterestFilter && !matchesSelectedInterests(x, selectedInterests)) return false;
    // Keep global movies + local/near-city races & rides
    return x.providerKey === 'movies' || x.straightLineKm <= 220 || hasInterestFilter;
  });

  const soonestRun = localPulseEvents.find((x) => x.providerKey === 'indiarunning');
  const soonestMovie = localPulseEvents.find((x) => x.providerKey === 'movies');
  const soonestShow = localPulseEvents.find((x) => x.providerKey === 'district' || x.providerKey === 'bookmyshow');
  const mixedNearby = hasInterestFilter
    ? localPulseEvents
    : [soonestRun, soonestMovie, soonestShow, ...localPulseEvents].filter(
        (x): x is NonNullable<typeof x> => Boolean(x)
      );
  const nearbyEvents = Array.from(new Map(mixedNearby.map((x) => [x.id, x])).values()).slice(
    0,
    hasInterestFilter ? 8 : 4
  );

  const cafesAndPlaces = aroundYou.items
    .filter((x) => {
      if (hasInterestFilter) return matchesSelectedInterests(x, selectedInterests);
      return x.category === 'Cafes & Restaurants' || x.source.includes('OpenStreetMap');
    })
    .slice(0, hasInterestFilter ? 6 : 2);

  const travelCondition =
    forecast?.rainProbPct && forecast.rainProbPct >= 55
      ? `High rain chance (${forecast.rainProbPct}%) — carry waterproofs for ghat rides & check waterfall trail alerts.`
      : forecast?.tempC !== null && forecast?.tempC !== undefined
        ? `${Math.round(forecast.tempC)}°C around ${ctx.profile.homeCity} (${forecast.rainProbPct ?? 10}% rain risk) — clear window for dawn runs, rides & treks.`
        : `Pleasant outdoor travel window around ${ctx.profile.homeCity}; start dawn rides early before midday heat.`;

  return {
    generatedAt: new Date().toISOString(),
    profile: ctx.profile,
    activeInterests: selectedInterests,
    newsStories: (filteredNews.length > 0 ? filteredNews : hasInterestFilter ? [] : forYou.items).slice(0, 3),
    trendingTopics,
    nearbyEvents,
    cafesAndPlaces,
    weekendRecommendation: weekend.destinations[0] ?? null,
    weatherSummary: {
      city: ctx.profile.homeCity,
      tempC: forecast?.tempC ?? null,
      maxC: forecast?.maxC ?? null,
      minC: forecast?.minC ?? null,
      windKmh: forecast?.windKmh ?? null,
      rainProbPct: forecast?.rainProbPct ?? null,
      travelCondition,
      source: forecast?.source ?? 'Open-Meteo Regional Reference',
    },
  };
}
