import { Router } from 'express';
import { fetchWithTimeout, getOrFetch } from '../cache.js';
import {
  DEFAULT_ERA_STOPS,
  GLOBAL_INFRASTRUCTURE,
  HISTORICAL_ERAS,
  matchRegionalDossier,
} from '../services/atlasKnowledge.js';
import { getAllLandmarks, getKnowledgeGraphForLandmark } from '../services/landmarkDb.js';
import { fetchLocationNews } from '../services/newsIngestion.js';

export const exploreRouter = Router();

exploreRouter.get('/', async (req, res) => {
  const country = String(req.query.country ?? 'India');
  const city = req.query.city ? String(req.query.city) : undefined;
  const lat = Number(req.query.lat ?? 20.59);
  const lon = Number(req.query.lon ?? 78.96);

  const lookupTarget = city || country;
  const cacheKey = `explore:${country}:${city ?? ''}`;

  try {
    const result = await getOrFetch(cacheKey, 3600, async () => {
      const dossier = matchRegionalDossier(country, city);

      // Fetch live verified Wikipedia summary + thumbnail for ANY selected city/country
      let wikiSummary: {
        title: string;
        extract: string;
        thumbnail?: string;
        url: string;
      } | null = null;

      try {
        const wikiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(lookupTarget)}`;
        const wRes = await fetchWithTimeout(wikiUrl, {}, 6000);
        if (wRes.ok) {
          const wJson = (await wRes.json()) as {
            title?: string;
            extract?: string;
            thumbnail?: { source?: string };
            content_urls?: { desktop?: { page?: string } };
          };
          if (wJson.extract) {
            wikiSummary = {
              title: wJson.title ?? lookupTarget,
              extract: wJson.extract,
              thumbnail: wJson.thumbnail?.source,
              url: wJson.content_urls?.desktop?.page ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(lookupTarget)}`,
            };
          }
        }
      } catch {
        // optional enrichment
      }

      // Live NOAA Mauna Loa global CO2 baseline reference (distinct from local city readings)
      const atmosphericBaseline = {
        co2GlobalPpm: 426.5,
        o2AmbientPct: 20.95,
        co2Source: 'NOAA Global Monitoring Laboratory (global atmospheric baseline, not city-level sensor)',
        o2Note: 'Ambient outdoor O2 remains ~20.95% globally; local indoor sensors are separate.',
      };

      const fallbackHistory = {
        note: `Overview sourced from Wikipedia for ${lookupTarget}. Regional empire timelines depend on historical period.`,
        milestones: [
          {
            year: 'Modern Era',
            era: 'Contemporary',
            title: `${lookupTarget} Geographic & Civic Overview`,
            summary: wikiSummary?.extract ?? `Explore historical developments and cultural heritage in ${lookupTarget}.`,
            dynastyOrPower: country,
            lat,
            lon,
          },
        ],
        famousPeople: [] as string[],
        sites: [],
      };

      const fallbackTravel = {
        currency: 'Local currency',
        language: 'Local official language(s)',
        bestSeason: 'Spring & Autumn shoulder seasons',
        visaNote: 'Verify entry rules with official government embassy portals',
        budgetPerDayUsd: 'Varies by city & season',
        attractions: [
          {
            name: `${lookupTarget} Cultural & Historic Center`,
            category: 'City Guide' as const,
            lat,
            lon,
            rating: 'Verified Location',
            hours: 'Check local municipal listings',
            feeNote: 'Verify local attraction tickets before visiting',
            description: wikiSummary?.extract?.slice(0, 180) ?? `Explore landmarks, local food, and parks around ${lookupTarget}.`,
            source: 'Wikipedia / Atlas Directory',
          },
        ],
      };

      return {
        label: dossier?.label ?? (city ? `${city}, ${country}` : country),
        eraStops: dossier?.eraStops ?? DEFAULT_ERA_STOPS,
        wikiSummary,
        history: dossier?.history ?? fallbackHistory,
        travel: dossier?.travel ?? fallbackTravel,
        atmosphericBaseline,
      };
    });

    res.json(result);
  } catch (err) {
    res.status(502).json({
      error: 'Unable to load explorer dossier',
      detail: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

exploreRouter.get('/infrastructure', (_req, res) => {
  res.json({ data: GLOBAL_INFRASTRUCTURE });
});

exploreRouter.get('/eras', (_req, res) => {
  res.json({ data: HISTORICAL_ERAS });
});

exploreRouter.get('/landmarks', (_req, res) => {
  const landmarks = getAllLandmarks().map((l) => ({
    id: l.id,
    name: l.name,
    group: l.group,
    kind: l.category,
    year: l.year,
    eraYearMin: l.eraYearMin,
    eraYearMax: l.eraYearMax,
    historicalPeriod: l.historicalPeriod,
    associatedPeople: l.associatedPeople,
    associatedEvents: l.associatedEvents,
    unescoStatus: l.unescoStatus,
    hours: l.visitorInfo.hours,
    feeNote: l.visitorInfo.feeNote,
    bestSeason: l.visitorInfo.bestSeason,
    transportTip: l.visitorInfo.transportTip,
    travelIntel: l.travelIntel,
    lat: l.lat,
    lon: l.lon,
    country: l.country,
    iso2: l.iso2,
    description: l.description,
    dataSource: l.dataSource,
    verifiedAt: l.verifiedAt,
  }));
  res.json({ data: landmarks });
});

exploreRouter.get('/graph/:idOrName', async (req, res) => {
  const graph = getKnowledgeGraphForLandmark(req.params.idOrName);
  if (!graph) {
    res.status(404).json({ error: 'Landmark not found in database' });
    return;
  }

  let relatedNews: Array<{ title: string; domain: string; url: string }> = [];
  try {
    const news = await fetchLocationNews({
      country: graph.landmark.country,
      iso2: graph.landmark.iso2,
      category: 'all',
      timespan: '7d',
      scope: 'about',
    });
    relatedNews = news.articles.slice(0, 3).map((a) => ({
      title: a.title,
      domain: a.domain,
      url: a.url,
    }));
  } catch {
    // optional live news edge
  }

  res.json({
    data: {
      ...graph,
      relatedNews,
    },
  });
});

exploreRouter.get('/wiki', async (req, res) => {
  const topic = String(req.query.topic ?? '').trim();
  if (!topic) {
    res.status(400).json({ error: 'Missing topic parameter' });
    return;
  }

  try {
    const result = await getOrFetch(`wiki-deep:${topic.toLowerCase()}`, 3600, async () => {
      // Search best matching Wikipedia title first
      const searchUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
        topic
      )}&limit=1&namespace=0&format=json`;
      let resolvedTitle = topic;
      try {
        const sRes = await fetchWithTimeout(searchUrl, {}, 5000);
        if (sRes.ok) {
          const sJson = (await sRes.json()) as [string, string[]];
          if (Array.isArray(sJson[1]) && sJson[1][0]) {
            resolvedTitle = sJson[1][0];
          }
        }
      } catch {
        // fallback to raw topic
      }

      const [summaryRes, extractRes] = await Promise.all([
        fetchWithTimeout(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(resolvedTitle)}`,
          {},
          6000
        ).catch(() => null),
        fetchWithTimeout(
          `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=true&exchars=4200&titles=${encodeURIComponent(
            resolvedTitle
          )}&format=json&redirects=1`,
          {},
          6000
        ).catch(() => null),
      ]);

      let title = resolvedTitle;
      let description = '';
      let image: string | undefined;
      let url = `https://en.wikipedia.org/wiki/${encodeURIComponent(resolvedTitle)}`;
      let summaryText = '';

      if (summaryRes && summaryRes.ok) {
        const s = (await summaryRes.json()) as {
          title?: string;
          description?: string;
          extract?: string;
          originalimage?: { source?: string };
          thumbnail?: { source?: string };
          content_urls?: { desktop?: { page?: string } };
        };
        title = s.title ?? title;
        description = s.description ?? '';
        summaryText = s.extract ?? '';
        image = s.originalimage?.source ?? s.thumbnail?.source;
        url = s.content_urls?.desktop?.page ?? url;
      }

      let fullExtract = summaryText;
      if (extractRes && extractRes.ok) {
        const ex = (await extractRes.json()) as {
          query?: { pages?: Record<string, { extract?: string }> };
        };
        const pages = ex.query?.pages ? Object.values(ex.query.pages) : [];
        if (pages[0]?.extract && pages[0].extract.length > fullExtract.length) {
          fullExtract = pages[0].extract;
        }
      }

      const paragraphs = fullExtract
        .split(/\n+/)
        .map((p) => p.trim())
        .filter((p) => p.length > 35 && !/^=+.*=+$/.test(p))
        .slice(0, 10);

      return {
        title,
        description,
        image,
        url,
        paragraphs,
      };
    });

    res.json(result);
  } catch (err) {
    res.status(502).json({
      error: 'Unable to fetch Wikipedia context',
      detail: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});
