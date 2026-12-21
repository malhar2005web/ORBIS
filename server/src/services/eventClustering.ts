import { GEO_HUBS, findGeoHub } from './geoCatalog.js';

export type SentimentLabel = 'positive' | 'neutral' | 'critical';

export interface RawNewsArticle {
  id: string;
  title: string;
  url: string;
  domain: string;
  sourceCountry: string;
  publishedAt: string;
  image?: string;
  category: string;
  language?: string;
  sentiment: SentimentLabel;
}

export interface EventCluster {
  clusterId: string;
  leadTitle: string;
  category: string;
  sentiment: SentimentLabel;
  latestAt: string;
  keywords: string[];
  publishers: Array<{
    domain: string;
    title: string;
    url: string;
    publishedAt: string;
  }>;
}

export interface StoryArc {
  id: string;
  fromCountry: string;
  fromLat: number;
  fromLon: number;
  toCountry: string;
  toLat: number;
  toLon: number;
  headline: string;
  url: string;
  domain: string;
  count: number;
}

export interface SentimentSummary {
  positive: number;
  neutral: number;
  critical: number;
}

const STOP_WORDS = new Set([
  'about', 'after', 'again', 'against', 'amid', 'among', 'because', 'before',
  'between', 'could', 'first', 'from', 'have', 'into', 'more', 'most', 'near',
  'news', 'over', 'report', 'reports', 'says', 'said', 'state', 'than', 'that',
  'their', 'there', 'these', 'this', 'under', 'week', 'what', 'when', 'where',
  'which', 'while', 'will', 'with', 'would', 'year', 'years', 'today', 'live',
]);

const POSITIVE_RE = /\b(growth|surge|record|win|wins|peace|deal|agreement|boost|breakthrough|launch|rise|lead|leads|cruise|victory|approve|recovery|rally)\b/i;
const CRITICAL_RE = /\b(crisis|war|conflict|attack|crash|drop|fall|sanction|tension|threat|disaster|quake|flood|wildfire|strike|protest|deficit|inflation|breach|outage|warn|dead|killed)\b/i;

export function scoreSentiment(title: string): SentimentLabel {
  const pos = POSITIVE_RE.test(title);
  const crit = CRITICAL_RE.test(title);
  if (crit && !pos) return 'critical';
  if (pos && !crit) return 'positive';
  return 'neutral';
}

export function extractTokens(title: string, extraStop?: string): string[] {
  const lowered = extraStop?.toLowerCase() ?? '';
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w) && w !== lowered);
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  return intersection / (a.size + b.size - intersection);
}

/**
 * Group related articles covering the same real-world event into EventClusters.
 */
export function clusterArticles(articles: RawNewsArticle[], countryName: string): EventCluster[] {
  const groups: Array<{
    tokens: Set<string>;
    items: RawNewsArticle[];
  }> = [];

  for (const art of articles) {
    const tokens = new Set(extractTokens(art.title, countryName));
    let matchedGroup: (typeof groups)[number] | null = null;
    let bestScore = 0;

    for (const g of groups) {
      const sim = jaccard(tokens, g.tokens);
      // Merge when >= 25% token overlap or >= 2 shared key nouns
      let shared = 0;
      for (const t of tokens) {
        if (g.tokens.has(t)) shared++;
      }
      if ((sim >= 0.24 || shared >= 2) && sim > bestScore) {
        bestScore = sim;
        matchedGroup = g;
      }
    }

    if (matchedGroup) {
      matchedGroup.items.push(art);
      for (const t of tokens) matchedGroup.tokens.add(t);
    } else {
      groups.push({ tokens, items: [art] });
    }
  }

  return groups
    .map((g, idx) => {
      const sorted = [...g.items].sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
      const lead = sorted[0];
      const keywordFreq = new Map<string, number>();
      for (const item of sorted) {
        for (const t of extractTokens(item.title, countryName)) {
          keywordFreq.set(t, (keywordFreq.get(t) ?? 0) + 1);
        }
      }
      const keywords = Array.from(keywordFreq.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([k]) => k.toUpperCase());

      // Deduplicate publisher domain inside a cluster
      const seenDomains = new Set<string>();
      const publishers = sorted.filter((item) => {
        const key = `${item.domain}:${item.title.slice(0, 30)}`;
        if (seenDomains.has(key)) return false;
        seenDomains.add(key);
        return true;
      }).map((item) => ({
        domain: item.domain || 'Dispatch',
        title: item.title,
        url: item.url,
        publishedAt: item.publishedAt,
      }));

      return {
        clusterId: `evt-${idx}-${lead.id.slice(-10)}`,
        leadTitle: lead.title,
        category: lead.category,
        sentiment: lead.sentiment,
        latestAt: lead.publishedAt,
        keywords,
        publishers,
      };
    })
    .sort((a, b) => b.publishers.length - a.publishers.length);
}

/**
 * Detect cross-border links when headlines from `originCountry` reference other countries.
 */
export function detectStoryArcs(
  articles: RawNewsArticle[],
  originCountry: string,
  originLat?: number,
  originLon?: number
): StoryArc[] {
  const originHub = findGeoHub(originCountry);
  const fromLat = originLat ?? originHub?.lat;
  const fromLon = originLon ?? originHub?.lon;
  if (fromLat === undefined || fromLon === undefined) return [];

  const arcMap = new Map<string, StoryArc>();

  for (const art of articles) {
    const lower = art.title.toLowerCase();
    for (const hub of GEO_HUBS) {
      if (hub.country.toLowerCase() === originCountry.toLowerCase()) continue;
      const mentioned = hub.aliases.some((alias) => {
        const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`\\b${escaped}\\b`, 'i').test(lower);
      });
      if (!mentioned) continue;

      const existing = arcMap.get(hub.iso2);
      if (existing) {
        existing.count += 1;
      } else {
        arcMap.set(hub.iso2, {
          id: `arc-${originCountry}-${hub.iso2}`,
          fromCountry: originCountry,
          fromLat,
          fromLon,
          toCountry: hub.country,
          toLat: hub.lat,
          toLon: hub.lon,
          headline: art.title,
          url: art.url,
          domain: art.domain,
          count: 1,
        });
      }
    }
  }

  return Array.from(arcMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

export function computeSentimentSummary(articles: RawNewsArticle[]): SentimentSummary {
  let positive = 0;
  let neutral = 0;
  let critical = 0;
  for (const a of articles) {
    if (a.sentiment === 'positive') positive++;
    else if (a.sentiment === 'critical') critical++;
    else neutral++;
  }
  return { positive, neutral, critical };
}
