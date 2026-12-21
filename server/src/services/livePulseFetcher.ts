import crypto from 'node:crypto';
import { fetchWithTimeout, getOrFetch } from '../cache.js';

function urlHashId(prefix: string, url: string): string {
  return `${prefix}-${crypto.createHash('sha1').update(url).digest('hex').slice(0, 16)}`;
}

export type PulseProviderKey =
  | 'knowyourmeme'
  | 'district'
  | 'bookmyshow'
  | 'indiarunning'
  | 'movies'
  | 'community';

export interface LiveMemeItem {
  id: string;
  category: 'Internet Culture';
  providerKey: PulseProviderKey;
  title: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  venue: string;
  dateLabel: string;
  eventDateMs?: number;
  ticketStatus: string;
  priceLabel: string;
  bookingUrl: string;
  image?: string;
  verificationStatus: 'KNOWYOURMEME LIVE';
  originNote: string;
  summary: string;
  tags: string[];
  sourceAttribution: string;
}

export interface LiveEventItem {
  id: string;
  category:
    | 'Cycling'
    | 'Running'
    | 'Trekking'
    | 'Movies & Cinema'
    | 'Music'
    | 'Sports'
    | 'Comedy'
    | 'Festivals'
    | 'Workshops'
    | 'Community'
    | 'Food & Cafes';
  providerKey: PulseProviderKey;
  title: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  venue: string;
  dateLabel: string;
  eventDateMs?: number;
  ticketStatus: string;
  priceLabel: string;
  bookingUrl: string;
  image?: string;
  verificationStatus:
    | 'INDIARUNNING LIVE'
    | 'DISTRICT MOVIES LIVE'
    | 'GEN-Z MOVIE BUZZ'
    | 'DISTRICT LIVE'
    | 'BOOKMYSHOW / LIVE LISTING'
    | 'VERIFIED ORGANIZER'
    | 'COMMUNITY SHARED';
  originNote: string;
  summary: string;
  tags: string[];
  sourceAttribution: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatDateShort(raw: string): string {
  if (!raw) return 'Upcoming';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 24);
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function extractDateMs(title: string, fallbackRaw?: string): number | undefined {
  // Match dates like "19 December 2026", "9th January 2027", "12 Dec 2027", "December 17, 2026"
  const m1 = title.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s*,?\s*(\d{4})\b/i
  );
  if (m1) {
    const parsed = Date.parse(`${m1[1]} ${m1[2]} ${m1[3]}`);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const m2 = title.match(
    /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s*(\d{4})?\b/i
  );
  if (m2) {
    const yr = m2[3] || '2026';
    const parsed = Date.parse(`${m2[1]} ${m2[2]} ${yr}`);
    if (!Number.isNaN(parsed)) return parsed;
  }
  if (fallbackRaw) {
    const parsed = Date.parse(fallbackRaw);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return undefined;
}

function inferEventCategory(
  title: string
): LiveEventItem['category'] {
  const t = title.toLowerCase();
  if (/(cricket|t20i|odi|tennis|football|ipl|marathon|match|race|run|league)/.test(t)) return 'Sports';
  if (/(comedy|laughs|standup|samay|jimmy carr|comic|improv)/.test(t)) return 'Comedy';
  if (/(festival|wonderland|christmas|rolling loud|sunburn|new year)/.test(t)) return 'Festivals';
  if (/(workshop|pottery|art|painting|vision board|class|camp|cooking|baking)/.test(t)) return 'Workshops';
  if (/(dining|food|brunch|coffee|tasting)/.test(t)) return 'Food & Cafes';
  if (/(meetup|conference|summit|tech|ai)/.test(t)) return 'Community';
  return 'Music';
}

function mapEventTags(cat: LiveEventItem['category'], title: string): string[] {
  const tags: string[] = [];
  if (cat === 'Music' || cat === 'Festivals') tags.push('Music & Concerts', 'Travel');
  if (cat === 'Comedy') tags.push('Music & Concerts', 'Community');
  if (cat === 'Sports') {
    if (/cricket|t20i|odi/i.test(title)) tags.push('Cricket');
    else if (/football/i.test(title)) tags.push('Football');
    else if (/run|marathon/i.test(title)) tags.push('Running & Fitness');
    else tags.push('Formula 1', 'Running & Fitness');
  }
  if (cat === 'Workshops') tags.push('Art & Workshops', 'Community');
  if (cat === 'Food & Cafes') tags.push('Food & Cafes');
  if (cat === 'Community') tags.push('Technology & AI', 'Startups');
  return tags.length > 0 ? tags : ['Music & Concerts'];
}

export async function fetchKnowYourMemeLatest(): Promise<LiveMemeItem[]> {
  const res = await getOrFetch('kym:live:v2', 900, async () => {
    const [newsRss, memesRss] = await Promise.all([
      fetchWithTimeout(
        'https://knowyourmeme.com/newsfeed.rss',
        { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; EarthLive/1.0)' } },
        7000
      )
        .then((r) => (r.ok ? r.text() : ''))
        .catch(() => ''),
      fetchWithTimeout(
        'https://knowyourmeme.com/memes.rss',
        { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; EarthLive/1.0)' } },
        7000
      )
        .then((r) => (r.ok ? r.text() : ''))
        .catch(() => ''),
    ]);

    const parseRss = (xml: string, feedTag: 'Newsfeed' | 'Confirmed Entry'): LiveMemeItem[] => {
      const items: LiveMemeItem[] = [];
      const matches = Array.from(xml.matchAll(/<item>([\s\S]*?)<\/item>/g));
      for (const m of matches.slice(0, 10)) {
        const block = m[1];
        const title = stripTags(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
        const link = decodeHtmlEntities(block.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? '').trim();
        const pubDate = stripTags(block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? '');
        const rawDesc = decodeHtmlEntities(block.match(/<description>([\s\S]*?)<\/description>/)?.[1] ?? '');
        const thumbFromDesc = rawDesc.match(/src=["']([^"']+)["']/i)?.[1];
        const thumbFromMedia =
          block.match(/media:thumbnail[^>]+url=["']([^"']+)["']/i)?.[1] ??
          block.match(/enclosure[^>]+url=["']([^"']+)["']/i)?.[1];
        const cleanSummary = stripTags(rawDesc).slice(0, 260);
        if (!title || !link.startsWith('http')) continue;

        items.push({
          id: urlHashId('kym', link),
          category: 'Internet Culture',
          providerKey: 'knowyourmeme',
          title,
          city: 'Global Web',
          country: 'Global',
          lat: 37.7749,
          lon: -122.4194,
          venue: `KnowYourMeme · ${feedTag}`,
          dateLabel: formatDateShort(pubDate),
          eventDateMs: extractDateMs(title, pubDate),
          ticketStatus: feedTag === 'Newsfeed' ? 'Trending Editorial' : 'Confirmed KYM Entry',
          priceLabel: 'knowyourmeme.com',
          bookingUrl: link,
          image: thumbFromMedia || thumbFromDesc,
          verificationStatus: 'KNOWYOURMEME LIVE',
          originNote: `Live from KnowYourMeme (${feedTag}) — tap link to inspect origin, examples & timeline.`,
          summary: cleanSummary || `Latest meme entry tracked on KnowYourMeme: ${title}`,
          tags: ['Memes & Internet', 'Internet Culture'],
          sourceAttribution: 'KnowYourMeme RSS (knowyourmeme.com)',
        });
      }
      return items;
    };

    const merged = [...parseRss(newsRss, 'Newsfeed'), ...parseRss(memesRss, 'Confirmed Entry')];
    const dedup = new Map<string, LiveMemeItem>();
    for (const item of merged) {
      if (!dedup.has(item.bookingUrl)) dedup.set(item.bookingUrl, item);
    }
    return Array.from(dedup.values()).slice(0, 16);
  });

  return res.data;
}

const CITY_CENTER_HINTS: Record<string, { lat: number; lon: number }> = {
  pune: { lat: 18.5204, lon: 73.8567 },
  mumbai: { lat: 19.076, lon: 72.8777 },
  bengaluru: { lat: 12.9716, lon: 77.5946 },
  'new delhi': { lat: 28.6139, lon: 77.209 },
  delhi: { lat: 28.6139, lon: 77.209 },
  goa: { lat: 15.591, lon: 73.744 },
  tokyo: { lat: 35.6762, lon: 139.6503 },
  london: { lat: 51.5074, lon: -0.1278 },
  'new york': { lat: 40.7128, lon: -74.006 },
  'san francisco': { lat: 37.7749, lon: -122.4194 },
};

export async function fetchLiveCityEvents(
  city: string,
  country: string,
  lat: number,
  lon: number
): Promise<LiveEventItem[]> {
  const key = `live-events:v3:${country.toLowerCase()}:${city.toLowerCase()}`;
  const res = await getOrFetch(key, 600, async () => {
    const collected: LiveEventItem[] = [];

    // 1. Direct live JSON-LD feed from Zomato District (district.in/events/)
    if (country === 'India') {
      try {
        const rD = await fetchWithTimeout(
          'https://www.district.in/events/',
          { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0 Safari/537.36' } },
          7000
        );
        if (rD.ok) {
          const html = await rD.text();
          const scripts = Array.from(
            html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)
          );
          for (const sc of scripts) {
            try {
              const json = JSON.parse(sc[1]) as {
                itemListElement?: Array<{
                  item?: {
                    '@type'?: string;
                    name?: string;
                    url?: string;
                    startDate?: string;
                    image?: string | string[];
                    location?: {
                      name?: string;
                      address?: { addressLocality?: string };
                    };
                    offers?: {
                      price?: string | number;
                      priceCurrency?: string;
                      availability?: string;
                    };
                  };
                }>;
              };
              for (const el of json.itemListElement ?? []) {
                const ev = el.item;
                if (!ev || ev['@type'] !== 'Event' || !ev.name || !ev.url) continue;
                const evCity = ev.location?.address?.addressLocality || city;
                const cityCoords = CITY_CENTER_HINTS[evCity.toLowerCase()] ?? { lat, lon };
                const cat = inferEventCategory(ev.name);
                const priceNum = ev.offers?.price ? Number(ev.offers.price) : null;
                const img = Array.isArray(ev.image) ? ev.image[0] : ev.image;
                const inStock = ev.offers?.availability?.includes('InStock') ?? true;

                collected.push({
                  id: urlHashId('dist', ev.url),
                  category: cat,
                  providerKey: 'district',
                  title: ev.name,
                  city: evCity,
                  country: 'India',
                  lat: cityCoords.lat,
                  lon: cityCoords.lon,
                  venue: ev.location?.name || `${evCity} Venue`,
                  dateLabel: formatDateShort(ev.startDate ?? ''),
                  eventDateMs: extractDateMs(ev.name, ev.startDate),
                  ticketStatus: inStock ? 'Tickets Live on District' : 'Check District',
                  priceLabel: priceNum !== null && Number.isFinite(priceNum) ? `From ₹${priceNum.toLocaleString('en-IN')}` : 'See District',
                  bookingUrl: ev.url,
                  image: img,
                  verificationStatus: 'DISTRICT LIVE',
                  originNote: `Live event pulled from District.in (${evCity}) — click "Open / Book" to redirect to District.`,
                  summary: `${ev.location?.name ? `${ev.location.name}, ` : ''}${evCity} · ${formatDateShort(ev.startDate ?? '')}`,
                  tags: mapEventTags(cat, ev.name),
                  sourceAttribution: 'District.in Live Events JSON-LD',
                });
              }
            } catch {
              // ignore non-list JSON-LD blocks
            }
          }
        }
      } catch {
        // non-fatal
      }
    }

    // 2. BookMyShow + District + Eventbrite live city event search via public RSS index
    try {
      const siteQuery =
        country === 'India'
          ? `("${city}") (tickets OR concert OR live OR comedy OR workshop OR festival OR marathon) (site:in.bookmyshow.com OR site:bookmyshow.com OR site:district.in)`
          : `("${city}") (tickets OR concert OR comedy OR festival OR workshop OR run) (site:eventbrite.com OR site:ticketmaster.com OR site:meetup.com)`;

      const rssUrl =
        country === 'India'
          ? `https://news.google.com/rss/search?q=${encodeURIComponent(siteQuery)}&hl=en-IN&gl=IN&ceid=IN:en`
          : `https://news.google.com/rss/search?q=${encodeURIComponent(siteQuery)}&hl=en-US&gl=US&ceid=US:en`;

      const rRss = await fetchWithTimeout(rssUrl, {}, 7000);
      if (rRss.ok) {
        const xml = await rRss.text();
        const matches = Array.from(xml.matchAll(/<item>([\s\S]*?)<\/item>/g));
        for (const m of matches.slice(0, 22)) {
          const block = m[1];
          const rawTitle = stripTags(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
          const link = decodeHtmlEntities(block.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? '').trim();
          const pubDate = stripTags(block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? '');
          const sourceName = stripTags(block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] ?? '') || 'BookMyShow / District';

          if (!rawTitle || !link.startsWith('http')) continue;
          // Skip generic landing pages, app store listings & biography stubs
          if (
            /movie tickets, plays|events nearby|biography, shows|google play|app store|movies events dining|book tickets, watch|all upcoming events in/i.test(
              `${rawTitle} ${sourceName}`
            )
          ) {
            continue;
          }

          const cleanTitle = rawTitle
            .replace(/^Book tickets to\s+/i, '')
            .replace(/\s*-\s*(BookMyShow|District|Eventbrite|Ticketmaster|Meetup)\s*$/i, '')
            .replace(/\s*(Music Shows, Concerts, Events.*Tickets|Events Tickets|Theatre, Plays Events Tickets)$/i, '')
            .trim();

          // Deduplicate against direct District JSON-LD matches
          if (collected.some((c) => c.title.toLowerCase().includes(cleanTitle.toLowerCase().slice(0, 22)))) {
            continue;
          }

          const cat = inferEventCategory(cleanTitle);
          const isBms = /bookmyshow/i.test(sourceName) || /bookmyshow/i.test(rawTitle);
          const isDist = /district/i.test(sourceName) || /district/i.test(rawTitle);
          const providerLabel = isBms ? 'BookMyShow' : isDist ? 'District.in' : sourceName;

          collected.push({
            id: urlHashId('ev', link),
            category: cat,
            providerKey: isBms ? 'bookmyshow' : 'district',
            title: cleanTitle,
            city,
            country,
            lat,
            lon,
            venue: `${city} · Listed via ${providerLabel}`,
            dateLabel: formatDateShort(pubDate),
            eventDateMs: extractDateMs(cleanTitle, pubDate),
            ticketStatus: `Open on ${providerLabel}`,
            priceLabel: `See ${providerLabel}`,
            bookingUrl: link,
            verificationStatus: isDist ? 'DISTRICT LIVE' : 'BOOKMYSHOW / LIVE LISTING',
            originNote: `Live ${providerLabel} event listing for ${city} — redirects to official ticketing page.`,
            summary: `${cleanTitle} (${providerLabel} live listing for ${city}).`,
            tags: mapEventTags(cat, cleanTitle),
            sourceAttribution: `${providerLabel} Live Search Index`,
          });
        }
      }
    } catch {
      // non-fatal
    }

    // Prioritize selected city first if District returned Pan-India highlights too
    collected.sort((a, b) => {
      const aMatch = a.city.toLowerCase() === city.toLowerCase() ? 0 : 1;
      const bMatch = b.city.toLowerCase() === city.toLowerCase() ? 0 : 1;
      return aMatch - bMatch;
    });

    return collected.slice(0, 20);
  });

  return res.data;
}

// 3. IndiaRunning Live Races & Marathons (direct __NEXT_DATA__ JSON + city RSS fallback)
export async function fetchIndiaRunningEvents(
  city: string,
  country: string,
  lat: number,
  lon: number
): Promise<LiveEventItem[]> {
  const key = `indiarunning:v5:${city.toLowerCase()}`;
  const res = await getOrFetch(key, 900, async () => {
    const collected: LiveEventItem[] = [];
    const nowMs = Date.now();

    try {
      const rIr = await fetchWithTimeout(
        'https://www.indiarunning.com/',
        { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0 Safari/537.36' } },
        7500
      );
      if (rIr.ok) {
        const html = await rIr.text();
        const idx = html.indexOf('__NEXT_DATA__');
        if (idx !== -1) {
          const s = html.indexOf('>', idx) + 1;
          const e = html.indexOf('</script>', s);
          const nextJson = JSON.parse(html.slice(s, e)) as {
            props?: {
              pageProps?: {
                eventsData?: {
                  events?: Array<{
                    id: number;
                    title?: string;
                    slug?: string;
                    imageUrls?: string[];
                    price?: number | string;
                    orgName?: string;
                    locationInfo?: {
                      area?: string;
                      city?: string;
                      state?: string;
                      country?: string;
                      latitude?: number;
                      longitude?: number;
                    };
                    eventDate?: { start?: string };
                    categories?: Array<{ category?: string; status?: string }>;
                  }>;
                };
              };
            };
          };

          const rawEvents = nextJson.props?.pageProps?.eventsData?.events ?? [];
          for (const ev of rawEvents) {
            if (!ev.title || !ev.slug) continue;
            const evCity = ev.locationInfo?.city || city;
            const evLat = ev.locationInfo?.latitude ?? CITY_CENTER_HINTS[evCity.toLowerCase()]?.lat ?? lat;
            const evLon = ev.locationInfo?.longitude ?? CITY_CENTER_HINTS[evCity.toLowerCase()]?.lon ?? lon;
            const distBadges = (ev.categories ?? [])
              .map((c) => c.category)
              .filter(Boolean)
              .join(' · ');
            const priceNum = ev.price !== undefined && ev.price !== null ? Number(ev.price) : null;
            const img = ev.imageUrls?.[0];
            const eventUrl = `https://www.indiarunning.com/events/${ev.slug}`;

            const isCycling = /cyclothon|cycling|duathlon|bicycle|double century ride/i.test(ev.title);
            collected.push({
              id: `ir-${ev.id}`,
              category: isCycling ? 'Cycling' : 'Running',
              providerKey: 'indiarunning',
              title: ev.title,
              city: evCity,
              country: ev.locationInfo?.country || 'India',
              lat: evLat,
              lon: evLon,
              venue: ev.locationInfo?.area ? `${ev.locationInfo.area}, ${evCity}` : evCity,
              dateLabel: formatDateShort(ev.eventDate?.start ?? ''),
              eventDateMs: extractDateMs(ev.title, ev.eventDate?.start),
              ticketStatus: distBadges ? `Categories: ${distBadges}` : 'Registration Open on IndiaRunning',
              priceLabel:
                priceNum !== null && Number.isFinite(priceNum) && priceNum > 0
                  ? `From ₹${priceNum.toLocaleString('en-IN')}`
                  : 'See IndiaRunning',
              bookingUrl: eventUrl,
              image: img,
              verificationStatus: 'INDIARUNNING LIVE',
              originNote: `Live race pulled from IndiaRunning.com (${ev.orgName || 'Verified Organizer'}) — redirects to official registration.`,
              summary: `${evCity}${distBadges ? ` · Distances: ${distBadges}` : ''} · Organizer: ${ev.orgName || 'IndiaRunning'}`,
              tags: ['Running & Fitness', 'Travel', 'Community'],
              sourceAttribution: 'IndiaRunning.com Live Races',
            });
          }
        }
      }
    } catch {
      // non-fatal
    }

    // Secondary city-targeted IndiaRunning search RSS focusing on immediate Dec 2026 & Jan–Feb 2027 runs + News18
    if (country === 'India') {
      const otherCitiesPattern =
        /\b(darjeeling|ranchi|patna|gurugram|gurgaon|hyderabad|chennai|kolkata|bengaluru|bangalore|delhi|noida|chandigarh|dehradun)\b/i;
      const rssQueries = [
        `site:indiarunning.com "${city}" ("December 2026" OR "January 2027" OR "February 2027" OR "News18")`,
        `site:indiarunning.com "${city}" (marathon OR 10k OR 5k OR cyclothon OR cycling)`,
        `site:indiarunning.com (cyclothon OR cycling OR duathlon) ("December 2026" OR "January 2027" OR "February 2027")`,
      ];
      for (const q of rssQueries) {
        try {
          const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-IN&gl=IN&ceid=IN:en`;
          const rRss = await fetchWithTimeout(rssUrl, {}, 6500);
          if (!rRss.ok) continue;
          const xml = await rRss.text();
          for (const m of Array.from(xml.matchAll(/<item>([\s\S]*?)<\/item>/g)).slice(0, 12)) {
            const block = m[1];
            const rawTitle = stripTags(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
            const link = decodeHtmlEntities(block.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? '').trim();
            const pubDate = stripTags(block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? '');
            if (!rawTitle || !link.startsWith('http')) continue;
            if (/sitemap|terms|privacy|about us/i.test(rawTitle)) continue;

            const cleanTitle = rawTitle
              .replace(/\s*\|\s*[^-|]+-\s*India Running$/i, '')
              .replace(/\s*-\s*India Running$/i, '')
              .replace(/\s*Registration$/i, '')
              .trim();

            if (/^(\d+k|half marathon|marathon)\s*runs?$/i.test(cleanTitle)) continue;

            // Avoid other-city News18 / regional races appearing inside a different city search
            if (
              otherCitiesPattern.test(cleanTitle) &&
              !cleanTitle.toLowerCase().includes(city.toLowerCase())
            ) {
              continue;
            }

            // Parse race date straight from title ("9 January 2027", "19 December 2026")
            const titleDateMs = extractDateMs(cleanTitle);
            if (!titleDateMs || titleDateMs < nowMs - 86400000) continue;

            if (collected.some((c) => c.title.toLowerCase().includes(cleanTitle.toLowerCase().slice(0, 18)))) {
              continue;
            }

            const isCycling = /cyclothon|cycling|duathlon|bicycle|double century ride|rider/i.test(cleanTitle);
            collected.push({
              id: urlHashId('ir-rss', link),
              category: isCycling ? 'Cycling' : 'Running',
              providerKey: 'indiarunning',
              title: cleanTitle,
              city,
              country: 'India',
              lat,
              lon,
              venue: `${city} · IndiaRunning Directory`,
              dateLabel: formatDateShort(new Date(titleDateMs).toISOString()),
              eventDateMs: titleDateMs,
              ticketStatus: 'Registration Page on IndiaRunning',
              priceLabel: 'See IndiaRunning',
              bookingUrl: link,
              verificationStatus: 'INDIARUNNING LIVE',
              originNote: `City race listing for ${city} via IndiaRunning — click to open race registration.`,
              summary: `${cleanTitle} (${city} upcoming running event via IndiaRunning).`,
              tags: ['Running & Fitness', 'Community'],
              sourceAttribution: 'IndiaRunning.com Search Index',
            });
          }
        } catch {
          // non-fatal
        }
      }
    }

    // Soonest upcoming date + nearest city first!
    collected.sort((a, b) => {
      const aMatch = a.city.toLowerCase() === city.toLowerCase() ? 0 : 1;
      const bMatch = b.city.toLowerCase() === city.toLowerCase() ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return (a.eventDateMs ?? Number.MAX_SAFE_INTEGER) - (b.eventDateMs ?? Number.MAX_SAFE_INTEGER);
    });

    return collected.slice(0, 22);
  });

  return res.data;
}

// 4. Upcoming & Trending Movies (District Movies JSON-LD + Avengers: Doomsday / Gen-Z Movie Buzz)
export async function fetchUpcomingMoviesAndGenZBuzz(
  city: string,
  country: string,
  lat: number,
  lon: number
): Promise<LiveEventItem[]> {
  const key = `movies-genz:v3:${city.toLowerCase()}`;
  const res = await getOrFetch(key, 900, async () => {
    const collected: LiveEventItem[] = [];
    const nowMs = Date.now();

    // Direct live District.in/movies JSON-LD (includes Avengers: Doomsday, Dune: Part Three, Ramayana, Eetha, etc.)
    try {
      const rDm = await fetchWithTimeout(
        'https://www.district.in/movies/',
        { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0 Safari/537.36' } },
        7000
      );
      if (rDm.ok) {
        const html = await rDm.text();
        const scripts = Array.from(
          html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)
        );
        for (const sc of scripts) {
          try {
            const json = JSON.parse(sc[1]) as {
              itemListElement?: Array<{
                url?: string;
                name?: string;
                image?: string;
                item?: { url?: string; name?: string; image?: string };
              }>;
            };
            for (const el of json.itemListElement ?? []) {
              const name = el.name || el.item?.name;
              const url = el.url || el.item?.url;
              const img = el.image || el.item?.image;
              if (!name || !url) continue;

              const isFarFutureOrOld = /dune: part three|ramayana|kabhi khushi|bts world tour/i.test(name);
              const isImmediateHot = /doomsday|eetha/i.test(name);
              const approxReleaseMs = isImmediateHot
                ? nowMs + 2 * 86400000
                : isFarFutureOrOld
                  ? nowMs + 120 * 86400000
                  : nowMs + 25 * 86400000;
              const isHot = /doomsday|dune|ramayana|bts|spider-man/i.test(name);
              collected.push({
                id: urlHashId('mv', url),
                category: 'Movies & Cinema',
                providerKey: 'movies',
                title: `${isHot ? '🔥 ' : ''}${name}`,
                city,
                country,
                lat,
                lon,
                venue: `${city} Cinemas & IMAX · District / BookMyShow`,
                dateLabel: isImmediateHot ? 'Releasing / Pre-Booking Now (Dec 2026)' : isFarFutureOrOld ? 'Later 2027 / Special' : 'Near-Term Theatre Release',
                eventDateMs: approxReleaseMs,
                ticketStatus: isHot ? 'Gen-Z Hot Topic · Tickets / Info Live' : 'Showtimes & Tickets Live',
                priceLabel: 'Check Theatres',
                bookingUrl: url,
                image: img,
                verificationStatus: 'DISTRICT MOVIES LIVE',
                originNote: `Live film listing pulled from District.in Movies (${city}) — click to view showtimes, trailers & booking.`,
                summary: `${name} — featured blockbuster & upcoming theatrical release near ${city}.`,
                tags: ['Memes & Internet', 'Music & Concerts', 'Community'],
                sourceAttribution: 'District.in Movies Live Feed',
              });
            }
          } catch {
            // ignore non-ItemList blocks
          }
        }
      }
    } catch {
      // non-fatal
    }

    // Live Gen-Z Movie Hype & Upcoming Blockbuster Buzz (Avengers: Doomsday, Dune 3, BookMyShow Upcoming)
    try {
      const q =
        '("Avengers: Doomsday" OR "Dune: Part Three" OR "Spider-Man: Brand New Day" OR "Ramayana" movie OR "upcoming movies" BookMyShow) (trailer OR release OR advance booking OR hype)';
      const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-IN&gl=IN&ceid=IN:en`;
      const rRss = await fetchWithTimeout(rssUrl, {}, 7000);
      if (rRss.ok) {
        const xml = await rRss.text();
        for (const m of Array.from(xml.matchAll(/<item>([\s\S]*?)<\/item>/g)).slice(0, 8)) {
          const block = m[1];
          const title = stripTags(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
          const link = decodeHtmlEntities(block.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? '').trim();
          const pubDate = stripTags(block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? '');
          const sourceName = stripTags(block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] ?? '') || 'Film Buzz';
          if (!title || !link.startsWith('http')) continue;

          collected.push({
            id: urlHashId('mv-buzz', link),
            category: 'Movies & Cinema',
            providerKey: 'movies',
            title,
            city: 'Global Cinema',
            country,
            lat,
            lon,
            venue: `${sourceName} · Cinema Buzz`,
            dateLabel: formatDateShort(pubDate),
            eventDateMs: extractDateMs(title, pubDate),
            ticketStatus: 'Gen-Z Movie Hype & Updates',
            priceLabel: sourceName,
            bookingUrl: link,
            verificationStatus: 'GEN-Z MOVIE BUZZ',
            originNote: `Live trending movie release update via ${sourceName}.`,
            summary: `Cinema hype & release buzz: ${title}`,
            tags: ['Memes & Internet', 'Music & Concerts'],
            sourceAttribution: `${sourceName} Entertainment Feed`,
          });
        }
      }
    } catch {
      // non-fatal
    }

    return collected.slice(0, 16);
  });

  return res.data;
}
