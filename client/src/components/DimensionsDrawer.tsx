import {
  Compass,
  Film,
  Globe2,
  Images,
  Layers,
  MapPin,
  Moon,
  Search,
  Sparkles,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DimensionArc,
  DimensionFeature,
  DimensionId,
  DimensionModuleCatalogItem,
  DimensionPayload,
  DimensionSatelliteCompare,
  NightLightsDataset,
  RichMediaBundle,
} from '../types/atlas';
import { ContextSelection } from './DetailContextModal';

interface DimensionsDrawerProps {
  open: boolean;
  activeDimension: DimensionId;
  selectedFeatureId?: string | null;
  nightLightsMode: boolean;
  nightLightsDataset: NightLightsDataset;
  onToggleNightLights: () => void;
  onChangeNightLightsDataset: (d: NightLightsDataset) => void;
  onChangeDimension: (id: DimensionId) => void;
  onClose: () => void;
  onSyncGlobeOverlay: (features: DimensionFeature[], arcs: DimensionArc[]) => void;
  onFlyToCoords: (lat: number, lon: number, label: string, country: string) => void;
  onOpenContext: (sel: ContextSelection) => void;
  onSpeak: (text: string, title?: string) => void;
}

const ACCENT_MAP = {
  cyan: { cls: 'card-cyan', color: 'var(--cyan-electric)' },
  lime: { cls: 'card-lime', color: 'var(--lime-neon)' },
  tiffany: { cls: 'card-tiffany', color: 'var(--tiffany-blue)' },
  orange: { cls: 'card-orange', color: 'var(--orange-highlighter)' },
} as const;

const DIMENSION_CHIPS: Array<{ id: DimensionId; emoji: string; label: string; sprint?: boolean }> = [
  { id: 'ocean', emoji: '🌊', label: 'Oceans', sprint: true },
  { id: 'earth-obs', emoji: '🛰️', label: 'Earth Obs', sprint: true },
  { id: 'space-missions', emoji: '🚀', label: 'Space', sprint: true },
  { id: 'lights-of-earth', emoji: '🌌', label: 'Night Lights', sprint: true },
  { id: 'diplomacy', emoji: '🛡️', label: 'Geopolitics', sprint: true },
  { id: 'economy', emoji: '🌐', label: 'Economy' },
  { id: 'human-geo', emoji: '👥', label: 'Human Geo' },
  { id: 'resources-energy', emoji: '⚡', label: 'Energy & Res' },
  { id: 'governance', emoji: '🏛️', label: 'Governance' },
  { id: 'climate-env', emoji: '🌦️', label: 'Climate Intel' },
  { id: 'geology', emoji: '🌋', label: 'Geology' },
  { id: 'sports', emoji: '🏟️', label: 'Sports' },
  { id: 'startups', emoji: '🏢', label: 'Startups' },
  { id: 'agriculture', emoji: '🌱', label: 'Agri & Food' },
  { id: 'megaprojects', emoji: '🏗️', label: 'Mega Builds' },
  { id: 'wildlife', emoji: '🐘', label: 'Wildlife' },
  { id: 'astronomy', emoji: '🔭', label: 'Night Sky' },
  { id: 'culture', emoji: '📜', label: 'Culture' },
  { id: 'cyber', emoji: '🔌', label: 'Cyber Infra' },
  { id: 'trade', emoji: '🚢', label: 'Trade' },
];

function SatelliteCompareSlider({ compare }: { compare: DimensionSatelliteCompare }) {
  const [splitPct, setSplitPct] = useState(52);
  return (
    <div
      style={{
        marginTop: 7,
        borderRadius: 9,
        overflow: 'hidden',
        border: '1px solid var(--hairline-strong)',
        background: '#11161f',
      }}
    >
      <div style={{ position: 'relative', width: '100%', height: 148, userSelect: 'none' }}>
        <img
          src={compare.afterUrl}
          alt={compare.afterLabel}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
        />
        <img
          src={compare.beforeUrl}
          alt={compare.beforeLabel}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: `${splitPct}%`,
            width: 2,
            background: '#00f0ff',
            boxShadow: '0 0 8px rgba(0, 240, 255, 0.9)',
            pointerEvents: 'none',
          }}
        />
        <span
          className="mono"
          style={{
            position: 'absolute',
            top: 6,
            left: 6,
            fontSize: 9,
            fontWeight: 700,
            padding: '2px 6px',
            borderRadius: 5,
            background: 'rgba(15, 22, 34, 0.78)',
            color: '#fff',
          }}
        >
          {compare.beforeLabel}
        </span>
        <span
          className="mono"
          style={{
            position: 'absolute',
            top: 6,
            right: 6,
            fontSize: 9,
            fontWeight: 700,
            padding: '2px 6px',
            borderRadius: 5,
            background: 'rgba(10, 186, 181, 0.85)',
            color: '#fff',
          }}
        >
          {compare.afterLabel}
        </span>
      </div>
      <div
        style={{
          padding: '6px 9px',
          background: 'rgba(255, 252, 246, 0.94)',
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
        }}
      >
        <input
          type="range"
          min={5}
          max={95}
          value={splitPct}
          onChange={(e) => setSplitPct(Number(e.target.value))}
          style={{ width: '100%', accentColor: 'var(--tiffany-blue)', cursor: 'ew-resize' }}
          aria-label="Compare before and after satellite imagery"
        />
        <div className="mono" style={{ fontSize: 9.2, color: 'var(--muted)' }}>
          {compare.caption}
        </div>
      </div>
    </div>
  );
}

export function DimensionsDrawer({
  open,
  activeDimension,
  selectedFeatureId,
  nightLightsMode,
  nightLightsDataset,
  onToggleNightLights,
  onChangeNightLightsDataset,
  onChangeDimension,
  onClose,
  onSyncGlobeOverlay,
  onFlyToCoords,
  onOpenContext,
  onSpeak,
}: DimensionsDrawerProps) {
  const [payload, setPayload] = useState<DimensionPayload | null>(null);
  const [catalog, setCatalog] = useState<DimensionModuleCatalogItem[]>([]);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [pinOnGlobe, setPinOnGlobe] = useState(true);
  const [expandedMediaId, setExpandedMediaId] = useState<string | null>(null);
  const [mediaById, setMediaById] = useState<Record<string, RichMediaBundle | 'loading'>>({});
  const [activeVideoIdxById, setActiveVideoIdxById] = useState<Record<string, number>>({});
  const featureRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const toggleFeatureMedia = async (feat: DimensionFeature) => {
    if (expandedMediaId === feat.id) {
      setExpandedMediaId(null);
      return;
    }
    setExpandedMediaId(feat.id);
    if (mediaById[feat.id]) return;
    setMediaById((prev) => ({ ...prev, [feat.id]: 'loading' }));
    try {
      const r = await fetch(
        `/api/dimensions/media?q=${encodeURIComponent(feat.title)}&wikiQuery=${encodeURIComponent(
          feat.wikiQuery || feat.title
        )}&dimensionId=${encodeURIComponent(feat.dimensionId)}`
      );
      const j = await r.json();
      setMediaById((prev) => ({
        ...prev,
        [feat.id]: (j?.data as RichMediaBundle) ?? { query: feat.title, images: [], videos: [] },
      }));
    } catch {
      setMediaById((prev) => ({
        ...prev,
        [feat.id]: { query: feat.title, images: [], videos: [] },
      }));
    }
  };

  useEffect(() => {
    fetch('/api/dimensions')
      .then((r) => r.json())
      .then((j) => {
        if (Array.isArray(j?.data?.modules)) setCatalog(j.data.modules);
      })
      .catch(() => undefined);
  }, []);

  const loadDimension = useCallback(
    async (id: DimensionId, cat: string, q: string) => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/dimensions/${encodeURIComponent(id)}?category=${encodeURIComponent(cat)}&q=${encodeURIComponent(q)}`
        );
        const j = await res.json();
        if (j?.data) {
          setPayload(j.data as DimensionPayload);
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    setCategory('All');
    setQuery('');
  }, [activeDimension]);

  useEffect(() => {
    if (!open) return;
    void loadDimension(activeDimension, category, query);
  }, [open, activeDimension, category, query, loadDimension]);

  useEffect(() => {
    if (!open || !pinOnGlobe || !payload) {
      if (!pinOnGlobe) onSyncGlobeOverlay([], []);
      return;
    }
    onSyncGlobeOverlay(payload.features, payload.arcs);
  }, [open, pinOnGlobe, payload, onSyncGlobeOverlay]);

  useEffect(() => {
    if (!open || !selectedFeatureId) return;
    const node = featureRefs.current[selectedFeatureId];
    node?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [open, selectedFeatureId]);

  const activeMeta = useMemo(
    () =>
      payload?.module ??
      catalog.find((m) => m.id === activeDimension) ?? {
        id: activeDimension,
        code: '01',
        title: 'Dimensions Explorer',
        shortTitle: 'Dimensions',
        subtitle: '',
        accent: 'cyan' as const,
        hasLiveFeed: true,
        sourceNote: '',
      },
    [payload, catalog, activeDimension]
  );

  if (!open) return null;

  const accentStyle = ACCENT_MAP[activeMeta.accent] ?? ACCENT_MAP.cyan;

  return (
    <aside
      className="glass-panel hud-item"
      style={{
        position: 'fixed',
        top: 66,
        left: 16,
        bottom: 16,
        width: 'min(540px, calc(100vw - 32px))',
        zIndex: 44,
        borderRadius: 15,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '11px 14px',
          borderBottom: '1px solid var(--hairline)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(255, 252, 246, 0.72)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <span
            style={{
              width: 30,
              height: 30,
              borderRadius: 9,
              background: 'rgba(10, 186, 181, 0.16)',
              border: '1px solid rgba(10, 186, 181, 0.45)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Layers size={15} color={accentStyle.color} />
          </span>
          <div>
            <div className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink)' }}>
              EARTH//LIVE · DIMENSIONS ({activeMeta.code}/20)
            </div>
            <div className="mono" style={{ fontSize: 10, color: accentStyle.color }}>
              {activeMeta.title} · {activeMeta.hasLiveFeed ? 'LIVE + CURATED' : 'CURATED ATLAS'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <button
            type="button"
            className="tactile-btn mono"
            onClick={() => setPinOnGlobe((p) => !p)}
            style={{
              padding: '4px 8px',
              borderRadius: 7,
              fontSize: 10,
              background: pinOnGlobe ? 'rgba(0, 210, 235, 0.18)' : undefined,
              color: pinOnGlobe ? 'var(--cyan-electric)' : 'var(--muted)',
            }}
          >
            <Globe2 size={11} /> {pinOnGlobe ? '3D Pins On' : '3D Pins Off'}
          </button>
          <button type="button" className="tactile-btn" onClick={onClose} style={{ padding: 6, borderRadius: 8 }}>
            <X size={14} />
          </button>
        </div>
      </div>

      {/* 15-Dimension Compact Plugin Switcher */}
      <div
        style={{
          padding: '8px 10px',
          borderBottom: '1px solid var(--hairline)',
          background: 'rgba(246, 239, 227, 0.62)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 4,
          flexShrink: 0,
        }}
      >
        {DIMENSION_CHIPS.map((d) => {
          const active = d.id === activeDimension;
          return (
            <button
              key={d.id}
              type="button"
              className="tactile-btn mono"
              onClick={() => onChangeDimension(d.id)}
              style={{
                padding: '3.5px 7px',
                borderRadius: 6,
                fontSize: 10.2,
                fontWeight: active ? 700 : 500,
                background: active
                  ? 'rgba(0, 210, 235, 0.22)'
                  : d.sprint
                    ? 'rgba(163, 255, 18, 0.14)'
                    : 'rgba(255, 255, 255, 0.65)',
                borderColor: active
                  ? 'rgba(0, 175, 200, 0.58)'
                  : d.sprint
                    ? 'rgba(116, 204, 0, 0.4)'
                    : 'var(--hairline)',
                color: active ? 'var(--cyan-electric)' : 'var(--ink)',
              }}
            >
              <span>{d.emoji}</span>
              <span>{d.label}</span>
              {d.sprint && (
                <span style={{ fontSize: 8.5, color: 'var(--lime-neon)', fontWeight: 700 }}>★</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div className="hud-scroll" style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* Summary Banner + Narrate */}
        <div className={`spotlight-card ${accentStyle.cls}`} style={{ padding: '10px 12px', borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: accentStyle.color }}>
              {activeMeta.sprintPick ? '★ SPRINT PRIORITY MODULE · ' : ''}
              {activeMeta.sourceNote}
            </span>
            {payload && (
              <button
                type="button"
                className="tactile-btn mono"
                onClick={() =>
                  onSpeak(
                    `${activeMeta.title}. ${activeMeta.subtitle}. Top highlights: ${payload.features
                      .slice(0, 3)
                      .map((f) => `${f.title} (${f.metricValue})`)
                      .join('. ')}.`,
                    activeMeta.title
                  )
                }
                style={{ padding: '3px 7px', borderRadius: 6, fontSize: 9.5 }}
              >
                <Volume2 size={10} /> Narrate
              </button>
            )}
          </div>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)', marginTop: 3 }}>
            {activeMeta.subtitle}
          </div>
        </div>

        {/* Dedicated NASA Black Marble Globe Switch & Dataset Selector */}
        {activeDimension === 'lights-of-earth' && (
          <div
            style={{
              padding: '9px 11px',
              borderRadius: 10,
              border: '1px solid rgba(255, 165, 0, 0.45)',
              background: 'linear-gradient(135deg, rgba(16, 23, 38, 0.92), rgba(28, 36, 54, 0.92))',
              color: '#f8fafc',
              display: 'flex',
              flexDirection: 'column',
              gap: 7,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div>
                <div className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: '#ffcf70' }}>
                  NASA BLACK MARBLE · 3D GLOBE NIGHT MODE
                </div>
                <div style={{ fontSize: 11.5, color: '#cbd5e1', marginTop: 1 }}>
                  {nightLightsMode
                    ? '3D Earth is in Night Mode — explore glowing cities & rivers'
                    : 'Switch 3D Earth into Night Mode to view NASA Black Marble radiance'}
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleNightLights}
                className="tactile-btn mono"
                style={{
                  padding: '6px 10px',
                  borderRadius: 7,
                  fontSize: 10.5,
                  fontWeight: 700,
                  background: nightLightsMode ? '#ffcf70' : '#00f0ff',
                  color: '#09101d',
                  flexShrink: 0,
                }}
              >
                {nightLightsMode ? <Sun size={11} /> : <Moon size={11} />}
                <span>{nightLightsMode ? 'Day Earth' : 'Night Mode ON'}</span>
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {(
                [
                  { id: 'modern', label: 'Black Marble (Latest)' },
                  { id: '2012', label: '2012 CityLights' },
                  { id: 'summer', label: 'Summer Jun ’25' },
                  { id: 'winter', label: 'Winter Dec ’25' },
                ] as Array<{ id: NightLightsDataset; label: string }>
              ).map((ds) => {
                const active = nightLightsDataset === ds.id && nightLightsMode;
                return (
                  <button
                    key={ds.id}
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => onChangeNightLightsDataset(ds.id)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: 6,
                      fontSize: 9.8,
                      fontWeight: active ? 700 : 500,
                      background: active ? 'rgba(255, 207, 112, 0.28)' : 'rgba(255,255,255,0.1)',
                      borderColor: active ? '#ffcf70' : 'rgba(255,255,255,0.2)',
                      color: active ? '#ffcf70' : '#e2e8f0',
                    }}
                  >
                    {ds.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* KPI Cards Grid */}
        {payload && payload.summaryMetrics.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
            {payload.summaryMetrics.map((m) => {
              const st = ACCENT_MAP[m.accent] ?? ACCENT_MAP.cyan;
              return (
                <div
                  key={m.label}
                  className={`${st.cls} spotlight-card`}
                  style={{ padding: '8px 10px', borderRadius: 9, borderWidth: 1, borderStyle: 'solid' }}
                >
                  <div className="mono" style={{ fontSize: 9, fontWeight: 700, color: st.color }}>
                    {m.label}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>
                    {m.value}
                  </div>
                  <div className="mono" style={{ fontSize: 9.2, color: 'var(--muted)', marginTop: 1 }}>
                    {m.detail}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Search + Category Filters */}
        {payload && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ position: 'relative' }}>
              <Search size={13} color="var(--muted)" style={{ position: 'absolute', left: 9, top: 9 }} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Filter ${activeMeta.shortTitle} nodes by country, name or topic...`}
                style={{
                  width: '100%',
                  padding: '6px 10px 6px 28px',
                  borderRadius: 8,
                  border: '1px solid var(--hairline-strong)',
                  background: '#fff',
                  fontSize: 11.8,
                }}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {payload.categories.map((cat) => {
                const active = cat === category;
                return (
                  <button
                    key={cat}
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => setCategory(cat)}
                    style={{
                      padding: '3.5px 8px',
                      borderRadius: 6,
                      fontSize: 9.8,
                      background: active ? 'rgba(10, 186, 181, 0.2)' : 'rgba(255,255,255,0.68)',
                      color: active ? 'var(--tiffany-blue)' : 'var(--ink)',
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Globe Corridors / Arcs */}
        {payload && payload.arcs.length > 0 && (
          <div style={{ padding: '7px 9px', borderRadius: 9, background: 'rgba(255,255,255,0.58)', border: '1px solid var(--hairline)' }}>
            <div className="mono" style={{ fontSize: 9.2, fontWeight: 700, color: 'var(--tiffany-blue)', marginBottom: 4 }}>
              ACTIVE 3D GLOBE CORRIDORS ({payload.arcs.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {payload.arcs.map((arc) => (
                <div key={arc.id} className="mono" style={{ fontSize: 10, color: 'var(--body)', display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <span>➜ {arc.label}</span>
                  <span style={{ color: 'var(--muted)' }}>{arc.metric}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Loading or Feature Cards */}
        {loading && (
          <div className="mono" style={{ textAlign: 'center', padding: 20, fontSize: 11.5, color: 'var(--muted)' }}>
            Loading live telemetry & geo-nodes for {activeMeta.title}…
          </div>
        )}

        {!loading &&
          payload?.features.map((feat, idx) => {
            const cardAccent = ACCENT_MAP[(['cyan', 'lime', 'tiffany', 'orange'] as const)[idx % 4]];
            const highlighted = selectedFeatureId === feat.id;
            return (
              <div
                key={feat.id}
                ref={(el) => {
                  featureRefs.current[feat.id] = el;
                }}
                className={`${cardAccent.cls} spotlight-card`}
                style={{
                  padding: 11,
                  borderRadius: 11,
                  borderWidth: highlighted ? 2 : 1,
                  borderStyle: 'solid',
                  borderColor: highlighted ? 'var(--cyan-electric)' : undefined,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span className="mono" style={{ fontSize: 9.3, fontWeight: 700, color: cardAccent.color }}>
                    {feat.isLive ? '● LIVE · ' : ''}
                    {feat.category.toUpperCase()} · {feat.country}
                  </span>
                  <span className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--ink)' }}>
                    {feat.metricValue}
                  </span>
                </div>

                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--ink)', marginTop: 3 }}>
                  {feat.title}
                </div>
                <div className="mono" style={{ fontSize: 9.8, color: 'var(--muted)', marginTop: 1 }}>
                  {feat.subtitle}
                </div>

                {feat.compareImagery && <SatelliteCompareSlider compare={feat.compareImagery} />}

                {!feat.compareImagery && feat.imageUrl && (
                  <div
                    style={{
                      marginTop: 7,
                      borderRadius: 9,
                      overflow: 'hidden',
                      border: '1px solid var(--hairline)',
                      background: '#161b22',
                      position: 'relative',
                    }}
                  >
                    <img
                      src={feat.imageUrl}
                      alt={feat.title}
                      loading="lazy"
                      onError={(e) => {
                        if (e.currentTarget.parentElement) {
                          e.currentTarget.parentElement.style.display = 'none';
                        }
                      }}
                      style={{ width: '100%', maxHeight: 145, objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                )}

                <p style={{ margin: '6px 0', fontSize: 11.8, lineHeight: 1.44, color: 'var(--body)' }}>
                  {feat.description}
                </p>

                {feat.facts.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 7 }}>
                    {feat.facts.slice(0, 3).map((fact, i) => (
                      <div key={i} className="mono" style={{ fontSize: 9.8, color: 'var(--body)' }}>
                        • {fact}
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => onFlyToCoords(feat.lat, feat.lon, feat.title, feat.country)}
                      style={{ padding: '4px 8px', borderRadius: 7, fontSize: 10, color: 'var(--cyan-electric)' }}
                    >
                      <MapPin size={10} /> Fly on Globe
                    </button>
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() =>
                        onOpenContext({
                          kind: 'history',
                          title: feat.title,
                          subtitle: `${feat.subtitle} · ${feat.country}`,
                          badge: `${activeMeta.title.toUpperCase()} · ${feat.category.toUpperCase()}`,
                          localSummary: `${feat.description}\n\n${feat.facts.join(' · ')}`,
                          wikiQuery: feat.wikiQuery || feat.title,
                          lat: feat.lat,
                          lon: feat.lon,
                        })
                      }
                      style={{ padding: '4px 8px', borderRadius: 7, fontSize: 10, color: 'var(--tiffany-blue)' }}
                    >
                      <Compass size={10} /> Deep Context
                    </button>
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => void toggleFeatureMedia(feat)}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 7,
                        fontSize: 10,
                        background: expandedMediaId === feat.id ? 'rgba(255, 115, 0, 0.2)' : undefined,
                        color: 'var(--orange-highlighter)',
                      }}
                    >
                      <Film size={10} /> {expandedMediaId === feat.id ? 'Hide Media' : 'Photos & Video'}
                    </button>
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() =>
                        onSpeak(`${feat.title}. ${feat.description} ${feat.facts.join('. ')}`, feat.title)
                      }
                      style={{ padding: '4px 8px', borderRadius: 7, fontSize: 10 }}
                    >
                      <Sparkles size={10} /> Narrate
                    </button>
                  </div>
                  <span className="mono" style={{ fontSize: 9, color: 'var(--muted)' }}>
                    {feat.source}
                  </span>
                </div>

                {expandedMediaId === feat.id && (() => {
                  const bundle = mediaById[feat.id];
                  if (!bundle || bundle === 'loading') {
                    return (
                      <div className="mono" style={{ marginTop: 8, padding: 10, borderRadius: 8, background: 'rgba(255,255,255,0.65)', fontSize: 10.2, color: 'var(--muted)', textAlign: 'center' }}>
                        Fetching Wikimedia photos &amp; NASA / Commons video clips…
                      </div>
                    );
                  }
                  const vidIdx = activeVideoIdxById[feat.id] ?? 0;
                  const activeVid = bundle.videos[vidIdx];
                  return (
                    <div
                      style={{
                        marginTop: 8,
                        padding: 8,
                        borderRadius: 9,
                        background: 'rgba(255,255,255,0.78)',
                        border: '1px solid var(--hairline)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 7,
                      }}
                    >
                      {activeVid ? (
                        <div style={{ borderRadius: 8, overflow: 'hidden', background: '#0e131a', border: '1px solid var(--hairline)' }}>
                          <video
                            key={activeVid.url}
                            src={activeVid.url}
                            poster={activeVid.poster}
                            controls
                            playsInline
                            preload="metadata"
                            style={{ width: '100%', maxHeight: 195, display: 'block', background: '#000' }}
                          />
                          <div style={{ padding: '5px 8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, background: 'rgba(255,252,246,0.92)' }}>
                            <span className="mono" style={{ fontSize: 9.2, color: 'var(--ink)', fontWeight: 600 }}>
                              ▶ {activeVid.title} ({activeVid.source})
                            </span>
                            {bundle.videos.length > 1 && (
                              <div style={{ display: 'flex', gap: 3 }}>
                                {bundle.videos.map((_v, vIndex) => (
                                  <button
                                    key={vIndex}
                                    type="button"
                                    className="tactile-btn mono"
                                    onClick={() => setActiveVideoIdxById((p) => ({ ...p, [feat.id]: vIndex }))}
                                    style={{
                                      padding: '2px 6px',
                                      borderRadius: 5,
                                      fontSize: 9,
                                      background: vIndex === vidIdx ? 'rgba(255,115,0,0.2)' : undefined,
                                      color: vIndex === vidIdx ? 'var(--orange-highlighter)' : 'var(--muted)',
                                    }}
                                  >
                                    Clip {vIndex + 1}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="mono" style={{ fontSize: 9.6, color: 'var(--muted)' }}>
                          No direct Commons/NASA video file matched — photo gallery shown below.
                        </div>
                      )}

                      {bundle.images.length > 0 && (
                        <div>
                          <div className="mono" style={{ fontSize: 9.2, fontWeight: 700, color: 'var(--tiffany-blue)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Images size={10} /> PHOTO GALLERY ({bundle.images.length})
                          </div>
                          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 3 }}>
                            {bundle.images.map((im, iIdx) => (
                              <a
                                key={iIdx}
                                href={im.url}
                                target="_blank"
                                rel="noreferrer"
                                title={im.caption}
                                style={{
                                  flexShrink: 0,
                                  width: 112,
                                  height: 74,
                                  borderRadius: 7,
                                  overflow: 'hidden',
                                  border: '1px solid var(--hairline)',
                                  display: 'block',
                                  background: '#e5dfd3',
                                }}
                              >
                                <img
                                  src={im.url}
                                  alt={im.caption}
                                  loading="lazy"
                                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            );
          })}
      </div>
    </aside>
  );
}
