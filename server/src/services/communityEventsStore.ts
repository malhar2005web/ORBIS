import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchWithTimeout } from '../cache.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const COMMUNITY_STORE_PATH = path.resolve(__dirname, '../../data/communityEvents.json');

export type ContributionType = 'organizing' | 'attending' | 'discovered';
export type VerificationBadge = 'verified_organizer' | 'community_approved' | 'flagged_review' | 'pending';
export type ListingTier = 'basic' | 'featured';

export interface UnifiedNormalizedEvent {
  id: string;
  title: string;
  category: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  venue: string;
  start_date: string;
  start_time: string;
  expires_at: string;
  price_label: string;
  description: string;
  image?: string;
  source: string;
  source_event_id: string;
  source_url: string;
  registration_url: string;
  contribution_type: ContributionType;
  organizer_name?: string;
  instagram_handle?: string;
  instagram_public?: boolean;
  public_instagram_handle?: string;
  listing_tier: ListingTier;
  verification_status: VerificationBadge;
  last_verified_at: string;
  interested_count: number;
  going_count: number;
  click_count: number;
  report_count: number;
  reports?: Array<{ reason: string; reportedAt: string }>;
  created_by_user?: string;
  created_at: string;
}

export interface EventEngagementCounters {
  interestedCount: number;
  goingCount: number;
  clickCount: number;
  reportCount: number;
  userInterestedIds?: string[];
  userGoingIds?: string[];
  reports?: Array<{ reason: string; reportedAt: string }>;
  claimedByOrganizer?: string;
}

interface CommunityStoreFile {
  events: UnifiedNormalizedEvent[];
  engagements: Record<string, EventEngagementCounters>;
}

const CITY_FALLBACK_COORDS: Record<string, { lat: number; lon: number; country: string }> = {
  pune: { lat: 18.5204, lon: 73.8567, country: 'India' },
  mumbai: { lat: 19.076, lon: 72.8777, country: 'India' },
  bengaluru: { lat: 12.9716, lon: 77.5946, country: 'India' },
  'new delhi': { lat: 28.6139, lon: 77.209, country: 'India' },
  delhi: { lat: 28.6139, lon: 77.209, country: 'India' },
  tokyo: { lat: 35.6762, lon: 139.6503, country: 'Japan' },
  london: { lat: 51.5074, lon: -0.1278, country: 'United Kingdom' },
  'new york': { lat: 40.7128, lon: -74.006, country: 'United States' },
};

function readCommunityStore(): CommunityStoreFile {
  try {
    if (fs.existsSync(COMMUNITY_STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(COMMUNITY_STORE_PATH, 'utf8')) as Partial<CommunityStoreFile>;
      return {
        events: Array.isArray(parsed.events) ? parsed.events : [],
        engagements: parsed.engagements ?? {},
      };
    }
  } catch {
    // initialize clean empty store
  }
  return { events: [], engagements: {} };
}

function writeCommunityStore(data: CommunityStoreFile): void {
  try {
    fs.writeFileSync(COMMUNITY_STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // ignore read-only error
  }
}

export async function geocodeVenueLocation(params: {
  venue: string;
  city: string;
  country?: string;
  lat?: number;
  lon?: number;
}): Promise<{ lat: number; lon: number; geocodedSource: string }> {
  if (
    typeof params.lat === 'number' &&
    typeof params.lon === 'number' &&
    Number.isFinite(params.lat) &&
    Number.isFinite(params.lon) &&
    (params.lat !== 0 || params.lon !== 0)
  ) {
    return { lat: params.lat, lon: params.lon, geocodedSource: 'Provided Coordinates' };
  }

  const query = `${params.venue}, ${params.city}${params.country ? `, ${params.country}` : ''}`.trim();
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
    const r = await fetchWithTimeout(
      url,
      { headers: { 'User-Agent': 'EARTH-LIVE-Platform/1.0' } },
      4500
    );
    if (r.ok) {
      const list = (await r.json()) as Array<{ lat?: string; lon?: string }>;
      if (list[0]?.lat && list[0]?.lon) {
        return {
          lat: Number(Number(list[0].lat).toFixed(4)),
          lon: Number(Number(list[0].lon).toFixed(4)),
          geocodedSource: 'OpenStreetMap Nominatim Geocoder',
        };
      }
    }
  } catch {
    // fallback below
  }

  const cityHint = CITY_FALLBACK_COORDS[params.city.trim().toLowerCase()];
  if (cityHint) {
    return { lat: cityHint.lat, lon: cityHint.lon, geocodedSource: 'City Center Reference' };
  }
  return { lat: 18.5204, lon: 73.8567, geocodedSource: 'Default Hub Reference' };
}

export interface CommunitySubmissionInput {
  title: string;
  category: string;
  description: string;
  startDate: string; // YYYY-MM-DD
  startTime?: string; // HH:MM
  city: string;
  country?: string;
  venue: string;
  latitude?: number;
  longitude?: number;
  priceLabel?: string;
  registrationUrl?: string;
  sourceUrl?: string;
  image?: string;
  contributionType: ContributionType;
  organizerName?: string;
  organizerContact?: string;
  instagramHandle?: string;
  instagramPublic?: boolean;
  listingTier?: ListingTier;
  userId?: string;
}

function normalizeInstagramHandle(raw?: string): string | undefined {
  if (!raw?.trim()) return undefined;
  let h = raw.trim();
  h = h.replace(/^https?:\/\/(?:www\.)?instagram\.com\//i, '').replace(/\/.*$/, '');
  h = h.replace(/^@+/, '').trim();
  return h || undefined;
}

const SUSPICIOUS_DOMAINS = /(bit\.ly|tinyurl\.com|t\.co|rb\.gy|iplogger|grabify)/i;
const SPAM_PATTERNS = /(crypto giveaway|free bitcoin|100% guaranteed profit|click here urgent prize|win iphone now)/i;

export function moderateCommunitySubmission(
  input: CommunitySubmissionInput,
  existingEvents: UnifiedNormalizedEvent[]
): { ok: boolean; status: VerificationBadge; warnings: string[]; reason?: string } {
  const warnings: string[] = [];
  const title = input.title.trim();
  const desc = input.description.trim();

  if (title.length < 4) {
    return { ok: false, status: 'flagged_review', warnings, reason: 'Event title must be at least 4 characters.' };
  }
  if (desc.length < 10) {
    return { ok: false, status: 'flagged_review', warnings, reason: 'Add a short factual description (at least 10 characters).' };
  }

  if (SPAM_PATTERNS.test(`${title} ${desc}`)) {
    return { ok: false, status: 'flagged_review', warnings, reason: 'Flagged by spam/scam filter.' };
  }

  for (const [label, urlVal] of [
    ['Registration link', input.registrationUrl],
    ['Source link', input.sourceUrl],
  ] as const) {
    if (!urlVal?.trim()) continue;
    const trimmed = urlVal.trim();
    if (!/^https?:\/\//i.test(trimmed)) {
      return {
        ok: false,
        status: 'flagged_review',
        warnings,
        reason: `${label} must begin with http:// or https://`,
      };
    }
    if (SUSPICIOUS_DOMAINS.test(trimmed)) {
      warnings.push(`${label} uses a shortened URL — flagged for manual review.`);
      return {
        ok: false,
        status: 'flagged_review',
        warnings,
        reason: `${label} uses a URL shortener; use the direct official domain.`,
      };
    }
  }

  if (input.image?.trim()) {
    const imgTrimmed = input.image.trim();
    const isDataImage = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(imgTrimmed);
    const isHttpImage = /^https?:\/\//i.test(imgTrimmed);
    if (!isDataImage && !isHttpImage) {
      return {
        ok: false,
        status: 'flagged_review',
        warnings,
        reason: 'Uploaded poster must be a PNG, JPG, WEBP, or GIF image (or https:// image URL).',
      };
    }
    if (isDataImage && imgTrimmed.length > 3_500_000) {
      return {
        ok: false,
        status: 'flagged_review',
        warnings,
        reason: 'Uploaded image is too large (max ~2.5 MB after compression).',
      };
    }
    if (isHttpImage && SUSPICIOUS_DOMAINS.test(imgTrimmed)) {
      warnings.push('Image URL uses a shortened URL — flagged for manual review.');
      return {
        ok: false,
        status: 'flagged_review',
        warnings,
        reason: 'Image URL uses a URL shortener; use a direct image or upload from device.',
      };
    }
  }

  const parsedDate = Date.parse(`${input.startDate}T${input.startTime || '09:00'}:00`);
  if (Number.isNaN(parsedDate)) {
    return { ok: false, status: 'flagged_review', warnings, reason: 'Invalid event date format.' };
  }
  if (parsedDate < Date.now() - 86400000) {
    return { ok: false, status: 'flagged_review', warnings, reason: 'Expired or past date events cannot be published.' };
  }

  if (input.contributionType === 'discovered' && !input.sourceUrl?.trim()) {
    warnings.push('Discovered listings work best with an original source link.');
  }

  const ig = normalizeInstagramHandle(input.instagramHandle);
  if (ig && !/^[a-zA-Z0-9._]{1,30}$/.test(ig)) {
    return {
      ok: false,
      status: 'flagged_review',
      warnings,
      reason: 'Instagram handle can only contain letters, numbers, dots, and underscores (max 30 chars).',
    };
  }

  // Duplicate check: same normalized title + same start_date + same city
  const normTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '');
  const duplicate = existingEvents.find(
    (e) =>
      e.start_date === input.startDate &&
      e.city.toLowerCase() === input.city.trim().toLowerCase() &&
      e.title.toLowerCase().replace(/[^a-z0-9]/g, '') === normTitle
  );
  if (duplicate) {
    return {
      ok: false,
      status: 'flagged_review',
      warnings,
      reason: `Duplicate listing: "${duplicate.title}" on ${duplicate.start_date} in ${duplicate.city} is already active.`,
    };
  }

  const status: VerificationBadge =
    input.contributionType === 'organizing' && input.organizerName?.trim()
      ? 'verified_organizer'
      : 'community_approved';

  return { ok: true, status, warnings };
}

export async function buildNormalizedCommunityEvent(
  input: CommunitySubmissionInput
): Promise<{
  moderation: ReturnType<typeof moderateCommunitySubmission>;
  event: UnifiedNormalizedEvent;
  geocodedSource: string;
}> {
  const store = readCommunityStore();
  const moderation = moderateCommunitySubmission(input, store.events);
  const geo = await geocodeVenueLocation({
    venue: input.venue,
    city: input.city,
    country: input.country,
    lat: input.latitude,
    lon: input.longitude,
  });

  const startTime = input.startTime?.trim() || '09:00';
  const startIso = `${input.startDate}T${startTime}:00`;
  const expiresMs = (Date.parse(startIso) || Date.now()) + 24 * 3600 * 1000;
  const id = `comm-${crypto
    .createHash('sha1')
    .update(`${input.title}:${input.startDate}:${input.city}:${Date.now()}`)
    .digest('hex')
    .slice(0, 12)}`;

  const sourceLabel =
    input.contributionType === 'organizing'
      ? `Organizer: ${input.organizerName?.trim() || 'Verified Studio / Host'}`
      : input.contributionType === 'attending'
        ? 'Community Shared (Attending)'
        : 'Community Discovery';

  const cleanIg = normalizeInstagramHandle(input.instagramHandle);
  const igPublic = Boolean(input.instagramPublic && cleanIg);

  const event: UnifiedNormalizedEvent = {
    id,
    title: input.title.trim(),
    category: input.category.trim() || 'Workshops',
    city: input.city.trim(),
    country: input.country?.trim() || 'India',
    latitude: geo.lat,
    longitude: geo.lon,
    venue: input.venue.trim(),
    start_date: input.startDate,
    start_time: startTime,
    expires_at: new Date(expiresMs).toISOString(),
    price_label: input.priceLabel?.trim() || 'Free / Check Details',
    description: input.description.trim(),
    image: input.image?.trim() || undefined,
    source: sourceLabel,
    source_event_id: id,
    source_url: input.sourceUrl?.trim() || input.registrationUrl?.trim() || '',
    registration_url: input.registrationUrl?.trim() || input.sourceUrl?.trim() || '',
    contribution_type: input.contributionType,
    organizer_name: input.organizerName?.trim() || undefined,
    instagram_handle: cleanIg,
    instagram_public: igPublic,
    public_instagram_handle: igPublic && cleanIg ? `@${cleanIg}` : undefined,
    listing_tier: input.listingTier === 'featured' ? 'featured' : 'basic',
    verification_status: moderation.status,
    last_verified_at: new Date().toISOString(),
    interested_count: 1,
    going_count: input.contributionType === 'attending' || input.contributionType === 'organizing' ? 1 : 0,
    click_count: 0,
    report_count: 0,
    created_by_user: input.userId || 'default-explorer',
    created_at: new Date().toISOString(),
  };

  return { moderation, event, geocodedSource: geo.geocodedSource };
}

export function sanitizeCommunityEventForPublic(ev: UnifiedNormalizedEvent): UnifiedNormalizedEvent {
  // Never expose private Instagram handles when instagram_public is false
  const { instagram_handle: _privateIg, ...rest } = ev;
  const igClean = ev.instagram_public && ev.instagram_handle ? `@${ev.instagram_handle.replace(/^@+/, '')}` : undefined;
  return {
    ...rest,
    instagram_public: Boolean(ev.instagram_public && igClean),
    public_instagram_handle: igClean,
  };
}

export async function publishCommunityEvent(input: CommunitySubmissionInput) {
  const built = await buildNormalizedCommunityEvent(input);
  if (!built.moderation.ok) {
    return {
      published: false,
      reason: built.moderation.reason,
      warnings: built.moderation.warnings,
      preview: sanitizeCommunityEventForPublic(built.event),
    };
  }

  const store = readCommunityStore();
  store.events.unshift(built.event);
  store.engagements[built.event.id] = {
    interestedCount: built.event.interested_count,
    goingCount: built.event.going_count,
    clickCount: 0,
    reportCount: 0,
    userInterestedIds: input.userId ? [input.userId] : [],
    userGoingIds:
      (input.contributionType === 'attending' || input.contributionType === 'organizing') && input.userId
        ? [input.userId]
        : [],
  };
  writeCommunityStore(store);

  return {
    published: true,
    warnings: built.moderation.warnings,
    geocodedSource: built.geocodedSource,
    event: sanitizeCommunityEventForPublic(built.event),
  };
}

export function getActiveCommunityEvents(includeExpired = false): UnifiedNormalizedEvent[] {
  const store = readCommunityStore();
  const nowMs = Date.now();
  return store.events
    .filter((ev) => {
      if (ev.verification_status === 'flagged_review') return false;
      if (!includeExpired && Date.parse(ev.expires_at) < nowMs) return false;
      return true;
    })
    .map((ev) => {
      const eng = store.engagements[ev.id];
      const base = eng
        ? {
            ...ev,
            interested_count: eng.interestedCount,
            going_count: eng.goingCount,
            click_count: eng.clickCount,
            report_count: eng.reportCount,
          }
        : ev;
      return sanitizeCommunityEventForPublic(base);
    });
}

export function getEngagementForEvent(eventId: string): EventEngagementCounters {
  const store = readCommunityStore();
  return (
    store.engagements[eventId] ?? {
      interestedCount: 0,
      goingCount: 0,
      clickCount: 0,
      reportCount: 0,
    }
  );
}

export function engageWithEvent(params: {
  eventId: string;
  userId: string;
  action: 'interested' | 'going' | 'track_click' | 'report' | 'claim';
  reason?: string;
  organizerName?: string;
}) {
  const store = readCommunityStore();
  const cur: EventEngagementCounters = store.engagements[params.eventId] ?? {
    interestedCount: 0,
    goingCount: 0,
    clickCount: 0,
    reportCount: 0,
    userInterestedIds: [],
    userGoingIds: [],
    reports: [],
  };

  if (params.action === 'interested') {
    const set = new Set(cur.userInterestedIds ?? []);
    if (!set.has(params.userId)) {
      set.add(params.userId);
      cur.interestedCount += 1;
    } else {
      set.delete(params.userId);
      cur.interestedCount = Math.max(0, cur.interestedCount - 1);
    }
    cur.userInterestedIds = Array.from(set);
  } else if (params.action === 'going') {
    const set = new Set(cur.userGoingIds ?? []);
    if (!set.has(params.userId)) {
      set.add(params.userId);
      cur.goingCount += 1;
    } else {
      set.delete(params.userId);
      cur.goingCount = Math.max(0, cur.goingCount - 1);
    }
    cur.userGoingIds = Array.from(set);
  } else if (params.action === 'track_click') {
    cur.clickCount += 1;
  } else if (params.action === 'report') {
    cur.reportCount += 1;
    cur.reports = [...(cur.reports ?? []), { reason: params.reason || 'Incorrect details', reportedAt: new Date().toISOString() }].slice(-20);
    // Auto-flag community item if 3+ unique reports arrive
    const ev = store.events.find((e) => e.id === params.eventId);
    if (ev) {
      ev.report_count = cur.reportCount;
      if (cur.reportCount >= 3) {
        ev.verification_status = 'flagged_review';
      }
    }
  } else if (params.action === 'claim' && params.organizerName?.trim()) {
    cur.claimedByOrganizer = params.organizerName.trim();
    const ev = store.events.find((e) => e.id === params.eventId);
    if (ev) {
      ev.organizer_name = params.organizerName.trim();
      ev.verification_status = 'verified_organizer';
      ev.last_verified_at = new Date().toISOString();
    }
  }

  store.engagements[params.eventId] = cur;
  const targetEv = store.events.find((e) => e.id === params.eventId);
  if (targetEv) {
    targetEv.interested_count = cur.interestedCount;
    targetEv.going_count = cur.goingCount;
    targetEv.click_count = cur.clickCount;
    targetEv.report_count = cur.reportCount;
  }
  writeCommunityStore(store);

  return {
    eventId: params.eventId,
    interestedCount: cur.interestedCount,
    goingCount: cur.goingCount,
    clickCount: cur.clickCount,
    reportCount: cur.reportCount,
    isInterested: (cur.userInterestedIds ?? []).includes(params.userId),
    isGoing: (cur.userGoingIds ?? []).includes(params.userId),
    claimedByOrganizer: cur.claimedByOrganizer,
  };
}

export function getOrganizerAnalytics(userId = 'default-explorer') {
  const store = readCommunityStore();
  const mine = store.events.filter((e) => e.created_by_user === userId || e.contribution_type === 'organizing');
  const totalClicks = mine.reduce((s, e) => s + (store.engagements[e.id]?.clickCount ?? e.click_count), 0);
  const totalInterested = mine.reduce((s, e) => s + (store.engagements[e.id]?.interestedCount ?? e.interested_count), 0);
  const totalGoing = mine.reduce((s, e) => s + (store.engagements[e.id]?.goingCount ?? e.going_count), 0);

  return {
    listingsCount: mine.length,
    totalClicks,
    totalInterested,
    totalGoing,
    listings: mine.map((e) => ({
      id: e.id,
      title: e.title,
      city: e.city,
      start_date: e.start_date,
      listing_tier: e.listing_tier,
      verification_status: e.verification_status,
      contribution_type: e.contribution_type,
      interested_count: store.engagements[e.id]?.interestedCount ?? e.interested_count,
      going_count: store.engagements[e.id]?.goingCount ?? e.going_count,
      click_count: store.engagements[e.id]?.clickCount ?? e.click_count,
      report_count: store.engagements[e.id]?.reportCount ?? e.report_count,
    })),
  };
}
