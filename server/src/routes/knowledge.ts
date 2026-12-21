import { Router } from 'express';
import {
  COUNTRY_KNOWLEDGE_PROFILES,
  GLOBAL_CASE_STUDIES,
  INTERNATIONAL_RELATIONS,
  WORLD_DATA_INDICATORS,
} from '../services/knowledgeData.js';
import {
  buildNewsKnowledgeBriefing,
  compareCountriesStudio,
  getCountryDetailBundle,
} from '../services/knowledgeService.js';

export const knowledgeRouter = Router();

knowledgeRouter.get('/indicators', (_req, res) => {
  res.json({
    data: {
      indicators: WORLD_DATA_INDICATORS,
      countries: Object.values(COUNTRY_KNOWLEDGE_PROFILES).map((c) => ({
        iso2: c.iso2,
        iso3: c.iso3,
        name: c.name,
        region: c.region,
      })),
    },
    timestamp: new Date().toISOString(),
  });
});

knowledgeRouter.get('/compare', async (req, res) => {
  const countriesParam = String(req.query.countries ?? 'IN,JP,DE');
  const iso2List = countriesParam
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const indicatorCode = req.query.indicator ? String(req.query.indicator) : 'NY.GDP.MKTP.CD';
  const startYear = Number(req.query.startYear ?? 2005);
  const endYear = Number(req.query.endYear ?? 2024);

  try {
    const data = await compareCountriesStudio({
      iso2List,
      indicatorCode,
      startYear,
      endYear,
    });
    res.json({ data, timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(502).json({
      error: 'Unable to compile Country Comparison Studio data',
      detail: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

knowledgeRouter.get('/country/:iso2', (req, res) => {
  const iso2 = String(req.params.iso2 ?? 'IN');
  const name = req.query.country ? String(req.query.country) : undefined;
  const data = getCountryDetailBundle(iso2, name);
  res.json({ data, timestamp: new Date().toISOString() });
});

knowledgeRouter.get('/relations', (req, res) => {
  const iso2 = req.query.iso2 ? String(req.query.iso2).toUpperCase().slice(0, 2) : '';
  const type = req.query.type ? String(req.query.type) : 'All';
  let items = INTERNATIONAL_RELATIONS;
  if (iso2 && iso2 !== 'ALL') {
    items = items.filter((r) => r.fromIso2 === iso2 || r.toIso2 === iso2);
  }
  if (type && type !== 'All') {
    items = items.filter((r) => r.relationType === type);
  }
  res.json({
    data: {
      focusIso2: iso2 || 'ALL',
      relationTypes: ['All', 'Trade Partner', 'Diplomatic Partner', 'Regional Organization', 'Bilateral Agreement', 'Economic Corridor'],
      relations: items,
      countryProfiles: COUNTRY_KNOWLEDGE_PROFILES,
    },
    timestamp: new Date().toISOString(),
  });
});

knowledgeRouter.get('/case-studies', (req, res) => {
  const theme = req.query.theme ? String(req.query.theme) : 'All';
  const q = String(req.query.q ?? '').trim().toLowerCase();
  let items = GLOBAL_CASE_STUDIES;
  if (theme && theme !== 'All') {
    items = items.filter((c) => c.theme === theme);
  }
  if (q) {
    items = items.filter((c) =>
      `${c.title} ${c.country} ${c.geography} ${c.economicImpact}`.toLowerCase().includes(q)
    );
  }
  res.json({
    data: {
      themes: ['All', 'Flood & Water', 'Port & Urban', 'Seismic Engineering', 'Mega Dams', 'Canals & Trade', 'Arctic & Climate'],
      caseStudies: items,
    },
    timestamp: new Date().toISOString(),
  });
});

knowledgeRouter.get('/understand', async (req, res) => {
  const headline = String(req.query.headline ?? '').trim();
  const country = String(req.query.country ?? 'India').trim();
  if (!headline) {
    res.status(400).json({ error: 'headline query parameter required' });
    return;
  }
  try {
    const data = await buildNewsKnowledgeBriefing(headline, country);
    res.json({ data, timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(502).json({
      error: 'Unable to generate knowledge briefing',
      detail: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});
