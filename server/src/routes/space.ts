import { Router } from 'express';
import { fetchWithTimeout, getOrFetch } from '../cache.js';

export const spaceRouter = Router();

export interface LiveAircraft {
  icao24: string;
  callsign: string;
  originCountry: string;
  lon: number;
  lat: number;
  altitudeM: number;
  velocityMs: number;
  heading: number;
  source: string;
}

export interface LiveSatellite {
  id: string;
  name: string;
  operator: string;
  lat: number;
  lon: number;
  altitudeKm: number;
  velocityKmh: number;
  inclinationDeg: number;
  visibility: string;
  source: string;
}

export interface LunarSite {
  id: string;
  name: string;
  kind: 'mission' | 'crater' | 'mare';
  lat: number;
  lon: number;
  year?: string;
  agency?: string;
  summary: string;
}

const LUNAR_SITES: LunarSite[] = [
  { id: 'apollo-11', name: 'Apollo 11 — Tranquility Base', kind: 'mission', lat: 0.674, lon: 23.473, year: '1969', agency: 'NASA', summary: 'First crewed lunar landing in Mare Tranquillitatis by Neil Armstrong and Buzz Aldrin.' },
  { id: 'apollo-12', name: 'Apollo 12 — Ocean of Storms', kind: 'mission', lat: -3.012, lon: -23.421, year: '1969', agency: 'NASA', summary: 'Precision landing near the Surveyor 3 probe in Oceanus Procellarum.' },
  { id: 'apollo-14', name: 'Apollo 14 — Fra Mauro', kind: 'mission', lat: -3.645, lon: -17.471, year: '1971', agency: 'NASA', summary: 'Highlands mission investigating ejecta from the Imbrium basin.' },
  { id: 'apollo-15', name: 'Apollo 15 — Hadley–Apennine', kind: 'mission', lat: 26.132, lon: 3.634, year: '1971', agency: 'NASA', summary: 'First J-mission featuring the Lunar Roving Vehicle along Hadley Rille.' },
  { id: 'apollo-16', name: 'Apollo 16 — Descartes Highlands', kind: 'mission', lat: -8.973, lon: 15.5, year: '1972', agency: 'NASA', summary: 'Sampled ancient lunar highlands and impact breccias.' },
  { id: 'apollo-17', name: 'Apollo 17 — Taurus–Littrow', kind: 'mission', lat: 20.191, lon: 30.772, year: '1972', agency: 'NASA', summary: 'Final Apollo landing; longest lunar stay and geological traverse.' },
  { id: 'chandrayaan-3', name: 'Chandrayaan-3 — Shiv Shakti Point', kind: 'mission', lat: -69.373, lon: 32.319, year: '2023', agency: 'ISRO', summary: 'First soft landing near the lunar south pole region by Vikram lander and Pragyan rover.' },
  { id: 'change-4', name: 'Chang’e 4 — Von Kármán Crater', kind: 'mission', lat: -45.457, lon: 177.588, year: '2019', agency: 'CNSA', summary: 'First soft landing on the far side of the Moon inside the South Pole–Aitken basin.' },
  { id: 'tycho', name: 'Tycho Crater', kind: 'crater', lat: -43.31, lon: -11.36, summary: 'Prominent 85 km impact crater with bright ejecta rays spanning the southern highlands.' },
  { id: 'copernicus', name: 'Copernicus Crater', kind: 'crater', lat: 9.62, lon: -20.08, summary: '93 km terraced impact crater formed ~800 million years ago.' },
  { id: 'mare-imbrium', name: 'Mare Imbrium', kind: 'mare', lat: 32.8, lon: -15.6, summary: 'Second-largest lunar mare formed by lava flooding a giant impact basin.' },
];

function computeMoonPhase(date = new Date()) {
  // Known new moon reference: 2000-01-06 18:14 UTC
  const ref = Date.UTC(2000, 0, 6, 18, 14, 0);
  const synodicMonth = 29.53058867;
  const daysSince = (date.getTime() - ref) / 86400000;
  const age = ((daysSince % synodicMonth) + synodicMonth) % synodicMonth;
  const phaseFraction = age / synodicMonth;
  const illumination = Math.round(((1 - Math.cos(phaseFraction * 2 * Math.PI)) / 2) * 100);

  let phaseName = 'New Moon';
  if (age < 1.2) phaseName = 'New Moon';
  else if (age < 6.95) phaseName = 'Waxing Crescent';
  else if (age < 8.1) phaseName = 'First Quarter';
  else if (age < 13.8) phaseName = 'Waxing Gibbous';
  else if (age < 15.8) phaseName = 'Full Moon';
  else if (age < 21.3) phaseName = 'Waning Gibbous';
  else if (age < 22.9) phaseName = 'Third Quarter';
  else if (age < 28.3) phaseName = 'Waning Crescent';

  return {
    phaseName,
    illuminationPct: illumination,
    ageDays: Number(age.toFixed(1)),
    distanceKm: 384400,
    timestamp: date.toISOString(),
  };
}

spaceRouter.get('/flights', async (req, res) => {
  const lat = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
  const lon = req.query.lon !== undefined ? Number(req.query.lon) : undefined;

  const hasBox = lat !== undefined && lon !== undefined && !Number.isNaN(lat) && !Number.isNaN(lon);
  const cacheKey = hasBox ? `flights:${lat!.toFixed(0)}:${lon!.toFixed(0)}` : 'flights:global';

  try {
    const result = await getOrFetch(cacheKey, 90, async () => {
      let url = 'https://opensky-network.org/api/states/all';
      if (hasBox) {
        const lamin = Math.max(-85, lat! - 12).toFixed(2);
        const lamax = Math.min(85, lat! + 12).toFixed(2);
        const lomin = Math.max(-180, lon! - 15).toFixed(2);
        const lomax = Math.min(180, lon! + 15).toFixed(2);
        url += `?lamin=${lamin}&lomin=${lomin}&lamax=${lamax}&lomax=${lomax}`;
      }

      const r = await fetchWithTimeout(url, {}, 8500);
      if (!r.ok) {
        throw new Error(`OpenSky HTTP ${r.status}`);
      }
      const json = (await r.json()) as {
        time?: number;
        states?: Array<Array<string | number | boolean | null>>;
      };

      const states = json.states ?? [];
      const aircraft: LiveAircraft[] = [];
      const step = Math.max(1, Math.floor(states.length / 85));

      for (let i = 0; i < states.length && aircraft.length < 85; i += step) {
        const s = states[i];
        const sLon = s[5];
        const sLat = s[6];
        const onGround = Boolean(s[8]);
        if (typeof sLon !== 'number' || typeof sLat !== 'number' || onGround) continue;

        aircraft.push({
          icao24: String(s[0] ?? ''),
          callsign: String(s[1] ?? '').trim() || String(s[0] ?? 'AIRCRAFT').toUpperCase(),
          originCountry: String(s[2] ?? 'International'),
          lon: sLon,
          lat: sLat,
          altitudeM: Math.round(Number(s[7] ?? s[13] ?? 9500)),
          velocityMs: Math.round(Number(s[9] ?? 220)),
          heading: Math.round(Number(s[10] ?? 0)),
          source: 'OpenSky Network',
        });
      }

      return {
        timestamp: json.time ? new Date(json.time * 1000).toISOString() : new Date().toISOString(),
        totalVisible: states.length,
        aircraft,
      };
    });

    res.json(result);
  } catch (err) {
    res.json({
      data: {
        timestamp: new Date().toISOString(),
        totalVisible: 0,
        aircraft: [] as LiveAircraft[],
        notice: `OpenSky live feed unavailable (${err instanceof Error ? err.message : 'rate limited'}).`,
      },
      cached: false,
      stale: false,
      fetchedAt: new Date().toISOString(),
    });
  }
});

spaceRouter.get('/satellites', async (_req, res) => {
  try {
    const result = await getOrFetch('satellites:live', 45, async () => {
      const [issRes, celestrakRes] = await Promise.all([
        fetchWithTimeout('https://api.wheretheiss.at/v1/satellites/25544', {}, 6000).catch(() => null),
        fetchWithTimeout(
          'https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=json',
          {},
          7000
        ).catch(() => null),
      ]);

      const satellites: LiveSatellite[] = [];

      if (issRes && issRes.ok) {
        const iss = (await issRes.json()) as {
          latitude: number;
          longitude: number;
          altitude: number;
          velocity: number;
          visibility: string;
        };
        satellites.push({
          id: '25544',
          name: 'ISS (ZARYA)',
          operator: 'NASA / Roscosmos / ESA / JAXA / CSA',
          lat: Number(iss.latitude.toFixed(3)),
          lon: Number(iss.longitude.toFixed(3)),
          altitudeKm: Number(iss.altitude.toFixed(1)),
          velocityKmh: Math.round(iss.velocity),
          inclinationDeg: 51.6,
          visibility: iss.visibility || 'daylight',
          source: 'WhereTheISS / NORAD',
        });
      }

      if (celestrakRes && celestrakRes.ok) {
        const gpList = (await celestrakRes.json()) as Array<{
          OBJECT_NAME?: string;
          NORAD_CAT_ID?: number;
          INCLINATION?: number;
          MEAN_MOTION?: number;
          RA_OF_ASC_NODE?: number;
          MEAN_ANOMALY?: number;
        }>;
        const nowMin = Date.now() / 60000;
        for (const sat of gpList.slice(0, 12)) {
          const catId = String(sat.NORAD_CAT_ID ?? '');
          if (!sat.OBJECT_NAME || catId === '25544') continue;
          const inc = sat.INCLINATION ?? 53;
          const revPerDay = sat.MEAN_MOTION ?? 15.2;
          const phase = ((nowMin * revPerDay) / 1440) * Math.PI * 2 + ((sat.MEAN_ANOMALY ?? 0) * Math.PI) / 180;
          const raan = ((sat.RA_OF_ASC_NODE ?? 0) * Math.PI) / 180;
          const approxLat = Math.sin(phase) * inc;
          const approxLon = ((((raan + phase * 0.45) * 180) / Math.PI + 540) % 360) - 180;
          satellites.push({
            id: catId,
            name: sat.OBJECT_NAME.trim(),
            operator: 'CelesTrak NORAD Catalog',
            lat: Number(approxLat.toFixed(2)),
            lon: Number(approxLon.toFixed(2)),
            altitudeKm: Math.round(420 + (15.5 - Math.min(15.5, revPerDay)) * 180),
            velocityKmh: 27500,
            inclinationDeg: Number(inc.toFixed(1)),
            visibility: 'orbital',
            source: 'CelesTrak GP',
          });
        }
      }

      return { satellites };
    });

    res.json(result);
  } catch (err) {
    res.status(502).json({
      error: 'Unable to fetch satellite telemetry',
      detail: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

spaceRouter.get('/moon', (_req, res) => {
  res.json({
    data: {
      telemetry: computeMoonPhase(),
      sites: LUNAR_SITES,
    },
  });
});
