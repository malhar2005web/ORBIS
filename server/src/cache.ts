import NodeCache from 'node-cache';

const cache = new NodeCache({ stdTTL: 300, checkperiod: 60 });
const staleStore = new Map<string, { data: unknown; fetchedAt: string }>();

export interface CachedResult<T> {
  data: T;
  cached: boolean;
  stale: boolean;
  fetchedAt: string;
}

export async function getOrFetch<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<CachedResult<T>> {
  const hit = cache.get<{ data: T; fetchedAt: string }>(key);
  if (hit) {
    return {
      data: hit.data,
      cached: true,
      stale: false,
      fetchedAt: hit.fetchedAt,
    };
  }

  try {
    const data = await fetcher();
    const fetchedAt = new Date().toISOString();
    cache.set(key, { data, fetchedAt }, ttlSeconds);
    staleStore.set(key, { data, fetchedAt });
    return {
      data,
      cached: false,
      stale: false,
      fetchedAt,
    };
  } catch (err) {
    const fallback = staleStore.get(key);
    if (fallback) {
      return {
        data: fallback.data as T,
        cached: true,
        stale: true,
        fetchedAt: fallback.fetchedAt,
      };
    }
    throw err;
  }
}

export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 9000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': 'EARTH-LIVE-Atlas/1.0',
        ...options.headers,
      },
    });
  } finally {
    clearTimeout(timer);
  }
}
