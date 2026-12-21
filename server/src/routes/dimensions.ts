import { Router } from 'express';
import { DIMENSIONS_CATALOG, DimensionId } from '../services/dimensionsCatalog.js';
import { getDimensionPayload, getDimensionsCatalog } from '../services/dimensionsEngine.js';
import { resolveRichMediaBundle } from '../services/mediaResolver.js';

export const dimensionsRouter = Router();

dimensionsRouter.get('/', async (_req, res) => {
  const catalog = await getDimensionsCatalog();
  res.json({ data: catalog, timestamp: new Date().toISOString() });
});

dimensionsRouter.get('/media', async (req, res) => {
  const query = String(req.query.q ?? '').trim();
  const wikiQuery = req.query.wikiQuery ? String(req.query.wikiQuery) : undefined;
  const dimensionId = req.query.dimensionId ? (String(req.query.dimensionId) as DimensionId) : undefined;

  if (!query && !wikiQuery) {
    res.status(400).json({ error: 'q or wikiQuery parameter required' });
    return;
  }

  try {
    const data = await resolveRichMediaBundle({ query: query || wikiQuery || '', wikiQuery, dimensionId });
    res.json({ data, timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(502).json({
      error: 'Unable to resolve photos and video',
      detail: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

dimensionsRouter.get('/:id', async (req, res) => {
  const rawId = String(req.params.id ?? '').trim() as DimensionId;
  if (!DIMENSIONS_CATALOG.some((m) => m.id === rawId)) {
    res.status(404).json({ error: `Unknown dimension module: ${rawId}` });
    return;
  }

  const category = req.query.category ? String(req.query.category) : undefined;
  const q = req.query.q ? String(req.query.q) : undefined;

  try {
    const data = await getDimensionPayload(rawId, category, q);
    res.json({ data, timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(502).json({
      error: `Failed loading dimension ${rawId}`,
      detail: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});
