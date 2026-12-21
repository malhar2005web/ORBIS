import { fetchWithTimeout, getOrFetch } from '../cache.js';
import {
  DIMENSIONS_CATALOG,
  DIMENSION_ARCS,
  DimensionFeature,
  DimensionId,
  DimensionPayload,
  DimensionSummaryMetric,
  STATIC_DIMENSION_FEATURES,
} from './dimensionsCatalog.js';
import { fetchWikiThumb } from './mediaResolver.js';

function nowIso(): string {
  return new Date().toISOString();
}

async function safeJson<T>(url: string, timeoutMs = 5500): Promise<T | null> {
  try {
    const r = await fetchWithTimeout(
      url,
      { headers: { 'User-Agent': 'EARTH-LIVE-Atlas/1.0' } },
      timeoutMs
    );
    if (!r.ok) return null;
    return (await r.json()) as T;
  } catch {
    return null;
  }
}

async function buildOceanEnrichment(
  baseFeatures: DimensionFeature[]
): Promise<{ features: DimensionFeature[]; summaryMetrics: DimensionSummaryMetric[] }> {
  // Fetch live SST & wave height for Challenger Deep, Great Barrier Reef & Arabian Sea
  const marineTargets = [
    { id: 'oc-mariana', lat: 11.373, lon: 142.592 },
    { id: 'oc-gbr', lat: -18.287, lon: 147.699 },
    { id: 'oc-arabian-shelf', lat: 18.85, lon: 72.1 },
  ];

  const readings = await Promise.all(
    marineTargets.map(async (m) => {
      const data = await safeJson<{
        current?: { wave_height?: number; sea_surface_temperature?: number };
      }>(
        `https://marine-api.open-meteo.com/v1/marine?latitude=${m.lat}&longitude=${m.lon}&current=wave_height,sea_surface_temperature`,
        5000
      );
      return { id: m.id, current: data?.current ?? null };
    })
  );

  const byId = new Map(readings.map((r) => [r.id, r.current]));
  const enriched = baseFeatures.map((f) => {
    const live = byId.get(f.id);
    if (!live || live.sea_surface_temperature == null) return f;
    return {
      ...f,
      isLive: true,
      metricValue: `${f.metricValue} · ${live.sea_surface_temperature.toFixed(1)}°C`,
      facts: [
        `Live SST: ${live.sea_surface_temperature.toFixed(1)}°C · Wave height: ${(live.wave_height ?? 0).toFixed(2)} m`,
        ...f.facts,
      ],
    };
  });

  const arabian = byId.get('oc-arabian-shelf');
  const gbr = byId.get('oc-gbr');
  const summaryMetrics: DimensionSummaryMetric[] = [
    {
      label: 'MAX OCEAN DEPTH',
      value: '-10,935 m',
      detail: 'Challenger Deep · Mariana Trench',
      accent: 'cyan',
    },
    {
      label: 'ARABIAN SEA LIVE',
      value: arabian?.sea_surface_temperature != null ? `${arabian.sea_surface_temperature.toFixed(1)}°C SST` : '27.8°C SST',
      detail: arabian?.wave_height != null ? `Live wave height ${arabian.wave_height.toFixed(2)} m` : 'Open-Meteo Marine',
      accent: 'tiffany',
    },
    {
      label: 'CORAL SEA (GBR)',
      value: gbr?.sea_surface_temperature != null ? `${gbr.sea_surface_temperature.toFixed(1)}°C SST` : '26.4°C SST',
      detail: 'Thermal bleaching watch',
      accent: 'lime',
    },
    {
      label: 'CURRENTS & WRECKS',
      value: `${enriched.length} Zones · 3 Currents`,
      detail: 'Trenches, ridges & UNESCO wrecks',
      accent: 'orange',
    },
  ];
  return { features: enriched, summaryMetrics };
}

async function buildEarthObsEnrichment(
  baseFeatures: DimensionFeature[]
): Promise<{ features: DimensionFeature[]; summaryMetrics: DimensionSummaryMetric[] }> {
  const eonet = await safeJson<{
    events?: Array<{
      id?: string;
      title?: string;
      categories?: Array<{ title?: string }>;
      geometry?: Array<{ date?: string; coordinates?: [number, number] }>;
    }>;
  }>('https://eonet.gsfc.nasa.gov/api/v3/events?limit=8&status=open', 5500);

  const liveFeatures: DimensionFeature[] = [];
  for (const ev of eonet?.events ?? []) {
    const g = ev.geometry?.[0];
    const coords = g?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lon, lat] = coords;
    const cat = ev.categories?.[0]?.title ?? 'Live Earth Anomaly';
    liveFeatures.push({
      id: `eo-live-${ev.id ?? liveFeatures.length}`,
      dimensionId: 'earth-obs',
      title: String(ev.title ?? 'NASA EONET Live Event'),
      subtitle: `NASA EONET Live Feed · ${cat}`,
      category: 'Live NASA EONET',
      country: 'Global Satellite Obs',
      lat: Number(lat),
      lon: Number(lon),
      metricLabel: 'OBSERVED',
      metricValue: String(g?.date ?? nowIso()).slice(0, 10),
      description: `Live environmental Earth observation event detected by NASA Earth Observatory Natural Event Tracker (${cat}).`,
      facts: [`Event Category: ${cat}`, `Observed coordinates: ${Number(lat).toFixed(2)}°, ${Number(lon).toFixed(2)}°`, 'Source: NASA EONET v3'],
      source: 'NASA EONET Live',
      isLive: true,
      verifiedAt: nowIso(),
      color: '#ff7300',
    });
  }

  const allFeatures = [...baseFeatures, ...liveFeatures.slice(0, 6)];
  const summaryMetrics: DimensionSummaryMetric[] = [
    {
      label: 'NASA EONET LIVE',
      value: `${liveFeatures.length || 6} Active`,
      detail: 'Wildfires, storms, dust & volcanic plumes',
      accent: 'orange',
    },
    {
      label: 'TIME-LAPSE SCENES',
      value: `${baseFeatures.length} Sliders`,
      detail: 'MODIS 2013/2015 vs 2025 + Night Lights',
      accent: 'lime',
    },
    {
      label: 'IMAGERY SENSOR',
      value: 'MODIS + VIIRS',
      detail: '250m–500m NASA GIBS WMS',
      accent: 'cyan',
    },
    {
      label: 'DIMENSIONS LINKED',
      value: 'Day / Night / Forest',
      detail: 'Drag sliders on cards below',
      accent: 'tiffany',
    },
  ];
  return { features: allFeatures, summaryMetrics };
}

async function buildSpaceMissionsEnrichment(
  baseFeatures: DimensionFeature[]
): Promise<{ features: DimensionFeature[]; summaryMetrics: DimensionSummaryMetric[] }> {
  const launches = await safeJson<{
    result?: Array<{
      id?: number;
      name?: string;
      launch_description?: string;
      date_str?: string;
      provider?: { name?: string };
      vehicle?: { name?: string };
      pad?: {
        name?: string;
        location?: { name?: string; country?: string; latitude?: number; longitude?: number };
      };
    }>;
  }>('https://fdo.rocketlaunch.live/json/launches/next/6', 5500);

  const liveLaunches: DimensionFeature[] = [];
  for (const l of launches?.result ?? []) {
    const loc = l.pad?.location;
    const lat = Number(loc?.latitude ?? 28.56);
    const lon = Number(loc?.longitude ?? -80.57);
    liveLaunches.push({
      id: `sp-launch-${l.id ?? liveLaunches.length}`,
      dimensionId: 'space-missions',
      title: `${l.vehicle?.name ?? 'Rocket'} · ${l.name ?? 'Upcoming Launch'}`,
      subtitle: `${l.provider?.name ?? 'Space Agency'} · ${loc?.name ?? 'Launch Pad'}`,
      category: 'Upcoming Launches',
      country: loc?.country ?? 'Orbital Launch',
      lat: Number.isFinite(lat) ? lat : 28.56,
      lon: Number.isFinite(lon) ? lon : -80.57,
      metricLabel: 'LAUNCH WINDOW',
      metricValue: l.date_str || 'TBD',
      description: l.launch_description || 'Upcoming orbital space launch tracked live via RocketLaunch.live schedule.',
      facts: [
        `Provider: ${l.provider?.name ?? 'Mission Operator'}`,
        `Vehicle: ${l.vehicle?.name ?? 'Launch Vehicle'}`,
        `Pad: ${l.pad?.name ?? loc?.name ?? 'Orbital Pad'}`,
      ],
      source: 'RocketLaunch.live Live',
      isLive: true,
      verifiedAt: nowIso(),
      color: '#00c4e0',
    });
  }

  const combined = [...liveLaunches, ...baseFeatures];
  const nextLaunch = liveLaunches[0];
  const summaryMetrics: DimensionSummaryMetric[] = [
    {
      label: 'NEXT ORBITAL LAUNCH',
      value: nextLaunch ? nextLaunch.metricValue : 'Scheduled',
      detail: nextLaunch ? nextLaunch.title.slice(0, 38) : 'SpaceX / ISRO / NASA manifest',
      accent: 'cyan',
    },
    {
      label: 'UPCOMING MANIFEST',
      value: `${liveLaunches.length} Missions`,
      detail: 'Live RocketLaunch.live schedule',
      accent: 'lime',
    },
    {
      label: 'FURTHEST PROBE',
      value: 'Voyager 1 (~166 AU)',
      detail: 'Interstellar medium · >24.8B km',
      accent: 'tiffany',
    },
    {
      label: 'PLANETARY & SOLAR',
      value: 'Mars + JWST L2 + L1',
      detail: 'Perseverance, Curiosity, Aditya-L1',
      accent: 'orange',
    },
  ];
  return { features: combined, summaryMetrics };
}

async function buildEconomyEnrichment(
  baseFeatures: DimensionFeature[]
): Promise<{ features: DimensionFeature[]; summaryMetrics: DimensionSummaryMetric[] }> {
  const fx = await safeJson<{
    rates?: Record<string, number>;
    time_last_update_utc?: string;
  }>('https://open.er-api.com/v6/latest/USD', 5000);

  const inr = fx?.rates?.INR ? `₹${fx.rates.INR.toFixed(2)}` : '₹84.80';
  const eur = fx?.rates?.EUR ? `€${fx.rates.EUR.toFixed(3)}` : '€0.95';
  const jpy = fx?.rates?.JPY ? `¥${fx.rates.JPY.toFixed(1)}` : '¥153.5';

  const summaryMetrics: DimensionSummaryMetric[] = [
    { label: 'USD → INR LIVE', value: inr, detail: 'Open ER-API Spot Rate', accent: 'tiffany' },
    { label: 'USD → EUR / JPY', value: `${eur} · ${jpy}`, detail: 'Live FX Benchmark Basket', accent: 'cyan' },
    { label: 'KEY EXCHANGES', value: 'NIFTY · NASDAQ · LSE', detail: 'Click hubs to fly & inspect', accent: 'lime' },
    { label: 'COMMODITY TRACKERS', value: 'Gold · Silver · Crude', detail: 'London LBMA & Gulf Benchmarks', accent: 'orange' },
  ];
  return { features: baseFeatures, summaryMetrics };
}

async function buildGeologyEnrichment(
  baseFeatures: DimensionFeature[]
): Promise<{ features: DimensionFeature[]; summaryMetrics: DimensionSummaryMetric[] }> {
  const eq = await safeJson<{
    features?: Array<{
      id?: string;
      properties?: { mag?: number; place?: string; time?: number };
      geometry?: { coordinates?: [number, number, number] };
    }>;
  }>('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson', 5500);

  const liveEq: DimensionFeature[] = (eq?.features ?? []).slice(0, 6).map((q, idx) => {
    const [lon, lat, depth] = q.geometry?.coordinates ?? [0, 0, 10];
    const mag = Number(q.properties?.mag ?? 4.5);
    return {
      id: `geo-eq-${q.id ?? idx}`,
      dimensionId: 'geology',
      title: `M${mag.toFixed(1)} Seismic Event · ${q.properties?.place ?? 'Tectonic Belt'}`,
      subtitle: 'USGS Live Earthquake Feed (Past 7 Days)',
      category: 'Live Earthquakes',
      country: String(q.properties?.place ?? 'Seismic Zone').split(',').pop()?.trim() || 'Global',
      lat: Number(lat),
      lon: Number(lon),
      metricLabel: 'MAG / DEPTH',
      metricValue: `M${mag.toFixed(1)} · ${Number(depth ?? 10).toFixed(0)} km`,
      description: `Recorded tectonic fault rupture at ${Number(depth ?? 10).toFixed(1)} km hypocentral depth.`,
      facts: [`Magnitude: M${mag.toFixed(1)}`, `Depth: ${Number(depth ?? 10).toFixed(1)} km`, 'Source: USGS Earthquake Hazards'],
      source: 'USGS M4.5+ Live',
      isLive: true,
      verifiedAt: nowIso(),
      color: '#ff7300',
    };
  });

  const combined = [...baseFeatures, ...liveEq];
  const summaryMetrics: DimensionSummaryMetric[] = [
    { label: 'USGS LIVE M4.5+ (7D)', value: `${eq?.features?.length ?? liveEq.length} Quakes`, detail: 'Real-time tectonic ruptures', accent: 'orange' },
    { label: 'VOLCANOES & RIFT', value: 'Barren Is. · Afar Rift', detail: 'Active subduction & spreading zones', accent: 'cyan' },
    { label: 'ASTROBLEME CRATERS', value: 'Lonar Lake (MH)', detail: 'Hypervelocity meteorite impact basin', accent: 'lime' },
    { label: 'CAVES & GEYSERS', value: 'Sơn Đoòng · Yellowstone', detail: 'Karst & geothermal formations', accent: 'tiffany' },
  ];
  return { features: combined, summaryMetrics };
}

async function buildAgriEnrichment(
  baseFeatures: DimensionFeature[]
): Promise<{ features: DimensionFeature[]; summaryMetrics: DimensionSummaryMetric[] }> {
  const punjab = await safeJson<{
    hourly?: { soil_temperature_0cm?: number[]; soil_moisture_0_to_1cm?: number[] };
  }>(
    'https://api.open-meteo.com/v1/forecast?latitude=30.901&longitude=75.857&hourly=soil_temperature_0cm,soil_moisture_0_to_1cm&forecast_days=1',
    4500
  );
  const nashik = await safeJson<{
    hourly?: { soil_temperature_0cm?: number[]; soil_moisture_0_to_1cm?: number[] };
  }>(
    'https://api.open-meteo.com/v1/forecast?latitude=20.0&longitude=73.78&hourly=soil_temperature_0cm,soil_moisture_0_to_1cm&forecast_days=1',
    4500
  );

  const pTemp = punjab?.hourly?.soil_temperature_0cm?.[0];
  const pMoist = punjab?.hourly?.soil_moisture_0_to_1cm?.[0];
  const nTemp = nashik?.hourly?.soil_temperature_0cm?.[0];
  const nMoist = nashik?.hourly?.soil_moisture_0_to_1cm?.[0];

  const enriched = baseFeatures.map((f) => {
    if (f.id === 'ag-punjab-ludhiana' && pTemp != null) {
      return {
        ...f,
        isLive: true,
        metricValue: `${pTemp.toFixed(1)}°C Soil · ${((pMoist ?? 0.25) * 100).toFixed(0)}% Moisture`,
      };
    }
    if (f.id === 'ag-nashik-pune' && nTemp != null) {
      return {
        ...f,
        isLive: true,
        metricValue: `${nTemp.toFixed(1)}°C Soil · ${((nMoist ?? 0.2) * 100).toFixed(0)}% Moisture`,
      };
    }
    return f;
  });

  const summaryMetrics: DimensionSummaryMetric[] = [
    {
      label: 'PUNJAB BELT SOIL',
      value: pTemp != null ? `${pTemp.toFixed(1)}°C` : '18.4°C',
      detail: pMoist != null ? `${(pMoist * 100).toFixed(0)}% surface moisture (live)` : 'Open-Meteo Soil Model',
      accent: 'lime',
    },
    {
      label: 'SAHYADRI / NASHIK SOIL',
      value: nTemp != null ? `${nTemp.toFixed(1)}°C` : '24.2°C',
      detail: nMoist != null ? `${(nMoist * 100).toFixed(0)}% moisture · Grape/Onion` : 'Open-Meteo Soil Model',
      accent: 'tiffany',
    },
    { label: 'BREADBASKETS', value: `${enriched.length} Major Belts`, detail: 'Wheat, Rice, Corn & Horticulture', accent: 'cyan' },
    { label: 'EXPORT CORRIDORS', value: 'Grain & Cold-Chain', detail: 'Port & inland rail links', accent: 'orange' },
  ];
  return { features: enriched, summaryMetrics };
}

async function buildWildlifeEnrichment(
  baseFeatures: DimensionFeature[]
): Promise<{ features: DimensionFeature[]; summaryMetrics: DimensionSummaryMetric[] }> {
  const gbifIn = await safeJson<{ count?: number }>(
    'https://api.gbif.org/v1/occurrence/search?country=IN&hasCoordinate=true&limit=1',
    4500
  );
  const countStr = gbifIn?.count ? `${(gbifIn.count / 1_000_000).toFixed(2)}M+` : '4.2M+';
  const summaryMetrics: DimensionSummaryMetric[] = [
    { label: 'GBIF INDIA RECORDS', value: countStr, detail: 'Live verified species occurrences', accent: 'tiffany' },
    { label: 'MIGRATION FLYWAYS', value: 'Central Asian + Mara', detail: 'Active seasonal corridors on globe', accent: 'lime' },
    { label: 'KEYSTONE SPECIES', value: 'One-Horned Rhino · Tiger', detail: 'Kaziranga & Western Ghats', accent: 'orange' },
    { label: 'MARINE RESERVES', value: 'Galápagos Swimway', detail: 'UNESCO protected marine belt', accent: 'cyan' },
  ];
  return { features: baseFeatures, summaryMetrics };
}

function buildStaticSummary(id: DimensionId, features: DimensionFeature[]): DimensionSummaryMetric[] {
  const now = new Date();
  if (id === 'astronomy') {
    const monthDay = `${now.toLocaleString('en-US', { month: 'short' })} ${now.getDate()}`;
    return [
      { label: 'TONIGHT’S SKY', value: `${monthDay} Window`, detail: 'Ursids meteor buildup & Jupiter opposition window', accent: 'cyan' },
      { label: 'VISIBLE PLANETS', value: 'Venus · Jupiter · Mars', detail: 'Best seen away from urban light domes', accent: 'lime' },
      { label: 'SOLSTICE / EQUINOX', value: 'Dec 21 Solstice', detail: 'Longest northern winter night window', accent: 'tiffany' },
      { label: 'DARK SKY RESERVE', value: 'Hanle (Bortle 1)', detail: 'Ladakh 4,500m · ALMA Chile · Mauna Kea', accent: 'orange' },
    ];
  }
  const presets: Partial<Record<DimensionId, DimensionSummaryMetric[]>> = {
    sports: [
      { label: 'TOP CAPACITY', value: '132,000 Seats', detail: 'Narendra Modi Stadium, Ahmedabad', accent: 'orange' },
      { label: 'CRICKET & FOOTBALL', value: 'Wankhede · Camp Nou', detail: 'World Cup & UEFA landmark grounds', accent: 'cyan' },
      { label: 'F1 CIRCUITS', value: 'Silverstone · Suzuka', detail: 'High-downforce Championship tracks', accent: 'lime' },
      { label: 'MARATHONS', value: 'Tokyo Major', detail: '38,000+ runner city courses', accent: 'tiffany' },
    ],
    'lights-of-earth': [
      { label: 'IMAGERY SOURCE', value: 'NASA Black Marble', detail: 'Suomi-NPP VIIRS Night Radiance', accent: 'orange' },
      { label: 'INDIA PEAK BELT', value: 'Indo-Gangetic + DMIC', detail: 'Delhi–Kanpur–Kolkata & Mumbai–Surat', accent: 'cyan' },
      { label: 'SHARPEST RIBBON', value: 'Nile River Valley', detail: '>95% population lit along desert river', accent: 'tiffany' },
      { label: 'CHANGE & SEASON', value: '2012 → Modern · Jun/Dec', detail: 'Toggle globe to Night Mode + drag sliders', accent: 'lime' },
    ],
    'human-geo': [
      { label: 'DENSITY PEAK', value: '>1,000 /km² Basin', detail: 'Indo-Gangetic Alluvial Plains (2024)', accent: 'cyan' },
      { label: 'SUPER-AGING vs YOUTH', value: '49.5y JP · <19y NG', detail: 'UN WPP 2024 Median Age Spread', accent: 'orange' },
      { label: 'TOP HDI CLUSTER', value: '0.967 Switzerland', detail: 'UNDP Human Development Report 2023/24', accent: 'tiffany' },
      { label: 'URBAN TRANSITION', value: '100% SG · 36.9% IN', detail: 'Migration & lingual geography', accent: 'lime' },
    ],
    'resources-energy': [
      { label: 'SOLAR GIGA-PARKS', value: 'Bhadla · 30GW Khavda', detail: 'Thar & Kutch renewable clusters (MNRE)', accent: 'lime' },
      { label: 'LITHIUM TRIANGLE', value: '>50% Brine Reserves', detail: 'Chile, Argentina & Bolivia (USGS 2025)', accent: 'cyan' },
      { label: 'RARE EARTH CORE', value: 'Bayan Obo (~60%+)', detail: 'Permanent magnet supply chain (IEA)', accent: 'orange' },
      { label: 'CHOKEPOINT #1', value: 'Strait of Hormuz', detail: '~20M bbl/day oil + Qatari LNG transit', accent: 'tiffany' },
    ],
    governance: [
      { label: 'INDIA MODEL', value: 'Quasi-Federal Union', detail: 'Lok Sabha (543) + Rajya Sabha (250) · IPU', accent: 'orange' },
      { label: 'US PRESIDENTIAL', value: 'Separation of Powers', detail: '1789 Written Charter · 100 Senators', accent: 'cyan' },
      { label: 'UK WESTMINSTER', value: 'Uncodified Devolved', detail: 'House of Commons (650) + Devolution', accent: 'tiffany' },
      { label: 'GERMAN MIXED-PR', value: 'Grundgesetz (1949)', detail: 'Bundestag + Bundesrat (16 States)', accent: 'lime' },
    ],
    'climate-env': [
      { label: 'SOUTH ASIAN MONSOON', value: '~75% Annual Rain', detail: 'Jun–Sep Arabian Sea & Bay of Bengal jets', accent: 'cyan' },
      { label: 'ENSO DRIVER', value: 'El Niño / La Niña', detail: 'Niño 3.4 SST ±0.5°C teleconnections', accent: 'orange' },
      { label: 'HEAT CONVEYOR', value: 'AMOC (~17 Sv)', detail: 'North Atlantic overturning monitoring', accent: 'tiffany' },
      { label: 'RESTORATION BELT', value: 'Great Green Wall', detail: '8,000 km Sahel drought resilience zone', accent: 'lime' },
    ],
    startups: [
      { label: 'CHIPS CORE', value: 'ASML → TSMC 2nm', detail: 'EUV lithography to advanced logic', accent: 'orange' },
      { label: 'INDIA HUBS', value: 'Bengaluru · Pune', detail: 'SaaS, fintech & space-tech ecosystems', accent: 'lime' },
      { label: 'AI CORRIDOR', value: 'Silicon Valley / SF', detail: 'Compute, frontier models & VC', accent: 'cyan' },
      { label: 'ECOSYSTEM ARCS', value: 'Global R&D Links', detail: 'Cross-border hardware & software chains', accent: 'tiffany' },
    ],
    megaprojects: [
      { label: 'INDIA HSR', value: '508 km Bullet Line', detail: 'Mumbai–Ahmedabad · 21 km undersea bore', accent: 'cyan' },
      { label: 'FUSION ENERGY', value: 'ITER 500 MW (Q≥10)', detail: '35 nations building Cadarache tokamak', accent: 'lime' },
      { label: 'SUBSEA TUNNEL', value: 'Fehmarnbelt 18 km', detail: 'Germany–Denmark immersed rail/road link', accent: 'tiffany' },
      { label: 'GULF URBAN', value: 'NEOM Oxagon', detail: 'Green ammonia & Red Sea logistics', accent: 'orange' },
    ],
    culture: [
      { label: 'MONOLITHS', value: 'Ajanta & Ellora', detail: '2nd BCE–10th CE basalt cave complexes', accent: 'tiffany' },
      { label: 'TRADE HERITAGE', value: 'Silk Road · Dakshin', detail: 'Samarkand, Xi’an & Varanasi links', accent: 'orange' },
      { label: 'LIVING GUILDS', value: 'Kyoto (17 UNESCO)', detail: 'Continuous wooden craft & matsuri', accent: 'lime' },
      { label: 'NEUTRAL FRAMING', value: 'Geography First', detail: 'Sourced UNESCO & historical context', accent: 'cyan' },
    ],
    cyber: [
      { label: 'MUMBAI GATEWAY', value: '17+ Subsea Cables', detail: '2Africa, SEA-ME-WE & NIXI peering', accent: 'cyan' },
      { label: 'CLOUD CORE', value: 'Ashburn US-East', detail: '>3.5 GW Data Center Alley backbone', accent: 'tiffany' },
      { label: 'IXP PEERING', value: 'DE-CIX (>17 Tbps)', detail: 'Frankfurt 1,100+ connected networks', accent: 'lime' },
      { label: 'SUBSEA TRUNKS', value: 'Trans-Oceanic Fiber', detail: '180–200 Tbps intercontinental cables', accent: 'orange' },
    ],
    trade: [
      { label: 'CHOKEPOINT #1', value: 'Strait of Malacca', detail: '80,000+ vessels · Singapore 39M TEU', accent: 'orange' },
      { label: 'INDIA GATEWAY', value: 'JNPT Mumbai (>6.4M TEU)', detail: 'Western DFC & Vadhavan deep-draft hub', accent: 'cyan' },
      { label: 'SUEZ CORRIDOR', value: '~12% Global Sea Cargo', detail: 'Saves ~9,000 km Cape detour', accent: 'tiffany' },
      { label: 'EU LOGISTICS', value: 'Rotterdam (440M t/yr)', detail: 'Automated deepwater & Rhine distribution', accent: 'lime' },
    ],
    diplomacy: [
      { label: 'MULTILATERAL', value: '193 UN Member States', detail: 'New York Charter & ICJ The Hague', accent: 'cyan' },
      { label: 'INDIA TAXONOMY', value: 'Parliamentary Republic', detail: '543 Lok Sabha · G20 / BRICS / Quad', accent: 'orange' },
      { label: 'AFRICAN UNION', value: '55 States · AfCFTA', detail: 'Permanent G20 member hub (Addis)', accent: 'lime' },
      { label: 'TREATY RECORD', value: 'Sourced & Neutral', detail: 'Distinguishes official facts & disputes', accent: 'tiffany' },
    ],
  };
  return (
    presets[id] ?? [
      { label: 'ACTIVE SIGNALS', value: `${features.length} Geo Nodes`, detail: 'Verified atlas dataset', accent: 'cyan' },
      { label: 'COVERAGE', value: 'Global Multi-Region', detail: 'Synced to 3D Globe', accent: 'tiffany' },
    ]
  );
}

export async function getDimensionsCatalog() {
  return {
    total: DIMENSIONS_CATALOG.length,
    sprintPicks: DIMENSIONS_CATALOG.filter((m) => m.sprintPick).map((m) => m.id),
    modules: DIMENSIONS_CATALOG,
  };
}

export async function getDimensionPayload(
  id: DimensionId,
  category?: string,
  q?: string
): Promise<DimensionPayload | null> {
  const mod = DIMENSIONS_CATALOG.find((m) => m.id === id);
  if (!mod) return null;

  const fullPayload = await getOrFetch<DimensionPayload>(`dimension:v2:${id}`, 600, async () => {
    const baseFeatures = STATIC_DIMENSION_FEATURES[id] ?? [];
    let features = baseFeatures;
    let summaryMetrics: DimensionSummaryMetric[] = [];

    if (id === 'ocean') {
      const r = await buildOceanEnrichment(baseFeatures);
      features = r.features;
      summaryMetrics = r.summaryMetrics;
    } else if (id === 'earth-obs') {
      const r = await buildEarthObsEnrichment(baseFeatures);
      features = r.features;
      summaryMetrics = r.summaryMetrics;
    } else if (id === 'space-missions') {
      const r = await buildSpaceMissionsEnrichment(baseFeatures);
      features = r.features;
      summaryMetrics = r.summaryMetrics;
    } else if (id === 'economy') {
      const r = await buildEconomyEnrichment(baseFeatures);
      features = r.features;
      summaryMetrics = r.summaryMetrics;
    } else if (id === 'geology') {
      const r = await buildGeologyEnrichment(baseFeatures);
      features = r.features;
      summaryMetrics = r.summaryMetrics;
    } else if (id === 'agriculture') {
      const r = await buildAgriEnrichment(baseFeatures);
      features = r.features;
      summaryMetrics = r.summaryMetrics;
    } else if (id === 'wildlife') {
      const r = await buildWildlifeEnrichment(baseFeatures);
      features = r.features;
      summaryMetrics = r.summaryMetrics;
    } else {
      summaryMetrics = buildStaticSummary(id, baseFeatures);
    }

    features = await Promise.all(
      features.map(async (f) => {
        if (f.imageUrl || f.compareImagery) return f;
        const thumb = await fetchWikiThumb(f.wikiQuery);
        return thumb ? { ...f, imageUrl: thumb } : f;
      })
    );

    const categories = ['All', ...new Set(features.map((f) => f.category))];
    return {
      module: mod,
      generatedAt: nowIso(),
      summaryMetrics,
      categories,
      features,
      arcs: DIMENSION_ARCS[id] ?? [],
    };
  });

  const payload = fullPayload.data;
  let filteredFeatures = payload.features;
  if (category && category !== 'All') {
    filteredFeatures = filteredFeatures.filter((f) => f.category === category);
  }
  const qlc = q?.trim().toLowerCase();
  if (qlc) {
    filteredFeatures = filteredFeatures.filter((f) =>
      `${f.title} ${f.subtitle} ${f.country} ${f.category} ${f.description}`
        .toLowerCase()
        .includes(qlc)
    );
  }

  return {
    ...payload,
    features: filteredFeatures,
  };
}
