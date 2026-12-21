import { Mic, MicOff, Pause, Play, Send, SlidersHorizontal, Square, Volume2, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import {
  DEFAULT_MASCOT,
  HAIR_COLORS,
  MascotAvatar,
  MascotConfig,
  OUTFIT_COLORS,
  SKIN_TONES,
} from './MascotAvatar';

interface VoiceCopilotProps {
  speaking: boolean;
  paused: boolean;
  listening: boolean;
  currentTitle: string;
  currentText: string;
  loading: boolean;
  onAsk: (prompt: string) => void;
  onMicToggle: () => void;
  onTogglePause: () => void;
  onStop: () => void;
  hasRightPanel: boolean;
}

const QUICK_PROMPTS = [
  { label: 'Headlines', prompt: 'Read all headlines' },
  { label: 'In detail', prompt: 'Tell me in detail about #1' },
  { label: 'World Brief', prompt: 'Give me global briefing' },
  { label: 'History', prompt: 'Tell me the history' },
  { label: 'Explore', prompt: 'What should I explore here?' },
  { label: 'My day', prompt: 'How is my day and what is today color?' },
];

export function VoiceCopilot({
  speaking,
  paused,
  listening,
  currentTitle,
  currentText,
  loading,
  onAsk,
  onMicToggle,
  onTogglePause,
  onStop,
  hasRightPanel,
}: VoiceCopilotProps) {
  const [input, setInput] = useState('');
  const [showTranscript, setShowTranscript] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [mascot, setMascot] = useState<MascotConfig>(() => {
    try {
      const saved = localStorage.getItem('earth_live_mascot');
      if (saved) return { ...DEFAULT_MASCOT, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_MASCOT;
  });

  const updateMascot = (patch: Partial<MascotConfig>) => {
    setMascot((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem('earth_live_mascot', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q) return;
    onAsk(q);
    setInput('');
    setShowTranscript(true);
  };

  return (
    <div
      className="hud-item"
      style={{
        position: 'fixed',
        right: hasRightPanel ? 'min(468px, 46vw)' : 14,
        bottom: 14,
        zIndex: 34,
        width: 'min(390px, calc(100vw - 28px))',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: 8,
        transition: 'right 260ms var(--ease-drawer)',
      }}
    >
      {/* Mascot Customizer Popover */}
      {customizeOpen && (
        <div
          className="glass-panel"
          style={{
            width: '100%',
            borderRadius: 14,
            padding: 12,
            maxHeight: '58vh',
            overflowY: 'auto',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: 'var(--tiffany-blue)' }}>
              CUSTOMIZE PERSONAL MASCOT
            </span>
            <button type="button" className="tactile-btn" onClick={() => setCustomizeOpen(false)} style={{ padding: 4, borderRadius: 6 }}>
              <X size={13} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
            {/* Name */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="mono" style={{ fontSize: 10.5, color: 'var(--muted)', width: 58 }}>NAME</span>
              <input
                value={mascot.name}
                onChange={(e) => updateMascot({ name: e.target.value })}
                maxLength={16}
                style={{
                  flex: 1,
                  padding: '5px 8px',
                  borderRadius: 7,
                  border: '1px solid var(--hairline)',
                  background: 'rgba(255,252,246,0.75)',
                  color: 'var(--ink)',
                  fontSize: 12,
                  outline: 'none',
                }}
              />
            </div>

            {/* Gender */}
            <div>
              <div className="mono" style={{ fontSize: 10, color: 'var(--muted)', marginBottom: 4 }}>GENDER</div>
              <div style={{ display: 'flex', gap: 5 }}>
                {[
                  { id: 'masculine' as const, label: 'Male' },
                  { id: 'feminine' as const, label: 'Female' },
                  { id: 'neutral' as const, label: 'Neutral' },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className="tactile-btn"
                    onClick={() => {
                      if (g.id === 'masculine') {
                        updateMascot({
                          gender: 'masculine',
                          hairStyle: mascot.hairStyle === 'bob' || mascot.hairStyle === 'long' ? 'quiff' : mascot.hairStyle,
                          facialHair: mascot.facialHair === 'none' ? 'stubble' : mascot.facialHair,
                          name: mascot.name === 'Aria' ? 'Aarav' : mascot.name,
                        });
                      } else if (g.id === 'feminine') {
                        updateMascot({
                          gender: 'feminine',
                          hairStyle: mascot.hairStyle === 'fade' || mascot.hairStyle === 'quiff' ? 'bob' : mascot.hairStyle,
                          facialHair: 'none',
                          name: mascot.name === 'Aarav' ? 'Aria' : mascot.name,
                        });
                      } else {
                        updateMascot({ gender: 'neutral', facialHair: 'none' });
                      }
                    }}
                    style={{
                      flex: 1,
                      padding: '5px 6px',
                      borderRadius: 7,
                      fontSize: 11,
                      fontWeight: mascot.gender === g.id ? 600 : 500,
                      background: mascot.gender === g.id ? 'rgba(0, 210, 235, 0.2)' : undefined,
                      borderColor: mascot.gender === g.id ? 'rgba(0, 175, 200, 0.55)' : undefined,
                      color: mascot.gender === g.id ? 'var(--cyan-electric)' : 'var(--ink)',
                    }}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Skin Tone */}
            <div>
              <div className="mono" style={{ fontSize: 10, color: 'var(--muted)', marginBottom: 4 }}>SKIN TONE</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {SKIN_TONES.map((s) => (
                  <button
                    key={s.hex}
                    type="button"
                    title={s.label}
                    onClick={() => updateMascot({ skinTone: s.hex })}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      background: s.hex,
                      cursor: 'pointer',
                      border: mascot.skinTone === s.hex ? '2.5px solid #009ab3' : '1.5px solid rgba(0,0,0,0.2)',
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Hair Style & Color */}
            <div>
              <div className="mono" style={{ fontSize: 10, color: 'var(--muted)', marginBottom: 4 }}>HAIR & COLOR</div>
              <div style={{ display: 'flex', gap: 4, marginBottom: 6, flexWrap: 'wrap' }}>
                {(['quiff', 'fade', 'short', 'bob', 'long'] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    className="tactile-btn"
                    onClick={() => updateMascot({ hairStyle: h })}
                    style={{
                      flex: 1,
                      padding: '4px 6px',
                      borderRadius: 6,
                      fontSize: 10.5,
                      textTransform: 'capitalize',
                      background: mascot.hairStyle === h ? 'rgba(255, 115, 0, 0.18)' : undefined,
                      color: mascot.hairStyle === h ? 'var(--orange-highlighter)' : 'var(--ink)',
                    }}
                  >
                    {h}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {HAIR_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.label}
                    onClick={() => updateMascot({ hairColor: c.hex })}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: c.hex,
                      cursor: 'pointer',
                      border: mascot.hairColor === c.hex ? '2.5px solid #ff7300' : '1.5px solid rgba(0,0,0,0.2)',
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Clothes & Outfit Color */}
            <div>
              <div className="mono" style={{ fontSize: 10, color: 'var(--muted)', marginBottom: 4 }}>CLOTHES & COLOR</div>
              <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
                {(['hoodie', 'blazer', 'jacket', 'kurta'] as const).map((o) => (
                  <button
                    key={o}
                    type="button"
                    className="tactile-btn"
                    onClick={() => updateMascot({ outfit: o })}
                    style={{
                      flex: 1,
                      padding: '4px 6px',
                      borderRadius: 6,
                      fontSize: 11,
                      textTransform: 'capitalize',
                      background: mascot.outfit === o ? 'rgba(163, 255, 18, 0.2)' : undefined,
                      color: mascot.outfit === o ? 'var(--lime-neon)' : 'var(--ink)',
                    }}
                  >
                    {o}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {OUTFIT_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.label}
                    onClick={() => updateMascot({ outfitColor: c.hex })}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: c.hex,
                      cursor: 'pointer',
                      border: mascot.outfitColor === c.hex ? '2.5px solid #1c1914' : '1.5px solid rgba(0,0,0,0.2)',
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Facial Hair */}
            {mascot.gender !== 'feminine' && (
              <div>
                <div className="mono" style={{ fontSize: 10, color: 'var(--muted)', marginBottom: 4 }}>FACIAL HAIR</div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {(['none', 'stubble', 'beard'] as const).map((fh) => (
                    <button
                      key={fh}
                      type="button"
                      className="tactile-btn"
                      onClick={() => updateMascot({ facialHair: fh })}
                      style={{
                        flex: 1,
                        padding: '4px 6px',
                        borderRadius: 6,
                        fontSize: 10.5,
                        textTransform: 'capitalize',
                        background: mascot.facialHair === fh ? 'rgba(255, 115, 0, 0.18)' : undefined,
                        color: mascot.facialHair === fh ? 'var(--orange-highlighter)' : 'var(--ink)',
                      }}
                    >
                      {fh}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Accessories */}
            <div>
              <div className="mono" style={{ fontSize: 10, color: 'var(--muted)', marginBottom: 4 }}>ACCESSORIES</div>
              <div style={{ display: 'flex', gap: 4 }}>
                {(['none', 'glasses', 'headphones', 'visor'] as const).map((a) => (
                  <button
                    key={a}
                    type="button"
                    className="tactile-btn"
                    onClick={() => updateMascot({ accessory: a })}
                    style={{
                      flex: 1,
                      padding: '4px 5px',
                      borderRadius: 6,
                      fontSize: 10.5,
                      textTransform: 'capitalize',
                      background: mascot.accessory === a ? 'rgba(10, 186, 181, 0.2)' : undefined,
                      color: mascot.accessory === a ? 'var(--tiffany-blue)' : 'var(--ink)',
                    }}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Spoken Transcript Speech Bubble */}
      {showTranscript && currentText && (
        <div
          className="glass-panel card-tiffany"
          style={{
            width: '100%',
            borderRadius: 13,
            padding: '10px 12px',
            maxHeight: 150,
            overflowY: 'auto',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <span className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--tiffany-blue)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Volume2 size={12} /> {mascot.name}: {currentTitle}
            </span>
            <button type="button" className="tactile-btn" onClick={() => setShowTranscript(false)} style={{ padding: 3, borderRadius: 5 }}>
              <X size={12} />
            </button>
          </div>
          <div style={{ fontSize: 12, lineHeight: 1.48, color: 'var(--ink)' }}>{currentText}</div>
        </div>
      )}

      {/* Mascot Character + Voice Prompt Strip */}
      <div
        className="glass-panel"
        style={{
          width: '100%',
          borderRadius: 15,
          padding: '8px 10px',
          display: 'flex',
          alignItems: 'flex-end',
          gap: 10,
        }}
      >
        {/* Human Mascot Figure */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
          <div
            onClick={() => setCustomizeOpen((o) => !o)}
            title="Click to customize your personal mascot"
            style={{
              cursor: 'pointer',
              borderRadius: 12,
              background: 'rgba(255, 252, 246, 0.55)',
              border: '1px solid var(--hairline)',
              padding: '2px 4px 0',
            }}
          >
            <MascotAvatar config={mascot} speaking={speaking && !paused} listening={listening} size={68} />
          </div>
          <button
            type="button"
            className="tactile-btn mono"
            onClick={() => setCustomizeOpen((o) => !o)}
            style={{
              marginTop: 4,
              padding: '2px 7px',
              borderRadius: 999,
              fontSize: 9.5,
              fontWeight: 600,
              color: 'var(--tiffany-blue)',
            }}
          >
            <SlidersHorizontal size={9} />
            <span>{mascot.name}</span>
          </button>
        </div>

        {/* Voice Controls & Quick Prompts */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp.label}
                type="button"
                className="tactile-btn mono"
                onClick={() => {
                  onAsk(qp.prompt);
                  setShowTranscript(true);
                }}
                style={{
                  padding: '3px 7px',
                  borderRadius: 999,
                  fontSize: 9.5,
                  background: 'rgba(255, 252, 246, 0.72)',
                }}
              >
                {qp.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <button
              type="button"
              className="tactile-btn"
              onClick={onMicToggle}
              title={listening ? 'Stop listening' : `Speak to ${mascot.name}`}
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                flexShrink: 0,
                background: listening ? 'rgba(255, 115, 0, 0.25)' : 'rgba(0, 210, 235, 0.18)',
                borderColor: listening ? 'rgba(255, 115, 0, 0.65)' : 'rgba(0, 175, 200, 0.45)',
                color: listening ? 'var(--orange-highlighter)' : 'var(--cyan-electric)',
              }}
            >
              {listening ? <MicOff size={14} /> : <Mic size={14} />}
            </button>

            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                listening
                  ? 'Listening…'
                  : loading
                    ? `${mascot.name} is thinking…`
                    : `Ask ${mascot.name}: "Tell me in detail"…`
              }
              style={{
                flex: 1,
                minWidth: 0,
                background: 'rgba(255, 252, 246, 0.68)',
                border: '1px solid var(--hairline)',
                borderRadius: 8,
                padding: '6px 9px',
                fontSize: 11.5,
                color: 'var(--ink)',
                outline: 'none',
                fontFamily: 'inherit',
              }}
            />

            {speaking && (
              <>
                <button
                  type="button"
                  className="tactile-btn"
                  onClick={onTogglePause}
                  style={{ width: 28, height: 28, borderRadius: 7, flexShrink: 0, color: 'var(--lime-neon)' }}
                >
                  {paused ? <Play size={12} /> : <Pause size={12} />}
                </button>
                <button
                  type="button"
                  className="tactile-btn"
                  onClick={onStop}
                  style={{ width: 28, height: 28, borderRadius: 7, flexShrink: 0, color: 'var(--orange-highlighter)' }}
                >
                  <Square size={11} />
                </button>
              </>
            )}

            <button
              type="submit"
              className="tactile-btn"
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                flexShrink: 0,
                background: 'rgba(10, 186, 181, 0.2)',
                borderColor: 'rgba(10, 186, 181, 0.5)',
                color: 'var(--tiffany-blue)',
              }}
            >
              <Send size={13} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
