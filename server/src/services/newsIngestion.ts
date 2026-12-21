import { fetchWithTimeout } from '../cache.js';
import {
  clusterArticles,
  computeSentimentSummary,
  detectStoryArcs,
  EventCluster,
  RawNewsArticle,
  scoreSentiment,
  SentimentSummary,
  StoryArc,
} from './eventClustering.js';
import { findGeoHub } from './geoCatalog.js';

export interface NewsCluster {
  topic: string;
  count: number;
  sampleHeadline: string;
}

export interface NewsResponse {
  country: string;
  scope: 'about' | 'local';
  category: string;
  timespan: string;
  provider: 'GDELT' | 'GoogleNewsRSS';
  articles: RawNewsArticle[];
  eventClusters: EventCluster[];
  storyArcs: StoryArc[];
  sentiment: SentimentSummary;
  clusters: NewsCluster[];
  topDomains: { domain: string; count: number }[];
  briefing: string[];
}

const CATEGORY_TERMS: Record<string, string> = {
  all: '',
  technology: '(technology OR AI OR semiconductor OR software OR cybersecurity OR startup OR telecom)',
  politics: '(election OR government OR parliament OR diplomacy OR sanctions OR policy OR minister)',
  economy: '(economy OR inflation OR GDP OR market OR trade OR central bank OR currency)',
  sports: '(football OR cricket OR tennis OR F1 OR olympics OR tournament OR championship)',
  disasters: '(earthquake OR flood OR wildfire OR cyclone OR storm OR eruption OR disaster)',
  culture: '(festival OR culture OR film OR music OR museum OR exhibition OR heritage)',
};

const ISO2_TO_FIPS: Record<string, string> = {
  US: 'US', IN: 'IN', CN: 'CH', JP: 'JA', GB: 'UK', DE: 'GM', FR: 'FR',
  RU: 'RS', BR: 'BR', AU: 'AS', CA: 'CA', KR: 'KS', IT: 'IT', ES: 'SP',
  MX: 'MX', ID: 'ID', SA: 'SA', AE: 'AE', ZA: 'SF', NG: 'NI', EG: 'EG',
  TR: 'TU', UA: 'UP', PL: 'PL', NL: 'NL', SE: 'SW', CH: 'SZ', SG: 'SN',
  IL: 'IS', IR: 'IR', PK: 'PK', AR: 'AR', CO: 'CO', TH: 'TH', VN: 'VM',
  PH: 'RP', MY: 'MY', NZ: 'NZ', NO: 'NO', FI: 'FI', KE: 'KE',
};

function sanitizeTerm(input: string): string {
  return input.replace(/["<>\\]/g, '').trim();
}

function classifyHeadline(title: string, fallbackCat: string): string {
  if (fallbackCat !== 'all') return fallbackCat;
  const t = title.toLowerCase();
  if (/(ai|tech|chip|cyber|software|apple|google|openai|telecom|data breach)/.test(t)) return 'technology';
  if (/(gdp|inflation|stock|market|bank|trade|tariff|economy|oil|currency)/.test(t)) return 'economy';
  if (/(earthquake|flood|wildfire|cyclone|hurricane|storm|quake|tsunami)/.test(t)) return 'disasters';
  if (/(football|cricket|f1|nba|tennis|cup|league|match|olympic)/.test(t)) return 'sports';
  if (/(election|minister|parliament|treaty|sanction|diplomat|president|senate|border)/.test(t)) return 'politics';
  if (/(festival|concert|film|art|music|museum|heritage)/.test(t)) return 'culture';
  return 'general';
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function buildInsights(articles: RawNewsArticle[], country: string, scope: string, eventCount: number) {
  const domainMap = new Map<string, number>();
  const wordCounts = new Map<string, number>();
  const stopWords = new Set([
    'about', 'after', 'again', 'against', 'amid', 'among', 'because', 'before',
    'between', 'could', 'first', 'from', 'have', 'into', 'more', 'most', 'near',
    'news', 'over', 'report', 'says', 'state', 'than', 'that', 'their', 'there',
    'these', 'this', 'under', 'week', 'what', 'when', 'where', 'which', 'while',
    'will', 'with', 'would', 'year', 'years', country.toLowerCase(),
  ]);

  for (const a of articles) {
    if (a.domain) {
      domainMap.set(a.domain, (domainMap.get(a.domain) ?? 0) + 1);
    }
    const tokens = a.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !stopWords.has(w));
    for (const w of new Set(tokens)) {
      wordCounts.set(w, (wordCounts.get(w) ?? 0) + 1);
    }
  }

  const topDomains = Array.from(domainMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([domain, count]) => ({ domain, count }));

  const clusters: NewsCluster[] = Array.from(wordCounts.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([topic, count]) => {
      const sample = articles.find((a) => a.title.toLowerCase().includes(topic));
      return {
        topic: topic.toUpperCase(),
        count,
        sampleHeadline: sample?.title ?? '',
      };
    });

  const briefing: string[] = [];
  if (articles.length === 0) {
    briefing.push(`No matching indexed dispatches found for ${country} in this window.`);
  } else {
    briefing.push(
      `${articles.length} dispatches clustered into ${eventCount} distinct events (${scope === 'local' ? `domestic media in ${country}` : `global reporting referencing ${country}`}).`
    );
    if (clusters.length > 0) {
      briefing.push(
        `Trending topics: ${clusters.slice(0, 4).map((c) => `${c.topic} (${c.count})`).join(', ')}.`
      );
    }
    if (topDomains.length > 0) {
      briefing.push(
        `Primary outlets: ${topDomains.slice(0, 3).map((d) => d.domain).join(', ')}.`
      );
    }
  }

  return { topDomains, clusters, briefing };
}

async function fetchGoogleNewsFallback(
  country: string,
  city: string | undefined,
  category: string,
  iso2: string
): Promise<RawNewsArticle[]> {
  const locationPart = city ? `${city} ${country}` : country;
  const catPart = category !== 'all' ? ` ${category}` : '';
  const query = encodeURIComponent(`${locationPart}${catPart}`);
  const gl = iso2 && iso2.length === 2 ? iso2.toUpperCase() : 'US';
  const rssUrl = `https://news.google.com/rss/search?q=${query}&hl=en-${gl}&gl=${gl}&ceid=${gl}:en`;
  const res = await fetchWithTimeout(rssUrl, {}, 8000);
  if (!res.ok) throw new Error(`RSS fallback HTTP ${res.status}`);
  const xml = await res.text();

  const items = Array.from(xml.matchAll(/<item>([\s\S]*?)<\/item>/g)).slice(0, 20);
  return items.map((m, idx) => {
    const block = m[1];
    const rawTitle = decodeXmlEntities(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? 'Untitled');
    const link = decodeXmlEntities(block.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? '');
    const pubDate = decodeXmlEntities(block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? '');
    const sourceMatch = block.match(/<source[^>]*url="([^"]*)"[^>]*>([\s\S]*?)<\/source>/);
    const sourceUrl = sourceMatch?.[1] ?? '';
    const sourceName = decodeXmlEntities(sourceMatch?.[2] ?? '');
    let domain = sourceName;
    try {
      if (sourceUrl) domain = new URL(sourceUrl).hostname.replace(/^www\./, '');
    } catch {
      // keep sourceName
    }
    const cleanTitle = rawTitle.replace(/\s+-\s+[^-]+$/, '').trim() || rawTitle;
    return {
      id: `rss-${idx}-${link.slice(-16)}`,
      title: cleanTitle,
      url: link,
      domain: domain || 'Google News',
      sourceCountry: gl,
      publishedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
      category: classifyHeadline(cleanTitle, category),
      language: 'English',
      sentiment: scoreSentiment(cleanTitle),
    };
  });
}

export async function fetchLocationNews(params: {
  country: string;
  city?: string;
  iso2: string;
  category: string;
  timespan: string;
  scope: 'about' | 'local';
  lat?: number;
  lon?: number;
}): Promise<NewsResponse> {
  const country = sanitizeTerm(params.country) || 'World';
  const city = params.city ? sanitizeTerm(params.city) : undefined;
  const iso2 = params.iso2.toUpperCase();
  const category = CATEGORY_TERMS[params.category] !== undefined ? params.category : 'all';
  const timespan = ['24h', '7d', '30d'].includes(params.timespan) ? params.timespan : '24h';
  const scope = params.scope === 'local' ? 'local' : 'about';

  const gdeltSpan = timespan === '24h' ? '1d' : timespan === '7d' ? '7d' : '30d';
  const catClause = CATEGORY_TERMS[category];
  const fips = ISO2_TO_FIPS[iso2];

  const queryParts: string[] = [];
  if (scope === 'local' && fips) {
    queryParts.push(`sourcecountry:${fips}`);
    if (city) queryParts.push(`"${city}"`);
  } else {
    if (city && city.toLowerCase() !== country.toLowerCase()) {
      queryParts.push(`("${city}" AND "${country}")`);
    } else if (country !== 'World') {
      queryParts.push(`"${country}"`);
    } else {
      queryParts.push('(global OR international OR world)');
    }
  }
  if (catClause) queryParts.push(catClause);
  queryParts.push('sourcelang:english');

  const gdeltUrl =
    `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(queryParts.join(' '))}` +
    `&mode=artlist&maxrecords=24&timespan=${gdeltSpan}&sort=datedesc&format=json`;

  let articles: RawNewsArticle[] = [];
  let provider: 'GDELT' | 'GoogleNewsRSS' = 'GDELT';

  try {
    const res = await fetchWithTimeout(gdeltUrl, {}, 8000);
    const text = await res.text();
    if (!res.ok || !text.trim().startsWith('{')) {
      throw new Error(`GDELT non-JSON (${res.status})`);
    }
    const json = JSON.parse(text) as {
      articles?: Array<{
        url?: string;
        title?: string;
        domain?: string;
        sourcecountry?: string;
        seendate?: string;
        socialimage?: string;
        language?: string;
      }>;
    };

    const raw = json.articles ?? [];
    const seenTitles = new Set<string>();
    for (let i = 0; i < raw.length; i++) {
      const item = raw[i];
      if (!item.title || !item.url) continue;
      const key = item.title.toLowerCase().slice(0, 60);
      if (seenTitles.has(key)) continue;
      seenTitles.add(key);

      let isoDate = new Date().toISOString();
      if (item.seendate && /^\d{8}T\d{6}Z$/.test(item.seendate)) {
        const d = item.seendate;
        isoDate = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}T${d.slice(9, 11)}:${d.slice(11, 13)}:${d.slice(13, 15)}Z`;
      }

      const cleanTitle = item.title.trim();
      articles.push({
        id: `gdelt-${i}-${item.url.slice(-14)}`,
        title: cleanTitle,
        url: item.url,
        domain: (item.domain ?? '').replace(/^www\./, ''),
        sourceCountry: item.sourcecountry ?? '',
        publishedAt: isoDate,
        image: item.socialimage || undefined,
        category: classifyHeadline(cleanTitle, category),
        language: item.language,
        sentiment: scoreSentiment(cleanTitle),
      });
    }
  } catch {
    provider = 'GoogleNewsRSS';
    articles = await fetchGoogleNewsFallback(country, city, category, iso2);
  }

  if (articles.length === 0 && provider === 'GDELT') {
    try {
      const rss = await fetchGoogleNewsFallback(country, city, category, iso2);
      if (rss.length > 0) {
        articles = rss;
        provider = 'GoogleNewsRSS';
      }
    } catch {
      // keep empty list cleanly
    }
  }

  const trimmed = articles.slice(0, 18);
  const eventClusters = clusterArticles(trimmed, country);
  const hub = findGeoHub(country) ?? findGeoHub(iso2);
  const storyArcs = detectStoryArcs(
    trimmed,
    country,
    params.lat ?? hub?.lat,
    params.lon ?? hub?.lon
  );
  const sentiment = computeSentimentSummary(trimmed);
  const insights = buildInsights(trimmed, country, scope, eventClusters.length);

  return {
    country,
    scope,
    category,
    timespan,
    provider,
    articles: trimmed,
    eventClusters,
    storyArcs,
    sentiment,
    ...insights,
  };
}
