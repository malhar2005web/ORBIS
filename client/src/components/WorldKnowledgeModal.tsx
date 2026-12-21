import {
  BarChart3,
  BookOpen,
  Download,
  Globe2,
  Landmark,
  MapPin,
  Network,
  Scale,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  CountryComparisonResult,
  GlobalCaseStudy,
  InternationalRelationEdge,
  RelationCategory,
  WorldBankIndicatorMeta,
} from '../types/atlas';

export type KnowledgeStudioTab = 'compare' | 'relations' | 'cases' | 'datalab';

interface WorldKnowledgeModalProps {
  open: boolean;
  initialTab?: KnowledgeStudioTab;
  onClose: () => void;
  onFlyToCoords: (lat: number, lon: number, label: string, country: string) => void;
  onShowRelationArcs?: (edges: InternationalRelationEdge[]) => void;
  onSpeak: (text: string, title?: string) => void;
}

const COUNTRY_COLORS = ['#00c4e0', '#ff7300', '#467a00', '#0abab5', '#9333ea', '#dc2626'];

const COUNTRY_OPTIONS = [
  { iso2: 'IN', name: 'India' },
  { iso2: 'JP', name: 'Japan' },
  { iso2: 'US', name: 'United States' },
  { iso2: 'DE', name: 'Germany' },
  { iso2: 'CN', name: 'China' },
  { iso2: 'GB', name: 'United Kingdom' },
  { iso2: 'BR', name: 'Brazil' },
  { iso2: 'FR', name: 'France' },
  { iso2: 'AE', name: 'UAE' },
  { iso2: 'AU', name: 'Australia' },
  { iso2: 'SG', name: 'Singapore' },
  { iso2: 'SA', name: 'Saudi Arabia' },
];

const SNAPSHOT_TABLE_ROWS: Array<{ code: string; label: string }> = [
  { code: 'SP.POP.TOTL', label: 'Population' },
  { code: 'NY.GDP.MKTP.CD', label: 'GDP (current US$)' },
  { code: 'NY.GDP.PCAP.CD', label: 'GDP per capita' },
  { code: 'EN.POP.DNST', label: 'Population density' },
  { code: 'SP.DYN.LE00.IN', label: 'Life expectancy' },
  { code: 'EG.ELC.RNEW.ZS', label: 'Renewable electricity share' },
  { code: 'NE.EXP.GNFS.ZS', label: 'Exports (% of GDP)' },
  { code: 'FP.CPI.TOTL.ZG', label: 'Inflation (CPI %)' },
  { code: 'SL.UEM.TOTL.ZS', label: 'Unemployment (%)' },
  { code: 'SP.URB.TOTL.IN.ZS', label: 'Urbanization (%)' },
];

function MultiLineTrendChart({
  countries,
  seriesByIso2,
  unit,
}: {
  countries: Array<{ iso2: string; name: string }>;
  seriesByIso2: Record<string, Array<{ year: number; value: number }>>;
  unit: string;
}) {
  const width = 620;
  const height = 220;
  const padL = 56;
  const padR = 20;
  const padT = 18;
  const padB = 30;

  const allPts = Object.values(seriesByIso2).flat();
  if (allPts.length === 0) {
    return (
      <div className="mono" style={{ padding: 24, textAlign: 'center', fontSize: 11, color: 'var(--muted)' }}>
        No historical time series data returned for this indicator/range.
      </div>
    );
  }

  const minY = Math.min(...allPts.map((p) => p.year));
  const maxY = Math.max(...allPts.map((p) => p.year));
  const vals = allPts.map((p) => p.value);
  const minV = Math.min(0, ...vals);
  const maxV = Math.max(...vals) * 1.06 || 1;

  const xPos = (yr: number) =>
    padL + ((yr - minY) / Math.max(1, maxY - minY)) * (width - padL - padR);
  const yPos = (v: number) =>
    padT + (1 - (v - minV) / Math.max(1e-6, maxV - minV)) * (height - padT - padB);

  const formatTick = (v: number) => {
    if (Math.abs(v) >= 1e12) return `${(v / 1e12).toFixed(1)}T`;
    if (Math.abs(v) >= 1e9) return `${(v / 1e9).toFixed(0)}B`;
    if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(0)}M`;
    if (Math.abs(v) >= 1000) return `${(v / 1000).toFixed(0)}k`;
    return v.toFixed(1);
  };

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minV + t * (maxV - minV));
  const xStep = Math.max(2, Math.ceil((maxY - minY) / 6));
  const xTicks: number[] = [];
  for (let yr = minY; yr <= maxY; yr += xStep) xTicks.push(yr);
  if (xTicks[xTicks.length - 1] !== maxY) xTicks.push(maxY);

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        {yTicks.map((val, idx) => {
          const y = yPos(val);
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="rgba(68,54,34,0.12)" strokeDasharray="3 3" />
              <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9.5" fill="#6b5e4d" fontFamily="monospace">
                {formatTick(val)}
              </text>
            </g>
          );
        })}
        {xTicks.map((yr) => (
          <text key={yr} x={xPos(yr)} y={height - 8} textAnchor="middle" fontSize="9.5" fill="#6b5e4d" fontFamily="monospace">
            {yr}
          </text>
        ))}

        {countries.map((c, idx) => {
          const pts = seriesByIso2[c.iso2] ?? [];
          if (pts.length < 2) return null;
          const color = COUNTRY_COLORS[idx % COUNTRY_COLORS.length];
          const d = pts
            .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xPos(p.year).toFixed(1)} ${yPos(p.value).toFixed(1)}`)
            .join(' ');
          const last = pts[pts.length - 1];
          return (
            <g key={c.iso2}>
              <path d={d} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={xPos(last.year)} cy={yPos(last.value)} r="3.6" fill={color} />
            </g>
          );
        })}
      </svg>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', marginTop: 4 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {countries.map((c, idx) => (
            <span key={c.iso2} className="mono" style={{ fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700 }}>
              <span style={{ width: 9, height: 9, borderRadius: 99, background: COUNTRY_COLORS[idx % COUNTRY_COLORS.length] }} />
              {c.name}
            </span>
          ))}
        </div>
        <span className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>Unit: {unit}</span>
      </div>
    </div>
  );
}

function RadarProfileChart({ countries }: { countries: CountryComparisonResult['countries'] }) {
  const axes: Array<{ key: keyof CountryComparisonResult['countries'][0]['radarNormalized']; label: string }> = [
    { key: 'gdpScale', label: 'GDP Scale' },
    { key: 'gdpPerCapita', label: 'GDP/Capita' },
    { key: 'lifeExpectancy', label: 'Life Exp' },
    { key: 'urbanization', label: 'Urban %' },
    { key: 'renewables', label: 'Renewables' },
    { key: 'exportsShare', label: 'Exports %' },
  ];
  const size = 250;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 84;

  const pt = (idx: number, pct: number) => {
    const angle = (Math.PI * 2 * idx) / axes.length - Math.PI / 2;
    const r = (Math.max(8, pct) / 100) * radius;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
  };

  return (
    <svg viewBox={`0 0 ${size} ${size}`} style={{ width: '100%', maxWidth: 245, margin: '0 auto', display: 'block' }}>
      {[25, 50, 75, 100].map((ring) => (
        <polygon
          key={ring}
          points={axes.map((_, i) => pt(i, ring).join(',')).join(' ')}
          fill="none"
          stroke="rgba(68,54,34,0.14)"
          strokeWidth="1"
        />
      ))}
      {axes.map((ax, i) => {
        const [x, y] = pt(i, 100);
        const [lx, ly] = pt(i, 120);
        return (
          <g key={ax.key}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(68,54,34,0.16)" strokeWidth="1" />
            <text x={lx} y={ly + 3} textAnchor="middle" fontSize="9" fill="#443622" fontFamily="monospace" fontWeight="600">
              {ax.label}
            </text>
          </g>
        );
      })}
      {countries.slice(0, 4).map((c, idx) => {
        const col = COUNTRY_COLORS[idx % COUNTRY_COLORS.length];
        const pts = axes.map((ax, i) => pt(i, c.radarNormalized[ax.key]).join(',')).join(' ');
        return (
          <polygon
            key={c.iso2}
            points={pts}
            fill={col}
            fillOpacity={0.18}
            stroke={col}
            strokeWidth="2"
          />
        );
      })}
    </svg>
  );
}

export function WorldKnowledgeModal({
  open,
  initialTab = 'compare',
  onClose,
  onFlyToCoords,
  onShowRelationArcs,
  onSpeak,
}: WorldKnowledgeModalProps) {
  const [tab, setTab] = useState<KnowledgeStudioTab>(initialTab);
  const [selectedCountries, setSelectedCountries] = useState<string[]>(['IN', 'JP', 'DE']);
  const [indicators, setIndicators] = useState<WorldBankIndicatorMeta[]>([]);
  const [activeIndicator, setActiveIndicator] = useState('NY.GDP.MKTP.CD');
  const [startYear, setStartYear] = useState(2005);
  const [endYear, setEndYear] = useState(2024);
  const [compareData, setCompareData] = useState<CountryComparisonResult | null>(null);
  const [compareLoading, setCompareLoading] = useState(false);

  // Relations Graph
  const [relIso2, setRelIso2] = useState('IN');
  const [relType, setRelType] = useState('All');
  const [relTypes, setRelTypes] = useState<string[]>(['All']);
  const [relations, setRelations] = useState<InternationalRelationEdge[]>([]);
  const [activeRelation, setActiveRelation] = useState<InternationalRelationEdge | null>(null);

  // Case Studies
  const [caseTheme, setCaseTheme] = useState('All');
  const [caseThemes, setCaseThemes] = useState<string[]>(['All']);
  const [caseStudies, setCaseStudies] = useState<GlobalCaseStudy[]>([]);
  const [selectedCase, setSelectedCase] = useState<GlobalCaseStudy | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!open) return;
    fetch('/api/knowledge/indicators')
      .then((r) => r.json())
      .then((j) => {
        if (Array.isArray(j?.data?.indicators)) setIndicators(j.data.indicators);
      })
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    if (!open || (tab !== 'compare' && tab !== 'datalab')) return;
    let cancelled = false;
    setCompareLoading(true);
    fetch(
      `/api/knowledge/compare?countries=${encodeURIComponent(
        selectedCountries.join(',')
      )}&indicator=${encodeURIComponent(activeIndicator)}&startYear=${startYear}&endYear=${endYear}`
    )
      .then((r) => r.json())
      .then((j) => {
        if (!cancelled && j?.data) setCompareData(j.data as CountryComparisonResult);
      })
      .finally(() => {
        if (!cancelled) setCompareLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, tab, selectedCountries, activeIndicator, startYear, endYear]);

  useEffect(() => {
    if (!open || tab !== 'relations') return;
    let cancelled = false;
    fetch(`/api/knowledge/relations?iso2=${encodeURIComponent(relIso2)}&type=${encodeURIComponent(relType)}`)
      .then((r) => r.json())
      .then((j) => {
        if (cancelled || !j?.data) return;
        const rows = (j.data.relations ?? []) as InternationalRelationEdge[];
        setRelations(rows);
        setRelTypes(j.data.relationTypes ?? ['All']);
        setActiveRelation(rows[0] ?? null);
        onShowRelationArcs?.(rows);
      });
    return () => {
      cancelled = true;
    };
  }, [open, tab, relIso2, relType, onShowRelationArcs]);

  useEffect(() => {
    if (!open || tab !== 'cases') return;
    let cancelled = false;
    fetch(`/api/knowledge/case-studies?theme=${encodeURIComponent(caseTheme)}`)
      .then((r) => r.json())
      .then((j) => {
        if (cancelled || !j?.data) return;
        const list = (j.data.caseStudies ?? []) as GlobalCaseStudy[];
        setCaseStudies(list);
        setCaseThemes(j.data.themes ?? ['All']);
        setSelectedCase((prev) => (prev && list.some((c) => c.id === prev.id) ? prev : list[0] ?? null));
      });
    return () => {
      cancelled = true;
    };
  }, [open, tab, caseTheme]);

  const toggleCountry = (iso2: string) => {
    setSelectedCountries((prev) => {
      if (prev.includes(iso2)) {
        return prev.length <= 2 ? prev : prev.filter((x) => x !== iso2);
      }
      if (prev.length >= 5) return [...prev.slice(1), iso2];
      return [...prev, iso2];
    });
  };

  const indicatorCategories = useMemo(
    () => [...new Set(indicators.map((i) => i.category))],
    [indicators]
  );

  const exportCsv = () => {
    if (!compareData) return;
    const yearsSet = new Set<number>();
    for (const arr of Object.values(compareData.seriesByIso2)) {
      for (const p of arr) yearsSet.add(p.year);
    }
    const years = [...yearsSet].sort((a, b) => a - b);
    const header = ['Year', ...compareData.countries.map((c) => `${c.name} (${c.iso2})`)].join(',');
    const lines = years.map((yr) => {
      const cells = compareData.countries.map((c) => {
        const hit = compareData.seriesByIso2[c.iso2]?.find((p) => p.year === yr);
        return hit ? String(hit.value) : '';
      });
      return [yr, ...cells].join(',');
    });
    const csv = [
      `# Indicator: ${compareData.seriesIndicator.label} (${compareData.seriesIndicator.code})`,
      `# Source: ${compareData.seriesIndicator.source}`,
      header,
      ...lines,
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `earthlive_${compareData.seriesIndicator.code}_${startYear}-${endYear}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 75,
        background: 'rgba(34, 28, 19, 0.36)',
        backdropFilter: 'blur(9px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 14,
      }}
    >
      <div
        className="glass-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(1080px, 96vw)',
          maxHeight: '89vh',
          borderRadius: 16,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Top Modal Bar */}
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--hairline)',
            background: 'rgba(255, 252, 246, 0.78)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Globe2 size={18} color="var(--cyan-electric)" />
            <div>
              <div className="mono" style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>
                EARTH//LIVE · GLOBAL KNOWLEDGE &amp; DATA STUDIO
              </div>
              <div className="mono" style={{ fontSize: 9.8, color: 'var(--tiffany-blue)' }}>
                Comparison Studio · International Relations · Case Studies · World Data Lab
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            {(
              [
                { id: 'compare', label: 'Comparison Studio', icon: Scale, col: 'var(--cyan-electric)' },
                { id: 'relations', label: 'Relations Graph', icon: Network, col: 'var(--tiffany-blue)' },
                { id: 'cases', label: 'Case Studies', icon: BookOpen, col: 'var(--orange-highlighter)' },
                { id: 'datalab', label: 'World Data Lab', icon: BarChart3, col: 'var(--lime-neon)' },
              ] as Array<{ id: KnowledgeStudioTab; label: string; icon: typeof Scale; col: string }>
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="tactile-btn mono"
                  onClick={() => setTab(item.id)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 7,
                    fontSize: 10.5,
                    fontWeight: active ? 700 : 500,
                    background: active ? 'rgba(0, 210, 235, 0.18)' : 'rgba(255,255,255,0.68)',
                    borderColor: active ? item.col : 'var(--hairline)',
                    color: active ? item.col : 'var(--ink)',
                  }}
                >
                  <Icon size={12} /> {item.label}
                </button>
              );
            })}
            <button type="button" className="tactile-btn" onClick={onClose} style={{ padding: 6, borderRadius: 8 }}>
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="hud-scroll" style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
          {/* SHARED COUNTRY SELECTOR FOR COMPARE & WORLD DATA LAB */}
          {(tab === 'compare' || tab === 'datalab') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="card-cyan" style={{ padding: 11, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 7 }}>
                  <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--cyan-electric)' }}>
                    SELECT 2–5 COUNTRIES · WORLD BANK LIVE + VERIFIED PROVENANCE
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => setSelectedCountries(['IN', 'JP'])}
                      style={{ padding: '3px 8px', borderRadius: 6, fontSize: 9.8 }}
                    >
                      India vs Japan
                    </button>
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => setSelectedCountries(['IN', 'CN', 'US'])}
                      style={{ padding: '3px 8px', borderRadius: 6, fontSize: 9.8 }}
                    >
                      IN vs CN vs US
                    </button>
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => setSelectedCountries(['DE', 'GB', 'FR'])}
                      style={{ padding: '3px 8px', borderRadius: 6, fontSize: 9.8 }}
                    >
                      Europe Big 3
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {COUNTRY_OPTIONS.map((c) => {
                    const idx = selectedCountries.indexOf(c.iso2);
                    const active = idx !== -1;
                    return (
                      <button
                        key={c.iso2}
                        type="button"
                        className="tactile-btn mono"
                        onClick={() => toggleCountry(c.iso2)}
                        style={{
                          padding: '4px 9px',
                          borderRadius: 7,
                          fontSize: 10.2,
                          fontWeight: active ? 700 : 500,
                          background: active ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.45)',
                          borderColor: active ? COUNTRY_COLORS[idx % COUNTRY_COLORS.length] : 'var(--hairline)',
                          color: active ? COUNTRY_COLORS[idx % COUNTRY_COLORS.length] : 'var(--ink)',
                        }}
                      >
                        {active ? '✓ ' : ''}
                        {c.name} ({c.iso2})
                      </button>
                    );
                  })}
                </div>
              </div>

              {compareLoading && (
                <div className="mono" style={{ padding: 26, textAlign: 'center', fontSize: 12, color: 'var(--muted)' }}>
                  Querying World Bank multi-country indicators &amp; governance profiles…
                </div>
              )}

              {!compareLoading && compareData && tab === 'compare' && (
                <>
                  {/* Chart Row: Historical Trend + Radar Profile */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.55fr) minmax(240px, 1fr)', gap: 12 }}>
                    <div className="card-tiffany" style={{ padding: 12, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                        <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--tiffany-blue)' }}>
                          TREND · {compareData.seriesIndicator.label.toUpperCase()} ({startYear}–{endYear})
                        </span>
                        <select
                          value={activeIndicator}
                          onChange={(e) => setActiveIndicator(e.target.value)}
                          style={{ padding: '4px 7px', borderRadius: 6, fontSize: 11, border: '1px solid var(--hairline-strong)', background: '#fff' }}
                        >
                          {indicators.map((ind) => (
                            <option key={ind.code} value={ind.code}>
                              {ind.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <MultiLineTrendChart
                        countries={compareData.countries}
                        seriesByIso2={compareData.seriesByIso2}
                        unit={compareData.seriesIndicator.unit}
                      />
                    </div>

                    <div className="card-orange" style={{ padding: 12, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
                      <div className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--orange-highlighter)', marginBottom: 4 }}>
                        MULTI-DIMENSIONAL RADAR
                      </div>
                      <RadarProfileChart countries={compareData.countries} />
                    </div>
                  </div>

                  {/* Provenance Table: Population, GDP, GDP/Capita, Density, Life Exp, Renewables, Exports */}
                  <div className="card-lime" style={{ padding: 12, borderRadius: 11, borderWidth: 1, borderStyle: 'solid', overflowX: 'auto' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--lime-neon)' }}>
                        COUNTRY MATRIX · VERIFIED YEAR &amp; SOURCE PROVENANCE
                      </span>
                      <button
                        type="button"
                        className="tactile-btn mono"
                        onClick={() => {
                          const summary = compareData.countries
                            .map(
                              (c) =>
                                `${c.name}: Population ${c.metrics['SP.POP.TOTL']?.formatted}, GDP ${c.metrics['NY.GDP.MKTP.CD']?.formatted}, per capita ${c.metrics['NY.GDP.PCAP.CD']?.formatted}, life expectancy ${c.metrics['SP.DYN.LE00.IN']?.formatted}.`
                            )
                            .join(' ');
                          onSpeak(summary, 'Country Comparison Studio');
                        }}
                        style={{ padding: '4px 8px', borderRadius: 6, fontSize: 9.8 }}
                      >
                        <Volume2 size={10} /> Narrate
                      </button>
                    </div>

                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.8 }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--hairline-strong)' }}>
                          <th style={{ textAlign: 'left', padding: '6px 8px' }}>Indicator</th>
                          {compareData.countries.map((c, idx) => (
                            <th key={c.iso2} style={{ textAlign: 'left', padding: '6px 8px', color: COUNTRY_COLORS[idx % COUNTRY_COLORS.length] }}>
                              {c.name}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {SNAPSHOT_TABLE_ROWS.map((row) => (
                          <tr key={row.code} style={{ borderBottom: '1px solid var(--hairline)' }}>
                            <td style={{ padding: '6px 8px', fontWeight: 600 }}>{row.label}</td>
                            {compareData.countries.map((c) => {
                              const m = c.metrics[row.code];
                              return (
                                <td key={c.iso2} style={{ padding: '6px 8px' }}>
                                  <div style={{ fontWeight: 700 }}>{m?.formatted ?? '—'}</div>
                                  <div className="mono" style={{ fontSize: 8.8, color: 'var(--muted)' }}>
                                    {m?.year} · {m?.source}
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Governance & Constitutions + Human Geography Side-by-Side Comparison */}
                  <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(compareData.countries.length, 3)}, minmax(0, 1fr))`, gap: 10 }}>
                    {compareData.countries.map((c, idx) => (
                      <div
                        key={c.iso2}
                        className={(['card-cyan', 'card-orange', 'card-tiffany', 'card-lime'] as const)[idx % 4]}
                        style={{ padding: 11, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}
                      >
                        <div className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: COUNTRY_COLORS[idx % COUNTRY_COLORS.length] }}>
                          <Landmark size={10} /> GOVERNANCE &amp; HUMAN GEO · {c.name.toUpperCase()}
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>{c.profile.governance.systemType}</div>
                        <div style={{ fontSize: 11.2, color: 'var(--body)', marginTop: 2 }}>{c.profile.governance.federalStructure}</div>
                        <div className="mono" style={{ fontSize: 9.6, color: 'var(--muted)', marginTop: 5 }}>
                          Upper: {c.profile.governance.upperHouse}
                        </div>
                        <div className="mono" style={{ fontSize: 9.6, color: 'var(--muted)' }}>
                          Lower: {c.profile.governance.lowerHouse}
                        </div>
                        <div className="mono" style={{ fontSize: 9.6, color: 'var(--muted)', marginTop: 3 }}>
                          Electoral: {c.profile.governance.electoralSystem}
                        </div>
                        <div style={{ marginTop: 7, paddingTop: 6, borderTop: '1px solid var(--hairline)', fontSize: 11 }}>
                          <strong>HDI ({c.profile.humanGeography.hdiYear}):</strong> {c.profile.humanGeography.hdi} ·{' '}
                          <strong>Median Age:</strong> {c.profile.humanGeography.medianAge} yrs ·{' '}
                          <strong>FX Reserves:</strong> ${c.profile.economyExtra.fxReservesUsdB}B
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* WORLD DATA LAB TAB */}
              {!compareLoading && compareData && tab === 'datalab' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="card-lime" style={{ padding: 12, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                      <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--lime-neon)' }}>
                        WORLD DATA LAB · CUSTOM INDICATOR &amp; YEAR-RANGE RESEARCH
                      </span>
                      <button
                        type="button"
                        className="tactile-btn mono"
                        onClick={exportCsv}
                        style={{ padding: '4px 9px', borderRadius: 7, fontSize: 10, color: 'var(--tiffany-blue)' }}
                      >
                        <Download size={11} /> Export CSV
                      </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr', gap: 8, marginBottom: 10 }}>
                      <select
                        value={activeIndicator}
                        onChange={(e) => setActiveIndicator(e.target.value)}
                        style={{ padding: '6px 8px', borderRadius: 7, border: '1px solid var(--hairline-strong)', background: '#fff', fontSize: 12 }}
                      >
                        {indicatorCategories.map((cat) => (
                          <optgroup key={cat} label={cat}>
                            {indicators
                              .filter((i) => i.category === cat)
                              .map((i) => (
                                <option key={i.code} value={i.code}>
                                  {i.label} ({i.unit})
                                </option>
                              ))}
                          </optgroup>
                        ))}
                      </select>

                      <label className="mono" style={{ fontSize: 10, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        Start Year: {startYear}
                        <input type="range" min={1995} max={2020} value={startYear} onChange={(e) => setStartYear(Number(e.target.value))} />
                      </label>

                      <label className="mono" style={{ fontSize: 10, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        End Year: {endYear}
                        <input type="range" min={Math.max(startYear + 2, 2005)} max={2024} value={endYear} onChange={(e) => setEndYear(Number(e.target.value))} />
                      </label>
                    </div>

                    <MultiLineTrendChart
                      countries={compareData.countries}
                      seriesByIso2={compareData.seriesByIso2}
                      unit={compareData.seriesIndicator.unit}
                    />
                  </div>

                  <div className="card-tiffany" style={{ padding: 11, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
                    <div className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--tiffany-blue)', marginBottom: 6 }}>
                      LATEST OBSERVED VALUES &amp; DATASET METADATA
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
                      {compareData.countries.map((c, idx) => {
                        const pts = compareData.seriesByIso2[c.iso2] ?? [];
                        const first = pts[0];
                        const last = pts[pts.length - 1];
                        const pctDelta =
                          first && last && first.value !== 0
                            ? (((last.value - first.value) / Math.abs(first.value)) * 100).toFixed(1)
                            : null;
                        return (
                          <div key={c.iso2} style={{ padding: '8px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.75)', border: '1px solid var(--hairline)' }}>
                            <div className="mono" style={{ fontSize: 10, fontWeight: 700, color: COUNTRY_COLORS[idx % COUNTRY_COLORS.length] }}>
                              {c.name} ({last?.year ?? endYear})
                            </div>
                            <div style={{ fontSize: 15, fontWeight: 700, marginTop: 2 }}>
                              {c.metrics[compareData.seriesIndicator.code]?.formatted ?? last?.value?.toLocaleString() ?? '—'}
                            </div>
                            <div className="mono" style={{ fontSize: 9.2, color: 'var(--muted)' }}>
                              {pctDelta ? `${Number(pctDelta) >= 0 ? '+' : ''}${pctDelta}% vs ${first.year}` : ''} · {compareData.seriesIndicator.source}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* INTERNATIONAL RELATIONS GRAPH TAB */}
          {tab === 'relations' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              <div className="card-tiffany" style={{ padding: 11, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 7 }}>
                  <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--tiffany-blue)' }}>
                    INTERNATIONAL RELATIONS GRAPH · TYPED AGREEMENTS (SYNCED TO 3D GLOBE)
                  </span>
                  <span className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>
                    Categorized by treaty &amp; corridor type — never reductive friend/enemy scores
                  </span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 8 }}>
                  {[{ iso2: 'IN', name: 'India' }, { iso2: 'US', name: 'United States' }, { iso2: 'JP', name: 'Japan' }, { iso2: 'DE', name: 'Germany' }, { iso2: 'BR', name: 'Brazil' }, { iso2: 'GB', name: 'UK' }, { iso2: 'ALL', name: 'Global Network' }].map((c) => (
                    <button
                      key={c.iso2}
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => setRelIso2(c.iso2)}
                      style={{
                        padding: '4px 9px',
                        borderRadius: 7,
                        fontSize: 10.2,
                        background: relIso2 === c.iso2 ? 'rgba(0,210,235,0.2)' : 'rgba(255,255,255,0.68)',
                        color: relIso2 === c.iso2 ? 'var(--cyan-electric)' : 'var(--ink)',
                      }}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {relTypes.map((rt) => (
                    <button
                      key={rt}
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => setRelType(rt)}
                      style={{
                        padding: '3.5px 8px',
                        borderRadius: 6,
                        fontSize: 9.6,
                        background: relType === rt ? 'rgba(10,186,181,0.22)' : 'rgba(255,255,255,0.55)',
                        color: relType === rt ? 'var(--tiffany-blue)' : 'var(--muted)',
                      }}
                    >
                      {rt as RelationCategory | 'All'}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 11 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {relations.map((edge, idx) => {
                    const active = activeRelation?.id === edge.id;
                    const cls = (['card-cyan', 'card-orange', 'card-tiffany', 'card-lime'] as const)[idx % 4];
                    return (
                      <button
                        key={edge.id}
                        type="button"
                        onClick={() => setActiveRelation(edge)}
                        className={`${cls} spotlight-card`}
                        style={{
                          textAlign: 'left',
                          padding: '9px 11px',
                          borderRadius: 10,
                          borderWidth: active ? 2 : 1,
                          borderStyle: 'solid',
                          cursor: 'pointer',
                        }}
                      >
                        <div className="mono" style={{ fontSize: 9.3, fontWeight: 700, color: 'var(--tiffany-blue)' }}>
                          {edge.relationType.toUpperCase()} · {edge.signedOrActiveYear}
                        </div>
                        <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 2 }}>
                          {edge.fromCountry} ↔ {edge.toCountry}
                        </div>
                        <div style={{ fontSize: 11.2, color: 'var(--body)', marginTop: 2 }}>
                          {edge.agreementOrBloc}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {activeRelation && (
                  <div className="card-orange" style={{ padding: 13, borderRadius: 11, borderWidth: 1, borderStyle: 'solid', alignSelf: 'start' }}>
                    <div className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--orange-highlighter)' }}>
                      SELECTED CONNECTION DOSSIER · {activeRelation.relationType.toUpperCase()}
                    </div>
                    <h3 style={{ margin: '5px 0 3px', fontSize: 16 }}>
                      {activeRelation.fromCountry} ↔ {activeRelation.toCountry}
                    </h3>
                    <div className="mono" style={{ fontSize: 10.2, color: 'var(--tiffany-blue)', marginBottom: 8 }}>
                      {activeRelation.agreementOrBloc}
                    </div>
                    <p style={{ margin: '0 0 9px', fontSize: 12.2, lineHeight: 1.5, color: 'var(--body)' }}>
                      {activeRelation.summary}
                    </p>
                    <div className="mono" style={{ fontSize: 10, color: 'var(--muted)', marginBottom: 10 }}>
                      Active / Signed: {activeRelation.signedOrActiveYear} · Source: {activeRelation.officialSource}
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="tactile-btn mono"
                        onClick={() => {
                          onShowRelationArcs?.([activeRelation]);
                          onFlyToCoords(activeRelation.toLat, activeRelation.toLon, activeRelation.toCountry, activeRelation.toCountry);
                        }}
                        style={{ padding: '5px 9px', borderRadius: 7, fontSize: 10.2, color: 'var(--cyan-electric)' }}
                      >
                        <MapPin size={11} /> Focus Corridor on Globe
                      </button>
                      <button
                        type="button"
                        className="tactile-btn mono"
                        onClick={() => onSpeak(`${activeRelation.fromCountry} and ${activeRelation.toCountry}: ${activeRelation.agreementOrBloc}. ${activeRelation.summary}`, 'International Relations')}
                        style={{ padding: '5px 9px', borderRadius: 7, fontSize: 10.2 }}
                      >
                        <Sparkles size={11} /> Narrate
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* GLOBAL CASE STUDY EXPLORER TAB */}
          {tab === 'cases' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {caseThemes.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => setCaseTheme(t)}
                    style={{
                      padding: '4px 9px',
                      borderRadius: 7,
                      fontSize: 10,
                      background: caseTheme === t ? 'rgba(255,115,0,0.2)' : 'rgba(255,255,255,0.68)',
                      color: caseTheme === t ? 'var(--orange-highlighter)' : 'var(--ink)',
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.35fr', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {caseStudies.map((cs, idx) => {
                    const cls = (['card-orange', 'card-cyan', 'card-tiffany', 'card-lime'] as const)[idx % 4];
                    const active = selectedCase?.id === cs.id;
                    return (
                      <button
                        key={cs.id}
                        type="button"
                        onClick={() => setSelectedCase(cs)}
                        className={`${cls} spotlight-card`}
                        style={{
                          textAlign: 'left',
                          padding: '9px 11px',
                          borderRadius: 10,
                          borderWidth: active ? 2 : 1,
                          borderStyle: 'solid',
                          cursor: 'pointer',
                        }}
                      >
                        <div className="mono" style={{ fontSize: 9.2, fontWeight: 700, color: 'var(--orange-highlighter)' }}>
                          {cs.theme.toUpperCase()} · {cs.country}
                        </div>
                        <div style={{ fontSize: 13.2, fontWeight: 700, marginTop: 2 }}>{cs.title}</div>
                        <div className="mono" style={{ fontSize: 9.6, color: 'var(--tiffany-blue)', marginTop: 2 }}>
                          {cs.headlineMetric}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selectedCase && (
                  <div className="card-cyan" style={{ padding: 13, borderRadius: 11, borderWidth: 1, borderStyle: 'solid', alignSelf: 'start' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--cyan-electric)' }}>
                        STRUCTURED CASE STUDY · {selectedCase.source} ({selectedCase.year})
                      </span>
                      <button
                        type="button"
                        className="tactile-btn mono"
                        onClick={() => onFlyToCoords(selectedCase.lat, selectedCase.lon, selectedCase.title, selectedCase.country)}
                        style={{ padding: '4px 8px', borderRadius: 6, fontSize: 10, color: 'var(--cyan-electric)' }}
                      >
                        <MapPin size={10} /> Fly on Globe
                      </button>
                    </div>
                    <h3 style={{ margin: '5px 0 9px', fontSize: 16.5 }}>{selectedCase.title}</h3>
                    {(
                      [
                        ['🗺 Geography', selectedCase.geography],
                        ['🏛 Historical Background', selectedCase.historicalBackground],
                        ['📈 Economic Impact', selectedCase.economicImpact],
                        ['🌿 Environmental Implications', selectedCase.environmentalImplications],
                        ['🔭 Current Developments', selectedCase.currentDevelopments],
                      ] as const
                    ).map(([label, text]) => (
                      <div key={label} style={{ marginBottom: 8, padding: '7px 9px', borderRadius: 8, background: 'rgba(255,255,255,0.72)', border: '1px solid var(--hairline)' }}>
                        <div className="mono" style={{ fontSize: 9.6, fontWeight: 700, color: 'var(--ink)' }}>{label}</div>
                        <div style={{ fontSize: 11.8, color: 'var(--body)', lineHeight: 1.45, marginTop: 2 }}>{text}</div>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() =>
                        onSpeak(
                          `${selectedCase.title}. Geography: ${selectedCase.geography}. History: ${selectedCase.historicalBackground}. Current developments: ${selectedCase.currentDevelopments}`,
                          selectedCase.title
                        )
                      }
                      style={{ padding: '5px 10px', borderRadius: 7, fontSize: 10.5 }}
                    >
                      <Volume2 size={11} /> Narrate Case Study
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
