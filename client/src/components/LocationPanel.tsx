import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CloudSun,
  Compass,
  ExternalLink,
  Film,
  Flame,
  Globe2,
  History,
  Images,
  Landmark,
  Layers,
  Moon,
  Plane,
  Play,
  Radar,
  Radio,
  Satellite,
  Share2,
  Sparkles,
  Volume2,
  Wind,
  X,
} from 'lucide-react';
import { MouseEvent, useEffect, useState } from 'react';
import { GLOBAL_CITIES } from '../data/locations';
import { ContextSelection } from './DetailContextModal';
import {
  CountryKnowledgeProfile,
  EconomicIndicators,
  ExploreDossier,
  GlobalCaseStudy,
  GlobalEvent,
  GlobeMode,
  HistoricalEmpireEra,
  InternationalRelationEdge,
  LandmarkPin,
  LiveAircraft,
  LiveSatellite,
  LunarSite,
  MoonTelemetry,
  NewsCategory,
  NewsKnowledgeBriefing,
  NewsPayload,
  NewsScope,
  RadioStation,
  RichMediaBundle,
  SelectedLocation,
  WeatherPayload,
} from '../types/atlas';

interface LocationPanelProps {
  globeMode: GlobeMode;
  onChangeGlobeMode: (m: GlobeMode) => void;
  moonPhaseFraction: number;
  onChangeMoonPhaseFraction: (f: number) => void;
  selectedLunarSite: LunarSite | null;
  lunarSites: LunarSite[];
  moonTelemetry: MoonTelemetry | null;
  onSelectLunarSite: (site: LunarSite) => void;
  activeEra: HistoricalEmpireEra | null;
  location: SelectedLocation | null;
  selectedEvent: GlobalEvent | null;
  news: NewsPayload | null;
  newsLoading: boolean;
  newsError: string | null;
  category: NewsCategory;
  onChangeCategory: (c: NewsCategory) => void;
  scope: NewsScope;
  onChangeScope: (s: NewsScope) => void;
  stations: RadioStation[];
  radioLoading: boolean;
  activeStation: RadioStation | null;
  onPlayStation: (st: RadioStation) => void;
  weather: WeatherPayload | null;
  weatherLoading: boolean;
  economy: EconomicIndicators | null;
  dossier: ExploreDossier | null;
  dossierLoading: boolean;
  flights: LiveAircraft[];
  satellites: LiveSatellite[];
  events: GlobalEvent[];
  landmarks: LandmarkPin[];
  onFocusCoords: (lat: number, lon: number) => void;
  onOpenContext: (sel: ContextSelection) => void;
  onOpenKnowledgeStudio?: (tab: 'compare' | 'relations' | 'cases' | 'datalab') => void;
  onSpeak: (text: string, title?: string) => void;
  onClose: () => void;
}

const CARD_ACCENTS = [
  { cls: 'card-cyan', accent: 'var(--cyan-electric)', badgeBg: 'rgba(0, 240, 255, 0.16)' },
  { cls: 'card-lime', accent: 'var(--lime-neon)', badgeBg: 'rgba(163, 255, 18, 0.16)' },
  { cls: 'card-tiffany', accent: 'var(--tiffany-blue)', badgeBg: 'rgba(10, 186, 181, 0.16)' },
  { cls: 'card-orange', accent: 'var(--orange-highlighter)', badgeBg: 'rgba(255, 115, 0, 0.16)' },
] as const;

const CATEGORIES: Array<{ id: NewsCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'technology', label: 'Tech' },
  { id: 'politics', label: 'Politics' },
  { id: 'economy', label: 'Economy' },
  { id: 'sports', label: 'Sports' },
  { id: 'disasters', label: 'Disasters' },
  { id: 'culture', label: 'Culture' },
];

function handleSpotlightMove(e: MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diff / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function MoonPhaseGlyph({ fraction, size = 24 }: { fraction: number; size?: number }) {
  // Renders an accurate Northern-Hemisphere lunar phase SVG disc
  const r = 10;
  const cx = 12;
  const cy = 12;
  const f = ((fraction % 1) + 1) % 1;
  const rx = Math.abs(Math.cos(f * Math.PI * 2)) * r;
  const isWaxing = f <= 0.5;
  const isGibbous = f > 0.25 && f < 0.75;

  // Lit side arc + terminator arc
  let litPath = '';
  if (f < 0.03 || f > 0.97) {
    litPath = '';
  } else if (f > 0.47 && f < 0.53) {
    litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r}`;
  } else if (isWaxing) {
    // Right limb lit: top -> bottom clockwise (sweep=1), terminator sweep depends on crescent vs gibbous
    const termSweep = isGibbous ? 1 : 0;
    litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${rx} ${r} 0 0 ${termSweep} ${cx} ${cy - r}`;
  } else {
    // Left limb lit: top -> bottom counter-clockwise (sweep=0)
    const termSweep = isGibbous ? 0 : 1;
    litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A ${rx} ${r} 0 0 ${termSweep} ${cx} ${cy - r}`;
  }

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block' }}>
      <circle cx={cx} cy={cy} r={r} fill="#1f2735" stroke="rgba(255,255,255,0.28)" strokeWidth="0.8" />
      {litPath && <path d={litPath} fill="#eef3f8" />}
    </svg>
  );
}

export function LocationPanel({
  globeMode,
  onChangeGlobeMode,
  moonPhaseFraction,
  onChangeMoonPhaseFraction,
  selectedLunarSite,
  lunarSites,
  moonTelemetry,
  onSelectLunarSite,
  activeEra,
  location,
  selectedEvent,
  news,
  newsLoading,
  newsError,
  category,
  onChangeCategory,
  scope,
  onChangeScope,
  stations,
  radioLoading,
  activeStation,
  onPlayStation,
  weather,
  weatherLoading,
  economy,
  dossier,
  dossierLoading,
  flights,
  satellites,
  events,
  landmarks,
  onFocusCoords,
  onOpenContext,
  onOpenKnowledgeStudio,
  onSpeak,
  onClose,
}: LocationPanelProps) {
  const [mode, setMode] = useState<'present' | 'past' | 'explore' | 'space'>('present');
  const [presentSub, setPresentSub] = useState<'news' | 'radio'>('news');
  const [viewMode, setViewMode] = useState<'clustered' | 'all'>('clustered');
  const [expandedClusters, setExpandedClusters] = useState<Record<string, boolean>>({});
  const [timelineStep, setTimelineStep] = useState(0);
  const [scanRadiusKm, setScanRadiusKm] = useState<number>(250);
  const [locationMedia, setLocationMedia] = useState<RichMediaBundle | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [countryKnowledge, setCountryKnowledge] = useState<{
    profile: CountryKnowledgeProfile;
    relations: InternationalRelationEdge[];
    caseStudies: GlobalCaseStudy[];
  } | null>(null);
  const [atlas4qOpen, setAtlas4qOpen] = useState(false);
  const [storyBriefingById, setStoryBriefingById] = useState<Record<string, NewsKnowledgeBriefing | 'loading'>>({});

  const loadUnderstandStory = async (id: string, headline: string, e: MouseEvent) => {
    e.stopPropagation();
    if (storyBriefingById[id]) {
      setStoryBriefingById((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
      return;
    }
    setStoryBriefingById((prev) => ({ ...prev, [id]: 'loading' }));
    try {
      const r = await fetch(
        `/api/knowledge/understand?headline=${encodeURIComponent(headline)}&country=${encodeURIComponent(
          location?.country ?? 'India'
        )}`
      );
      const j = await r.json();
      if (j?.data) {
        setStoryBriefingById((prev) => ({ ...prev, [id]: j.data as NewsKnowledgeBriefing }));
      }
    } catch {
      setStoryBriefingById((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
    }
  };

  useEffect(() => {
    setTimelineStep(0);
    setMediaOpen(false);
    setLocationMedia(null);
    setAtlas4qOpen(false);
    setStoryBriefingById({});
    if (!location) {
      setCountryKnowledge(null);
      return;
    }
    let cancelled = false;
    const targetName = location.name || location.country;
    fetch(
      `/api/dimensions/media?q=${encodeURIComponent(targetName)}&wikiQuery=${encodeURIComponent(targetName)}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!cancelled && j?.data) {
          setLocationMedia(j.data as RichMediaBundle);
        }
      })
      .catch(() => {});

    fetch(`/api/knowledge/country/${encodeURIComponent(location.iso2 || 'IN')}?country=${encodeURIComponent(location.country)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!cancelled && j?.data?.profile) {
          setCountryKnowledge(j.data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [location?.id, location?.name, location?.country, location?.iso2]);

  const toggleCluster = (id: string) => {
    setExpandedClusters((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Lunar Exploration Mode Panel (with Real Date Moon Phase & 8-Phase Visual Strip)
  if (globeMode === 'moon') {
    const liveFraction = moonTelemetry ? moonTelemetry.ageDays / 29.53058867 : 0.24;
    const todayStr = new Date().toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const phasePresets = [
      { label: 'Today', sub: 'Live', fraction: liveFraction },
      { label: 'New', sub: '0%', fraction: 0.0 },
      { label: 'Wax Cres', sub: '25%', fraction: 0.125 },
      { label: '1st Qtr', sub: '50%', fraction: 0.25 },
      { label: 'Wax Gib', sub: '75%', fraction: 0.375 },
      { label: 'Full', sub: '100%', fraction: 0.5 },
      { label: 'Wan Gib', sub: '75%', fraction: 0.625 },
      { label: '3rd Qtr', sub: '50%', fraction: 0.75 },
      { label: 'Wan Cres', sub: '25%', fraction: 0.875 },
    ];
    return (
      <aside
        className="glass-panel"
        style={{
          position: 'fixed',
          right: 14,
          top: 76,
          bottom: 14,
          width: 'min(430px, calc(100vw - 28px))',
          borderRadius: 14,
          zIndex: 28,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--hairline)', flexShrink: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <MoonPhaseGlyph fraction={moonPhaseFraction} size={26} />
              <div>
                <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 600 }}>Lunar Exploration Mode</h2>
                <div className="mono" style={{ fontSize: 10.5, color: 'var(--cyan-electric)' }}>
                  {todayStr} · {moonTelemetry ? `${moonTelemetry.phaseName} (${moonTelemetry.illuminationPct}% lit)` : ''}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="tactile-btn"
                onClick={() => {
                  const text =
                    `Lunar Exploration Mode. ${moonTelemetry ? `Tonight is ${moonTelemetry.phaseName}, ${moonTelemetry.illuminationPct} percent illuminated.` : ''} ` +
                    lunarSites.slice(0, 5).map((s) => `${s.name}: ${s.summary}`).join(' ');
                  onSpeak(text, 'Lunar Exploration Voice Brief');
                }}
                style={{ padding: '5px 8px', borderRadius: 7, fontSize: 11, color: 'var(--tiffany-blue)' }}
              >
                <Volume2 size={12} />
                <span>Listen</span>
              </button>
              <button type="button" className="tactile-btn" onClick={() => onChangeGlobeMode('earth')} style={{ padding: '5px 10px', borderRadius: 7, fontSize: 11.5 }}>
                Return to Earth
              </button>
            </div>
          </div>

          {/* 8-Phase Visual Cycle Strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4, marginTop: 10 }}>
            {phasePresets.map((p) => {
              const active = Math.abs(moonPhaseFraction - p.fraction) < 0.03;
              return (
                <button
                  key={p.label}
                  type="button"
                  className="tactile-btn mono"
                  onClick={() => onChangeMoonPhaseFraction(p.fraction)}
                  style={{
                    flexDirection: 'column',
                    padding: '5px 4px',
                    borderRadius: 7,
                    fontSize: 9.5,
                    gap: 3,
                    background: active ? 'rgba(0, 210, 235, 0.22)' : 'rgba(255, 252, 246, 0.55)',
                    borderColor: active ? 'rgba(0, 175, 200, 0.6)' : 'var(--hairline)',
                    color: active ? 'var(--cyan-electric)' : 'var(--body)',
                  }}
                >
                  <MoonPhaseGlyph fraction={p.fraction} size={20} />
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="hud-scroll" style={{ flex: 1, padding: 14 }}>
          {selectedLunarSite && (
            <div
              className="spotlight-card card-orange"
              onMouseMove={handleSpotlightMove}
              style={{ padding: 12, marginBottom: 12 }}
            >
              <div className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--orange-highlighter)' }}>
                ACTIVE LUNAR SITE · {selectedLunarSite.kind.toUpperCase()} {selectedLunarSite.agency ? `· ${selectedLunarSite.agency}` : ''}
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4, color: 'var(--ink)' }}>{selectedLunarSite.name}</div>
              <div className="mono" style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                {selectedLunarSite.lat.toFixed(2)}°, {selectedLunarSite.lon.toFixed(2)}° {selectedLunarSite.year ? `· ${selectedLunarSite.year}` : ''}
              </div>
              <p style={{ margin: '7px 0 0', fontSize: 12.5, lineHeight: 1.5, color: 'var(--ink)' }}>
                {selectedLunarSite.summary}
              </p>
              <button
                type="button"
                className="tactile-btn mono"
                onClick={() =>
                  onOpenContext({
                    kind: 'history',
                    title: selectedLunarSite.name,
                    subtitle: `${selectedLunarSite.kind.toUpperCase()} ${selectedLunarSite.year ?? ''}`,
                    badge: 'LUNAR ARCHIVE',
                    localSummary: selectedLunarSite.summary,
                    wikiQuery: selectedLunarSite.name.split('—')[0].trim(),
                  })
                }
                style={{ marginTop: 9, padding: '5px 10px', borderRadius: 6, fontSize: 11, color: 'var(--orange-highlighter)' }}
              >
                Read full mission archive →
              </button>
            </div>
          )}

          {lunarSites.map((site, idx) => {
            const theme = CARD_ACCENTS[idx % CARD_ACCENTS.length];
            const isSelected = selectedLunarSite?.id === site.id;
            return (
              <button
                key={site.id}
                type="button"
                onClick={() => onSelectLunarSite(site)}
                className={`spotlight-card ${theme.cls}`}
                onMouseMove={handleSpotlightMove}
                style={{
                  display: 'block',
                  width: '100%',
                  padding: '11px 12px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  marginBottom: 9,
                  outline: isSelected ? `2px solid ${theme.accent}` : 'none',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: theme.accent }}>
                    {site.kind.toUpperCase()} {site.agency ? `· ${site.agency}` : ''}
                  </span>
                  <span className="mono" style={{ fontSize: 10.5, color: 'var(--muted)' }}>
                    {site.year ?? `${site.lat.toFixed(1)}°, ${site.lon.toFixed(1)}°`}
                  </span>
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 4, color: 'var(--ink)' }}>{site.name}</div>
                <div style={{ fontSize: 12, color: 'var(--body)', marginTop: 4, lineHeight: 1.45 }}>{site.summary}</div>
              </button>
            );
          })}
        </div>
      </aside>
    );
  }

  // Historical Era Overlay Notice only when viewing past eras (no cluttered default OS card)
  if (!location && !selectedEvent) {
    if (activeEra && activeEra.year !== 2026) {
      return (
        <aside
          className="glass-panel hud-item"
          style={{
            position: 'fixed',
            right: 14,
            top: 76,
            zIndex: 25,
            width: 320,
            borderRadius: 12,
            padding: 12,
          }}
        >
          <div className="mono" style={{ fontSize: 11, fontWeight: 600, color: 'var(--orange-highlighter)', marginBottom: 4 }}>
            {activeEra.label}
          </div>
          <p style={{ margin: 0, fontSize: 12, lineHeight: 1.45, color: 'var(--body)' }}>
            {activeEra.disclaimer}
          </p>
        </aside>
      );
    }
    return null;
  }

  const nearbyEvents = location
    ? [...events]
        .map((ev) => ({
          ...ev,
          distanceKm: Math.round(haversineKm(location.lat, location.lon, ev.lat, ev.lon)),
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, 5)
    : [];

  return (
    <aside
      className="glass-panel"
      style={{
        position: 'fixed',
        right: 14,
        top: 76,
        bottom: 14,
        width: 'min(440px, calc(100vw - 28px))',
        borderRadius: 14,
        zIndex: 28,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '13px 16px 11px',
          borderBottom: '1px solid var(--hairline)',
          background: 'rgba(255, 251, 244, 0.35)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, letterSpacing: '-0.02em' }}>
                {selectedEvent ? selectedEvent.title : location?.name}
              </h2>
              {location?.iso2 && (
                <span
                  className="mono"
                  style={{
                    fontSize: 10.5,
                    padding: '2px 6px',
                    borderRadius: 5,
                    background: 'rgba(0, 210, 235, 0.16)',
                    color: 'var(--cyan-electric)',
                    border: '1px solid rgba(0, 175, 200, 0.4)',
                  }}
                >
                  {location.iso2}
                </span>
              )}
            </div>
            <div className="mono" style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>
              {selectedEvent
                ? `${selectedEvent.lat.toFixed(2)}°, ${selectedEvent.lon.toFixed(2)}° · ${selectedEvent.place}`
                : `${location?.country} · ${location?.lat.toFixed(2)}°, ${location?.lon.toFixed(2)}°`}
            </div>
          </div>

          <button type="button" className="tactile-btn" onClick={onClose} style={{ padding: 6, borderRadius: 8 }}>
            <X size={14} />
          </button>
        </div>

        {/* 3 Signature Metric Cards */}
        {location && (
          <div style={{ marginTop: 9, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            <div className="spotlight-card card-orange" onMouseMove={handleSpotlightMove} style={{ padding: '6px 9px', borderRadius: 8 }}>
              <div className="mono" style={{ fontSize: 9.5, fontWeight: 600, color: 'var(--orange-highlighter)' }}>WEATHER</div>
              <div className="mono" style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)', marginTop: 1 }}>
                {weatherLoading ? '…' : weather?.current ? `${Math.round(weather.current.temperature_2m)}°C` : 'N/A'}
              </div>
            </div>
            <div className="spotlight-card card-cyan" onMouseMove={handleSpotlightMove} style={{ padding: '6px 9px', borderRadius: 8 }}>
              <div className="mono" style={{ fontSize: 9.5, fontWeight: 600, color: 'var(--cyan-electric)' }}>EVENTS</div>
              <div className="mono" style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)', marginTop: 1 }}>
                {newsLoading ? '…' : news?.eventClusters?.length ?? news?.articles.length ?? 0}
              </div>
            </div>
            <div className="spotlight-card card-lime" onMouseMove={handleSpotlightMove} style={{ padding: '6px 9px', borderRadius: 8 }}>
              <div className="mono" style={{ fontSize: 9.5, fontWeight: 600, color: 'var(--lime-neon)' }}>STATIONS</div>
              <div className="mono" style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)', marginTop: 1 }}>
                {radioLoading ? '…' : stations.length}
              </div>
            </div>
          </div>
        )}

        {/* 4 Perspectives OS Switcher: Present / Past / Explore / Beyond Earth */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, marginTop: 9 }}>
          {[
            { id: 'present', label: 'Present', icon: Globe2, accent: 'var(--cyan-electric)' },
            { id: 'past', label: 'Past', icon: History, accent: 'var(--orange-highlighter)' },
            { id: 'explore', label: 'Explore', icon: Compass, accent: 'var(--lime-neon)' },
            { id: 'space', label: 'Space/Env', icon: Satellite, accent: 'var(--tiffany-blue)' },
          ].map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                className="tactile-btn"
                onClick={() => setMode(m.id as typeof mode)}
                style={{
                  padding: '6px 5px',
                  borderRadius: 8,
                  fontSize: 11.5,
                  fontWeight: 600,
                  background: active ? 'rgba(255, 255, 255, 0.8)' : 'transparent',
                  borderColor: active ? 'var(--hairline-strong)' : 'transparent',
                  color: active ? m.accent : 'var(--muted)',
                }}
              >
                <Icon size={12} />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Body */}
      <div className="hud-scroll" style={{ flex: 1, padding: 14 }}>
        {location && locationMedia && (locationMedia.images.length > 0 || locationMedia.videos.length > 0) && (
          <div
            style={{
              marginBottom: 12,
              borderRadius: 11,
              overflow: 'hidden',
              border: '1px solid var(--hairline-strong)',
              background: 'rgba(255, 252, 246, 0.78)',
            }}
          >
            {locationMedia.images[0] && (
              <div style={{ position: 'relative', height: 132, background: '#161c24' }}>
                <img
                  src={locationMedia.images[0].url}
                  alt={location.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(to top, rgba(16, 22, 32, 0.78) 0%, transparent 62%)',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: 10,
                    right: 10,
                    bottom: 8,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                  }}
                >
                  <span className="mono" style={{ fontSize: 10.2, fontWeight: 700, color: '#fff' }}>
                    📷 {location.name.toUpperCase()} · {location.country}
                  </span>
                  <button
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => setMediaOpen((v) => !v)}
                    style={{
                      padding: '3.5px 8px',
                      borderRadius: 6,
                      fontSize: 9.8,
                      fontWeight: 700,
                      background: mediaOpen ? 'rgba(0, 210, 235, 0.92)' : 'rgba(255, 252, 246, 0.92)',
                      color: mediaOpen ? '#08121e' : 'var(--ink)',
                    }}
                  >
                    <Film size={10} /> {mediaOpen ? 'Hide' : `Photos (${locationMedia.images.length})${locationMedia.videos.length ? ' · ▶ Video' : ''}`}
                  </button>
                </div>
              </div>
            )}

            {mediaOpen && (
              <div style={{ padding: 9, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {locationMedia.videos[0] && (
                  <div style={{ borderRadius: 8, overflow: 'hidden', background: '#0c1118', border: '1px solid var(--hairline)' }}>
                    <video
                      src={locationMedia.videos[0].url}
                      poster={locationMedia.videos[0].poster}
                      controls
                      playsInline
                      preload="metadata"
                      style={{ width: '100%', maxHeight: 190, display: 'block' }}
                    />
                    <div className="mono" style={{ fontSize: 9.2, padding: '4px 8px', background: 'rgba(255,252,246,0.94)', color: 'var(--ink)' }}>
                      ▶ {locationMedia.videos[0].title} ({locationMedia.videos[0].source})
                    </div>
                  </div>
                )}
                {locationMedia.images.length > 0 && (
                  <div>
                    <div className="mono" style={{ fontSize: 9.2, fontWeight: 700, color: 'var(--tiffany-blue)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Images size={10} /> {location.name.toUpperCase()} GALLERY ({locationMedia.images.length})
                    </div>
                    <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 3 }}>
                      {locationMedia.images.map((im, idx) => (
                        <a
                          key={idx}
                          href={im.url}
                          target="_blank"
                          rel="noreferrer"
                          title={im.caption}
                          style={{ flexShrink: 0, width: 108, height: 72, borderRadius: 7, overflow: 'hidden', border: '1px solid var(--hairline)', display: 'block' }}
                        >
                          <img src={im.url} alt={im.caption} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        {/* 4-Question Planet Encyclopedia Summary */}
        {location && countryKnowledge && (
          <div style={{ marginBottom: 11, borderRadius: 10, border: '1px solid rgba(10, 186, 181, 0.36)', background: 'rgba(10, 186, 181, 0.08)', padding: '8px 10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <span className="mono" style={{ fontSize: 9.6, fontWeight: 700, color: 'var(--tiffany-blue)' }}>
                COUNTRY ATLAS · 4-QUESTION BRIEF ({countryKnowledge.profile.iso2})
              </span>
              <div style={{ display: 'flex', gap: 4 }}>
                {onOpenKnowledgeStudio && (
                  <button
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => onOpenKnowledgeStudio('compare')}
                    style={{ padding: '3px 7px', borderRadius: 5, fontSize: 9.2, color: 'var(--cyan-electric)' }}
                  >
                    Compare Studio
                  </button>
                )}
                <button
                  type="button"
                  className="tactile-btn mono"
                  onClick={() => setAtlas4qOpen((v) => !v)}
                  style={{ padding: '3px 7px', borderRadius: 5, fontSize: 9.2 }}
                >
                  {atlas4qOpen ? 'Hide 4Q' : 'Expand 4Q'}
                </button>
              </div>
            </div>

            {!atlas4qOpen ? (
              <div className="mono" style={{ fontSize: 9.8, color: 'var(--body)', marginTop: 4 }}>
                {countryKnowledge.profile.governance.systemType} · HDI {countryKnowledge.profile.humanGeography.hdi} ({countryKnowledge.profile.humanGeography.hdiYear}) · {countryKnowledge.profile.blocs.slice(0, 3).join(', ')}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 7, fontSize: 11.2 }}>
                <div style={{ padding: '6px 8px', borderRadius: 7, background: 'rgba(255,255,255,0.78)' }}>
                  <strong className="mono" style={{ fontSize: 9.5, color: 'var(--cyan-electric)' }}>1. WHERE IS IT? (GEOGRAPHY)</strong>
                  <div>{countryKnowledge.profile.region} ({location.lat.toFixed(2)}°, {location.lon.toFixed(2)}°) · {countryKnowledge.profile.humanGeography.urbanizationPct}% urban ({countryKnowledge.profile.humanGeography.year})</div>
                </div>
                <div style={{ padding: '6px 8px', borderRadius: 7, background: 'rgba(255,255,255,0.78)' }}>
                  <strong className="mono" style={{ fontSize: 9.5, color: 'var(--orange-highlighter)' }}>2. HOW DID IT BECOME TODAY? (HISTORY &amp; CHARTER)</strong>
                  <div>Constitution: {countryKnowledge.profile.governance.constitutionYear} · Switch to <em>Past</em> tab for historical empires &amp; forts.</div>
                </div>
                <div style={{ padding: '6px 8px', borderRadius: 7, background: 'rgba(255,255,255,0.78)' }}>
                  <strong className="mono" style={{ fontSize: 9.5, color: 'var(--lime-neon)' }}>3. HOW DOES IT FUNCTION? (ECONOMY &amp; GOVERNANCE)</strong>
                  <div>{countryKnowledge.profile.governance.systemType} ({countryKnowledge.profile.governance.lowerHouse}). FX Reserves: ${countryKnowledge.profile.economyExtra.fxReservesUsdB}B ({countryKnowledge.profile.economyExtra.fxReservesYear}) · Blocs: {countryKnowledge.profile.blocs.join(', ')}.</div>
                </div>
                <div style={{ padding: '6px 8px', borderRadius: 7, background: 'rgba(255,255,255,0.78)' }}>
                  <strong className="mono" style={{ fontSize: 9.5, color: 'var(--tiffany-blue)' }}>4. WHAT&apos;S HAPPENING NOW? (NEWS &amp; TELEMETRY)</strong>
                  <div>{news?.articles.length ?? 0} live news dispatches · {weather?.current ? `${Math.round(weather.current.temperature_2m)}°C ${weather.condition}` : 'Weather syncing'} · {countryKnowledge.relations.length} diplomatic/trade corridors tracked.</div>
                </div>
              </div>
            )}
          </div>
        )}
        {selectedEvent && (
          <div className="spotlight-card card-orange" onMouseMove={handleSpotlightMove} style={{ padding: 12, marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--orange-highlighter)' }}>
                {selectedEvent.kind.toUpperCase()} ALERT
              </span>
              <span className="mono" style={{ fontSize: 10.5, color: 'var(--muted)' }}>{relativeTime(selectedEvent.time)}</span>
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 4 }}>{selectedEvent.title}</div>
            <a href={selectedEvent.url} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 6, fontSize: 12, color: 'var(--cyan-electric)', textDecoration: 'none' }}>
              <span>Official USGS/NASA feed</span>
              <ExternalLink size={12} />
            </a>
          </div>
        )}

        {/* MODE 1: PRESENT (Clustered News + Radio) */}
        {mode === 'present' && (
          <div>
            <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
              <button
                type="button"
                className="tactile-btn"
                onClick={() => setPresentSub('news')}
                style={{
                  flex: 1,
                  padding: '6px 8px',
                  borderRadius: 7,
                  fontSize: 12,
                  fontWeight: 600,
                  background: presentSub === 'news' ? 'rgba(0, 210, 235, 0.16)' : undefined,
                  borderColor: presentSub === 'news' ? 'rgba(0, 175, 200, 0.45)' : undefined,
                  color: presentSub === 'news' ? 'var(--cyan-electric)' : 'var(--muted)',
                }}
              >
                News Intel ({news?.articles.length ?? 0})
              </button>
              <button
                type="button"
                className="tactile-btn"
                onClick={() => setPresentSub('radio')}
                style={{
                  flex: 1,
                  padding: '6px 8px',
                  borderRadius: 7,
                  fontSize: 12,
                  fontWeight: 600,
                  background: presentSub === 'radio' ? 'rgba(163, 255, 18, 0.16)' : undefined,
                  borderColor: presentSub === 'radio' ? 'rgba(116, 204, 0, 0.45)' : undefined,
                  color: presentSub === 'radio' ? 'var(--lime-neon)' : 'var(--muted)',
                }}
              >
                World Radio ({stations.length})
              </button>
            </div>

            {presentSub === 'news' && (
              <>
                <div style={{ display: 'flex', gap: 6, marginBottom: 9, padding: 4, borderRadius: 9, background: 'rgba(255, 252, 245, 0.48)', border: '1px solid var(--hairline)' }}>
                  <button
                    type="button"
                    className="tactile-btn"
                    onClick={() => onChangeScope('about')}
                    style={{
                      flex: 1,
                      padding: '5px 8px',
                      borderRadius: 6,
                      fontSize: 11.5,
                      borderColor: 'transparent',
                      background: scope === 'about' ? 'rgba(0, 210, 235, 0.16)' : 'transparent',
                      color: scope === 'about' ? 'var(--cyan-electric)' : 'var(--muted)',
                    }}
                  >
                    About {location?.country}
                  </button>
                  <button
                    type="button"
                    className="tactile-btn"
                    onClick={() => onChangeScope('local')}
                    style={{
                      flex: 1,
                      padding: '5px 8px',
                      borderRadius: 6,
                      fontSize: 11.5,
                      borderColor: 'transparent',
                      background: scope === 'local' ? 'rgba(163, 255, 18, 0.16)' : 'transparent',
                      color: scope === 'local' ? 'var(--lime-neon)' : 'var(--muted)',
                    }}
                  >
                    Local Media ({location?.iso2})
                  </button>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 10 }}>
                  {CATEGORIES.map((c) => {
                    const active = category === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        className="tactile-btn"
                        onClick={() => onChangeCategory(c.id)}
                        style={{
                          padding: '4px 8px',
                          borderRadius: 999,
                          fontSize: 11,
                          background: active ? 'rgba(0, 210, 235, 0.20)' : 'rgba(255, 252, 246, 0.55)',
                          borderColor: active ? 'rgba(0, 175, 200, 0.65)' : 'var(--hairline)',
                          color: active ? 'var(--cyan-electric)' : 'var(--body)',
                        }}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>

                {news && news.briefing.length > 0 && (
                  <div className="spotlight-card card-tiffany" onMouseMove={handleSpotlightMove} style={{ padding: 10, marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                      <span className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--tiffany-blue)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Sparkles size={12} /> SIGNAL SYNTHESIS
                      </span>
                      <span className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>{news.provider}</span>
                    </div>
                    {news.briefing.map((line, i) => (
                      <div key={i} style={{ fontSize: 12, color: 'var(--ink)', lineHeight: 1.45, marginTop: i > 0 ? 3 : 0 }}>
                        {line}
                      </div>
                    ))}
                  </div>
                )}

                {!newsLoading && news && news.articles.length > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button
                        type="button"
                        className="tactile-btn mono"
                        onClick={() => setViewMode('clustered')}
                        style={{
                          padding: '4px 8px',
                          borderRadius: 6,
                          fontSize: 10.5,
                          background: viewMode === 'clustered' ? 'rgba(10, 186, 181, 0.2)' : undefined,
                          color: viewMode === 'clustered' ? 'var(--tiffany-blue)' : 'var(--muted)',
                        }}
                      >
                        <Layers size={11} /> Events ({news.eventClusters?.length ?? news.articles.length})
                      </button>
                      <button
                        type="button"
                        className="tactile-btn mono"
                        onClick={() => setViewMode('all')}
                        style={{
                          padding: '4px 8px',
                          borderRadius: 6,
                          fontSize: 10.5,
                          background: viewMode === 'all' ? 'rgba(0, 210, 235, 0.2)' : undefined,
                          color: viewMode === 'all' ? 'var(--cyan-electric)' : 'var(--muted)',
                        }}
                      >
                        All ({news.articles.length})
                      </button>
                      <button
                        type="button"
                        className="tactile-btn mono"
                        onClick={() => {
                          const list = (news.eventClusters ?? []).slice(0, 6);
                          const text =
                            `Top headlines for ${location?.name ?? 'this region'}. ` +
                            list
                              .map(
                                (c, i) =>
                                  `Number ${i + 1}: ${c.leadTitle}, reported by ${c.publishers[0]?.domain ?? 'news outlets'}.`
                              )
                              .join(' ');
                          onSpeak(text, `Headlines — ${location?.name}`);
                        }}
                        style={{
                          padding: '4px 8px',
                          borderRadius: 6,
                          fontSize: 10.5,
                          color: 'var(--tiffany-blue)',
                        }}
                      >
                        <Volume2 size={11} /> Read All
                      </button>
                    </div>
                    {news.storyArcs?.length > 0 && (
                      <span className="mono" style={{ fontSize: 10, color: 'var(--orange-highlighter)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Share2 size={11} /> {news.storyArcs.length} ARCS
                      </span>
                    )}
                  </div>
                )}

                {newsLoading && <div className="mono" style={{ fontSize: 12, color: 'var(--muted)', padding: '18px 0', textAlign: 'center' }}>Querying global news index…</div>}
                {newsError && <div style={{ fontSize: 12.5, color: 'var(--accent-disasters)' }}>{newsError}</div>}

                {viewMode === 'clustered' && news?.eventClusters ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {news.eventClusters.map((cluster, idx) => {
                      const theme = CARD_ACCENTS[idx % CARD_ACCENTS.length];
                      const lead = cluster.publishers[0];
                      const hasMultiple = cluster.publishers.length > 1;
                      const isOpen = !!expandedClusters[cluster.clusterId];
                      return (
                        <div
                          key={cluster.clusterId}
                          className={`spotlight-card ${theme.cls}`}
                          onMouseMove={handleSpotlightMove}
                          onClick={() =>
                            onOpenContext({
                              kind: 'news-cluster',
                              cluster,
                              country: location?.country ?? 'World',
                            })
                          }
                          style={{ padding: '10px 12px', cursor: 'pointer' }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                            <span className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: theme.accent }}>
                              {lead?.domain || 'Dispatch'}{hasMultiple ? ` +${cluster.publishers.length - 1} outlets` : ''}
                            </span>
                            <span className="mono" style={{ fontSize: 10.5, color: 'var(--muted)' }}>{relativeTime(cluster.latestAt)}</span>
                          </div>
                          <div style={{ display: 'block', fontSize: 13, fontWeight: 600, lineHeight: 1.4, color: 'var(--ink)' }}>
                            {cluster.leadTitle}
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 7 }}>
                            <span className="mono" style={{ fontSize: 10, textTransform: 'uppercase', padding: '2px 6px', borderRadius: 4, background: theme.badgeBg, color: theme.accent }}>
                              {cluster.category} · {cluster.sentiment}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              {hasMultiple && (
                                <button
                                  type="button"
                                  className="tactile-btn mono"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleCluster(cluster.clusterId);
                                  }}
                                  style={{ padding: '2px 7px', borderRadius: 5, fontSize: 10 }}
                                >
                                  {cluster.publishers.length} sources {isOpen ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                                </button>
                              )}
                              <button
                                type="button"
                                className="tactile-btn mono"
                                onClick={(e) => void loadUnderstandStory(cluster.clusterId, cluster.leadTitle, e)}
                                style={{ padding: '2px 7px', borderRadius: 5, fontSize: 9.5, color: 'var(--tiffany-blue)' }}
                              >
                                <BookOpen size={10} /> Understand Story
                              </button>
                              <span className="mono" style={{ fontSize: 10, fontWeight: 600, color: theme.accent }}>
                                Context →
                              </span>
                            </div>
                          </div>
                          {storyBriefingById[cluster.clusterId] && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              style={{ marginTop: 8, padding: '8px 10px', borderRadius: 8, background: 'rgba(255, 252, 246, 0.92)', border: '1px solid rgba(10, 186, 181, 0.42)', fontSize: 11, lineHeight: 1.45 }}
                            >
                              {storyBriefingById[cluster.clusterId] === 'loading' ? (
                                <span className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>
                                  Synthesizing 5-context WORLD BRIEFING (Geography, History, Economy, Environment, Diplomacy)…
                                </span>
                              ) : (() => {
                                const b = storyBriefingById[cluster.clusterId] as NewsKnowledgeBriefing;
                                return (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                                    <div className="mono" style={{ fontSize: 9.2, fontWeight: 700, color: 'var(--tiffany-blue)' }}>
                                      UNDERSTAND THE STORY · {b.topicTag}
                                    </div>
                                    <div><strong>🗺 Geography:</strong> {b.geographicalContext}</div>
                                    <div><strong>🏛 History:</strong> {b.historicalContext}</div>
                                    <div><strong>📈 Economy:</strong> {b.economicContext}</div>
                                    <div><strong>🌿 Environment:</strong> {b.environmentalContext}</div>
                                    <div><strong>🌐 International:</strong> {b.internationalContext}</div>
                                    <div className="mono" style={{ fontSize: 8.8, color: 'var(--muted)' }}>
                                      Sources: {b.sources.join(' · ')}
                                    </div>
                                  </div>
                                );
                              })()}
                            </div>
                          )}
                          {hasMultiple && isOpen && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              style={{ marginTop: 8, paddingTop: 7, borderTop: '1px solid var(--hairline)', display: 'flex', flexDirection: 'column', gap: 4 }}
                            >
                              {cluster.publishers.map((pub, pIdx) => (
                                <a key={pIdx} href={pub.url} target="_blank" rel="noreferrer" style={{ fontSize: 11.5, color: 'var(--body)', textDecoration: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  <strong className="mono" style={{ fontSize: 10.5, color: theme.accent }}>{pub.domain}:</strong> {pub.title}
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {news?.articles.map((art, idx) => {
                      const theme = CARD_ACCENTS[idx % CARD_ACCENTS.length];
                      return (
                        <button
                          key={art.id}
                          type="button"
                          onClick={() =>
                            onOpenContext({
                              kind: 'news-article',
                              article: art,
                              country: location?.country ?? 'World',
                            })
                          }
                          className={`spotlight-card ${theme.cls}`}
                          onMouseMove={handleSpotlightMove}
                          style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 12px', cursor: 'pointer', color: 'inherit' }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                            <span className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: theme.accent }}>{art.domain}</span>
                            <span className="mono" style={{ fontSize: 10.5, color: 'var(--muted)' }}>{relativeTime(art.publishedAt)}</span>
                          </div>
                          {art.image && (
                            <div style={{ margin: '4px 0 6px', borderRadius: 7, overflow: 'hidden', border: '1px solid var(--hairline)' }}>
                              <img
                                src={art.image}
                                alt={art.title}
                                loading="lazy"
                                onError={(e) => {
                                  if (e.currentTarget.parentElement) e.currentTarget.parentElement.style.display = 'none';
                                }}
                                style={{ width: '100%', maxHeight: 118, objectFit: 'cover', display: 'block' }}
                              />
                            </div>
                          )}
                          <div style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.4 }}>{art.title}</div>
                          <div className="mono" style={{ fontSize: 10, fontWeight: 600, color: theme.accent, marginTop: 6 }}>
                            Read full context →
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {presentSub === 'radio' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {stations.some((s) => s.stationuuid.startsWith('curated-')) && (
                  <div className="mono" style={{ fontSize: 10, color: 'var(--muted)', padding: '6px 9px', borderRadius: 8, background: 'rgba(255,255,255,0.5)', border: '1px solid var(--hairline)' }}>
                    {location?.iso2 === 'IN'
                      ? 'Includes verified live Mirchi Top 20, Radio Mirchi Masti, Vividh Bharati, AIR FM Gold/Rainbow, BIG 92.7, Radio City & Suryan 93.5 alongside all classic community stations.'
                      : `Prioritizing verified national & flagship FM broadcasters for ${location?.country || 'this region'} alongside all classic community streams.`}
                  </div>
                )}
                {radioLoading && <div className="mono" style={{ fontSize: 12, color: 'var(--muted)', padding: '18px 0', textAlign: 'center' }}>Scanning FM & web streams…</div>}
                {stations.map((st, idx) => {
                  const isPlaying = activeStation?.stationuuid === st.stationuuid;
                  const theme = CARD_ACCENTS[idx % CARD_ACCENTS.length];
                  return (
                    <div key={st.stationuuid || st.url} className={`spotlight-card ${isPlaying ? 'card-lime' : theme.cls}`} onMouseMove={handleSpotlightMove} style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{st.name}</div>
                        <div className="mono" style={{ fontSize: 10.5, color: 'var(--muted)', marginTop: 2 }}>
                          {st.codec} {st.bitrate ? `· ${st.bitrate} kbps` : ''} {st.state ? `· ${st.state}` : ''}
                        </div>
                      </div>
                      <button type="button" className="tactile-btn" onClick={() => onPlayStation(st)} style={{ padding: '7px 10px', borderRadius: 8, fontSize: 12, color: isPlaying ? 'var(--lime-neon)' : 'var(--ink)' }}>
                        {isPlaying ? <Volume2 size={14} /> : <Play size={14} />}
                        <span>{isPlaying ? 'Live' : 'Tune'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* MODE 2: PAST (Living Timeline Stepper + History Explorer + Wikipedia + Sites) */}
        {mode === 'past' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {dossier && dossier.history.milestones.length > 0 && (() => {
              const total = dossier.history.milestones.length;
              const safeIdx = Math.min(timelineStep, total - 1);
              const activeM = dossier.history.milestones[safeIdx];
              const goToStep = (nextIdx: number) => {
                const clamped = (nextIdx + total) % total;
                setTimelineStep(clamped);
                const m = dossier.history.milestones[clamped];
                if (m?.lat !== undefined && m?.lon !== undefined) {
                  onFocusCoords(m.lat, m.lon);
                }
              };
              return (
                <div className="spotlight-card card-orange" onMouseMove={handleSpotlightMove} style={{ padding: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span className="mono" style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--orange-highlighter)' }}>
                      LIVING TIMELINE · STEP {safeIdx + 1}/{total}
                    </span>
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => {
                        const text =
                          `Historical timeline for ${location?.name ?? location?.country}. ` +
                          dossier.history.milestones
                            .map((m) => `In ${m.year}, ${m.title} under ${m.dynastyOrPower}: ${m.summary}`)
                            .join(' ');
                        onSpeak(text, `History — ${location?.name ?? location?.country}`);
                      }}
                      style={{ padding: '4px 8px', borderRadius: 6, fontSize: 10.5, color: 'var(--orange-highlighter)' }}
                    >
                      <Volume2 size={11} /> Narrate All
                    </button>
                  </div>

                  {/* Step Progress Bar */}
                  <div style={{ display: 'flex', gap: 4, marginBottom: 9 }}>
                    {dossier.history.milestones.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => goToStep(idx)}
                        style={{
                          flex: 1,
                          height: 5,
                          borderRadius: 99,
                          border: 'none',
                          cursor: 'pointer',
                          background: idx === safeIdx ? 'var(--orange-highlighter)' : 'rgba(68,54,34,0.16)',
                        }}
                      />
                    ))}
                  </div>

                  <div className="mono" style={{ fontSize: 11, fontWeight: 700, color: 'var(--orange-highlighter)' }}>
                    {activeM.year} · {activeM.dynastyOrPower}
                  </div>
                  <div style={{ fontSize: 14.5, fontWeight: 700, marginTop: 3 }}>{activeM.title}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--body)', lineHeight: 1.48, marginTop: 4 }}>
                    {activeM.summary}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 6 }}>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button type="button" className="tactile-btn mono" onClick={() => goToStep(safeIdx - 1)} style={{ padding: '4px 8px', borderRadius: 6, fontSize: 11 }}>
                        <ChevronLeft size={12} /> Prev Era
                      </button>
                      <button type="button" className="tactile-btn mono" onClick={() => goToStep(safeIdx + 1)} style={{ padding: '4px 8px', borderRadius: 6, fontSize: 11 }}>
                        Next Era <ChevronRight size={12} />
                      </button>
                    </div>
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() =>
                        onOpenContext({
                          kind: 'history',
                          title: activeM.title,
                          subtitle: `${activeM.year} · ${activeM.dynastyOrPower}`,
                          badge: `${activeM.era.toUpperCase()} · ${activeM.year}`,
                          localSummary: activeM.summary,
                          wikiQuery: `${activeM.title} ${activeM.dynastyOrPower}`,
                          lat: activeM.lat,
                          lon: activeM.lon,
                        })
                      }
                      style={{ padding: '4px 9px', borderRadius: 6, fontSize: 10.5, color: 'var(--cyan-electric)' }}
                    >
                      Deep Context →
                    </button>
                  </div>
                </div>
              );
            })()}
            {activeEra && activeEra.year !== 2026 && (
              <div className="spotlight-card card-orange" style={{ padding: 11 }}>
                <div className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--orange-highlighter)' }}>
                  ACTIVE GLOBE ERA: {activeEra.label}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--body)', marginTop: 4 }}>{activeEra.disclaimer}</div>
              </div>
            )}

            {dossierLoading && <div className="mono" style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'center', padding: 20 }}>Loading historical timeline…</div>}

            {dossier?.wikiSummary && (
              <button
                type="button"
                onClick={() =>
                  onOpenContext({
                    kind: 'history',
                    title: dossier.wikiSummary!.title,
                    subtitle: `${location?.country ?? ''} · Historical & Civic Context`,
                    badge: 'WIKIPEDIA ARCHIVE',
                    localSummary: dossier.wikiSummary!.extract,
                    wikiQuery: dossier.wikiSummary!.title,
                    lat: location?.lat,
                    lon: location?.lon,
                  })
                }
                className="spotlight-card card-tiffany"
                onMouseMove={handleSpotlightMove}
                style={{ padding: 12, textAlign: 'left', cursor: 'pointer', width: '100%' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--tiffany-blue)' }}>WIKIPEDIA SUMMARY</span>
                  <span className="mono" style={{ fontSize: 10, fontWeight: 600, color: 'var(--tiffany-blue)' }}>Read full →</span>
                </div>
                <div style={{ fontSize: 12.5, lineHeight: 1.5, color: 'var(--body)' }}>
                  {dossier.wikiSummary.extract.slice(0, 260)}{dossier.wikiSummary.extract.length > 260 ? '…' : ''}
                </div>
              </button>
            )}

            {dossier?.history.milestones.map((m, idx) => {
              const theme = CARD_ACCENTS[idx % CARD_ACCENTS.length];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    onOpenContext({
                      kind: 'history',
                      title: m.title,
                      subtitle: `${m.year} · ${m.dynastyOrPower}`,
                      badge: `${m.era.toUpperCase()} · ${m.year}`,
                      localSummary: m.summary,
                      wikiQuery: `${m.title} ${m.dynastyOrPower}`,
                      lat: m.lat,
                      lon: m.lon,
                    })
                  }
                  className={`spotlight-card ${theme.cls}`}
                  onMouseMove={handleSpotlightMove}
                  style={{ padding: '10px 12px', textAlign: 'left', cursor: 'pointer', width: '100%' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span className="mono" style={{ fontSize: 10.5, fontWeight: 700, color: theme.accent }}>{m.year}</span>
                    <span className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>{m.dynastyOrPower}</span>
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>{m.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--body)', lineHeight: 1.45, marginTop: 4 }}>{m.summary}</div>
                  <div className="mono" style={{ fontSize: 10, fontWeight: 600, color: theme.accent, marginTop: 6 }}>
                    Explore full history & map →
                  </div>
                </button>
              );
            })}

            {dossier && dossier.history.famousPeople.length > 0 && (
              <div className="spotlight-card card-lime" style={{ padding: 11 }}>
                <div className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--lime-neon)', marginBottom: 6 }}>NOTABLE FIGURES (CLICK FOR BIO)</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {dossier.history.famousPeople.map((p) => (
                    <button
                      key={p}
                      type="button"
                      className="tactile-btn"
                      onClick={() =>
                        onOpenContext({
                          kind: 'history',
                          title: p,
                          subtitle: `Historical Figure · ${location?.country ?? ''}`,
                          badge: 'BIOGRAPHY',
                          localSummary: `Key historical, cultural, or political figure associated with ${location?.name ?? location?.country}.`,
                          wikiQuery: p,
                          lat: location?.lat,
                          lon: location?.lon,
                        })
                      }
                      style={{ fontSize: 11.5, padding: '3px 9px', borderRadius: 999, background: 'rgba(255,252,246,0.78)', border: '1px solid var(--hairline)' }}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {dossier && dossier.history.sites.length > 0 && (
              <div>
                <div className="mono" style={{ fontSize: 10.5, color: 'var(--cyan-electric)', marginBottom: 6 }}>FORTS, MONUMENTS & HERITAGE SITES</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {dossier.history.sites.map((s, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        onOpenContext({
                          kind: 'history',
                          title: s.name,
                          subtitle: `${s.kind.toUpperCase()} · ${s.year}`,
                          badge: `${s.kind.toUpperCase()} · ${s.year}`,
                          localSummary: s.description,
                          wikiQuery: s.name,
                          lat: s.lat,
                          lon: s.lon,
                        })
                      }
                      className="spotlight-card card-cyan"
                      onMouseMove={handleSpotlightMove}
                      style={{ padding: '9px 11px', textAlign: 'left', cursor: 'pointer', width: '100%' }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{s.name}</span>
                        <span className="mono" style={{ fontSize: 10, color: 'var(--cyan-electric)' }}>{s.kind.toUpperCase()} · {s.year}</span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--body)', marginTop: 3 }}>{s.description}</div>
                      <div className="mono" style={{ fontSize: 10, fontWeight: 600, color: 'var(--cyan-electric)', marginTop: 5 }}>
                        Open archive & fly to site →
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* MODE 3: EXPLORE (Travel, UNESCO, Nature, Adventure, Practical Info) */}
        {mode === 'explore' && dossier && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              className="tactile-btn mono"
              onClick={() => {
                const text =
                  `Travel guide for ${location?.name ?? location?.country}. Currency is ${dossier.travel.currency}. Best season is ${dossier.travel.bestSeason}. ` +
                  dossier.travel.attractions.map((a) => `${a.name}: ${a.description}`).join(' ');
                onSpeak(text, `Travel Guide — ${location?.name ?? location?.country}`);
              }}
              style={{ alignSelf: 'flex-end', padding: '5px 10px', borderRadius: 7, fontSize: 11, color: 'var(--lime-neon)' }}
            >
              <Volume2 size={12} /> Audio Travel Guide
            </button>
            <div className="spotlight-card card-lime" onMouseMove={handleSpotlightMove} style={{ padding: 12 }}>
              <div className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--lime-neon)', marginBottom: 8 }}>PRACTICAL TRAVEL INTELLIGENCE</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12 }}>
                <div><div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>CURRENCY</div><strong>{dossier.travel.currency}</strong></div>
                <div><div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>BEST SEASON</div><strong>{dossier.travel.bestSeason}</strong></div>
                <div><div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>LANGUAGES</div><strong>{dossier.travel.language}</strong></div>
                <div><div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>EST. BUDGET</div><strong>{dossier.travel.budgetPerDayUsd}</strong></div>
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--body)', marginTop: 8, paddingTop: 7, borderTop: '1px solid var(--hairline)' }}>
                Visa note: {dossier.travel.visaNote}
              </div>
            </div>

            {dossier.travel.attractions.map((att, idx) => {
              const theme = CARD_ACCENTS[idx % CARD_ACCENTS.length];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    onOpenContext({
                      kind: 'travel',
                      title: att.name,
                      subtitle: `${att.category} · ★ ${att.rating}`,
                      badge: att.category.toUpperCase(),
                      localSummary: att.description,
                      hours: att.hours,
                      feeNote: att.feeNote,
                      wikiQuery: att.name,
                      lat: att.lat,
                      lon: att.lon,
                    })
                  }
                  className={`spotlight-card ${theme.cls}`}
                  onMouseMove={handleSpotlightMove}
                  style={{ padding: '10px 12px', textAlign: 'left', cursor: 'pointer', width: '100%' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: theme.accent }}>{att.category.toUpperCase()}</span>
                    <span className="mono" style={{ fontSize: 10.5, color: 'var(--muted)' }}>★ {att.rating}</span>
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>{att.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--body)', lineHeight: 1.45, marginTop: 4 }}>{att.description}</div>
                  <div className="mono" style={{ fontSize: 10.5, color: 'var(--muted)', marginTop: 7, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
                    <span>Hours: {att.hours}</span>
                    <span style={{ color: theme.accent, fontWeight: 600 }}>Full guide & map →</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* MODE 4: BEYOND EARTH & SCIENTIFIC ENVIRONMENT */}
        {mode === 'space' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            <button
              type="button"
              className="tactile-btn mono"
              onClick={() => {
                const text =
                  `Space and environment briefing for ${location?.name ?? location?.country}. ` +
                  (weather?.current ? `Current temperature is ${weather.current.temperature_2m.toFixed(1)} degrees Celsius, ${weather.condition}. ` : '') +
                  `There are ${flights.length} tracked aircraft in this sector and ${satellites.length} orbital satellites including the International Space Station. ` +
                  (moonTelemetry ? `Tonight's moon is ${moonTelemetry.phaseName} at ${moonTelemetry.illuminationPct} percent illumination.` : '');
                onSpeak(text, `Space & Environment — ${location?.name ?? location?.country}`);
              }}
              style={{ alignSelf: 'flex-end', padding: '5px 10px', borderRadius: 7, fontSize: 11, color: 'var(--tiffany-blue)' }}
            >
              <Volume2 size={12} /> Narrate Telemetry
            </button>
            {/* Weather & Scientific Provenance */}
            <div className="spotlight-card card-orange" onMouseMove={handleSpotlightMove} style={{ padding: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7 }}>
                <span className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--orange-highlighter)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <CloudSun size={13} /> ENVIRONMENT & AQI
                </span>
                <span className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>{weather?.timezone ?? ''}</span>
              </div>
              {weather?.current ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span className="mono" style={{ fontSize: 26, fontWeight: 700 }}>{weather.current.temperature_2m.toFixed(1)}°C</span>
                    <span style={{ fontSize: 13 }}>{weather.condition}</span>
                  </div>
                  <div className="mono" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 8, fontSize: 11 }}>
                    <div><div style={{ fontSize: 9.5, color: 'var(--muted)' }}>AQI / PM2.5</div><div>{weather.airQuality?.us_aqi ?? '—'} · {weather.airQuality?.pm2_5?.toFixed(1) ?? '—'}</div></div>
                    <div><div style={{ fontSize: 9.5, color: 'var(--muted)' }}>PM10 / O3</div><div>{weather.airQuality?.pm10?.toFixed(0) ?? '—'} · {weather.airQuality?.ozone?.toFixed(0) ?? '—'}</div></div>
                    <div><div style={{ fontSize: 9.5, color: 'var(--muted)' }}><Wind size={10} /> WIND</div><div>{weather.current.wind_speed_10m} km/h</div></div>
                  </div>
                  {weather.provenance && (
                    <div style={{ marginTop: 8, paddingTop: 7, borderTop: '1px solid var(--hairline)', fontSize: 10.5, color: 'var(--muted)', lineHeight: 1.4 }}>
                      Source: {weather.provenance.aqiSource}
                    </div>
                  )}
                  {dossier?.atmosphericBaseline && (
                    <div className="mono" style={{ marginTop: 5, fontSize: 10, color: 'var(--body)' }}>
                      Global Baseline: CO₂ {dossier.atmosphericBaseline.co2GlobalPpm} ppm (NOAA) · Ambient O₂ {dossier.atmosphericBaseline.o2AmbientPct}%
                    </div>
                  )}
                </>
              ) : (
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Loading atmospheric telemetry…</div>
              )}
            </div>

            {/* Governance, Constitution & Human Geography (Provenance-Tagged) */}
            {countryKnowledge && (
              <div className="spotlight-card card-cyan" onMouseMove={handleSpotlightMove} style={{ padding: 11 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span className="mono" style={{ fontSize: 10.2, fontWeight: 700, color: 'var(--cyan-electric)' }}>
                    GOVERNANCE &amp; HUMAN GEOGRAPHY ({countryKnowledge.profile.iso2})
                  </span>
                  {onOpenKnowledgeStudio && (
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => onOpenKnowledgeStudio('relations')}
                      style={{ padding: '3px 7px', borderRadius: 5, fontSize: 9.5, color: 'var(--tiffany-blue)' }}
                    >
                      Relations Graph →
                    </button>
                  )}
                </div>
                <div style={{ fontSize: 12.2, fontWeight: 600 }}>{countryKnowledge.profile.governance.systemType}</div>
                <div style={{ fontSize: 11, color: 'var(--body)', marginTop: 2 }}>{countryKnowledge.profile.governance.federalStructure}</div>
                <div className="mono" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 7, fontSize: 10 }}>
                  <div><span style={{ color: 'var(--muted)' }}>HDI ({countryKnowledge.profile.humanGeography.hdiYear}):</span> <strong>{countryKnowledge.profile.humanGeography.hdi}</strong></div>
                  <div><span style={{ color: 'var(--muted)' }}>MEDIAN AGE:</span> <strong>{countryKnowledge.profile.humanGeography.medianAge} yrs</strong></div>
                  <div><span style={{ color: 'var(--muted)' }}>FX RESERVES:</span> <strong>${countryKnowledge.profile.economyExtra.fxReservesUsdB}B</strong></div>
                  <div><span style={{ color: 'var(--muted)' }}>RENEWABLES:</span> <strong>{countryKnowledge.profile.economyExtra.energyMixRenewablePct}%</strong></div>
                </div>
                <div className="mono" style={{ fontSize: 9, color: 'var(--muted)', marginTop: 6 }}>
                  Sources: {countryKnowledge.profile.governance.source} · {countryKnowledge.profile.humanGeography.hdiSource}
                </div>
              </div>
            )}

            {/* Economy */}
            {economy && (
              <div className="spotlight-card card-tiffany" onMouseMove={handleSpotlightMove} style={{ padding: 11 }}>
                <div className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--tiffany-blue)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 7 }}>
                  <Landmark size={12} /> WORLD BANK INDICATORS ({economy.iso2})
                </div>
                <div className="mono" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, fontSize: 11.5 }}>
                  <div><div style={{ fontSize: 9.5, color: 'var(--muted)' }}>GDP GROWTH</div><strong>{economy.gdpGrowthPct !== null ? `${economy.gdpGrowthPct}%` : '—'}</strong></div>
                  <div><div style={{ fontSize: 9.5, color: 'var(--muted)' }}>INFLATION</div><strong>{economy.inflationPct !== null ? `${economy.inflationPct}%` : '—'}</strong></div>
                  <div><div style={{ fontSize: 9.5, color: 'var(--muted)' }}>UNEMPLOY</div><strong>{economy.unemploymentPct !== null ? `${economy.unemploymentPct}%` : '—'}</strong></div>
                </div>
              </div>
            )}

            {/* Live Aviation & Orbital Telemetry */}
            <div className="spotlight-card card-cyan" onMouseMove={handleSpotlightMove} style={{ padding: 11 }}>
              <div className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--cyan-electric)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 6 }}>
                <Plane size={12} /> LIVE AIRCRAFT IN SECTOR ({flights.length})
              </div>
              {flights.length === 0 ? (
                <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>No OpenSky aircraft cached in this sector right now.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {flights.slice(0, 4).map((f) => (
                    <div key={f.icao24} className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                      <span><strong>{f.callsign}</strong> ({f.originCountry})</span>
                      <span style={{ color: 'var(--muted)' }}>{f.altitudeM}m · {f.velocityMs}m/s</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="spotlight-card card-lime" onMouseMove={handleSpotlightMove} style={{ padding: 11 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--lime-neon)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Satellite size={12} /> ORBITAL & LUNAR ({satellites.length} TRACKED)
                </span>
                <button type="button" className="tactile-btn mono" onClick={() => onChangeGlobeMode('moon')} style={{ padding: '3px 7px', borderRadius: 5, fontSize: 10 }}>
                  <Moon size={10} /> Moon Mode
                </button>
              </div>
              {moonTelemetry && (
                <div className="mono" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, marginBottom: 6, color: 'var(--body)' }}>
                  <MoonPhaseGlyph fraction={moonPhaseFraction} size={20} />
                  <span>{moonTelemetry.phaseName} ({moonTelemetry.illuminationPct}% lit)</span>
                </div>
              )}
              {satellites.slice(0, 3).map((s) => (
                <div key={s.id} className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginTop: 3 }}>
                  <span><strong>{s.name}</strong></span>
                  <span style={{ color: 'var(--muted)' }}>{s.altitudeKm} km · {s.lat}°, {s.lon}°</span>
                </div>
              ))}
            </div>

            {/* Nearby Radius Scanner (25 - 500 km across Flights, Landmarks, Quakes & Cities) */}
            {location && (() => {
              const withinFlights = flights.filter(
                (f) => haversineKm(location.lat, location.lon, f.lat, f.lon) <= scanRadiusKm
              );
              const withinEvents = events.filter(
                (ev) => haversineKm(location.lat, location.lon, ev.lat, ev.lon) <= scanRadiusKm
              );
              const withinLandmarks = landmarks
                .map((lm) => ({
                  ...lm,
                  distanceKm: Math.round(haversineKm(location.lat, location.lon, lm.lat, lm.lon)),
                }))
                .filter((lm) => lm.distanceKm <= scanRadiusKm)
                .sort((a, b) => a.distanceKm - b.distanceKm);
              const withinCities = GLOBAL_CITIES.map((c) => ({
                ...c,
                distanceKm: Math.round(haversineKm(location.lat, location.lon, c.lat, c.lon)),
              }))
                .filter((c) => c.distanceKm > 1 && c.distanceKm <= scanRadiusKm)
                .sort((a, b) => a.distanceKm - b.distanceKm);

              return (
                <div className="spotlight-card card-cyan" onMouseMove={handleSpotlightMove} style={{ padding: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span className="mono" style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--cyan-electric)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Radar size={13} /> NEARBY RADIUS SCANNER
                    </span>
                    <div style={{ display: 'flex', gap: 3 }}>
                      {[25, 100, 250, 500].map((r) => (
                        <button
                          key={r}
                          type="button"
                          className="tactile-btn mono"
                          onClick={() => setScanRadiusKm(r)}
                          style={{
                            padding: '2px 6px',
                            borderRadius: 5,
                            fontSize: 9.5,
                            background: scanRadiusKm === r ? 'rgba(0, 210, 235, 0.22)' : undefined,
                            color: scanRadiusKm === r ? 'var(--cyan-electric)' : 'var(--muted)',
                          }}
                        >
                          {r}km
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mono" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, fontSize: 10.5, textAlign: 'center' }}>
                    <div style={{ padding: '5px 4px', borderRadius: 6, background: 'rgba(255,252,246,0.65)' }}>
                      <div style={{ fontSize: 9, color: 'var(--muted)' }}>FLIGHTS</div>
                      <strong>{withinFlights.length}</strong>
                    </div>
                    <div style={{ padding: '5px 4px', borderRadius: 6, background: 'rgba(255,252,246,0.65)' }}>
                      <div style={{ fontSize: 9, color: 'var(--muted)' }}>SITES</div>
                      <strong>{withinLandmarks.length}</strong>
                    </div>
                    <div style={{ padding: '5px 4px', borderRadius: 6, background: 'rgba(255,252,246,0.65)' }}>
                      <div style={{ fontSize: 9, color: 'var(--muted)' }}>EVENTS</div>
                      <strong>{withinEvents.length}</strong>
                    </div>
                    <div style={{ padding: '5px 4px', borderRadius: 6, background: 'rgba(255,252,246,0.65)' }}>
                      <div style={{ fontSize: 9, color: 'var(--muted)' }}>CITIES</div>
                      <strong>{withinCities.length}</strong>
                    </div>
                  </div>

                  {withinLandmarks.length > 0 && (
                    <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {withinLandmarks.slice(0, 4).map((lm) => (
                        <button
                          key={lm.id}
                          type="button"
                          className="tactile-btn"
                          onClick={() =>
                            onOpenContext({
                              kind: lm.group === 'history' ? 'history' : 'travel',
                              title: lm.name,
                              subtitle: `${lm.kind.toUpperCase()} · ${lm.distanceKm} km away`,
                              badge: lm.kind.toUpperCase(),
                              localSummary: lm.description,
                              hours: lm.hours ?? 'Check local listings',
                              feeNote: lm.feeNote ?? 'Verify entry tickets locally',
                              wikiQuery: lm.name,
                              lat: lm.lat,
                              lon: lm.lon,
                            })
                          }
                          style={{
                            width: '100%',
                            justifyContent: 'space-between',
                            padding: '5px 8px',
                            borderRadius: 6,
                            fontSize: 11.5,
                          }}
                        >
                          <span>{lm.group === 'history' ? '🏛' : '🧭'} {lm.name}</span>
                          <span className="mono" style={{ fontSize: 10, color: 'var(--cyan-electric)' }}>{lm.distanceKm} km</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {nearbyEvents.length > 0 && (
              <div>
                <div className="mono" style={{ fontSize: 10.5, color: 'var(--accent-disasters)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Flame size={12} /> NEAREST NATURAL EVENTS
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {nearbyEvents.map((ev) => (
                    <a key={ev.id} href={ev.url} target="_blank" rel="noreferrer" className="spotlight-card" style={{ padding: '8px 10px', textDecoration: 'none', color: 'inherit' }}>
                      <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--accent-disasters)' }}>
                        <span>{ev.kind.toUpperCase()} {ev.magnitude ? `M${ev.magnitude}` : ''}</span>
                        <span>{ev.distanceKm} km away</span>
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 500, marginTop: 2 }}>{ev.title}</div>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
