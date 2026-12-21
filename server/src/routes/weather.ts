import { Router } from 'express';
import { fetchWithTimeout, getOrFetch } from '../cache.js';

export const weatherRouter = Router();

const WMO_LABELS: Record<number, string> = {
  0: 'Clear Sky',
  1: 'Mainly Clear',
  2: 'Partly Cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Rime Fog',
  51: 'Light Drizzle',
  53: 'Moderate Drizzle',
  55: 'Dense Drizzle',
  61: 'Slight Rain',
  63: 'Moderate Rain',
  65: 'Heavy Rain',
  71: 'Slight Snow',
  73: 'Moderate Snow',
  75: 'Heavy Snow',
  80: 'Rain Showers',
  81: 'Moderate Showers',
  82: 'Violent Showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm + Hail',
  99: 'Severe Thunderstorm',
};

weatherRouter.get('/', async (req, res) => {
  const lat = Number(req.query.lat ?? 28.6139);
  const lon = Number(req.query.lon ?? 77.209);

  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    res.status(400).json({ error: 'Invalid lat/lon coordinates' });
    return;
  }

  const roundedLat = lat.toFixed(2);
  const roundedLon = lon.toFixed(2);
  const cacheKey = `weather:${roundedLat}:${roundedLon}`;

  try {
    const result = await getOrFetch(cacheKey, 600, async () => {
      const weatherUrl =
        `https://api.open-meteo.com/v1/forecast?latitude=${roundedLat}&longitude=${roundedLon}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,is_day` +
        `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=3&timezone=auto`;

      const aqiUrl =
        `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${roundedLat}&longitude=${roundedLon}` +
        `&current=us_aqi,pm2_5,pm10,ozone`;

      const openAqUrl =
        `https://api.openaq.org/v3/locations?coordinates=${roundedLat},${roundedLon}&radius=25000&limit=3`;

      const [weatherRes, aqiRes, openAqRes] = await Promise.all([
        fetchWithTimeout(weatherUrl, {}, 8000),
        fetchWithTimeout(aqiUrl, {}, 8000).catch(() => null),
        fetchWithTimeout(openAqUrl, {}, 5000).catch(() => null),
      ]);

      if (!weatherRes.ok) {
        throw new Error(`Open-Meteo HTTP ${weatherRes.status}`);
      }

      const weatherJson = (await weatherRes.json()) as {
        timezone?: string;
        current?: {
          temperature_2m: number;
          relative_humidity_2m: number;
          apparent_temperature: number;
          precipitation: number;
          weather_code: number;
          wind_speed_10m: number;
          wind_direction_10m: number;
          is_day: number;
        };
        daily?: {
          time: string[];
          temperature_2m_max: number[];
          temperature_2m_min: number[];
          precipitation_probability_max: number[];
        };
      };

      let aqi: { us_aqi?: number; pm2_5?: number; pm10?: number; ozone?: number } | null = null;
      if (aqiRes && aqiRes.ok) {
        const aqiJson = (await aqiRes.json()) as {
          current?: { us_aqi?: number; pm2_5?: number; pm10?: number; ozone?: number };
        };
        aqi = aqiJson.current ?? null;
      }

      let nearestStation: string | null = null;
      if (openAqRes && openAqRes.ok) {
        const aqJson = (await openAqRes.json()) as {
          results?: Array<{ name?: string; locality?: string }>;
        };
        const st = aqJson.results?.[0];
        if (st?.name) nearestStation = `${st.name}${st.locality ? `, ${st.locality}` : ''}`;
      }

      const code = weatherJson.current?.weather_code ?? 0;

      return {
        latitude: Number(roundedLat),
        longitude: Number(roundedLon),
        timezone: weatherJson.timezone ?? 'UTC',
        condition: WMO_LABELS[code] ?? 'Variable Sky',
        current: weatherJson.current ?? null,
        daily: weatherJson.daily ?? null,
        airQuality: aqi,
        provenance: {
          weatherSource: 'Open-Meteo (modelled forecast/reanalysis)',
          aqiSource: nearestStation ? `Open-Meteo AQI + OpenAQ station (${nearestStation})` : 'Open-Meteo CAMS atmospheric model',
          measuredAt: new Date().toISOString(),
        },
      };
    });

    res.json(result);
  } catch (err) {
    res.status(502).json({
      error: 'Unable to fetch live weather',
      detail: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});
