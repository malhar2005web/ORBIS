import { Router } from 'express';
import { fetchWithTimeout } from '../cache.js';

export const voiceRouter = Router();

interface VoiceContextPayload {
  prompt: string;
  locationName?: string;
  country?: string;
  newsClusters?: Array<{
    leadTitle: string;
    category: string;
    sentiment: string;
    publishers: Array<{ domain: string; title: string; url: string }>;
  }>;
  historyMilestones?: Array<{ year: string; title: string; summary: string; dynastyOrPower: string }>;
  historySites?: Array<{ name: string; kind: string; year: string; description: string }>;
  travelAttractions?: Array<{ name: string; category: string; rating?: string; description: string; hours: string; feeNote: string }>;
  weatherSummary?: string;
  spaceSummary?: string;
  moonSummary?: string;
  zodiacSummary?: string;
  worldBriefingSummary?: string;
  activeDetailTitle?: string;
  activeDetailParagraphs?: string[];
}

async function fetchWikiContext(topic: string): Promise<string[]> {
  try {
    const sRes = await fetchWithTimeout(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(topic)}&srlimit=1&format=json`,
      {},
      4500
    );
    if (!sRes.ok) return [];
    const sJson = (await sRes.json()) as { query?: { search?: Array<{ title?: string }> } };
    const title = sJson.query?.search?.[0]?.title;
    if (!title) return [];

    const eRes = await fetchWithTimeout(
      `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=true&exchars=1600&titles=${encodeURIComponent(
        title
      )}&format=json&redirects=1`,
      {},
      4500
    );
    if (!eRes.ok) return [];
    const eJson = (await eRes.json()) as { query?: { pages?: Record<string, { extract?: string }> } };
    const page = eJson.query?.pages ? Object.values(eJson.query.pages)[0] : undefined;
    if (!page?.extract) return [];
    return page.extract
      .split(/\n+/)
      .map((p) => p.trim())
      .filter((p) => p.length > 40 && !/^=+.*=+$/.test(p))
      .slice(0, 3);
  } catch {
    return [];
  }
}

async function fetchArticleParagraphs(url: string): Promise<string[]> {
  try {
    const r = await fetchWithTimeout(url, { redirect: 'follow' }, 5000);
    const html = await r.text();
    const cleaned = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ');
    return Array.from(cleaned.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi))
      .map((m) =>
        m[1]
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
      )
      .filter((t) => t.length >= 75 && !/cookie|subscribe|sign in|google news/i.test(t))
      .slice(0, 3);
  } catch {
    return [];
  }
}

voiceRouter.post('/ask', async (req, res) => {
  const body = (req.body ?? {}) as VoiceContextPayload;
  const prompt = String(body.prompt ?? '').trim();
  const q = prompt.toLowerCase();
  const loc = body.locationName || body.country || 'the world';

  if (!prompt) {
    res.status(400).json({ error: 'Prompt is required' });
    return;
  }

  let title = `EARTH//LIVE Voice Brief — ${loc}`;
  let speechText = '';

  // 1. User asked for detail ("tell me in detail", "explain", "more about", "#2", etc.)
  const wantsDetail = /\b(detail|explain|more|elaborate|deep|why|how|tell me about)\b/i.test(q);
  const indexMatch = q.match(/\b(1|first|2|second|3|third|4|fourth|5|fifth)\b/);
  const idxMap: Record<string, number> = { '1': 0, first: 0, '2': 1, second: 1, '3': 2, third: 2, '4': 3, fourth: 3, '5': 4, fifth: 4 };
  const targetIdx = indexMatch ? idxMap[indexMatch[1]] ?? 0 : 0;

  if (wantsDetail) {
    if (body.activeDetailParagraphs && body.activeDetailParagraphs.length > 0 && !indexMatch) {
      title = body.activeDetailTitle || title;
      speechText = `Here are the full details for ${title}. ${body.activeDetailParagraphs.slice(0, 3).join(' ')}`;
    } else if (/\b(history|past|dynasty|empire|fort|king|shivaji|satavahana|qing|qin|ming)\b/i.test(q)) {
      const m = body.historyMilestones?.[targetIdx] ?? body.historyMilestones?.[0];
      const searchTopic = m ? `${m.title} ${m.dynastyOrPower}` : `${loc} history`;
      const paras = await fetchWikiContext(searchTopic);
      title = m ? `${m.title} (${m.year})` : `${loc} History Deep Dive`;
      speechText =
        paras.length > 0
          ? `${title}. ${m?.summary ?? ''} ${paras.join(' ')}`
          : `${title}. ${m?.summary ?? `Historical records for ${loc} span ancient dynasties, cultural eras, and modern statehood.`}`;
    } else if (/\b(travel|visit|explore|place|attraction|park|food|fort)\b/i.test(q)) {
      const att = body.travelAttractions?.[targetIdx] ?? body.travelAttractions?.[0];
      const paras = att ? await fetchWikiContext(att.name) : [];
      title = att ? att.name : `Exploring ${loc}`;
      speechText = att
        ? `${att.name}, ${att.rating ? `rated ${att.rating} ` : ''}in ${att.category}. ${att.description} Typical hours are ${att.hours}, and entry info is ${att.feeNote}. ${paras[0] ?? ''}`
        : `Let's explore ${loc}.`;
    } else if (/\b(moon|lunar|apollo|chandrayaan|satellite|iss|flight)\b/i.test(q)) {
      const paras = await fetchWikiContext(q.includes('chandrayaan') ? 'Chandrayaan-3' : q.includes('apollo') ? 'Apollo 11' : 'Moon');
      title = 'Space & Lunar Deep Dive';
      speechText = `${body.moonSummary ?? ''} ${body.spaceSummary ?? ''} ${paras.slice(0, 2).join(' ')}`;
    } else if (body.newsClusters && body.newsClusters.length > 0) {
      const cl = body.newsClusters[targetIdx] ?? body.newsClusters[0];
      const lead = cl.publishers[0];
      const paras = lead?.url ? await fetchArticleParagraphs(lead.url) : [];
      const wikiBg = paras.length === 0 ? await fetchWikiContext(cl.leadTitle.split(/\s+/).slice(0, 4).join(' ')) : [];
      const outlets = cl.publishers.map((p) => p.domain).slice(0, 4).join(', ');
      title = cl.leadTitle;
      speechText =
        `In detail on ${cl.leadTitle}. This ${cl.category} event is covered by ${cl.publishers.length} ${cl.publishers.length === 1 ? 'outlet' : 'outlets'} including ${outlets}. ` +
        (paras.length > 0
          ? paras.join(' ')
          : wikiBg.length > 0
            ? `Background context: ${wikiBg[0]}`
            : `Related headlines include: ${cl.publishers.map((p) => p.title).slice(0, 3).join('. ')}.`);
    } else {
      const paras = await fetchWikiContext(prompt.replace(/tell me in detail about|explain/gi, '').trim() || loc);
      speechText = paras.length > 0 ? paras.join(' ') : `Select a location on the globe so I can fetch detailed live context.`;
    }
  } else if (/\b(global|world)\b.*\b(brief|briefing|summary|news)\b|\bbriefing\b/i.test(q)) {
    title = 'Global World Briefing';
    speechText =
      body.worldBriefingSummary ||
      'Global world briefing is compiling regional updates across India, the United States, China, the UK, and Japan.';
  } else if (/\b(headline|news|read|update|latest)\b/i.test(q)) {
    const list = (body.newsClusters ?? []).slice(0, 6);
    title = `Top Headlines — ${loc}`;
    speechText =
      list.length > 0
        ? `Here are the top ${list.length} clustered news events for ${loc}. ` +
          list
            .map((c, i) => `Number ${i + 1}: ${c.leadTitle}, reported by ${c.publishers[0]?.domain ?? 'news outlets'}.`)
            .join(' ') +
          ' You can ask me: tell me in detail about number 1, or any headline.'
        : `No headlines are loaded yet. Click any country or city on the globe first.`;
  } else if (/\b(history|past|timeline|king|dynasty|ancient|era)\b/i.test(q)) {
    const ms = (body.historyMilestones ?? []).slice(0, 5);
    title = `Historical Timeline — ${loc}`;
    speechText =
      ms.length > 0
        ? `Historical overview for ${loc}. ` +
          ms.map((m) => `In ${m.year}, ${m.title} under ${m.dynastyOrPower}: ${m.summary}`).join(' ')
        : `Select a location to hear its historical timeline.`;
  } else if (/\b(travel|explore|trip|visit|tour|food|budget|attraction)\b/i.test(q)) {
    const atts = (body.travelAttractions ?? []).slice(0, 4);
    title = `Travel Guide — ${loc}`;
    speechText =
      atts.length > 0
        ? `Travel highlights for ${loc}. ` + atts.map((a) => `${a.name} (${a.category}): ${a.description}`).join(' ')
        : `Select a destination on the globe to hear its travel guide.`;
  } else if (/\b(weather|aqi|air|climate|flight|satellite|space|iss|moon)\b/i.test(q)) {
    title = `Environment, Space & Moon — ${loc}`;
    speechText = [body.weatherSummary, body.spaceSummary, body.moonSummary].filter(Boolean).join(' ') || `Telemetry is ready in the Space and Environment panel.`;
  } else if (/\b(astrology|zodiac|horoscope|color|lucky|day|din)\b/i.test(q)) {
    title = 'Daily Cosmic Vibe';
    speechText = body.zodiacSummary || 'Open the Zodiac button in the top bar to pick your sign and hear your daily outlook and color.';
  } else {
    // General query: try Wikipedia + active location context
    const paras = await fetchWikiContext(`${prompt} ${loc}`);
    title = `EARTH//LIVE Answer — ${loc}`;
    speechText =
      paras.length > 0
        ? paras.slice(0, 2).join(' ')
        : `For ${loc}: ${body.weatherSummary ?? ''} ${body.newsClusters?.[0]?.leadTitle ?? ''}`.trim();
  }

  res.json({
    data: {
      title,
      speechText: speechText.trim(),
    },
  });
});
