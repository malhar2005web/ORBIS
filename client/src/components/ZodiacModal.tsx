import { Sparkles, Volume2, X } from 'lucide-react';
import { getDailyHoroscope, ZODIAC_SIGNS } from '../data/zodiac';
import { MoonTelemetry } from '../types/atlas';

interface ZodiacModalProps {
  open: boolean;
  onClose: () => void;
  selectedSignId: string;
  onSelectSign: (id: string) => void;
  moonTelemetry: MoonTelemetry | null;
  onSpeak: (text: string, title?: string) => void;
}

export function ZodiacModal({
  open,
  onClose,
  selectedSignId,
  onSelectSign,
  moonTelemetry,
  onSpeak,
}: ZodiacModalProps) {
  if (!open) return null;

  const daily = getDailyHoroscope(selectedSignId, moonTelemetry?.phaseName ?? 'First Quarter');

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 82,
        background: 'rgba(42, 34, 22, 0.36)',
        backdropFilter: 'blur(9px)',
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
          width: 'min(640px, 95vw)',
          maxHeight: '86vh',
          borderRadius: 16,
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
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Sparkles size={16} color="var(--orange-highlighter)" />
            <span style={{ fontSize: 15.5, fontWeight: 600 }}>Daily Cosmic Pulse & Color of the Day</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="tactile-btn"
              onClick={() =>
                onSpeak(
                  `${daily.sign.name} daily briefing: ${daily.dayRating}. ${daily.outlook} Today's color for the day is ${daily.luckyColorName}. Lucky number is ${daily.luckyNumber}, peak hours ${daily.peakHours}. ${daily.moonNote}`,
                  `${daily.sign.symbol} ${daily.sign.name} Daily Vibe`
                )
              }
              style={{
                padding: '5px 10px',
                borderRadius: 7,
                fontSize: 11.5,
                fontWeight: 600,
                color: 'var(--orange-highlighter)',
              }}
            >
              <Volume2 size={13} />
              <span>Listen</span>
            </button>
            <button type="button" className="tactile-btn" onClick={onClose} style={{ padding: 6, borderRadius: 8 }}>
              <X size={14} />
            </button>
          </div>
        </div>

        <div className="hud-scroll" style={{ padding: 16, flex: 1 }}>
          {/* 12 Zodiac Sign Selector Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(125px, 1fr))', gap: 6, marginBottom: 14 }}>
            {ZODIAC_SIGNS.map((z) => {
              const active = z.id === selectedSignId;
              return (
                <button
                  key={z.id}
                  type="button"
                  className="tactile-btn"
                  onClick={() => onSelectSign(z.id)}
                  style={{
                    padding: '7px 9px',
                    borderRadius: 8,
                    justifyContent: 'flex-start',
                    fontSize: 12,
                    fontWeight: active ? 600 : 500,
                    background: active ? 'rgba(255, 115, 0, 0.18)' : 'rgba(255, 252, 246, 0.6)',
                    borderColor: active ? 'rgba(255, 115, 0, 0.58)' : 'var(--hairline)',
                    color: active ? 'var(--orange-highlighter)' : 'var(--ink)',
                  }}
                >
                  <span style={{ fontSize: 14 }}>{z.symbol}</span>
                  <span>{z.name}</span>
                </button>
              );
            })}
          </div>

          {/* Personalized Daily Card */}
          <div className="spotlight-card card-orange" style={{ padding: 14, marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 17, fontWeight: 700 }}>
                {daily.sign.symbol} {daily.sign.name} · {daily.dayRating}
              </span>
              <span className="mono" style={{ fontSize: 10.5, color: 'var(--muted)' }}>
                {daily.sign.dates} · {daily.sign.element}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'var(--ink)' }}>
              {daily.outlook}
            </p>
            <div style={{ marginTop: 9, fontSize: 12.5, color: 'var(--body)' }}>
              <strong>Action tip:</strong> {daily.focusTip}
            </div>
          </div>

          {/* Color for the Day + Lucky Metrics + Moon Alignment */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            <div className="spotlight-card card-cyan" style={{ padding: 13 }}>
              <div className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--cyan-electric)', marginBottom: 7 }}>
                TODAY&apos;S COLOR FOR THE DAY
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    background: daily.luckyColorHex,
                    border: '2px solid rgba(255,255,255,0.85)',
                    boxShadow: `0 4px 12px ${daily.luckyColorHex}66`,
                    flexShrink: 0,
                  }}
                />
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{daily.luckyColorName}</div>
                  <div className="mono" style={{ fontSize: 10.5, color: 'var(--muted)' }}>{daily.luckyColorHex}</div>
                </div>
              </div>
            </div>

            <div className="spotlight-card card-lime" style={{ padding: 13 }}>
              <div className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--lime-neon)', marginBottom: 7 }}>
                TIMING & ALIGNMENT
              </div>
              <div className="mono" style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between' }}>
                <span>Lucky No: <strong>{daily.luckyNumber}</strong></span>
                <span>Peak: <strong>{daily.peakHours}</strong></span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--body)', marginTop: 6, lineHeight: 1.4 }}>
                {daily.moonNote}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
