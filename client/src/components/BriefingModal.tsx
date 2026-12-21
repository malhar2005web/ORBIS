import { BookOpen, ExternalLink, Sparkles, Volume2, X } from 'lucide-react';
import { WorldBriefingPayload } from '../types/atlas';

interface BriefingModalProps {
  open: boolean;
  onClose: () => void;
  briefing: WorldBriefingPayload | null;
  loading: boolean;
  onSpeak: (text: string, title?: string) => void;
}

const REGION_CARD_CLASSES = ['card-cyan', 'card-lime', 'card-tiffany', 'card-orange'] as const;

export function BriefingModal({ open, onClose, briefing, loading, onSpeak }: BriefingModalProps) {
  if (!open) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 75,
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
          width: 'min(880px, 96vw)',
          maxHeight: '86vh',
          borderRadius: 14,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid var(--hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Sparkles size={16} color="var(--tiffany-blue)" />
            <span style={{ fontSize: 15, fontWeight: 600 }}>
              {briefing?.headline ?? 'Global Intelligence Briefing'}
            </span>
            {briefing && (
              <span className="mono" style={{ fontSize: 10.5, color: 'var(--muted)' }}>
                {briefing.citations.length} VERIFIED CITATIONS
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {briefing && (
              <button
                type="button"
                className="tactile-btn"
                onClick={() => {
                  const text = briefing.sections
                    .map((s) => `${s.region}: ${s.summary.replace(/\[\d+\]/g, '')}`)
                    .join('. ');
                  onSpeak(`${briefing.headline}. ${text}`, briefing.headline);
                }}
                style={{
                  padding: '5px 10px',
                  borderRadius: 7,
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: 'var(--tiffany-blue)',
                }}
              >
                <Volume2 size={13} />
                <span>Listen</span>
              </button>
            )}
            <button type="button" className="tactile-btn" onClick={onClose} style={{ padding: 6, borderRadius: 7 }}>
              <X size={14} />
            </button>
          </div>
        </div>

        <div className="hud-scroll" style={{ padding: 16, flex: 1 }}>
          {loading && !briefing && (
            <div className="mono" style={{ padding: 36, textAlign: 'center', color: 'var(--muted)', fontSize: 12.5 }}>
              Synthesizing multi-region dispatches & citations…
            </div>
          )}

          {briefing && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: 10,
                }}
              >
                {briefing.sections.map((sec, idx) => {
                  const cls = REGION_CARD_CLASSES[idx % REGION_CARD_CLASSES.length];
                  return (
                    <div
                      key={sec.region}
                      className={`spotlight-card ${cls}`}
                      style={{ padding: 12 }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontSize: 14, fontWeight: 600 }}>{sec.region}</span>
                        <span className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>
                          +{sec.sentiment.positive} / ~{sec.sentiment.neutral} / !{sec.sentiment.critical}
                        </span>
                      </div>
                      <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: 'var(--body)' }}>
                        {sec.summary}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: 'var(--tiffany-blue)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    marginBottom: 8,
                  }}
                >
                  <BookOpen size={13} />
                  VERIFIED SOURCE CITATIONS
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {briefing.citations.map((c) => (
                    <a
                      key={c.index}
                      href={c.url}
                      target="_blank"
                      rel="noreferrer"
                      className="spotlight-card"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '8px 11px',
                        textDecoration: 'none',
                        color: 'inherit',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, minWidth: 0 }}>
                        <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: 'var(--cyan-electric)' }}>
                          [{c.index}]
                        </span>
                        <span style={{ fontSize: 12.5, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {c.title}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                        <span className="mono" style={{ fontSize: 10.5, color: 'var(--muted)' }}>
                          {c.domain} · {c.region}
                        </span>
                        <ExternalLink size={12} color="var(--muted)" />
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
