import { Router } from 'express';
import { fetchWithTimeout, getOrFetch } from '../cache.js';
import { getEconomicIndicators } from '../services/economyService.js';
import { fetchLocationNews } from '../services/newsIngestion.js';

export const newsRouter = Router();

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

newsRouter.get('/context', async (req, res) => {
  const url = String(req.query.url ?? '').trim();
  const headline = String(req.query.title ?? '').trim();
  if (!url.startsWith('http')) {
    res.status(400).json({ error: 'Invalid article URL' });
    return;
  }

  try {
    const result = await getOrFetch(`article-ctx3:${url}:${headline.slice(0, 32)}`, 600, async () => {
      let finalUrl = url;
      let ogTitle: string | undefined;
      let ogDesc: string | undefined;
      let ogImage: string | undefined;
      const uniqueParagraphs: string[] = [];

      try {
        const response = await fetchWithTimeout(url, { redirect: 'follow' }, 6500);
        finalUrl = response.url || url;
        const html = await response.text();

        ogTitle =
          html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] ??
          html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i)?.[1];
        ogDesc =
          html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i)?.[1] ??
          html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1];
        ogImage =
          html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] ??
          html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1];

        const cleanedHtml = html
          .replace(/<script[\s\S]*?<\/script>/gi, ' ')
          .replace(/<style[\s\S]*?<\/style>/gi, ' ')
          .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
          .replace(/<footer[\s\S]*?<\/footer>/gi, ' ');

        const pMatches = Array.from(cleanedHtml.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi))
          .map((m) => stripHtml(m[1]))
          .filter(
            (text) =>
              text.length >= 70 &&
              !/cookie|subscribe|sign in|javascript|all rights reserved|google news/i.test(text)
          );

        for (const p of pMatches) {
          if (!uniqueParagraphs.includes(p)) uniqueParagraphs.push(p);
          if (uniqueParagraphs.length >= 5) break;
        }
      } catch {
        // continue to background enrichment
      }

      // If publisher returned JS shell / Google News redirect, enrich with related GDELT dispatches & Wikipedia subject context
      let relatedDispatches: Array<{ title: string; domain: string; url: string }> = [];
      let topicBackground: { title: string; summary: string; url: string } | null = null;

      if (uniqueParagraphs.length === 0 && headline) {
        const keyWords = headline
          .replace(/[^a-zA-Z0-9\s]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length >= 4)
          .slice(0, 4);

        if (keyWords.length >= 2) {
          try {
            const q = keyWords.join(' ');
            const gdeltRes = await fetchWithTimeout(
              `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(
                q
              )}&mode=artlist&maxrecords=5&timespan=7d&format=json`,
              {},
              5000
            );
            const gText = await gdeltRes.text();
            if (gdeltRes.ok && gText.trim().startsWith('{')) {
              const gJson = JSON.parse(gText) as {
                articles?: Array<{ title?: string; domain?: string; url?: string }>;
              };
              relatedDispatches = (gJson.articles ?? [])
                .filter((a) => a.title && a.url)
                .slice(0, 4)
                .map((a) => ({
                  title: a.title!,
                  domain: (a.domain ?? '').replace(/^www\./, ''),
                  url: a.url!,
                }));
            }
          } catch {
            // optional
          }

          try {
            const entity = keyWords.slice(0, 3).join(' ');
            const wSearch = await fetchWithTimeout(
              `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
                entity
              )}&srlimit=1&format=json`,
              {},
              4000
            );
            if (wSearch.ok) {
              const wJson = (await wSearch.json()) as {
                query?: { search?: Array<{ title?: string }> };
              };
              const matchTitle = wJson.query?.search?.[0]?.title;
              if (matchTitle) {
                const wSum = await fetchWithTimeout(
                  `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(matchTitle)}`,
                  {},
                  4000
                );
                if (wSum.ok) {
                  const wj = (await wSum.json()) as {
                    title?: string;
                    extract?: string;
                    thumbnail?: { source?: string };
                    content_urls?: { desktop?: { page?: string } };
                  };
                  if (wj.extract) {
                    topicBackground = {
                      title: wj.title ?? matchTitle,
                      summary: wj.extract,
                      url: wj.content_urls?.desktop?.page ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(matchTitle)}`,
                    };
                    if (!ogImage && wj.thumbnail?.source) ogImage = wj.thumbnail.source;
                  }
                }
              }
            }
          } catch {
            // optional
          }
        }
      }

      return {
        finalUrl,
        title: ogTitle ? stripHtml(ogTitle) : undefined,
        description: ogDesc && !/comprehensive up-to-date news coverage/i.test(ogDesc) ? stripHtml(ogDesc) : undefined,
        image: ogImage,
        paragraphs: uniqueParagraphs,
        relatedDispatches,
        topicBackground,
      };
    });

    res.json(result);
  } catch (err) {
    res.json({
      data: {
        finalUrl: url,
        paragraphs: [] as string[],
        relatedDispatches: [],
        topicBackground: null,
        notice: `Publisher blocked direct preview (${err instanceof Error ? err.message : 'unavailable'}). Use "Read Original Dispatch" below.`,
      },
      cached: false,
      stale: false,
      fetchedAt: new Date().toISOString(),
    });
  }
});

newsRouter.get('/', async (req, res) => {
  const country = String(req.query.country ?? 'World');
  const city = req.query.city ? String(req.query.city) : undefined;
  const iso2 = String(req.query.iso2 ?? 'US');
  const category = String(req.query.category ?? 'all').toLowerCase();
  const timespan = String(req.query.timespan ?? '24h').toLowerCase();
  const scope = String(req.query.scope ?? 'about').toLowerCase() === 'local' ? 'local' : 'about';
  const lat = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
  const lon = req.query.lon !== undefined ? Number(req.query.lon) : undefined;

  const cacheKey = `news:${country}:${city ?? ''}:${iso2}:${category}:${timespan}:${scope}`;
  try {
    const result = await getOrFetch(cacheKey, 360, () =>
      fetchLocationNews({ country, city, iso2, category, timespan, scope, lat, lon })
    );
    res.json(result);
  } catch (err) {
    res.status(502).json({
      error: 'Unable to reach live news providers',
      detail: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

newsRouter.get('/compare', async (req, res) => {
  const leftCountry = String(req.query.leftCountry ?? 'India');
  const leftIso2 = String(req.query.leftIso2 ?? 'IN');
  const rightCountry = String(req.query.rightCountry ?? 'China');
  const rightIso2 = String(req.query.rightIso2 ?? 'CN');
  const category = String(req.query.category ?? 'all').toLowerCase();
  const timespan = String(req.query.timespan ?? '7d').toLowerCase();
  const scope = String(req.query.scope ?? 'local').toLowerCase() === 'about' ? 'about' : 'local';

  const cacheKey = `compare2:${leftCountry}:${leftIso2}:${rightCountry}:${rightIso2}:${category}:${timespan}:${scope}`;
  try {
    const result = await getOrFetch(cacheKey, 360, async () => {
      const [left, right, leftEconomy, rightEconomy] = await Promise.all([
        fetchLocationNews({ country: leftCountry, iso2: leftIso2, category, timespan, scope }),
        fetchLocationNews({ country: rightCountry, iso2: rightIso2, category, timespan, scope }),
        getEconomicIndicators(leftIso2),
        getEconomicIndicators(rightIso2),
      ]);

      const leftTopics = new Set(left.clusters.map((c) => c.topic));
      const sharedTopics = right.clusters
        .map((c) => c.topic)
        .filter((t) => leftTopics.has(t));

      return {
        left,
        right,
        leftEconomy,
        rightEconomy,
        sharedTopics,
      };
    });
    res.json(result);
  } catch (err) {
    res.status(502).json({
      error: 'Unable to compare countries',
      detail: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});
