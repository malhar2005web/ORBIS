import {
  Activity,
  Cable,
  ChevronDown,
  ChevronRight,
  CloudSun,
  Compass,
  Flame,
  History,
  Layers,
  Moon,
  Newspaper,
  Plane,
  Radio,
  Satellite,
  Share2,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { GLOBAL_CITIES } from '../data/locations';
import { DimensionId, GlobeMode, LayerId, SelectedLocation, YourWorldTab } from '../types/atlas';

interface LayerDockProps {
  layers: Record<LayerId, boolean>;
  onToggleLayer: (id: LayerId) => void;
  onSelectLocation: (loc: SelectedLocation) => void;
  selectedId?: string;
  globeMode: GlobeMode;
  onToggleGlobeMode: () => void;
  nightLightsMode: boolean;
  onToggleNightLights: () => void;
  onOpenYourWorld: (tab: YourWorldTab) => void;
  onOpenDimension: (id: DimensionId) => void;
  onOpenKnowledgeStudio: (tab: 'compare' | 'relations' | 'cases' | 'datalab') => void;
}

interface LayerGroup {
  code: string;
  title: string;
  items: Array<{
    id: LayerId;
    label: string;
    color: string;
    bgTint: string;
    borderTint: string;
    icon: typeof Newspaper;
  }>;
}

const LAYER_GROUPS: LayerGroup[] = [
  {
    code: '01',
    title: 'LIVE INTELLIGENCE',
    items: [
      { id: 'news', label: 'News Intel', color: 'var(--cyan-electric)', bgTint: 'rgba(0, 240, 255, 0.16)', borderTint: 'rgba(0, 196, 224, 0.45)', icon: Newspaper },
      { id: 'radio', label: 'World Radio', color: 'var(--lime-neon)', bgTint: 'rgba(163, 255, 18, 0.16)', borderTint: 'rgba(124, 210, 0, 0.45)', icon: Radio },
      { id: 'pulse', label: 'World Pulse', color: 'var(--tiffany-blue)', bgTint: 'rgba(10, 186, 181, 0.16)', borderTint: 'rgba(10, 186, 181, 0.45)', icon: Activity },
      { id: 'arcs', label: 'Story Arcs', color: 'var(--orange-highlighter)', bgTint: 'rgba(255, 115, 0, 0.15)', borderTint: 'rgba(255, 115, 0, 0.45)', icon: Share2 },
    ],
  },
  {
    code: '02',
    title: 'SPACE & AVIATION',
    items: [
      { id: 'flights', label: 'Live Flights', color: 'var(--orange-highlighter)', bgTint: 'rgba(255, 115, 0, 0.15)', borderTint: 'rgba(255, 115, 0, 0.45)', icon: Plane },
      { id: 'satellites', label: 'ISS & Satellites', color: 'var(--cyan-electric)', bgTint: 'rgba(0, 240, 255, 0.16)', borderTint: 'rgba(0, 196, 224, 0.45)', icon: Satellite },
    ],
  },
  {
    code: '03',
    title: 'ENVIRONMENT',
    items: [
      { id: 'weather', label: 'Weather & AQI', color: 'var(--orange-highlighter)', bgTint: 'rgba(255, 115, 0, 0.15)', borderTint: 'rgba(255, 115, 0, 0.45)', icon: CloudSun },
      { id: 'disasters', label: 'Natural Disasters', color: 'var(--accent-disasters)', bgTint: 'rgba(217, 43, 43, 0.14)', borderTint: 'rgba(217, 43, 43, 0.42)', icon: Flame },
    ],
  },
  {
    code: '04',
    title: 'HISTORY & CULTURE',
    items: [
      { id: 'history', label: 'Timelines & Eras', color: 'var(--tiffany-blue)', bgTint: 'rgba(10, 186, 181, 0.16)', borderTint: 'rgba(10, 186, 181, 0.45)', icon: History },
    ],
  },
  {
    code: '05',
    title: 'TRAVEL & EXPLORE',
    items: [
      { id: 'travel', label: 'UNESCO & Parks', color: 'var(--lime-neon)', bgTint: 'rgba(163, 255, 18, 0.16)', borderTint: 'rgba(124, 210, 0, 0.45)', icon: Compass },
    ],
  },
  {
    code: '06',
    title: 'INFRASTRUCTURE',
    items: [
      { id: 'infrastructure', label: 'Cables & Shipping', color: 'var(--cyan-electric)', bgTint: 'rgba(0, 240, 255, 0.16)', borderTint: 'rgba(0, 196, 224, 0.45)', icon: Cable },
    ],
  },
];

const QUICK_HUBS = GLOBAL_CITIES.filter((c) =>
  ['pune', 'delhi', 'tokyo', 'new-york', 'london', 'beijing'].includes(c.id)
);

export function LayerDock({
  layers,
  onToggleLayer,
  onSelectLocation,
  selectedId,
  globeMode,
  onToggleGlobeMode,
  nightLightsMode,
  onToggleNightLights,
  onOpenYourWorld,
  onOpenDimension,
  onOpenKnowledgeStudio,
}: LayerDockProps) {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    '01': true,
    '02': true,
    '03': true,
    '04': false,
    '05': false,
    '06': true,
    '07': true,
    '08': true,
  });

  const toggleGroup = (code: string) => {
    setOpenGroups((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  return (
    <aside
      className="hud-item hud-scroll"
      style={{
        position: 'fixed',
        left: 14,
        top: 76,
        bottom: 72,
        zIndex: 25,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        width: 222,
        paddingRight: 2,
      }}
    >
      {/* 6-Category Layer Architecture */}
      <div className="glass-panel" style={{ borderRadius: 12, padding: 10 }}>
        <div
          className="mono"
          style={{
            fontSize: 10,
            color: 'var(--muted)',
            letterSpacing: '0.08em',
            marginBottom: 8,
            paddingLeft: 4,
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span>EARTH//OS LAYERS</span>
          <span>7 MODULES</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {LAYER_GROUPS.map((group) => {
            const isOpen = !!openGroups[group.code];
            return (
              <div
                key={group.code}
                style={{
                  borderRadius: 8,
                  border: '1px solid var(--hairline)',
                  background: 'rgba(255, 252, 246, 0.35)',
                  overflow: 'hidden',
                }}
              >
                <button
                  type="button"
                  onClick={() => toggleGroup(group.code)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 8px',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--ink)',
                  }}
                >
                  <span className="mono" style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.05em' }}>
                    <span style={{ color: 'var(--tiffany-blue)', marginRight: 5 }}>{group.code}</span>
                    {group.title}
                  </span>
                  {isOpen ? <ChevronDown size={12} color="var(--muted)" /> : <ChevronRight size={12} color="var(--muted)" />}
                </button>

                {isOpen && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '2px 5px 6px' }}>
                    {group.items.map((layer) => {
                      const Icon = layer.icon;
                      const active = layers[layer.id];
                      return (
                        <button
                          key={layer.id}
                          type="button"
                          className="tactile-btn"
                          onClick={() => onToggleLayer(layer.id)}
                          style={{
                            width: '100%',
                            justifyContent: 'space-between',
                            padding: '5px 8px',
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 500,
                            background: active ? layer.bgTint : 'transparent',
                            borderColor: active ? layer.borderTint : 'transparent',
                            color: active ? 'var(--ink)' : 'var(--muted)',
                          }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                            <Icon size={13} style={{ color: active ? layer.color : 'var(--muted)' }} />
                            <span>{layer.label}</span>
                          </span>
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: active ? layer.color : 'rgba(68,54,34,0.18)',
                            }}
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* 07 YOUR WORLD — Unified Discovery */}
          <div
            style={{
              borderRadius: 8,
              border: '1px solid rgba(0, 175, 200, 0.32)',
              background: 'rgba(0, 210, 235, 0.08)',
              overflow: 'hidden',
            }}
          >
            <button
              type="button"
              onClick={() => toggleGroup('07')}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 8px',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--ink)',
              }}
            >
              <span className="mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.05em' }}>
                <span style={{ color: 'var(--cyan-electric)', marginRight: 5 }}>07</span>
                YOUR WORLD
              </span>
              {openGroups['07'] ? <ChevronDown size={12} color="var(--muted)" /> : <ChevronRight size={12} color="var(--muted)" />}
            </button>

            {openGroups['07'] && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3, padding: '2px 5px 6px' }}>
                {(
                  [
                    { id: 'my-day', label: 'My Day Briefing', accent: 'var(--orange-highlighter)' },
                    { id: 'for-you', label: 'For You News', accent: 'var(--cyan-electric)' },
                    { id: 'culture-pulse', label: 'Culture Pulse', accent: 'var(--tiffany-blue)' },
                    { id: 'around-you', label: 'Around You', accent: 'var(--lime-neon)' },
                    { id: 'weekend', label: 'Weekend Explorer', accent: 'var(--orange-highlighter)' },
                    { id: 'community', label: 'Community // Submit', accent: 'var(--cyan-electric)' },
                    { id: 'saved', label: 'Saved Places', accent: 'var(--tiffany-blue)' },
                  ] as Array<{ id: YourWorldTab; label: string; accent: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="tactile-btn"
                    onClick={() => onOpenYourWorld(item.id)}
                    style={{
                      width: '100%',
                      justifyContent: 'space-between',
                      padding: '4.5px 8px',
                      borderRadius: 6,
                      fontSize: 11.5,
                      fontWeight: 600,
                      background: 'rgba(255, 252, 246, 0.72)',
                      color: 'var(--ink)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Sparkles size={11} style={{ color: item.accent }} />
                      <span>{item.label}</span>
                    </span>
                    <span className="mono" style={{ fontSize: 9, color: item.accent }}>OPEN</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 08 DIMENSIONS — 15 Unified Global Explorers */}
          <div
            style={{
              borderRadius: 8,
              border: '1px solid rgba(116, 204, 0, 0.35)',
              background: 'rgba(163, 255, 18, 0.08)',
              overflow: 'hidden',
            }}
          >
            <button
              type="button"
              onClick={() => toggleGroup('08')}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 8px',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--ink)',
              }}
            >
              <span className="mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.05em' }}>
                <span style={{ color: 'var(--lime-neon)', marginRight: 5 }}>08</span>
                DIMENSIONS (20)
              </span>
              {openGroups['08'] ? <ChevronDown size={12} color="var(--muted)" /> : <ChevronRight size={12} color="var(--muted)" />}
            </button>

            {openGroups['08'] && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3, padding: '2px 5px 6px' }}>
                {(
                  [
                    { id: 'lights-of-earth', label: '🌌 Lights of Earth', tag: 'NIGHT' },
                    { id: 'diplomacy', label: '🛡️ Geopolitics', tag: 'CORE' },
                    { id: 'human-geo', label: '👥 Human Geography', tag: 'HDI' },
                    { id: 'governance', label: '🏛️ Governance', tag: 'CHARTER' },
                    { id: 'climate-env', label: '🌦️ Climate Intel', tag: 'ENSO' },
                  ] as Array<{ id: DimensionId; label: string; tag: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="tactile-btn"
                    onClick={() => onOpenDimension(item.id)}
                    style={{
                      width: '100%',
                      justifyContent: 'space-between',
                      padding: '4.5px 8px',
                      borderRadius: 6,
                      fontSize: 11.2,
                      fontWeight: 600,
                      background: 'rgba(255, 252, 246, 0.72)',
                      color: 'var(--ink)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Layers size={10} style={{ color: 'var(--lime-neon)' }} />
                      <span>{item.label}</span>
                    </span>
                    <span className="mono" style={{ fontSize: 8.5, color: 'var(--tiffany-blue)' }}>{item.tag}</span>
                  </button>
                ))}
                <button
                  type="button"
                  className="tactile-btn"
                  onClick={() => onOpenKnowledgeStudio('compare')}
                  style={{
                    width: '100%',
                    justifyContent: 'space-between',
                    padding: '4.5px 8px',
                    borderRadius: 6,
                    fontSize: 11.2,
                    fontWeight: 700,
                    background: 'rgba(0, 210, 235, 0.14)',
                    color: 'var(--cyan-electric)',
                  }}
                >
                  <span>📊 Comparison &amp; Data Lab</span>
                  <span className="mono" style={{ fontSize: 8.5 }}>OPEN</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Night Mode & Moon Exploration Triggers */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 8 }}>
          <button
            type="button"
            className="tactile-btn"
            onClick={onToggleNightLights}
            style={{
              padding: '6.5px 7px',
              borderRadius: 8,
              fontSize: 11.2,
              fontWeight: 700,
              background: nightLightsMode ? 'rgba(255, 180, 40, 0.24)' : 'rgba(255, 252, 246, 0.72)',
              borderColor: nightLightsMode ? 'rgba(235, 145, 0, 0.65)' : 'var(--hairline-strong)',
              color: nightLightsMode ? '#b45309' : 'var(--ink)',
            }}
          >
            <Sparkles size={12} />
            <span>{nightLightsMode ? 'Day Globe' : 'Night Globe'}</span>
          </button>

          <button
            type="button"
            className="tactile-btn"
            onClick={onToggleGlobeMode}
            style={{
              padding: '6.5px 7px',
              borderRadius: 8,
              fontSize: 11.2,
              fontWeight: 600,
              background: globeMode === 'moon' ? 'rgba(0, 210, 235, 0.22)' : 'rgba(255, 115, 0, 0.14)',
              borderColor: globeMode === 'moon' ? 'rgba(0, 175, 200, 0.6)' : 'rgba(255, 115, 0, 0.45)',
              color: globeMode === 'moon' ? 'var(--cyan-electric)' : 'var(--orange-highlighter)',
            }}
          >
            <Moon size={12} />
            <span>{globeMode === 'moon' ? 'Earth' : 'Moon'}</span>
          </button>
        </div>
      </div>

      {/* Quick Global Hubs */}
      <div className="glass-panel" style={{ borderRadius: 12, padding: 10 }}>
        <div
          className="mono"
          style={{
            fontSize: 10,
            color: 'var(--muted)',
            letterSpacing: '0.08em',
            marginBottom: 7,
            paddingLeft: 4,
          }}
        >
          QUICK JUMP
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {QUICK_HUBS.map((city, idx) => {
            const active = selectedId === city.id;
            const pillColors = [
              { c: 'var(--cyan-electric)', bg: 'rgba(0, 240, 255, 0.16)', bd: 'rgba(0, 196, 224, 0.48)' },
              { c: 'var(--lime-neon)', bg: 'rgba(163, 255, 18, 0.16)', bd: 'rgba(124, 210, 0, 0.48)' },
              { c: 'var(--tiffany-blue)', bg: 'rgba(10, 186, 181, 0.16)', bd: 'rgba(10, 186, 181, 0.48)' },
              { c: 'var(--orange-highlighter)', bg: 'rgba(255, 115, 0, 0.16)', bd: 'rgba(255, 115, 0, 0.48)' },
            ][idx % 4];
            return (
              <button
                key={city.id}
                type="button"
                className="tactile-btn"
                onClick={() => onSelectLocation(city)}
                style={{
                  padding: '5px 8px',
                  borderRadius: 7,
                  fontSize: 11.5,
                  background: active ? pillColors.bg : 'rgba(255, 252, 246, 0.52)',
                  borderColor: active ? pillColors.bd : pillColors.bd.replace('0.48', '0.28'),
                  color: active ? pillColors.c : 'var(--ink)',
                }}
              >
                {city.name}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
