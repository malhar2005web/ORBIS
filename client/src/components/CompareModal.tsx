import { ExternalLink, GitCompare, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { COMPARE_PRESETS } from '../data/locations';
import { CachedEnvelope, EconomicIndicators, NewsCategory, NewsPayload, NewsScope, Timespan } from '../types/atlas';

interface CompareModalProps {
  open: boolean;
  onClose: () => void;
  timespan: Timespan;
}

interface CompareResponse {
  left: NewsPayload;
  right: NewsPayload;
  leftEconomy?: EconomicIndicators;
  rightEconomy?: EconomicIndicators;
  sharedTopics: string[];
}

export function CompareModal({ open, onClose, timespan }: CompareModalProps) {
  const [leftIso, setLeftIso] = useState('IN');
  const [rightIso, setRightIso] = useState('CN');
  const [category, setCategory] = useState<NewsCategory>('all');
  const [scope, setScope] = useState<NewsScope>('local');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<CompareResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const leftPreset = COMPARE_PRESETS.find((p) => p.iso2 === leftIso) ?? COMPARE_PRESETS[0];
    const rightPreset = COMPARE_PRESETS.find((p) => p.iso2 === rightIso) ?? COMPARE_PRESETS[1];

    let cancelled = false;
    setLoading(true);
    setError(null);

    const qs = new URLSearchParams({
      leftCountry: leftPreset.country,
      leftIso2: leftPreset.iso2,
      rightCountry: rightPreset.country,
      rightIso2: rightPreset.iso2,
      category,
      timespan,
      scope,
    });

    fetch(`/api/news/compare?${qs.toString()}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as CachedEnvelope<CompareResponse>;
      })
      .then((env) => {
        if (!cancelled) setData(env.data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to compare');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, leftIso, rightIso, category, timespan, scope]);

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        background: 'rgba(42, 34, 22, 0.36)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="glass-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(980px, 96vw)',
          maxHeight: '86vh',
          borderRadius: 14,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid var(--hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <GitCompare size={16} color="var(--accent-pulse)" />
            <span style={{ fontSize: 15, fontWeight: 600 }}>Country vs Country Framing</span>
            <span className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
              ({timespan})
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <select
              value={leftIso}
              onChange={(e) => setLeftIso(e.target.value)}
              style={{
                background: 'rgba(252, 247, 238, 0.94)',
                color: 'var(--ink)',
                border: '1px solid var(--hairline-strong)',
                borderRadius: 7,
                padding: '5px 9px',
                fontSize: 12.5,
              }}
            >
              {COMPARE_PRESETS.map((p) => (
                <option key={p.iso2} value={p.iso2}>
                  {p.label}
                </option>
              ))}
            </select>

            <span className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
              VS
            </span>

            <select
              value={rightIso}
              onChange={(e) => setRightIso(e.target.value)}
              style={{
                background: 'rgba(252, 247, 238, 0.94)',
                color: 'var(--ink)',
                border: '1px solid var(--hairline-strong)',
                borderRadius: 7,
                padding: '5px 9px',
                fontSize: 12.5,
              }}
            >
              {COMPARE_PRESETS.map((p) => (
                <option key={p.iso2} value={p.iso2}>
                  {p.label}
                </option>
              ))}
            </select>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as NewsCategory)}
              style={{
                background: 'rgba(252, 247, 238, 0.94)',
                color: 'var(--ink)',
                border: '1px solid var(--hairline-strong)',
                borderRadius: 7,
                padding: '5px 9px',
                fontSize: 12.5,
              }}
            >
              <option value="all">All Topics</option>
              <option value="technology">Technology</option>
              <option value="politics">Politics</option>
              <option value="economy">Economy</option>
              <option value="sports">Sports</option>
            </select>

            <button
              type="button"
              className="tactile-btn"
              onClick={() => setScope((s) => (s === 'local' ? 'about' : 'local'))}
              style={{
                padding: '5px 9px',
                borderRadius: 7,
                fontSize: 11.5,
                color: scope === 'local' ? 'var(--accent-radio)' : 'var(--accent-news)',
              }}
            >
              {scope === 'local' ? 'Domestic Outlets' : 'Global Mentions'}
            </button>

            <button type="button" className="tactile-btn" onClick={onClose} style={{ padding: 6, borderRadius: 7 }}>
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Comparison Body */}
        <div className="hud-scroll" style={{ padding: 16, flex: 1 }}>
          {loading && (
            <div className="mono" style={{ padding: 36, textAlign: 'center', color: 'var(--muted)', fontSize: 12.5 }}>
              Fetching parallel news feeds…
            </div>
          )}

          {error && (
            <div style={{ color: 'var(--accent-disasters)', fontSize: 13 }}>{error}</div>
          )}

          {!loading && data && (
            <>
              {data.sharedTopics.length > 0 && (
                <div
                  style={{
                    marginBottom: 14,
                    padding: '9px 12px',
                    borderRadius: 9,
                    background: 'rgba(10, 186, 181, 0.14)',
                    border: '1px solid rgba(10, 186, 181, 0.38)',
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 6,
                  }}
                >
                  <span className="mono" style={{ fontSize: 11, fontWeight: 600, color: 'var(--tiffany-blue)', marginRight: 6 }}>
                    SHARED SIGNALS:
                  </span>
                  {data.sharedTopics.map((t) => (
                    <span
                      key={t}
                      className="mono"
                      style={{
                        fontSize: 10.5,
                        padding: '2px 7px',
                        borderRadius: 4,
                        background: 'rgba(255, 252, 246, 0.72)',
                        color: 'var(--ink)',
                      }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                  gap: 14,
                }}
              >
                {[data.left, data.right].map((side, idx) => {
                  const econ = idx === 0 ? data.leftEconomy : data.rightEconomy;
                  const totalSent =
                    (side.sentiment?.positive ?? 0) +
                    (side.sentiment?.neutral ?? 0) +
                    (side.sentiment?.critical ?? 0) || 1;
                  const posPct = Math.round(((side.sentiment?.positive ?? 0) / totalSent) * 100);
                  const critPct = Math.round(((side.sentiment?.critical ?? 0) / totalSent) * 100);
                  const neutPct = Math.max(0, 100 - posPct - critPct);
                  return (
                  <div
                    key={idx}
                    className={idx === 0 ? 'card-cyan' : 'card-orange'}
                    style={{
                      borderWidth: 1,
                      borderStyle: 'solid',
                      borderRadius: 11,
                      padding: 12,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: 8,
                        paddingBottom: 8,
                        borderBottom: '1px solid var(--hairline)',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 16, fontWeight: 600 }}>{side.country}</div>
                        <div className="mono" style={{ fontSize: 10.5, color: 'var(--muted)' }}>
                          {side.topDomains
                            .slice(0, 3)
                            .map((d) => d.domain)
                            .join(' · ') || side.provider}
                        </div>
                      </div>
                      <div className="mono" style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 20, fontWeight: 600, color: idx === 0 ? 'var(--cyan-electric)' : 'var(--orange-highlighter)' }}>
                          {side.articles.length}
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--muted)' }}>STORIES</div>
                      </div>
                    </div>

                    {/* Sentiment Bar + World Bank Economic Indicators */}
                    <div style={{ marginBottom: 10 }}>
                      <div style={{ display: 'flex', height: 6, borderRadius: 99, overflow: 'hidden', background: 'rgba(0,0,0,0.08)' }}>
                        <div style={{ width: `${posPct}%`, background: '#6ec800' }} title={`Positive ${posPct}%`} />
                        <div style={{ width: `${neutPct}%`, background: '#0abab5' }} title={`Neutral ${neutPct}%`} />
                        <div style={{ width: `${critPct}%`, background: '#ff6b00' }} title={`Critical ${critPct}%`} />
                      </div>
                      <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--muted)', marginTop: 4 }}>
                        <span>POS {posPct}%</span>
                        <span>NEUT {neutPct}%</span>
                        <span>CRIT {critPct}%</span>
                      </div>

                      {econ && (
                        <div
                          className="mono"
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(3, 1fr)',
                            gap: 6,
                            marginTop: 8,
                            padding: '6px 8px',
                            borderRadius: 7,
                            background: 'rgba(255, 252, 246, 0.58)',
                            border: '1px solid var(--hairline)',
                            fontSize: 10.5,
                          }}
                        >
                          <div>
                            <div style={{ fontSize: 9.5, color: 'var(--muted)' }}>GDP</div>
                            <div style={{ fontWeight: 600 }}>{econ.gdpGrowthPct !== null ? `${econ.gdpGrowthPct}%` : '—'}</div>
                          </div>
                          <div>
                            <div style={{ fontSize: 9.5, color: 'var(--muted)' }}>INFLATION</div>
                            <div style={{ fontWeight: 600 }}>{econ.inflationPct !== null ? `${econ.inflationPct}%` : '—'}</div>
                          </div>
                          <div>
                            <div style={{ fontSize: 9.5, color: 'var(--muted)' }}>UNEMP</div>
                            <div style={{ fontWeight: 600 }}>{econ.unemploymentPct !== null ? `${econ.unemploymentPct}%` : '—'}</div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {side.articles.slice(0, 8).map((art, aIdx) => {
                        const cls = ['card-cyan', 'card-lime', 'card-tiffany', 'card-orange'][(idx + aIdx) % 4];
                        return (
                          <a
                            key={art.id}
                            href={art.url}
                            target="_blank"
                            rel="noreferrer"
                            className={`spotlight-card ${cls}`}
                            style={{
                              display: 'block',
                              padding: '8px 10px',
                              textDecoration: 'none',
                              color: 'inherit',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                              <span className="mono" style={{ fontSize: 10, color: 'var(--tiffany-blue)' }}>
                                {art.domain}
                              </span>
                              <ExternalLink size={11} color="var(--muted)" />
                            </div>
                            <div style={{ fontSize: 12.5, lineHeight: 1.4 }}>{art.title}</div>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
