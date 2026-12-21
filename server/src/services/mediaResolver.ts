import { fetchWithTimeout, getOrFetch } from '../cache.js';
import type { DimensionId } from './dimensionsCatalog.js';

export interface MediaImageItem {
  url: string;
  caption: string;
  source: string;
}

export interface MediaVideoItem {
  url: string;
  title: string;
  mime: string;
  poster?: string;
  source: string;
}

export interface RichMediaBundle {
  query: string;
  images: MediaImageItem[];
  videos: MediaVideoItem[];
}

const HEADERS = { 'User-Agent': 'EARTH-LIVE-Atlas/1.0 (contact@earthlive.local)' };

const DIMENSION_VIDEO_FALLBACK_QUERIES: Record<DimensionId, string[]> = {
  ocean: ['coral reef video', 'Mariana trench ocean waves'],
  'human-geo': ['city skyline timelapse crowd', 'Indo-Gangetic valley India'],
  'resources-energy': ['solar farm power plant', 'oil tanker maritime'],
  governance: ['Parliament House New Delhi', 'Capitol Hill Washington'],
  'climate-env': ['monsoon clouds NASA Earth', 'El Nino ocean temperature'],
  'earth-obs': ['MODIS Earth observation NASA', 'Amazon deforestation satellite'],
  'space-missions': ['Perseverance rover Mars', 'SpaceX NASA launch'],
  economy: ['container ship timelapse', 'New York City skyline'],
  geology: ['volcano eruption lava', 'glacier calving Iceland'],
  sports: ['running marathon race', 'football soccer stadium'],
  startups: ['rocket launch Earth orbit', 'cleanroom semiconductor'],
  agriculture: ['NASA Earth agriculture NDVI', 'wheat harvest farm'],
  megaprojects: ['container ship Panama Suez', 'high speed train railway'],
  wildlife: ['coral reef tropical fish', 'bird migration flock'],
  'lights-of-earth': ['Earth at night ISS city lights', 'Black Marble NASA'],
  astronomy: ['James Webb Space Telescope nebula', 'solar flare aurora NASA'],
  culture: ['historic temple monument', 'Kyoto shrine festival'],
  cyber: ['Earth at night city lights ISS', 'satellite telemetry dish'],
  trade: ['container ship dashcam', 'Suez Canal maritime'],
  diplomacy: ['United Nations assembly', 'international flags'],
};

async function safeJsonWithMime<T>(url: string, timeoutMs = 5500): Promise<T | null> {
  try {
    const res = await fetchWithTimeout(url, { headers: HEADERS }, timeoutMs);
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('json') && !ct.includes('javascript')) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchWikiThumb(wikiQuery?: string): Promise<string | undefined> {
  const clean = wikiQuery?.trim();
  if (!clean) return undefined;
  const cached = await getOrFetch<string | null>(
    `wiki:thumb:v1:${clean.toLowerCase()}`,
    86400,
    async () => {
      const slug = encodeURIComponent(clean.replace(/\s+/g, '_'));
      const data = await safeJsonWithMime<{
        thumbnail?: { source?: string };
        originalimage?: { source?: string };
      }>(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`, 4000);
      return data?.thumbnail?.source || data?.originalimage?.source || null;
    }
  );
  return cached.data ?? undefined;
}

async function searchNasaVideos(q: string, limit = 2): Promise<MediaVideoItem[]> {
  const res = await safeJsonWithMime<{
    collection?: {
      items?: Array<{
        href?: string;
        data?: Array<{ title?: string; nasa_id?: string }>;
        links?: Array<{ href?: string; rel?: string }>;
      }>;
    };
  }>(`https://images-api.nasa.gov/search?q=${encodeURIComponent(q)}&media_type=video`, 5500);

  const items = (res?.collection?.items ?? []).slice(0, limit);
  const out: MediaVideoItem[] = [];
  for (const item of items) {
    if (!item.href) continue;
    const assetList = await safeJsonWithMime<string[]>(item.href, 4500);
    if (!Array.isArray(assetList)) continue;
    const rawMp4 =
      assetList.find((u) => typeof u === 'string' && u.endsWith('~small.mp4')) ||
      assetList.find((u) => typeof u === 'string' && u.endsWith('~medium.mp4')) ||
      assetList.find((u) => typeof u === 'string' && u.endsWith('.mp4'));
    if (!rawMp4) continue;
    const url = rawMp4.replace(/^http:\/\//i, 'https://');
    const poster = item.links?.find((l) => l.rel === 'preview')?.href?.replace(/^http:\/\//i, 'https://');
    out.push({
      url,
      title: item.data?.[0]?.title ?? 'NASA Video Archive',
      mime: 'video/mp4',
      poster,
      source: 'NASA Video Library',
    });
  }
  return out;
}

async function searchWikimediaVideos(q: string, limit = 2): Promise<MediaVideoItem[]> {
  const search = await safeJsonWithMime<{
    query?: { search?: Array<{ title?: string }> };
  }>(
    `https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srsearch=${encodeURIComponent(
      `${q} filetype:video`
    )}&srlimit=4&format=json`,
    5000
  );
  const titles = (search?.query?.search ?? [])
    .map((s) => s.title)
    .filter((t): t is string => Boolean(t && /\.(webm|mp4|ogv)$/i.test(t)))
    .slice(0, limit);
  if (titles.length === 0) return [];

  const info = await safeJsonWithMime<{
    query?: {
      pages?: Record<
        string,
        {
          title?: string;
          videoinfo?: Array<{ url?: string; mime?: string; thumburl?: string }>;
        }
      >;
    };
  }>(
    `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(
      titles.join('|')
    )}&prop=videoinfo&viprop=url|mime&iiurlwidth=640&format=json`,
    5000
  );

  const out: MediaVideoItem[] = [];
  for (const page of Object.values(info?.query?.pages ?? {})) {
    const vi = page.videoinfo?.[0];
    if (!vi?.url) continue;
    out.push({
      url: vi.url,
      title: String(page.title ?? 'Wikimedia Video').replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' '),
      mime: vi.mime || 'video/webm',
      source: 'Wikimedia Commons',
    });
  }
  return out;
}

export async function resolveRichMediaBundle(params: {
  query: string;
  wikiQuery?: string;
  dimensionId?: DimensionId;
}): Promise<RichMediaBundle> {
  const cleanQ = (params.wikiQuery || params.query || 'Earth').trim();
  const dimId = params.dimensionId;
  const cacheKey = `media:bundle:v4:${cleanQ.toLowerCase()}:${dimId ?? 'city'}`;

  const env = await getOrFetch<RichMediaBundle>(cacheKey, 3600, async () => {
    const slug = encodeURIComponent(cleanQ.replace(/\s+/g, '_'));
    const [summary, mediaList] = await Promise.all([
      safeJsonWithMime<{
        title?: string;
        thumbnail?: { source?: string };
        originalimage?: { source?: string };
      }>(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`, 4500),
      safeJsonWithMime<{
        items?: Array<{
          type?: string;
          title?: string;
          caption?: { text?: string };
          srcset?: Array<{ src?: string; scale?: string }>;
        }>;
      }>(`https://en.wikipedia.org/api/rest_v1/page/media-list/${slug}`, 4500),
    ]);

    const images: MediaImageItem[] = [];
    const seenImgs = new Set<string>();
    const addImg = (url?: string, caption = '', source = 'Wikimedia / Wikipedia') => {
      if (!url) return;
      const normalized = url.startsWith('//') ? `https:${url}` : url;
      if (/\.(svg|ogg|oga|wav|pdf|webm|ogv|mp4)$/i.test(normalized) || seenImgs.has(normalized)) return;
      if (/flag_of_|coat_of_arms|emblem_of_|locator_map|location_map|orthographic_projection/i.test(normalized)) return;
      seenImgs.add(normalized);
      images.push({ url: normalized, caption: caption || summary?.title || cleanQ, source });
    };

    addImg(summary?.originalimage?.source || summary?.thumbnail?.source, summary?.title || cleanQ);

    for (const item of mediaList?.items ?? []) {
      if (item.type !== 'image') continue;
      const src = item.srcset?.[item.srcset.length - 1]?.src || item.srcset?.[0]?.src;
      addImg(src, item.caption?.text || item.title || cleanQ);
      if (images.length >= 8) break;
    }

    // If wiki summary had fewer than 2 photos, query Wikimedia Commons photo search directly
    if (images.length < 3) {
      const wcImgSearch = await safeJsonWithMime<{
        query?: {
          pages?: Record<string, { title?: string; imageinfo?: Array<{ thumburl?: string; url?: string }> }>;
        };
      }>(
        `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
          `${cleanQ} skyline OR landmark OR city`
        )}&gsrlimit=6&prop=imageinfo&iiprop=url&iiurlwidth=800&format=json`,
        4500
      );
      for (const page of Object.values(wcImgSearch?.query?.pages ?? {})) {
        const info = page.imageinfo?.[0];
        addImg(info?.thumburl || info?.url, String(page.title ?? cleanQ).replace(/^File:/, ''));
      }
    }

    // If wiki summary had fewer than 2 images, also pull NASA image previews for science/space/earth queries
    if (images.length < 2) {
      const nasaImgs = await safeJsonWithMime<{
        collection?: {
          items?: Array<{
            data?: Array<{ title?: string }>;
            links?: Array<{ href?: string; rel?: string }>;
          }>;
        };
      }>(`https://images-api.nasa.gov/search?q=${encodeURIComponent(params.query)}&media_type=image`, 4500);
      for (const it of (nasaImgs?.collection?.items ?? []).slice(0, 4)) {
        addImg(it.links?.find((l) => l.rel === 'preview')?.href, it.data?.[0]?.title || cleanQ, 'NASA Image Archive');
      }
    }

    // Videos: prioritize NASA Video Library only for Space / Earth Obs / Astronomy;
    // prioritize Wikimedia Commons field footage for Oceans, Geology, Sports, Wildlife, Culture, etc.
    const isSpaceOrEarth = dimId === 'space-missions' || dimId === 'earth-obs' || dimId === 'astronomy';
    const topicClean = (params.wikiQuery || params.query).split('·')[0].trim();
    const [wcDirect, nasaDirect] = await Promise.all([
      searchWikimediaVideos(topicClean, 2),
      isSpaceOrEarth ? searchNasaVideos(topicClean, 2) : Promise.resolve([]),
    ]);

    let videos = isSpaceOrEarth ? [...nasaDirect, ...wcDirect] : [...wcDirect, ...nasaDirect];
    if (videos.length === 0 && dimId) {
      const fallbacks = DIMENSION_VIDEO_FALLBACK_QUERIES[dimId] ?? ['Earth space'];
      const [fbWc, fbNasa] = await Promise.all([
        searchWikimediaVideos(fallbacks[0], 2),
        isSpaceOrEarth ? searchNasaVideos(fallbacks[1] || fallbacks[0], 2) : Promise.resolve([]),
      ]);
      videos = isSpaceOrEarth ? [...fbNasa, ...fbWc] : [...fbWc, ...fbNasa];
      if (videos.length === 0) {
        videos = await searchNasaVideos(fallbacks[0], 1);
      }
    } else if (videos.length === 0) {
      const [wcFallback, nasaFallback] = await Promise.all([
        searchWikimediaVideos('India city railway landmark', 2),
        searchNasaVideos(`${topicClean} Earth`, 1),
      ]);
      videos = [...wcFallback, ...nasaFallback];
      if (videos.length === 0) {
        videos = await searchNasaVideos('ISS Earth', 1);
      }
    }

    // Deduplicate videos by URL
    const seenVids = new Set<string>();
    const uniqueVideos = videos.filter((v) => {
      if (seenVids.has(v.url)) return false;
      seenVids.add(v.url);
      return true;
    });

    return {
      query: cleanQ,
      images: images.slice(0, 6),
      videos: uniqueVideos.slice(0, 3),
    };
  });

  return env.data;
}
