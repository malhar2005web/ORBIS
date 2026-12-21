import { Router } from 'express';
import {
  buildNormalizedCommunityEvent,
  CommunitySubmissionInput,
  engageWithEvent,
  getActiveCommunityEvents,
  getOrganizerAnalytics,
  publishCommunityEvent,
} from '../services/communityEventsStore.js';
import {
  ALL_INTEREST_TOPICS,
  deleteTrip,
  getStoreSnapshot,
  ItineraryBlock,
  recordInteraction,
  removeSavedItem,
  resetPersonalization,
  saveTrip,
  unhideSource,
  updateProfile,
} from '../services/yourWorldStore.js';
import {
  buildWeekendItinerary,
  getAroundYouFeed,
  getCulturePulseFeed,
  getForYouFeed,
  getMyDayBriefing,
  getWeekendPlanner,
} from '../services/yourWorldEngine.js';

export const yourWorldRouter = Router();

function getUserId(req: { header: (name: string) => string | undefined; query: Record<string, unknown> }): string {
  const fromHdr = req.header('x-yourworld-user');
  const fromQuery = typeof req.query.userId === 'string' ? req.query.userId : undefined;
  return (fromHdr || fromQuery || 'default-explorer').replace(/[^a-zA-Z0-9._@-]/g, '').slice(0, 64) || 'default-explorer';
}

yourWorldRouter.get('/profile', (req, res) => {
  const userId = getUserId(req);
  const snapshot = getStoreSnapshot(userId);
  res.json({
    data: {
      ...snapshot,
      allInterestTopics: ALL_INTEREST_TOPICS,
      oauthScopeNote:
        'Google Sign-In uses minimal openid/profile/email identity only (no Gmail/YouTube scopes). Recommendations are learned strictly inside EARTH//LIVE.',
    },
  });
});

yourWorldRouter.post('/profile', (req, res) => {
  const userId = getUserId(req);
  const body = (req.body ?? {}) as {
    name?: string;
    email?: string;
    authMode?: 'local' | 'google-oauth';
    avatarUrl?: string;
    homeCity?: string;
    homeCountry?: string;
    homeLat?: number;
    homeLon?: number;
    interests?: string[];
    disabledCategories?: string[];
    googleCredential?: string;
  };

  let googleName = body.name;
  let googleEmail = body.email;
  let googleAvatar = body.avatarUrl;
  let authMode = body.authMode;

  // Optional Google Identity Services JWT decode when VITE_GOOGLE_CLIENT_ID is active on client
  if (body.googleCredential && body.googleCredential.split('.').length === 3) {
    try {
      const payloadJson = Buffer.from(body.googleCredential.split('.')[1], 'base64url').toString('utf8');
      const claims = JSON.parse(payloadJson) as { name?: string; email?: string; picture?: string };
      if (claims.email) {
        googleEmail = claims.email;
        googleName = claims.name || claims.email.split('@')[0];
        googleAvatar = claims.picture;
        authMode = 'google-oauth';
      }
    } catch {
      // ignore invalid credential decode
    }
  }

  const patch: Record<string, unknown> = {};
  if (googleName !== undefined) patch.name = String(googleName).trim() || 'Explorer';
  if (googleEmail !== undefined) patch.email = googleEmail;
  if (authMode !== undefined) patch.authMode = authMode;
  if (googleAvatar !== undefined) patch.avatarUrl = googleAvatar;
  if (body.homeCity !== undefined) patch.homeCity = body.homeCity;
  if (body.homeCountry !== undefined) patch.homeCountry = body.homeCountry;
  if (typeof body.homeLat === 'number' && Number.isFinite(body.homeLat)) patch.homeLat = body.homeLat;
  if (typeof body.homeLon === 'number' && Number.isFinite(body.homeLon)) patch.homeLon = body.homeLon;
  if (Array.isArray(body.interests)) patch.interests = body.interests;
  if (Array.isArray(body.disabledCategories)) patch.disabledCategories = body.disabledCategories;

  updateProfile(userId, patch);
  res.json({ data: getStoreSnapshot(userId) });
});

yourWorldRouter.post('/feedback', (req, res) => {
  const userId = getUserId(req);
  const body = (req.body ?? {}) as {
    action?: 'more' | 'less' | 'save' | 'unsave' | 'hide_source' | 'unhide_source' | 'open' | 'reset';
    itemId?: string;
    kind?: 'news' | 'culture' | 'around-you' | 'weekend';
    title?: string;
    subtitle?: string;
    city?: string;
    country?: string;
    lat?: number;
    lon?: number;
    url?: string;
    domain?: string;
    tags?: string[];
  };

  if (body.action === 'reset') {
    resetPersonalization(userId);
    res.json({ data: { reset: true, ...getStoreSnapshot(userId) } });
    return;
  }

  if (body.action === 'unsave' && body.itemId) {
    const savedItems = removeSavedItem(userId, body.itemId);
    res.json({ data: { savedItems } });
    return;
  }

  if (body.action === 'unhide_source' && body.domain) {
    const hiddenSources = unhideSource(userId, body.domain);
    res.json({ data: { hiddenSources } });
    return;
  }

  if (!body.action || !body.itemId || !body.title) {
    res.status(400).json({ error: 'action, itemId, and title are required' });
    return;
  }

  const kind = body.kind ?? 'news';
  const tags = Array.isArray(body.tags) ? body.tags : [];
  const result = recordInteraction(
    userId,
    {
      itemId: body.itemId,
      kind,
      title: body.title,
      tags,
      domain: body.domain,
      action: body.action as 'more' | 'less' | 'save' | 'hide_source' | 'open',
    },
    body.action === 'save'
      ? {
          id: body.itemId,
          kind,
          title: body.title,
          subtitle: body.subtitle,
          city: body.city,
          country: body.country,
          lat: body.lat,
          lon: body.lon,
          url: body.url,
          tags,
          source: body.domain,
        }
      : undefined
  );

  res.json({ data: result });
});

yourWorldRouter.get('/my-day', async (req, res) => {
  const userId = getUserId(req);
  const windowDays = req.query.windowDays ? Number(req.query.windowDays) : 60;
  const category = req.query.category ? String(req.query.category) : 'All';
  const interests = req.query.interests
    ? String(req.query.interests)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  try {
    const data = await getMyDayBriefing(userId, { windowDays, category, interests });
    res.json({ data });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to build My Day' });
  }
});

yourWorldRouter.get('/for-you', async (req, res) => {
  const userId = getUserId(req);
  try {
    const data = await getForYouFeed(userId);
    res.json({ data });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to build For You feed' });
  }
});

yourWorldRouter.get('/culture-pulse', async (req, res) => {
  const userId = getUserId(req);
  const category = req.query.category ? String(req.query.category) : 'All';
  const source = req.query.source ? String(req.query.source) : 'all';
  const cityScope = req.query.cityScope === 'near-city' ? 'near-city' : 'all';
  const windowDays = req.query.windowDays ? Number(req.query.windowDays) : 60;
  const interests = req.query.interests
    ? String(req.query.interests)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const q = req.query.q ? String(req.query.q) : '';
  try {
    const data = await getCulturePulseFeed(userId, { category, source, cityScope, windowDays, interests, q });
    res.json({ data });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load Culture Pulse' });
  }
});

yourWorldRouter.get('/around-you', async (req, res) => {
  const userId = getUserId(req);
  const radiusKm = req.query.radiusKm ? Number(req.query.radiusKm) : 100;
  const category = req.query.category ? String(req.query.category) : 'All';
  const q = req.query.q ? String(req.query.q) : '';
  try {
    const data = await getAroundYouFeed(userId, { radiusKm, category, q });
    res.json({ data });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load Around You' });
  }
});

yourWorldRouter.get('/weekend', async (req, res) => {
  const userId = getUserId(req);
  const radiusKm = req.query.radiusKm ? Number(req.query.radiusKm) : 220;
  const durationDays = req.query.durationDays === '1' ? 1 : 2;
  const budgetMaxInr = req.query.budgetMax ? Number(req.query.budgetMax) : 10000;
  const travelStyle =
    req.query.travelStyle === 'Car' || req.query.travelStyle === 'Public Transport'
      ? req.query.travelStyle
      : 'Bike';
  const interests = req.query.interests
    ? String(req.query.interests)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  try {
    const data = await getWeekendPlanner(userId, {
      radiusKm,
      durationDays,
      budgetMaxInr,
      travelStyle,
      interests,
    });
    res.json({ data });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load weekend planner' });
  }
});

yourWorldRouter.post('/weekend/itinerary', (req, res) => {
  const body = (req.body ?? {}) as {
    destinationId?: string;
    durationDays?: 1 | 2;
    travelStyle?: 'Bike' | 'Car' | 'Public Transport';
    startCity?: string;
  };
  if (!body.destinationId) {
    res.status(400).json({ error: 'destinationId is required' });
    return;
  }
  const itinerary = buildWeekendItinerary({
    destinationId: body.destinationId,
    durationDays: body.durationDays === 1 ? 1 : 2,
    travelStyle: body.travelStyle ?? 'Bike',
    startCity: body.startCity ?? 'Pune',
  });
  res.json({ data: itinerary });
});

yourWorldRouter.get('/saved', (req, res) => {
  const userId = getUserId(req);
  const snapshot = getStoreSnapshot(userId);
  res.json({
    data: {
      savedItems: snapshot.savedItems,
      trips: snapshot.trips,
      hiddenSources: snapshot.hiddenSources,
    },
  });
});

yourWorldRouter.post('/trips', (req, res) => {
  const userId = getUserId(req);
  const body = (req.body ?? {}) as {
    title?: string;
    startCity?: string;
    destinationName?: string;
    country?: string;
    lat?: number;
    lon?: number;
    durationDays?: 1 | 2;
    travelStyle?: 'Bike' | 'Car' | 'Public Transport';
    budgetLabel?: string;
    estimatedCostLabel?: string;
    roadDistanceKm?: number;
    blocks?: ItineraryBlock[];
  };
  if (!body.destinationName || !Array.isArray(body.blocks)) {
    res.status(400).json({ error: 'destinationName and blocks are required' });
    return;
  }
  const trips = saveTrip(userId, {
    title: body.title || `${body.startCity ?? 'Home'} → ${body.destinationName}`,
    startCity: body.startCity ?? 'Pune',
    destinationName: body.destinationName,
    country: body.country ?? 'India',
    lat: Number(body.lat ?? 18.52),
    lon: Number(body.lon ?? 73.85),
    durationDays: body.durationDays === 1 ? 1 : 2,
    travelStyle: body.travelStyle ?? 'Bike',
    budgetLabel: body.budgetLabel ?? '₹1,000–₹10,000',
    estimatedCostLabel: body.estimatedCostLabel ?? '₹2,500',
    roadDistanceKm: Number(body.roadDistanceKm ?? 70),
    blocks: body.blocks,
  });
  res.json({ data: { trips } });
});

yourWorldRouter.delete('/trips/:id', (req, res) => {
  const userId = getUserId(req);
  const trips = deleteTrip(userId, req.params.id);
  res.json({ data: { trips } });
});

// --- COMMUNITY//PULSE: Event Submissions, Moderation, Geocoding, RSVP & Organizer Analytics ---
yourWorldRouter.get('/community', (req, res) => {
  const userId = getUserId(req);
  const includeExpired = req.query.includeExpired === 'true';
  res.json({
    data: {
      events: getActiveCommunityEvents(includeExpired),
      analytics: getOrganizerAnalytics(userId),
    },
  });
});

yourWorldRouter.post('/community/preview', async (req, res) => {
  const userId = getUserId(req);
  const body = (req.body ?? {}) as Partial<CommunitySubmissionInput>;
  try {
    const built = await buildNormalizedCommunityEvent({
      title: body.title ?? '',
      category: body.category ?? 'Workshops',
      description: body.description ?? '',
      startDate: body.startDate ?? new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
      startTime: body.startTime ?? '09:00',
      city: body.city ?? 'Pune',
      country: body.country ?? 'India',
      venue: body.venue ?? '',
      latitude: typeof body.latitude === 'number' ? body.latitude : undefined,
      longitude: typeof body.longitude === 'number' ? body.longitude : undefined,
      priceLabel: body.priceLabel,
      registrationUrl: body.registrationUrl,
      sourceUrl: body.sourceUrl,
      image: body.image,
      contributionType: body.contributionType ?? 'organizing',
      organizerName: body.organizerName,
      organizerContact: body.organizerContact,
      instagramHandle: body.instagramHandle,
      instagramPublic: body.instagramPublic === true,
      listingTier: body.listingTier ?? 'basic',
      userId,
    });
    res.json({ data: built });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Preview failed' });
  }
});

yourWorldRouter.post('/community', async (req, res) => {
  const userId = getUserId(req);
  const body = (req.body ?? {}) as Partial<CommunitySubmissionInput>;
  try {
    const result = await publishCommunityEvent({
      title: body.title ?? '',
      category: body.category ?? 'Workshops',
      description: body.description ?? '',
      startDate: body.startDate ?? '',
      startTime: body.startTime ?? '09:00',
      city: body.city ?? 'Pune',
      country: body.country ?? 'India',
      venue: body.venue ?? '',
      latitude: typeof body.latitude === 'number' ? body.latitude : undefined,
      longitude: typeof body.longitude === 'number' ? body.longitude : undefined,
      priceLabel: body.priceLabel,
      registrationUrl: body.registrationUrl,
      sourceUrl: body.sourceUrl,
      image: body.image,
      contributionType: body.contributionType ?? 'organizing',
      organizerName: body.organizerName,
      organizerContact: body.organizerContact,
      instagramHandle: body.instagramHandle,
      instagramPublic: body.instagramPublic === true,
      listingTier: body.listingTier ?? 'basic',
      userId,
    });
    if (!result.published) {
      res.status(400).json({ error: result.reason, data: result });
      return;
    }
    res.json({ data: result });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to publish event' });
  }
});

yourWorldRouter.post('/community/:id/engage', (req, res) => {
  const userId = getUserId(req);
  const body = (req.body ?? {}) as {
    action?: 'interested' | 'going' | 'track_click' | 'report' | 'claim';
    reason?: string;
    organizerName?: string;
  };
  if (!body.action) {
    res.status(400).json({ error: 'action is required' });
    return;
  }
  const result = engageWithEvent({
    eventId: req.params.id,
    userId,
    action: body.action,
    reason: body.reason,
    organizerName: body.organizerName,
  });
  res.json({ data: result });
});
