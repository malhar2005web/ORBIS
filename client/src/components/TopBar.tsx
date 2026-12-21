import {
  BarChart3,
  Check,
  Clock,
  Gamepad2,
  GitCompare,
  History,
  Layers,
  Moon,
  Pause,
  Play,
  Search,
  Share2,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { GLOBAL_CITIES } from '../data/locations';
import { getDailyHoroscope } from '../data/zodiac';
import { getWorldCountries } from '../three/geo';
import { EraStop, MoonTelemetry, SelectedLocation, Timespan } from '../types/atlas';

interface TopBarProps {
  timespan: Timespan;
  onChangeTimespan: (t: Timespan) => void;
  eraYear: number;
  eraStops: EraStop[];
  onChangeEraYear: (y: number) => void;
  onSelectLocation: (loc: SelectedLocation) => void;
  onOpenCompare: () => void;
  onOpenArcade: () => void;
  onOpenYourWorld: () => void;
  onOpenDimensions: () => void;
  onOpenKnowledgeStudio: () => void;
  nightLightsMode: boolean;
  onToggleNightLights: () => void;
  onOpenZodiac: () => void;
  onShareScene: () => void;
  zodiacSignId: string;
  moonTelemetry: MoonTelemetry | null;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  eventCount: number;
}

export function TopBar({
  timespan,
  onChangeTimespan,
  eraYear,
  eraStops,
  onChangeEraYear,
  onSelectLocation,
  onOpenCompare,
  onOpenArcade,
  onOpenYourWorld,
  onOpenDimensions,
  onOpenKnowledgeStudio,
  nightLightsMode,
  onToggleNightLights,
  onOpenZodiac,
  onShareScene,
  zodiacSignId,
  moonTelemetry,
  autoRotate,
  onToggleAutoRotate,
  eventCount,
}: TopBarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const daily = useMemo(
    () => getDailyHoroscope(zodiacSignId, moonTelemetry?.phaseName ?? 'First Quarter'),
    [zodiacSignId, moonTelemetry?.phaseName]
  );

  const allSearchable = useMemo<SelectedLocation[]>(() => {
    const countries = getWorldCountries().map<SelectedLocation>((c) => ({
      id: `country-${c.id}`,
      name: c.name,
      country: c.name,
      iso2: c.iso2,
      lat: c.centroid.lat,
      lon: c.centroid.lon,
      kind: 'country',
    }));
    return [...GLOBAL_CITIES, ...countries];
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GLOBAL_CITIES.slice(0, 8);
    return allSearchable
      .filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.country.toLowerCase().includes(q) ||
          item.iso2.toLowerCase() === q
      )
      .slice(0, 10);
  }, [query, allSearchable]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 0);
    } else {
      setQuery('');
    }
  }, [searchOpen]);

  return (
    <>
      <header
        className="hud-item"
        style={{
          position: 'fixed',
          top: 14,
          left: 14,
          right: 14,
          zIndex: 30,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          pointerEvents: 'none',
          flexWrap: 'wrap',
        }}
      >
        {/* Brand & Personal Zodiac Pill */}
        <div style={{ pointerEvents: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            className="glass-panel"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '7px 12px',
              borderRadius: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="live-dot" />
              <span
                className="mono"
                style={{ fontWeight: 700, fontSize: 13, letterSpacing: '0.06em', color: 'var(--ink)' }}
              >
                EARTH//LIVE
              </span>
            </div>
            <span style={{ width: 1, height: 14, background: 'var(--hairline)' }} />
            <span className="mono" style={{ fontSize: 10.5, color: 'var(--muted)' }}>
              {eventCount} SIGNALS
            </span>
          </div>

          <button
            type="button"
            className="glass-panel tactile-btn"
            onClick={onOpenZodiac}
            title="Daily Horoscope & Color of the Day"
            style={{
              padding: '7px 11px',
              borderRadius: 10,
              fontSize: 12,
              fontWeight: 600,
              gap: 7,
            }}
          >
            <span>{daily.sign.symbol} {daily.sign.name}</span>
            <span
              style={{
                width: 11,
                height: 11,
                borderRadius: '50%',
                background: daily.luckyColorHex,
                border: '1.5px solid rgba(255,255,255,0.85)',
              }}
            />
          </button>
        </div>

        {/* Center Command Search Trigger */}
        <button
          type="button"
          className="glass-panel tactile-btn"
          onClick={() => setSearchOpen(true)}
          style={{
            pointerEvents: 'auto',
            padding: '8px 12px',
            borderRadius: 10,
            minWidth: 210,
            maxWidth: 290,
            justifyContent: 'space-between',
            color: 'var(--muted)',
            fontSize: 12.5,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <Search size={13} />
            <span>Search Pune, Shanghai, Tokyo…</span>
          </span>
          <kbd
            className="mono"
            style={{
              fontSize: 10,
              padding: '2px 5px',
              borderRadius: 5,
              background: 'rgba(235, 224, 206, 0.78)',
              border: '1px solid var(--hairline)',
              color: 'var(--body)',
            }}
          >
            Ctrl K
          </kbd>
        </button>

        {/* Place-Specific Historical Era Stops + News Window + Briefing + Compare */}
        <div
          className="glass-panel"
          style={{
            pointerEvents: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            padding: 5,
            borderRadius: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 3, paddingLeft: 4 }}>
            <History size={12} color="var(--orange-highlighter)" />
            {eraStops.map((era) => {
              const active = eraYear === era.year;
              return (
                <button
                  key={`${era.year}-${era.label}`}
                  type="button"
                  className="tactile-btn mono"
                  onClick={() => onChangeEraYear(era.year)}
                  title={`${era.eraTitle}: ${era.summary}`}
                  style={{
                    padding: '4px 7px',
                    borderRadius: 6,
                    fontSize: 10.5,
                    background: active ? 'rgba(255, 115, 0, 0.2)' : 'transparent',
                    borderColor: active ? 'rgba(255, 115, 0, 0.52)' : 'transparent',
                    color: active ? 'var(--orange-highlighter)' : 'var(--muted)',
                  }}
                >
                  {era.label}
                </button>
              );
            })}
          </div>

          <span style={{ width: 1, height: 16, background: 'var(--hairline)' }} />

          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Clock size={12} color="var(--muted)" />
            {(['24h', '7d', '30d'] as Timespan[]).map((span) => {
              const active = timespan === span;
              return (
                <button
                  key={span}
                  type="button"
                  className="tactile-btn mono"
                  onClick={() => onChangeTimespan(span)}
                  style={{
                    padding: '4px 6px',
                    borderRadius: 6,
                    fontSize: 10.5,
                    background: active ? 'rgba(0, 210, 235, 0.18)' : 'transparent',
                    borderColor: active ? 'rgba(0, 175, 200, 0.45)' : 'transparent',
                    color: active ? 'var(--cyan-electric)' : 'var(--muted)',
                  }}
                >
                  {span}
                </button>
              );
            })}
          </div>

          <span style={{ width: 1, height: 16, background: 'var(--hairline)' }} />

          <button
            type="button"
            className="tactile-btn"
            onClick={onOpenYourWorld}
            title="EARTH//LIVE YOUR WORLD — My Day, For You, Culture Pulse, Around You & Weekend Planner"
            style={{
              padding: '5px 9px',
              borderRadius: 7,
              fontSize: 11.5,
              fontWeight: 700,
              background: 'rgba(0, 210, 235, 0.16)',
              borderColor: 'rgba(0, 175, 200, 0.45)',
              color: 'var(--cyan-electric)',
            }}
          >
            <Sparkles size={12} />
            <span>Your World</span>
          </button>

          <button
            type="button"
            className="tactile-btn"
            onClick={onOpenDimensions}
            title="EARTH//LIVE DIMENSIONS — 20 Interactive Global Explorers (Geopolitics, Human Geo, Governance, Climate, Oceans, Space & more)"
            style={{
              padding: '5px 9px',
              borderRadius: 7,
              fontSize: 11.5,
              fontWeight: 700,
              background: 'rgba(163, 255, 18, 0.18)',
              borderColor: 'rgba(116, 204, 0, 0.48)',
              color: 'var(--lime-neon)',
            }}
          >
            <Layers size={12} />
            <span>Dimensions (20)</span>
          </button>

          <button
            type="button"
            className="tactile-btn"
            onClick={onOpenKnowledgeStudio}
            title="EARTH//LIVE WORLD LAB — Country Comparison Studio, International Relations Graph, Case Studies & World Data Lab"
            style={{
              padding: '5px 9px',
              borderRadius: 7,
              fontSize: 11.5,
              fontWeight: 700,
              background: 'rgba(10, 186, 181, 0.18)',
              borderColor: 'rgba(10, 186, 181, 0.48)',
              color: 'var(--tiffany-blue)',
            }}
          >
            <BarChart3 size={12} />
            <span>World Lab</span>
          </button>

          <button
            type="button"
            className="tactile-btn"
            onClick={onToggleNightLights}
            title="Lights of Earth — Switch Globe to NASA Black Marble Night Mode"
            style={{
              padding: '5px 9px',
              borderRadius: 7,
              fontSize: 11.5,
              fontWeight: 700,
              background: nightLightsMode ? 'rgba(255, 180, 40, 0.25)' : 'rgba(255, 252, 246, 0.72)',
              borderColor: nightLightsMode ? 'rgba(235, 145, 0, 0.65)' : 'var(--hairline-strong)',
              color: nightLightsMode ? '#b45309' : 'var(--ink)',
            }}
          >
            {nightLightsMode ? <Sun size={12} /> : <Moon size={12} />}
            <span>{nightLightsMode ? 'Day Globe' : 'Night Lights'}</span>
          </button>

          <button
            type="button"
            className="tactile-btn"
            onClick={onOpenArcade}
            title="EARTH//LIVE ARCADE — Geography & Global Quiz Modes"
            style={{
              padding: '5px 9px',
              borderRadius: 7,
              fontSize: 11.5,
              fontWeight: 700,
              background: 'rgba(255, 115, 0, 0.17)',
              borderColor: 'rgba(217, 87, 0, 0.45)',
              color: 'var(--orange-highlighter)',
            }}
          >
            <Gamepad2 size={12} />
            <span>Arcade</span>
          </button>

          <button
            type="button"
            className="tactile-btn"
            onClick={onOpenCompare}
            style={{
              padding: '5px 9px',
              borderRadius: 7,
              fontSize: 11.5,
              fontWeight: 600,
              background: 'rgba(10, 186, 181, 0.16)',
              borderColor: 'rgba(10, 186, 181, 0.42)',
              color: 'var(--tiffany-blue)',
            }}
          >
            <GitCompare size={12} />
            <span>Compare</span>
          </button>

          <button
            type="button"
            className="tactile-btn"
            onClick={() => {
              onShareScene();
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}
            title="Copy shareable scene URL"
            style={{
              padding: '5px 8px',
              borderRadius: 7,
              fontSize: 11,
              fontWeight: 600,
              background: copied ? 'rgba(163, 255, 18, 0.2)' : undefined,
              color: copied ? 'var(--lime-neon)' : 'var(--ink)',
            }}
          >
            {copied ? <Check size={12} /> : <Share2 size={12} />}
            <span>{copied ? 'Copied' : 'Share'}</span>
          </button>

          <button
            type="button"
            className="tactile-btn"
            onClick={onToggleAutoRotate}
            title={autoRotate ? 'Pause globe orbit' : 'Resume globe orbit'}
            style={{
              padding: '5px 7px',
              borderRadius: 7,
              fontSize: 11.5,
              color: autoRotate ? 'var(--lime-neon)' : 'var(--muted)',
            }}
          >
            {autoRotate ? <Pause size={12} /> : <Play size={12} />}
          </button>
        </div>
      </header>

      {searchOpen && (
        <div
          onClick={() => setSearchOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: 'rgba(42, 34, 22, 0.32)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            paddingTop: 84,
          }}
        >
          <div
            className="glass-panel"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(540px, 92vw)',
              borderRadius: 12,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '12px 14px',
                borderBottom: '1px solid var(--hairline)',
              }}
            >
              <Search size={16} color="var(--cyan-electric)" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && results[0]) {
                    onSelectLocation(results[0]);
                    setSearchOpen(false);
                  }
                }}
                placeholder="Search Tokyo, Pune, Shanghai, Berlin, India…"
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: 'var(--ink)',
                  fontSize: 14,
                  fontFamily: 'inherit',
                }}
              />
              <button
                type="button"
                className="tactile-btn"
                onClick={() => setSearchOpen(false)}
                style={{ padding: 4, borderRadius: 6 }}
              >
                <X size={14} />
              </button>
            </div>

            <div className="hud-scroll" style={{ maxHeight: 340, padding: 6 }}>
              {results.length === 0 ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>
                  No matching city or country found.
                </div>
              ) : (
                results.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectLocation(item);
                      setSearchOpen(false);
                    }}
                    className="tactile-btn"
                    style={{
                      width: '100%',
                      justifyContent: 'space-between',
                      padding: '9px 12px',
                      borderRadius: 8,
                      borderColor: 'transparent',
                      background: 'transparent',
                      textAlign: 'left',
                    }}
                  >
                    <div>
                      <span style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)' }}>
                        {item.name}
                      </span>
                      {item.kind === 'city' && (
                        <span style={{ fontSize: 12, color: 'var(--muted)', marginLeft: 8 }}>
                          {item.country}
                        </span>
                      )}
                    </div>
                    <span className="mono" style={{ fontSize: 11, color: 'var(--cyan-electric)' }}>
                      {item.kind.toUpperCase()} · {item.iso2}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
