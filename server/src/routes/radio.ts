import { Readable } from 'node:stream';
import { Router } from 'express';
import { fetchWithTimeout, getOrFetch } from '../cache.js';
import { CURATED_GLOBAL_STATIONS } from '../data/curatedRadio.js';

export const radioRouter = Router();

export interface RadioStation {
  stationuuid: string;
  name: string;
  url: string;
  homepage: string;
  favicon: string;
  tags: string[];
  country: string;
  countrycode: string;
  state: string;
  codec: string;
  bitrate: number;
  votes: number;
}

const RADIO_MIRRORS = [
  'https://de1.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
];

// Curated public Indian FM / Akashvani streams verified delivering live audio bytes / HLS segments.
// Broken upstream playlists (e.g. Akamai CLUBMI64kb 404, Bitgravity airhlspush 002/005/007/008/011 404 segments)
// are excluded so every station actually plays audio via direct stream or /api/radio/proxy.
const CURATED_IN_STATIONS: RadioStation[] = [
  {
    stationuuid: 'curated-mirchi-top20',
    name: 'Mirchi Top 20 Bollywood',
    url: 'https://drive.uber.radio/uber/bollywoodnow/icecast.audio',
    homepage: 'https://mirchi.in',
    favicon: '',
    tags: ['mirchi', 'hindi', 'bollywood', 'top20'],
    country: 'India',
    countrycode: 'IN',
    state: 'Pan-India',
    codec: 'MP3',
    bitrate: 128,
    votes: 9500,
  },
  {
    stationuuid: 'curated-mirchi-masti',
    name: 'Radio Mirchi Masti',
    url: 'http://162.244.80.118:9460/stream.mp3',
    homepage: '',
    favicon: '',
    tags: ['mirchi', 'hindi', 'hits'],
    country: 'India',
    countrycode: 'IN',
    state: 'Pan-India',
    codec: 'MP3',
    bitrate: 64,
    votes: 9300,
  },
  {
    stationuuid: 'curated-mirchi-1024',
    name: 'Mirchi FM 102.4 (Hindi)',
    url: 'https://eu8.fastcast4u.com/proxy/clyedupq?mp=/1',
    homepage: '',
    favicon: '',
    tags: ['mirchi', 'hindi', 'fm'],
    country: 'India',
    countrycode: 'IN',
    state: 'Hindi International',
    codec: 'MP3',
    bitrate: 128,
    votes: 9100,
  },
  {
    stationuuid: 'curated-big-927-fm',
    name: 'BIG 92.7 FM',
    url: 'https://stream.zeno.fm/dbstwo3dvhhtv',
    homepage: 'https://bigfmindia.com',
    favicon: '',
    tags: ['big fm', '92.7', 'hindi', 'bollywood'],
    country: 'India',
    countrycode: 'IN',
    state: 'Pan-India',
    codec: 'MP3',
    bitrate: 128,
    votes: 9050,
  },
  {
    stationuuid: 'curated-vividh-bharati-national',
    name: 'Vividh Bharati (Akashvani National)',
    url: 'https://air.pc.cdn.bitgravity.com/air/live/pbaudio001/playlist.m3u8',
    homepage: 'https://akashvani.gov.in',
    favicon: '',
    tags: ['vividh bharati', 'akashvani', 'mumbai', 'pune', 'classics'],
    country: 'India',
    countrycode: 'IN',
    state: 'Maharashtra · National',
    codec: 'HLS AAC',
    bitrate: 93,
    votes: 9200,
  },
  {
    stationuuid: 'curated-vividh-bharati-mh',
    name: 'Vividh Bharati (Maharashtra)',
    url: 'https://d3hrxqn1tritdh.cloudfront.net/146ed6ec6dea5a24/146ed6ec6dea5a24.m3u8',
    homepage: 'https://akashvani.gov.in',
    favicon: '',
    tags: ['vividh bharati', 'maharashtra', 'mumbai', 'pune'],
    country: 'India',
    countrycode: 'IN',
    state: 'Mumbai · Pune',
    codec: 'HLS AAC',
    bitrate: 64,
    votes: 9000,
  },
  {
    stationuuid: 'curated-air-fm-gold-kolkata',
    name: 'AIR FM Gold (Akashvani)',
    url: 'https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio057/hlspbaudio05764kbps.m3u8',
    homepage: 'https://akashvani.gov.in',
    favicon: '',
    tags: ['fm gold', 'akashvani', 'news', 'music'],
    country: 'India',
    countrycode: 'IN',
    state: 'Kolkata · National',
    codec: 'HLS AAC+',
    bitrate: 64,
    votes: 8900,
  },
  {
    stationuuid: 'curated-air-fm-rainbow-delhi',
    name: 'AIR FM Rainbow Delhi (102.6 FM)',
    url: 'https://d3r9rhourdc02u.cloudfront.net/assets/radio/airdelhi02/air002_Auto.m3u8',
    homepage: 'https://akashvani.gov.in',
    favicon: '',
    tags: ['fm rainbow', 'delhi', 'akashvani', 'pop'],
    country: 'India',
    countrycode: 'IN',
    state: 'Delhi',
    codec: 'HLS AAC+',
    bitrate: 64,
    votes: 8850,
  },
  {
    stationuuid: 'curated-air-fm-rainbow-blr',
    name: 'AIR FM Rainbow Bengaluru',
    url: 'https://air.pc.cdn.bitgravity.com/air/live/pbaudio031/playlist.m3u8',
    homepage: 'https://akashvani.gov.in',
    favicon: '',
    tags: ['fm rainbow', 'bengaluru', 'akashvani'],
    country: 'India',
    countrycode: 'IN',
    state: 'Karnataka',
    codec: 'HLS AAC',
    bitrate: 64,
    votes: 8750,
  },
  {
    stationuuid: 'curated-big-927-tamil',
    name: 'BIG 92.7 FM (Tamil)',
    url: 'http://radios.crabdance.com:8002/4',
    homepage: 'https://bigfmindia.com',
    favicon: '',
    tags: ['big fm', '92.7', 'tamil', 'chennai'],
    country: 'India',
    countrycode: 'IN',
    state: 'Chennai · Tamil Nadu',
    codec: 'AAC+',
    bitrate: 128,
    votes: 8700,
  },
  {
    stationuuid: 'curated-radio-city-chennai',
    name: 'Radio City (Chennai)',
    url: 'http://radios.crabdance.com:8002/5',
    homepage: 'https://radiocity.in',
    favicon: '',
    tags: ['radio city', 'tamil', 'chennai'],
    country: 'India',
    countrycode: 'IN',
    state: 'Chennai · Tamil Nadu',
    codec: 'AAC+',
    bitrate: 64,
    votes: 8600,
  },
  {
    stationuuid: 'curated-suryan-935-chennai',
    name: 'Suryan 93.5 FM (Chennai)',
    url: 'http://radios.crabdance.com:8002/1',
    homepage: 'https://suryanfm.in',
    favicon: '',
    tags: ['suryan', '93.5', 'red fm network', 'chennai'],
    country: 'India',
    countrycode: 'IN',
    state: 'Chennai · Tamil Nadu',
    codec: 'AAC+',
    bitrate: 64,
    votes: 8500,
  },
  {
    stationuuid: 'curated-air-kolhapur',
    name: 'Akashvani Kolhapur (Maharashtra)',
    url: 'https://air.pc.cdn.bitgravity.com/air/live/pbaudio063/playlist.m3u8',
    homepage: 'https://akashvani.gov.in',
    favicon: '',
    tags: ['kolhapur', 'pune', 'marathi', 'maharashtra', 'akashvani'],
    country: 'India',
    countrycode: 'IN',
    state: 'Maharashtra · Pune',
    codec: 'HLS AAC',
    bitrate: 64,
    votes: 8400,
  },
];

async function queryRadioMirrors(path: string): Promise<Array<Record<string, unknown>>> {
  let lastError: Error | null = null;
  for (const base of RADIO_MIRRORS) {
    try {
      const res = await fetchWithTimeout(`${base}${path}`, {}, 7000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as Array<Record<string, unknown>>;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }
  throw lastError ?? new Error('All Radio Browser mirrors failed');
}

function isKnownBrokenHlsUrl(url: string): boolean {
  return /hlspbaudio0(?:02|05|07|08|11)[/_]|mirchiplaylive\.akamaized\.net\/hls\/live\/2036929-b\/MUM\/CLUBMI|39d650ca0476a1fe\.m3u8/i.test(
    url
  );
}

function isSafeProxyTarget(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '::1' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

radioRouter.get('/proxy', async (req, res) => {
  const targetUrl = String(req.query.url ?? '').trim();
  const parsed = isSafeProxyTarget(targetUrl);
  if (!parsed) {
    res.status(400).json({ error: 'Invalid or blocked radio stream URL' });
    return;
  }

  const controller = new AbortController();
  req.on('close', () => controller.abort());

  try {
    const upstream = await fetch(parsed.href, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'VLC/3.0.18 LibVLC/3.0.18',
        Accept: '*/*',
      },
    });

    if (!upstream.ok || !upstream.body) {
      res.status(upstream.status >= 400 ? upstream.status : 502).end();
      return;
    }

    const ct = upstream.headers.get('content-type') || '';
    const finalUrl = upstream.url || parsed.href;
    const isPlaylist =
      ct.includes('mpegurl') || ct.includes('m3u') || /\.m3u8(\?|$)/i.test(finalUrl);

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');

    if (isPlaylist) {
      const playlistText = await upstream.text();
      const rewritten = playlistText
        .split(/\r?\n/)
        .map((line) => {
          const trimmed = line.trim();
          if (!trimmed) return line;
          if (trimmed.startsWith('#')) {
            return trimmed.replace(/URI="([^"]+)"/gi, (_m, uri) => {
              const abs = new URL(uri, finalUrl).href;
              return `URI="/api/radio/proxy?url=${encodeURIComponent(abs)}"`;
            });
          }
          const abs = new URL(trimmed, finalUrl).href;
          return `/api/radio/proxy?url=${encodeURIComponent(abs)}`;
        })
        .join('\n');

      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
      res.send(rewritten);
      return;
    }

    res.setHeader('Content-Type', ct || 'audio/mpeg');
    const nodeStream = Readable.fromWeb(upstream.body as unknown as import('stream/web').ReadableStream);
    nodeStream.on('error', () => {
      if (!res.headersSent) res.status(502).end();
      else res.end();
    });
    nodeStream.pipe(res);
  } catch (err) {
    if (!controller.signal.aborted && !res.headersSent) {
      res.status(502).json({
        error: 'Radio upstream failed',
        detail: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }
});

function stationPopularityScore(
  s: RadioStation & { clickcount?: number },
  hasHomepage: boolean,
  cityLc: string
): number {
  const curatedBoost = s.stationuuid.startsWith('curated-') ? 1_000_000 : 0;
  const isCityMatch =
    cityLc &&
    (`${s.name} ${s.state} ${s.tags.join(' ')}`.toLowerCase().includes(cityLc) ||
      (cityLc === 'pune' && s.state.toLowerCase().includes('maharashtra')));
  const cityBoost = isCityMatch ? (curatedBoost ? 200_000 : 4000) : 0;
  const fmBrandRegex = /\b(fm|bbc|npr|abc|cbc|nhk|rai|rne|nrk|srf|rts|sveriges|france|deutschlandfunk|rfi|rte|rnz|mbc|virgin|capital|classic|kiss|energy|nrj|rock fm|ciudad|nacional|cadena|antena|city|mirchi|vividh|akashvani|big|suryan|93\.5|98\.3|92\.7|j-wave|wnyc|kexp)\b/i;
  const brandBoost = fmBrandRegex.test(s.name) ? 2500 : 0;
  const homeBoost = hasHomepage ? 600 : 0;
  const httpsBoost = s.url.startsWith('https://') ? 1200 : 0;
  const clicks = Number(s.clickcount ?? 0);
  return curatedBoost + cityBoost + brandBoost + homeBoost + httpsBoost + Math.min(clicks, 50_000) + Math.min(s.votes, 50_000);
}

radioRouter.get('/', async (req, res) => {
  const iso2 = String(req.query.iso2 ?? 'US').toUpperCase().slice(0, 2);
  const country = String(req.query.country ?? '');
  const city = String(req.query.city ?? '').trim();
  const cacheKey = `radio:v5:${iso2}:${country}:${city.toLowerCase()}`;

  try {
    const result = await getOrFetch(cacheKey, 600, async () => {
      const [byClicks, byVotes] = await Promise.all([
        queryRadioMirrors(
          `/json/stations/bycountrycodeexact/${encodeURIComponent(iso2)}?limit=60&order=clickcount&reverse=true&hidebroken=true`
        ).catch(() => []),
        queryRadioMirrors(
          `/json/stations/bycountrycodeexact/${encodeURIComponent(iso2)}?limit=35&order=votes&reverse=true&hidebroken=true`
        ).catch(() => []),
      ]);
      let raw = [...byClicks, ...byVotes];

      if (city) {
        try {
          const cityHits = await queryRadioMirrors(
            `/json/stations/search?countrycode=${encodeURIComponent(iso2)}&name=${encodeURIComponent(city)}&limit=14&order=clickcount&reverse=true&hidebroken=true`
          );
          raw = [...cityHits, ...raw];
        } catch {
          // keep country hits
        }
      }

      if (raw.length === 0 && country) {
        raw = await queryRadioMirrors(
          `/json/stations/byname/${encodeURIComponent(country)}?limit=30&order=clickcount&reverse=true&hidebroken=true`
        );
      }

      const mappedBrowser: Array<RadioStation & { clickcount?: number; _hasHome?: boolean }> = raw
        .filter((s) => {
          const url = String(s.url_resolved || s.url || '');
          const name = String(s.name ?? '');
          const codec = String(s.codec ?? '');
          const ok = Number(s.lastcheckok ?? 1) === 1;
          if (isKnownBrokenHlsUrl(url)) return false;
          if (/\b(720p|1080p|480p|hdtv)\b/i.test(name) || /h\.264/i.test(codec)) return false;
          return ok && url.startsWith('http');
        })
        .map((s) => {
          const rawUrl = String(s.url_resolved || s.url || '');
          const rawCodec = String(s.codec ?? 'MP3').trim() || 'MP3';
          const isHls = String(s.hls) === '1' || /\.m3u8(\?|$)/i.test(rawUrl);
          return {
            stationuuid: String(s.stationuuid ?? ''),
            name: String(s.name ?? 'Unnamed Station').trim(),
            url: rawUrl,
            homepage: String(s.homepage ?? ''),
            favicon: String(s.favicon ?? ''),
            tags: String(s.tags ?? '')
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
              .slice(0, 4),
            country: String(s.country ?? country),
            countrycode: String(s.countrycode ?? iso2),
            state: String(s.state ?? ''),
            codec: isHls && !rawCodec.toUpperCase().startsWith('HLS') ? `HLS ${rawCodec}` : rawCodec,
            bitrate: Number(s.bitrate ?? 0),
            votes: Number(s.votes ?? 0),
            clickcount: Number(s.clickcount ?? 0),
            _hasHome: Boolean(String(s.homepage ?? '').trim()),
          };
        });

      const curatedForCountry =
        iso2 === 'IN' ? CURATED_IN_STATIONS : CURATED_GLOBAL_STATIONS[iso2] ?? [];
      const combined: Array<RadioStation & { clickcount?: number; _hasHome?: boolean }> = [
        ...curatedForCountry.map((c) => ({ ...c, _hasHome: Boolean(c.homepage) })),
        ...mappedBrowser,
      ];

      // Deduplicate by stream URL and normalized station name
      const seenUrls = new Set<string>();
      const seenNames = new Set<string>();
      const deduped: Array<RadioStation & { clickcount?: number; _hasHome?: boolean }> = [];
      for (const st of combined) {
        const uKey = st.url.toLowerCase();
        const nKey = st.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
        if (!nKey || seenUrls.has(uKey) || seenNames.has(nKey)) continue;
        seenUrls.add(uKey);
        seenNames.add(nKey);
        deduped.push(st);
      }

      const cityLc = city.toLowerCase();
      const stations: RadioStation[] = deduped
        .sort(
          (a, b) =>
            stationPopularityScore(b, Boolean(b._hasHome), cityLc) -
            stationPopularityScore(a, Boolean(a._hasHome), cityLc)
        )
        .slice(0, 36)
        .map(({ clickcount: _c, _hasHome: _h, ...station }) => station);

      return { iso2, stations };
    });

    res.json(result);
  } catch (err) {
    res.status(502).json({
      error: 'Unable to load radio stations',
      detail: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});
