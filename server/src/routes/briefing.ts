import { Router } from 'express';
import { getOrFetch } from '../cache.js';
import { getEconomicIndicators } from '../services/economyService.js';
import { StoryArc } from '../services/eventClustering.js';
import { fetchLocationNews } from '../services/newsIngestion.js';

export const briefingRouter = Router();

interface Citation {
  index: number;
  title: string;
  domain: string;
  url: string;
  region: string;
}

interface BriefingSection {
  region: string;
  iso2: string;
  summary: string;
  citationIndices: number[];
  sentiment: { positive: number; neutral: number; critical: number };
}

briefingRouter.get('/', async (req, res) => {
  const timespan = String(req.query.timespan ?? '24h').toLowerCase();
  const validSpan = ['24h', '7d', '30d'].includes(timespan) ? timespan : '24h';

  try {
    const result = await getOrFetch(`world-briefing:${validSpan}`, 480, async () => {
      const focusRegions = [
        { country: 'India', iso2: 'IN' },
        { country: 'United States', iso2: 'US' },
        { country: 'China', iso2: 'CN' },
        { country: 'United Kingdom', iso2: 'GB' },
        { country: 'Japan', iso2: 'JP' },
      ];

      const feeds = await Promise.all(
        focusRegions.map((r) =>
          fetchLocationNews({
            country: r.country,
            iso2: r.iso2,
            category: 'all',
            timespan: validSpan,
            scope: 'about',
          })
        )
      );

      const citations: Citation[] = [];
      const sections: BriefingSection[] = [];
      const storyArcs: StoryArc[] = [];
      const seenArcIds = new Set<string>();

      for (const feed of feeds) {
        const topClusters = feed.eventClusters.slice(0, 2);
        const indices: number[] = [];
        const lines: string[] = [];

        for (const cl of topClusters) {
          const leadPub = cl.publishers[0];
          if (!leadPub) continue;
          const idx = citations.length + 1;
          citations.push({
            index: idx,
            title: leadPub.title,
            domain: leadPub.domain,
            url: leadPub.url,
            region: feed.country,
          });
          indices.push(idx);
          const extraOutlets =
            cl.publishers.length > 1 ? ` (+${cl.publishers.length - 1} corroborating outlets)` : '';
          lines.push(`${leadPub.title}${extraOutlets} [${idx}]`);
        }

        for (const arc of feed.storyArcs) {
          if (!seenArcIds.has(arc.id)) {
            seenArcIds.add(arc.id);
            storyArcs.push(arc);
          }
        }

        sections.push({
          region: feed.country,
          iso2: focusRegions.find((r) => r.country === feed.country)?.iso2 ?? 'US',
          summary:
            lines.length > 0
              ? lines.join(' — ')
              : `No active headlines indexed for ${feed.country}.`,
          citationIndices: indices,
          sentiment: feed.sentiment,
        });
      }

      return {
        generatedAt: new Date().toISOString(),
        timespan: validSpan,
        headline: `Global Situation Briefing (${validSpan.toUpperCase()})`,
        sections,
        citations,
        storyArcs: storyArcs.slice(0, 12),
      };
    });

    res.json(result);
  } catch (err) {
    res.status(502).json({
      error: 'Unable to compile world briefing',
      detail: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

briefingRouter.get('/economy/:iso2', async (req, res) => {
  try {
    const data = await getEconomicIndicators(req.params.iso2);
    res.json({ data });
  } catch (err) {
    res.status(502).json({
      error: 'Unable to fetch World Bank indicators',
      detail: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});
