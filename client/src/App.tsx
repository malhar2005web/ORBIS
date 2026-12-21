import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArcadeDrawer, GlobeArcadeVisuals } from './components/ArcadeDrawer';
import { CompareModal } from './components/CompareModal';
import { ContextSelection, DetailContextModal } from './components/DetailContextModal';
import { DimensionsDrawer } from './components/DimensionsDrawer';
import { LayerDock } from './components/LayerDock';
import { LocationPanel } from './components/LocationPanel';
import { RadioPlayer } from './components/RadioPlayer';
import { TopBar } from './components/TopBar';
import { VoiceCopilot } from './components/VoiceCopilot';
import { KnowledgeStudioTab, WorldKnowledgeModal } from './components/WorldKnowledgeModal';
import { YourWorldDrawer } from './components/YourWorldDrawer';
import { ZodiacModal } from './components/ZodiacModal';
import { resolveIso2 } from './data/locations';
import { getDailyHoroscope } from './data/zodiac';
import { useVoiceNarrator } from './hooks/useVoiceNarrator';
import { GlobeCanvas } from './three/GlobeCanvas';
import {
  CachedEnvelope,
  DimensionArc,
  DimensionFeature,
  DimensionId,
  EconomicIndicators,
  EraStop,
  ExploreDossier,
  GlobalEvent,
  GlobeMode,
  HistoricalEmpireEra,
  InfrastructureNetwork,
  LandmarkPin,
  LayerId,
  LiveAircraft,
  LiveSatellite,
  LunarSite,
  MoonTelemetry,
  NewsCategory,
  NewsPayload,
  NewsScope,
  NightLightsDataset,
  RadioStation,
  SelectedLocation,
  StoryArc,
  Timespan,
  WeatherPayload,
  WorldBriefingPayload,
  YourWorldTab,
} from './types/atlas';

gsap.registerPlugin(useGSAP);

const DEFAULT_ERA_STOPS: EraStop[] = [
  { year: 2026, label: '2026', eraTitle: 'Modern Era', summary: 'Contemporary nation-states' },
  { year: 1947, label: '1947', eraTitle: 'Mid-20th Century', summary: 'Post-WWII & independence transitions' },
  { year: 1850, label: '1850', eraTitle: '19th Century Empires', summary: 'Imperial treaties & pre-1857 South Asia' },
  { year: 1674, label: '1674', eraTitle: 'Early Modern Empires', summary: 'Maratha, Qing, Mughal, Tokugawa & Ottoman' },
  { year: -300, label: '300 BCE', eraTitle: 'Classical Antiquity', summary: 'Mauryan, Qin & Hellenistic eras' },
];

function getInitialMoonFraction(date = new Date()): number {
  const ref = Date.UTC(2000, 0, 6, 18, 14, 0);
  const synodicMonth = 29.53058867;
  const daysSince = (date.getTime() - ref) / 86400000;
  const age = ((daysSince % synodicMonth) + synodicMonth) % synodicMonth;
  return age / synodicMonth;
}

export function App() {
  const rootRef = useRef<HTMLDivElement>(null);

  const [globeMode, setGlobeMode] = useState<GlobeMode>(() => {
    const sp = new URLSearchParams(window.location.search);
    return sp.get('mode') === 'moon' ? 'moon' : 'earth';
  });
  const [moonPhaseFraction, setMoonPhaseFraction] = useState<number>(() => getInitialMoonFraction());
  const [layers, setLayers] = useState<Record<LayerId, boolean>>({
    news: true,
    radio: true,
    weather: true,
    disasters: true,
    pulse: true,
    arcs: true,
    flights: true,
    satellites: true,
    infrastructure: false,
    history: true,
    travel: true,
  });

  const [timespan, setTimespan] = useState<Timespan>(() => {
    const sp = new URLSearchParams(window.location.search);
    const s = sp.get('span');
    return s === '7d' || s === '30d' ? s : '24h';
  });
  const [eraYear, setEraYear] = useState<number>(() => {
    const sp = new URLSearchParams(window.location.search);
    const e = Number(sp.get('era'));
    return Number.isFinite(e) && e !== 0 ? e : 2026;
  });
  const [autoRotate, setAutoRotate] = useState(() => !new URLSearchParams(window.location.search).has('loc'));
  const [compareOpen, setCompareOpen] = useState(false);
  const [arcadeOpen, setArcadeOpen] = useState(false);
  const [yourWorldOpen, setYourWorldOpen] = useState(false);
  const [yourWorldTab, setYourWorldTab] = useState<YourWorldTab>('my-day');
  const [dimensionsOpen, setDimensionsOpen] = useState(false);
  const [activeDimension, setActiveDimension] = useState<DimensionId>('ocean');
  const [dimensionFeatures, setDimensionFeatures] = useState<DimensionFeature[]>([]);
  const [dimensionArcs, setDimensionArcs] = useState<DimensionArc[]>([]);
  const [selectedDimensionFeatureId, setSelectedDimensionFeatureId] = useState<string | null>(null);
  const [nightLightsMode, setNightLightsMode] = useState(false);
  const [nightLightsDataset, setNightLightsDataset] = useState<NightLightsDataset>('modern');
  const [knowledgeOpen, setKnowledgeOpen] = useState(false);
  const [knowledgeTab, setKnowledgeTab] = useState<KnowledgeStudioTab>('compare');
  const handleSyncDimensionOverlay = useCallback(
    (feats: DimensionFeature[], arcs: DimensionArc[]) => {
      setDimensionFeatures(feats);
      setDimensionArcs(arcs);
    },
    []
  );
  const [arcadeVisuals, setArcadeVisuals] = useState<GlobeArcadeVisuals>({
    highlightCountry: null,
    countryOverlays: [],
    river: null,
    riversOverlay: [],
    pin: null,
    focusTarget: null,
    eraYearOverride: null,
    hideHoverLabels: false,
    pickMode: false,
  });
  const [lastArcadePick, setLastArcadePick] = useState<{
    lat: number;
    lon: number;
    country: string;
    iso2: string;
    nearestCity?: string;
    seq: number;
  } | null>(null);
  const [zodiacOpen, setZodiacOpen] = useState(false);
  const [zodiacSignId, setZodiacSignId] = useState<string>(() => {
    try {
      return localStorage.getItem('earth_live_zodiac') || 'leo';
    } catch {
      return 'leo';
    }
  });

  const [selectedLocation, setSelectedLocation] = useState<SelectedLocation | null>(() => {
    const sp = new URLSearchParams(window.location.search);
    const loc = sp.get('loc');
    const country = sp.get('country');
    const lat = Number(sp.get('lat'));
    const lon = Number(sp.get('lon'));
    if (loc && country && Number.isFinite(lat) && Number.isFinite(lon)) {
      return {
        id: `shared-${loc.toLowerCase()}`,
        name: loc,
        country,
        iso2: sp.get('iso2') || resolveIso2(country),
        lat,
        lon,
        kind: (sp.get('kind') as SelectedLocation['kind']) || 'city',
      };
    }
    return null;
  });
  const [focusCoords, setFocusCoords] = useState<{ lat: number; lon: number; key: number } | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<GlobalEvent | null>(null);
  const [selectedLunarSite, setSelectedLunarSite] = useState<LunarSite | null>(null);
  const [contextSelection, setContextSelection] = useState<ContextSelection | null>(null);

  // Present: News & Radio
  const [category, setCategory] = useState<NewsCategory>('all');
  const [scope, setScope] = useState<NewsScope>('about');
  const [news, setNews] = useState<NewsPayload | null>(null);
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsError, setNewsError] = useState<string | null>(null);

  const [stations, setStations] = useState<RadioStation[]>([]);
  const [radioLoading, setRadioLoading] = useState(false);
  const [activeStation, setActiveStation] = useState<RadioStation | null>(null);

  // Environment, Economy, Past & Travel
  const [weather, setWeather] = useState<WeatherPayload | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [economy, setEconomy] = useState<EconomicIndicators | null>(null);
  const [dossier, setDossier] = useState<ExploreDossier | null>(null);
  const [dossierLoading, setDossierLoading] = useState(false);

  // Global Platform Feeds
  const [events, setEvents] = useState<GlobalEvent[]>([]);
  const [briefing, setBriefing] = useState<WorldBriefingPayload | null>(null);
  const [flights, setFlights] = useState<LiveAircraft[]>([]);
  const [satellites, setSatellites] = useState<LiveSatellite[]>([]);
  const [lunarSites, setLunarSites] = useState<LunarSite[]>([]);
  const [moonTelemetry, setMoonTelemetry] = useState<MoonTelemetry | null>(null);
  const [infrastructure, setInfrastructure] = useState<InfrastructureNetwork | null>(null);
  const [landmarks, setLandmarks] = useState<LandmarkPin[]>([]);
  const [eras, setEras] = useState<HistoricalEmpireEra[]>([]);
  const [voiceLoading, setVoiceLoading] = useState(false);

  const narrator = useVoiceNarrator();

  useGSAP(
    () => {
      gsap.from('.hud-item', {
        y: -10,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: rootRef }
  );

  // Load static + space/infrastructure platform feeds once
  useEffect(() => {
    fetch('/api/space/satellites')
      .then((r) => r.json())
      .then((env: CachedEnvelope<{ satellites: LiveSatellite[] }>) => {
        if (env.data?.satellites) setSatellites(env.data.satellites);
      })
      .catch(() => {});

    fetch('/api/space/moon')
      .then((r) => r.json())
      .then((res: { data?: { telemetry: MoonTelemetry; sites: LunarSite[] } }) => {
        if (res.data) {
          setMoonTelemetry(res.data.telemetry);
          setMoonPhaseFraction(res.data.telemetry.ageDays / 29.53);
          setLunarSites(res.data.sites);
          setSelectedLunarSite(res.data.sites[0] ?? null);
        }
      })
      .catch(() => {});

    fetch('/api/explore/infrastructure')
      .then((r) => r.json())
      .then((res: { data?: InfrastructureNetwork }) => {
        if (res.data) setInfrastructure(res.data);
      })
      .catch(() => {});

    fetch('/api/explore/eras')
      .then((r) => r.json())
      .then((res: { data?: HistoricalEmpireEra[] }) => {
        if (res.data) setEras(res.data);
      })
      .catch(() => {});

    fetch('/api/explore/landmarks')
      .then((r) => r.json())
      .then((res: { data?: LandmarkPin[] }) => {
        if (res.data) setLandmarks(res.data);
      })
      .catch(() => {});
  }, []);

  // Load OpenSky flights (global or focused sector)
  useEffect(() => {
    let cancelled = false;
    const url = selectedLocation
      ? `/api/space/flights?lat=${selectedLocation.lat}&lon=${selectedLocation.lon}`
      : '/api/space/flights';
    fetch(url)
      .then((r) => r.json())
      .then((env: CachedEnvelope<{ aircraft: LiveAircraft[] }>) => {
        if (!cancelled && env.data?.aircraft) setFlights(env.data.aircraft);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedLocation]);

  // Load live USGS & NASA EONET disaster events
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/events?timespan=${timespan}`)
      .then((r) => r.json())
      .then((env: CachedEnvelope<{ events: GlobalEvent[] }>) => {
        if (!cancelled && env.data?.events) setEvents(env.data.events);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [timespan]);

  // Load Global Briefing + Story Arcs for Mascot & Globe
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/briefing?timespan=${timespan}`)
      .then((r) => r.json())
      .then((env: CachedEnvelope<WorldBriefingPayload>) => {
        if (!cancelled && env.data) setBriefing(env.data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [timespan]);

  // Load News whenever location / filters change
  useEffect(() => {
    if (!selectedLocation) return;
    let cancelled = false;
    setNewsLoading(true);
    setNewsError(null);

    const qs = new URLSearchParams({
      country: selectedLocation.country,
      iso2: selectedLocation.iso2,
      category,
      timespan,
      scope,
      lat: String(selectedLocation.lat),
      lon: String(selectedLocation.lon),
    });
    if (selectedLocation.kind === 'city') qs.set('city', selectedLocation.name);

    fetch(`/api/news?${qs.toString()}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as CachedEnvelope<NewsPayload>;
      })
      .then((env) => {
        if (!cancelled) setNews(env.data);
      })
      .catch((err) => {
        if (!cancelled) setNewsError(err instanceof Error ? err.message : 'News load failed');
      })
      .finally(() => {
        if (!cancelled) setNewsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedLocation, category, scope, timespan]);

  // Load Radio, Weather, Economy & History/Travel Dossier
  useEffect(() => {
    if (!selectedLocation) return;
    let cancelled = false;

    setRadioLoading(true);
    fetch(
      `/api/radio?iso2=${encodeURIComponent(selectedLocation.iso2)}&country=${encodeURIComponent(selectedLocation.country)}&city=${encodeURIComponent(selectedLocation.name)}`
    )
      .then((r) => r.json())
      .then((env: CachedEnvelope<{ stations: RadioStation[] }>) => {
        if (!cancelled) setStations(env.data?.stations ?? []);
      })
      .catch(() => {
        if (!cancelled) setStations([]);
      })
      .finally(() => {
        if (!cancelled) setRadioLoading(false);
      });

    setWeatherLoading(true);
    fetch(`/api/weather?lat=${selectedLocation.lat}&lon=${selectedLocation.lon}`)
      .then((r) => r.json())
      .then((env: CachedEnvelope<WeatherPayload>) => {
        if (!cancelled) setWeather(env.data ?? null);
      })
      .catch(() => {
        if (!cancelled) setWeather(null);
      })
      .finally(() => {
        if (!cancelled) setWeatherLoading(false);
      });

    fetch(`/api/briefing/economy/${encodeURIComponent(selectedLocation.iso2)}`)
      .then((r) => r.json())
      .then((res: { data?: EconomicIndicators }) => {
        if (!cancelled) setEconomy(res.data ?? null);
      })
      .catch(() => {
        if (!cancelled) setEconomy(null);
      });

    setDossierLoading(true);
    const exQs = new URLSearchParams({
      country: selectedLocation.country,
      lat: String(selectedLocation.lat),
      lon: String(selectedLocation.lon),
    });
    if (selectedLocation.kind === 'city') exQs.set('city', selectedLocation.name);
    fetch(`/api/explore?${exQs.toString()}`)
      .then((r) => r.json())
      .then((env: CachedEnvelope<ExploreDossier>) => {
        if (!cancelled) setDossier(env.data ?? null);
      })
      .catch(() => {
        if (!cancelled) setDossier(null);
      })
      .finally(() => {
        if (!cancelled) setDossierLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedLocation]);

  const handleToggleLayer = useCallback((id: LayerId) => {
    setLayers((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const handleSelectLocation = useCallback((loc: SelectedLocation) => {
    setGlobeMode('earth');
    setSelectedEvent(null);
    setSelectedLocation(loc);
    setAutoRotate(false);
  }, []);

  const handleSelectEvent = useCallback((ev: GlobalEvent) => {
    setGlobeMode('earth');
    const countryGuess = ev.place.split(',').pop()?.trim() || 'World';
    setSelectedEvent(ev);
    setSelectedLocation({
      id: ev.id,
      name: ev.place,
      country: countryGuess,
      iso2: resolveIso2(countryGuess),
      lat: ev.lat,
      lon: ev.lon,
      kind: 'event',
    });
    setAutoRotate(false);
  }, []);

  const activeStoryArcs: StoryArc[] =
    selectedLocation && news?.storyArcs?.length ? news.storyArcs : briefing?.storyArcs ?? [];

  const activeEra =
    eras.find((e) => e.year === (arcadeVisuals.eraYearOverride ?? eraYear)) ?? null;
  const activeEraStops = dossier?.eraStops ?? DEFAULT_ERA_STOPS;

  const handleSelectZodiac = useCallback((id: string) => {
    setZodiacSignId(id);
    try {
      localStorage.setItem('earth_live_zodiac', id);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleAskVoice = useCallback(
    async (prompt: string) => {
      setVoiceLoading(true);
      const daily = getDailyHoroscope(zodiacSignId, moonTelemetry?.phaseName ?? 'Waxing Crescent');
      const weatherSummary = weather?.current
        ? `Temperature in ${selectedLocation?.name ?? 'selected location'} is ${weather.current.temperature_2m.toFixed(
            1
          )} degrees Celsius, ${weather.condition}, with US AQI ${weather.airQuality?.us_aqi ?? 'unavailable'}.`
        : undefined;
      const spaceSummary = `${flights.length} aircraft are tracked in this sector and ${satellites.length} satellites including the International Space Station.`;
      const moonSummary = moonTelemetry
        ? `Today's Moon is ${moonTelemetry.phaseName}, ${moonTelemetry.illuminationPct} percent illuminated.`
        : undefined;
      const zodiacSummary = `For ${daily.sign.name}: ${daily.dayRating}. ${daily.outlook} Today's color is ${daily.luckyColorName}, lucky number ${daily.luckyNumber}.`;

      try {
        const res = await fetch('/api/voice/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt,
            locationName: selectedLocation?.name,
            country: selectedLocation?.country,
            newsClusters: news?.eventClusters ?? [],
            historyMilestones: dossier?.history.milestones ?? [],
            historySites: dossier?.history.sites ?? [],
            travelAttractions: dossier?.travel.attractions ?? [],
            weatherSummary,
            spaceSummary,
            moonSummary,
            zodiacSummary,
            worldBriefingSummary: briefing
              ? briefing.sections.map((s) => `${s.region}: ${s.summary.replace(/\[\d+\]/g, '')}`).join(' ')
              : undefined,
          }),
        });
        const json = (await res.json()) as { data?: { title: string; speechText: string } };
        if (json.data?.speechText) {
          narrator.speak(json.data.speechText, json.data.title);
        }
      } catch {
        narrator.speak('Unable to reach the voice assistant service right now.', 'Voice Assistant');
      } finally {
        setVoiceLoading(false);
      }
    },
    [zodiacSignId, moonTelemetry, weather, selectedLocation, flights.length, satellites.length, news, dossier, narrator]
  );

  const handleMicToggle = useCallback(() => {
    if (narrator.listening) {
      narrator.stopListening();
      return;
    }
    const ok = narrator.startListening((transcript) => {
      void handleAskVoice(transcript);
    });
    if (!ok) {
      narrator.speak('Speech recognition is not supported in this browser; please type your question in the voice bar.', 'Mic Notice');
    }
  }, [narrator, handleAskVoice]);

  const handleSelectLandmark = useCallback((lm: LandmarkPin) => {
    setGlobeMode('earth');
    setAutoRotate(false);
    setFocusCoords({ lat: lm.lat, lon: lm.lon, key: Date.now() });
    setContextSelection({
      kind: lm.group === 'history' ? 'history' : 'travel',
      landmarkId: lm.id,
      title: lm.name,
      subtitle: `${lm.kind.toUpperCase()}${lm.year ? ` · ${lm.year}` : lm.rating ? ` · ★ ${lm.rating}` : ''} · ${lm.country}`,
      badge: lm.kind.toUpperCase(),
      localSummary: lm.description,
      hours: lm.hours ?? 'Check local municipal listings',
      feeNote: lm.feeNote ?? 'Verify attraction tickets locally',
      wikiQuery: lm.name,
      lat: lm.lat,
      lon: lm.lon,
    });
  }, []);

  const handleSelectFlight = useCallback((flight: LiveAircraft) => {
    setGlobeMode('earth');
    setAutoRotate(false);
    setFocusCoords({ lat: flight.lat, lon: flight.lon, key: Date.now() });
    setContextSelection({ kind: 'flight', flight });
  }, []);

  const handleSelectSatellite = useCallback((satellite: LiveSatellite) => {
    setGlobeMode('earth');
    setAutoRotate(false);
    setFocusCoords({ lat: satellite.lat, lon: satellite.lon, key: Date.now() });
    setContextSelection({ kind: 'satellite', satellite });
  }, []);

  const handleSelectPolity = useCallback(
    (polity: HistoricalEmpireEra['polities'][number], era: HistoricalEmpireEra) => {
      setGlobeMode('earth');
      setAutoRotate(false);
      setFocusCoords({ lat: polity.lat, lon: polity.lon, key: Date.now() });
      setContextSelection({
        kind: 'history',
        title: polity.name,
        subtitle: `${era.label} · ${polity.region}`,
        badge: `HISTORICAL BORDER · ${polity.dateRange ?? (era.year < 0 ? `${Math.abs(era.year)} BCE` : era.year)}`,
        localSummary: `${polity.summary} Source: ${polity.source ?? 'Academic Historical Atlas'} · Confidence: ${polity.confidenceLevel ?? 'Scholarly Estimate'}. (${era.disclaimer})`,
        wikiQuery: polity.name.replace(/\s*\(.*?\)\s*/g, '').trim(),
        lat: polity.lat,
        lon: polity.lon,
      });
    },
    []
  );

  const handleShareScene = useCallback(() => {
    const params = new URLSearchParams();
    params.set('mode', globeMode);
    params.set('span', timespan);
    params.set('era', String(eraYear));
    if (selectedLocation) {
      params.set('loc', selectedLocation.name);
      params.set('country', selectedLocation.country);
      params.set('iso2', selectedLocation.iso2);
      params.set('lat', selectedLocation.lat.toFixed(4));
      params.set('lon', selectedLocation.lon.toFixed(4));
      params.set('kind', selectedLocation.kind);
    }
    const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', `?${params.toString()}`);
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(shareUrl);
    }
  }, [globeMode, timespan, eraYear, selectedLocation]);

  return (
    <div ref={rootRef} style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      <GlobeCanvas
        globeMode={globeMode}
        onChangeGlobeMode={setGlobeMode}
        moonPhaseFraction={moonPhaseFraction}
        selectedLunarSite={selectedLunarSite}
        layers={layers}
        events={events}
        storyArcs={activeStoryArcs}
        flights={flights}
        satellites={satellites}
        infrastructure={infrastructure}
        landmarks={landmarks}
        lunarSites={lunarSites}
        activeEra={activeEra}
        selectedLocation={selectedLocation}
        focusCoords={focusCoords}
        onSelectLocation={handleSelectLocation}
        onSelectEvent={handleSelectEvent}
        onSelectLunarSite={setSelectedLunarSite}
        onSelectLandmark={handleSelectLandmark}
        onSelectFlight={handleSelectFlight}
        onSelectSatellite={handleSelectSatellite}
        onSelectPolity={handleSelectPolity}
        nightLightsMode={nightLightsMode}
        nightLightsDataset={nightLightsDataset}
        dimensionFeatures={dimensionFeatures}
        dimensionArcs={dimensionArcs}
        onSelectDimensionFeature={(feat) => {
          setSelectedDimensionFeatureId(feat.id);
          setActiveDimension(feat.dimensionId);
          setDimensionsOpen(true);
          setYourWorldOpen(false);
          setArcadeOpen(false);
          setAutoRotate(false);
          setFocusCoords({ lat: feat.lat, lon: feat.lon, key: Date.now() });
        }}
        arcadeHighlightCountry={arcadeVisuals.highlightCountry}
        arcadeCountryOverlays={arcadeVisuals.countryOverlays}
        arcadeRiver={arcadeVisuals.river}
        arcadeRiversOverlay={arcadeVisuals.riversOverlay}
        arcadePin={arcadeVisuals.pin}
        arcadeFocusTarget={arcadeVisuals.focusTarget}
        arcadeHideHoverLabels={arcadeVisuals.hideHoverLabels}
        arcadePickMode={arcadeVisuals.pickMode}
        onArcadeGlobePick={(pick) =>
          setLastArcadePick({ ...pick, seq: Date.now() })
        }
        autoRotate={autoRotate}
      />

      <TopBar
        timespan={timespan}
        onChangeTimespan={setTimespan}
        eraYear={eraYear}
        eraStops={activeEraStops}
        onChangeEraYear={(y) => {
          setGlobeMode('earth');
          setEraYear(y);
        }}
        onSelectLocation={handleSelectLocation}
        onOpenCompare={() => setCompareOpen(true)}
        onOpenYourWorld={() => {
          setGlobeMode('earth');
          setArcadeOpen(false);
          setDimensionsOpen(false);
          setYourWorldTab('my-day');
          setYourWorldOpen((o) => !o);
        }}
        onOpenDimensions={() => {
          setGlobeMode('earth');
          setArcadeOpen(false);
          setYourWorldOpen(false);
          setDimensionsOpen((o) => !o);
        }}
        onOpenKnowledgeStudio={() => {
          setGlobeMode('earth');
          setKnowledgeTab('compare');
          setKnowledgeOpen(true);
        }}
        nightLightsMode={nightLightsMode}
        onToggleNightLights={() => {
          setGlobeMode('earth');
          setNightLightsMode((n) => !n);
        }}
        onOpenArcade={() => {
          setGlobeMode('earth');
          setYourWorldOpen(false);
          setDimensionsOpen(false);
          setAutoRotate(false);
          setArcadeOpen((o) => !o);
        }}
        onOpenZodiac={() => setZodiacOpen(true)}
        onShareScene={handleShareScene}
        zodiacSignId={zodiacSignId}
        moonTelemetry={moonTelemetry}
        autoRotate={autoRotate}
        onToggleAutoRotate={() => setAutoRotate((r) => !r)}
        eventCount={events.length + flights.length + satellites.length}
      />

      {!arcadeOpen && !yourWorldOpen && !dimensionsOpen && (
        <LayerDock
          layers={layers}
          onToggleLayer={handleToggleLayer}
          onSelectLocation={handleSelectLocation}
          selectedId={selectedLocation?.id}
          globeMode={globeMode}
          onToggleGlobeMode={() => setGlobeMode((m) => (m === 'earth' ? 'moon' : 'earth'))}
          nightLightsMode={nightLightsMode}
          onToggleNightLights={() => {
            setGlobeMode('earth');
            setNightLightsMode((n) => !n);
          }}
          onOpenYourWorld={(tab) => {
            setGlobeMode('earth');
            setArcadeOpen(false);
            setDimensionsOpen(false);
            setYourWorldTab(tab);
            setYourWorldOpen(true);
          }}
          onOpenDimension={(dimId) => {
            setGlobeMode('earth');
            setArcadeOpen(false);
            setYourWorldOpen(false);
            setActiveDimension(dimId);
            if (dimId === 'lights-of-earth') {
              setNightLightsMode(true);
            }
            setDimensionsOpen(true);
          }}
          onOpenKnowledgeStudio={(tab) => {
            setGlobeMode('earth');
            setKnowledgeTab(tab);
            setKnowledgeOpen(true);
          }}
        />
      )}

      <DimensionsDrawer
        open={dimensionsOpen}
        activeDimension={activeDimension}
        selectedFeatureId={selectedDimensionFeatureId}
        nightLightsMode={nightLightsMode}
        nightLightsDataset={nightLightsDataset}
        onToggleNightLights={() => {
          setGlobeMode('earth');
          setNightLightsMode((n) => !n);
        }}
        onChangeNightLightsDataset={(ds) => {
          setGlobeMode('earth');
          setNightLightsMode(true);
          setNightLightsDataset(ds);
        }}
        onChangeDimension={(id) => {
          setSelectedDimensionFeatureId(null);
          setActiveDimension(id);
          if (id === 'lights-of-earth') {
            setGlobeMode('earth');
            setNightLightsMode(true);
          }
        }}
        onClose={() => {
          setDimensionsOpen(false);
          setDimensionFeatures([]);
          setDimensionArcs([]);
        }}
        onSyncGlobeOverlay={handleSyncDimensionOverlay}
        onFlyToCoords={(lat, lon) => {
          setGlobeMode('earth');
          setAutoRotate(false);
          setFocusCoords({ lat, lon, key: Date.now() });
        }}
        onOpenContext={setContextSelection}
        onSpeak={narrator.speak}
      />

      <YourWorldDrawer
        open={yourWorldOpen}
        initialTab={yourWorldTab}
        onClose={() => setYourWorldOpen(false)}
        onSpeak={narrator.speak}
        onFlyToSpot={({ name, country, lat, lon, openRightPanel }) => {
          setGlobeMode('earth');
          setAutoRotate(false);
          setFocusCoords({ lat, lon, key: Date.now() });
          if (openRightPanel !== false) {
            setSelectedLocation({
              id: `yw-${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
              name,
              country,
              iso2: resolveIso2(country),
              lat,
              lon,
              kind: 'city',
            });
          }
        }}
      />

      <ArcadeDrawer
        open={arcadeOpen}
        onClose={() => setArcadeOpen(false)}
        onSyncGlobeVisuals={setArcadeVisuals}
        lastGlobePick={lastArcadePick}
        onSpeak={narrator.speak}
        onExplorePlace={(placeName, lat, lon, country) => {
          setGlobeMode('earth');
          setArcadeOpen(false);
          setAutoRotate(false);
          if (lat !== undefined && lon !== undefined) {
            setFocusCoords({ lat, lon, key: Date.now() });
            const resolvedCountry = country || 'World';
            setSelectedLocation({
              id: `arcade-${placeName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
              name: placeName,
              country: resolvedCountry,
              iso2: resolveIso2(resolvedCountry),
              lat,
              lon,
              kind: 'city',
            });
          }
          setContextSelection({
            kind: 'history',
            title: placeName,
            subtitle: country ? `${placeName} · ${country}` : 'EARTH//LIVE Atlas Explorer',
            badge: 'ARCADE → ATLAS EXPLORER',
            localSummary: `Transitioned from EARTH//LIVE Arcade to full Atlas dossier (History, Nearby Parks, Knowledge Graph & Live Weather): ${placeName}.`,
            wikiQuery: placeName,
            lat,
            lon,
          });
        }}
      />

      <LocationPanel
        globeMode={globeMode}
        onChangeGlobeMode={setGlobeMode}
        moonPhaseFraction={moonPhaseFraction}
        onChangeMoonPhaseFraction={setMoonPhaseFraction}
        selectedLunarSite={selectedLunarSite}
        lunarSites={lunarSites}
        moonTelemetry={moonTelemetry}
        onSelectLunarSite={setSelectedLunarSite}
        activeEra={activeEra}
        location={selectedLocation}
        selectedEvent={selectedEvent}
        news={news}
        newsLoading={newsLoading}
        newsError={newsError}
        category={category}
        onChangeCategory={setCategory}
        scope={scope}
        onChangeScope={setScope}
        stations={stations}
        radioLoading={radioLoading}
        activeStation={activeStation}
        onPlayStation={(st) => setActiveStation(st)}
        weather={weather}
        weatherLoading={weatherLoading}
        economy={economy}
        dossier={dossier}
        dossierLoading={dossierLoading}
        flights={flights}
        satellites={satellites}
        events={events}
        landmarks={landmarks}
        onFocusCoords={(lat, lon) => {
          setAutoRotate(false);
          setFocusCoords({ lat, lon, key: Date.now() });
        }}
        onOpenContext={setContextSelection}
        onOpenKnowledgeStudio={(tab) => {
          setGlobeMode('earth');
          setKnowledgeTab(tab);
          setKnowledgeOpen(true);
        }}
        onSpeak={narrator.speak}
        onClose={() => {
          setSelectedLocation(null);
          setSelectedEvent(null);
          setAutoRotate(true);
        }}
      />

      <RadioPlayer station={activeStation} onClose={() => setActiveStation(null)} />

      <CompareModal open={compareOpen} onClose={() => setCompareOpen(false)} timespan={timespan} />

      <WorldKnowledgeModal
        open={knowledgeOpen}
        initialTab={knowledgeTab}
        onClose={() => setKnowledgeOpen(false)}
        onFlyToCoords={(lat, lon, label, country) => {
          setGlobeMode('earth');
          setKnowledgeOpen(false);
          setAutoRotate(false);
          setFocusCoords({ lat, lon, key: Date.now() });
          setSelectedLocation({
            id: `kw-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
            name: label,
            country,
            iso2: resolveIso2(country),
            lat,
            lon,
            kind: 'city',
          });
        }}
        onShowRelationArcs={(edges) => {
          setDimensionArcs(
            edges.map((e) => ({
              id: e.id,
              label: `${e.fromCountry} ↔ ${e.toCountry}`,
              category: e.relationType,
              fromLat: e.fromLat,
              fromLon: e.fromLon,
              toLat: e.toLat,
              toLon: e.toLon,
              metric: e.agreementOrBloc,
              color: e.color,
            }))
          );
          const uniqueNodes = new Map<string, DimensionFeature>();
          for (const e of edges) {
            uniqueNodes.set(e.toIso2, {
              id: `rel-node-${e.toIso2}`,
              dimensionId: 'diplomacy',
              title: `${e.toCountry} (${e.relationType})`,
              subtitle: e.agreementOrBloc,
              category: e.relationType,
              country: e.toCountry,
              lat: e.toLat,
              lon: e.toLon,
              metricLabel: 'PARTNER',
              metricValue: e.signedOrActiveYear,
              description: e.summary,
              facts: [e.agreementOrBloc],
              source: e.officialSource,
              verifiedAt: e.signedOrActiveYear,
              color: e.color,
            });
          }
          setDimensionFeatures([...uniqueNodes.values()]);
        }}
        onSpeak={narrator.speak}
      />

      <ZodiacModal
        open={zodiacOpen}
        onClose={() => setZodiacOpen(false)}
        selectedSignId={zodiacSignId}
        onSelectSign={handleSelectZodiac}
        moonTelemetry={moonTelemetry}
        onSpeak={narrator.speak}
      />

      <DetailContextModal
        selection={contextSelection}
        onClose={() => setContextSelection(null)}
        onSpeak={narrator.speak}
        onSelectContext={setContextSelection}
        onFlyToCoords={(lat, lon, label) => {
          setGlobeMode('earth');
          setFocusCoords({ lat, lon, key: Date.now() });
          setSelectedLocation((prev) => ({
            id: `site-${lat.toFixed(2)}-${lon.toFixed(2)}`,
            name: label,
            country: prev?.country ?? 'India',
            iso2: prev?.iso2 ?? 'IN',
            lat,
            lon,
            kind: 'city',
          }));
          setAutoRotate(false);
        }}
      />

      <VoiceCopilot
        speaking={narrator.speaking}
        paused={narrator.paused}
        listening={narrator.listening}
        currentTitle={narrator.currentTitle}
        currentText={narrator.currentText}
        loading={voiceLoading}
        onAsk={(q) => void handleAskVoice(q)}
        onMicToggle={handleMicToggle}
        onTogglePause={narrator.togglePause}
        onStop={narrator.stop}
        hasRightPanel={!!selectedLocation || !!selectedEvent || globeMode === 'moon'}
      />
    </div>
  );
}

export default App;
