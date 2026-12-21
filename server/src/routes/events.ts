import { Router } from 'express';
import { fetchWithTimeout, getOrFetch } from '../cache.js';

export const eventsRouter = Router();

export interface GlobalEvent {
  id: string;
  kind: 'earthquake' | 'wildfire' | 'storm' | 'volcano' | 'natural';
  title: string;
  place: string;
  lat: number;
  lon: number;
  magnitude?: number;
  depthKm?: number;
  tsunami?: boolean;
  time: string;
  url: string;
}

function mapEonetCategory(id: string): GlobalEvent['kind'] {
  if (id === 'wildfires') return 'wildfire';
  if (id === 'severeStorms') return 'storm';
  if (id === 'volcanoes') return 'volcano';
  return 'natural';
}

eventsRouter.get('/', async (req, res) => {
  const timespan = String(req.query.timespan ?? '24h').toLowerCase();
  const validSpan = ['24h', '7d', '30d'].includes(timespan) ? timespan : '24h';
  const cacheKey = `events:${validSpan}`;

  const usgsFeed =
    validSpan === '24h'
      ? 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson'
      : validSpan === '7d'
        ? 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson'
        : 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_month.geojson';

  try {
    const result = await getOrFetch(cacheKey, 240, async () => {
      const [usgsRes, eonetRes] = await Promise.all([
        fetchWithTimeout(usgsFeed, {}, 9000),
        fetchWithTimeout('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=25', {}, 8000).catch(
          () => null
        ),
      ]);

      const events: GlobalEvent[] = [];

      if (usgsRes.ok) {
        const usgsJson = (await usgsRes.json()) as {
          features?: Array<{
            id: string;
            properties: {
              mag: number;
              place: string;
              time: number;
              tsunami: number;
              url: string;
              title: string;
            };
            geometry: {
              coordinates: [number, number, number];
            };
          }>;
        };

        for (const f of (usgsJson.features ?? []).slice(0, 80)) {
          const [lon, lat, depthKm] = f.geometry.coordinates;
          events.push({
            id: `usgs-${f.id}`,
            kind: 'earthquake',
            title: f.properties.title || `M${f.properties.mag?.toFixed(1)} Earthquake`,
            place: f.properties.place || 'Unknown region',
            lat,
            lon,
            magnitude: Number((f.properties.mag ?? 0).toFixed(1)),
            depthKm: Number((depthKm ?? 0).toFixed(1)),
            tsunami: f.properties.tsunami === 1,
            time: new Date(f.properties.time).toISOString(),
            url: f.properties.url,
          });
        }
      }

      if (eonetRes && eonetRes.ok) {
        const eonetJson = (await eonetRes.json()) as {
          events?: Array<{
            id: string;
            title: string;
            link: string;
            categories: Array<{ id: string; title: string }>;
            geometry: Array<{ date: string; type: string; coordinates: number[] | number[][] }>;
          }>;
        };

        for (const ev of eonetJson.events ?? []) {
          const latestGeom = ev.geometry?.[ev.geometry.length - 1];
          if (!latestGeom || !Array.isArray(latestGeom.coordinates)) continue;
          const coords = latestGeom.coordinates;
          if (typeof coords[0] !== 'number' || typeof coords[1] !== 'number') continue;
          const [lon, lat] = coords as [number, number];
          const catId = ev.categories?.[0]?.id ?? 'natural';
          events.push({
            id: `eonet-${ev.id}`,
            kind: mapEonetCategory(catId),
            title: ev.title,
            place: ev.categories?.[0]?.title ?? 'Natural Event',
            lat,
            lon,
            time: latestGeom.date,
            url: ev.link || 'https://eonet.gsfc.nasa.gov/',
          });
        }
      }

      return { timespan: validSpan, events };
    });

    res.json(result);
  } catch (err) {
    res.status(502).json({
      error: 'Unable to fetch global disaster events',
      detail: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});
