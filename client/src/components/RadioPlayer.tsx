import Hls from 'hls.js';
import { Pause, Play, Radio, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { RadioStation } from '../types/atlas';

interface RadioPlayerProps {
  station: RadioStation | null;
  onClose: () => void;
}

function shouldProxyDirect(url: string): boolean {
  return (
    url.startsWith('http://') ||
    /zeno\.fm|surfernetwork\.com|d3hrxqn1tritdh\.cloudfront\.net|d3r9rhourdc02u\.cloudfront\.net/i.test(
      url
    )
  );
}

function toProxyUrl(url: string): string {
  return `/api/radio/proxy?url=${encodeURIComponent(url)}`;
}

export function RadioPlayer({ station, onClose }: RadioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const fallbackAttemptedRef = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [status, setStatus] = useState<'idle' | 'buffering' | 'live' | 'error'>('idle');

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !station) return;

    fallbackAttemptedRef.current = false;
    setPlaying(false);
    setStatus('buffering');
    audio.muted = muted;

    let cancelled = false;
    let stallTimer: number | undefined;

    const loadStream = (srcUrl: string, allowFallback: boolean) => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (stallTimer) window.clearTimeout(stallTimer);
      stallTimer = window.setTimeout(() => {
        if (cancelled) return;
        if (allowFallback && !fallbackAttemptedRef.current) {
          fallbackAttemptedRef.current = true;
          loadStream(toProxyUrl(station.url), false);
        } else {
          setStatus((cur) => (cur === 'buffering' ? 'error' : cur));
        }
      }, 9500);

      const startAudioPlay = () => {
        audio
          .play()
          .then(() => {
            if (cancelled) return;
            window.clearTimeout(stallTimer);
            setPlaying(true);
            setStatus('live');
          })
          .catch(() => {
            if (cancelled) return;
            window.clearTimeout(stallTimer);
            if (allowFallback && !fallbackAttemptedRef.current) {
              fallbackAttemptedRef.current = true;
              loadStream(toProxyUrl(station.url), false);
              return;
            }
            setPlaying(false);
            setStatus('error');
          });
      };

      const isHls =
        /\.m3u8(\?|$)/i.test(station.url) || station.codec.toUpperCase().includes('HLS');
      if (isHls && !audio.canPlayType('application/vnd.apple.mpegurl') && Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
        });
        hlsRef.current = hls;
        hls.loadSource(srcUrl);
        hls.attachMedia(audio);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (!cancelled) startAudioPlay();
        });
        hls.on(Hls.Events.ERROR, (_evt, data) => {
          if (data.fatal && !cancelled) {
            window.clearTimeout(stallTimer);
            if (allowFallback && !fallbackAttemptedRef.current) {
              fallbackAttemptedRef.current = true;
              loadStream(toProxyUrl(station.url), false);
              return;
            }
            setPlaying(false);
            setStatus('error');
          }
        });
      } else {
        audio.src = srcUrl;
        startAudioPlay();
      }
    };

    const preferProxy = shouldProxyDirect(station.url);
    loadStream(preferProxy ? toProxyUrl(station.url) : station.url, !preferProxy);

    return () => {
      cancelled = true;
      if (stallTimer) window.clearTimeout(stallTimer);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [station]);

  if (!station) return null;

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      setStatus('idle');
    } else {
      setStatus('buffering');
      audio
        .play()
        .then(() => {
          setPlaying(true);
          setStatus('live');
        })
        .catch(() => setStatus('error'));
    }
  };

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const next = !muted;
    audio.muted = next;
    setMuted(next);
  };

  return (
    <div
      className="glass-panel"
      style={{
        position: 'fixed',
        left: 14,
        bottom: 14,
        zIndex: 35,
        width: 'min(340px, calc(100vw - 28px))',
        borderRadius: 12,
        padding: '10px 12px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        borderColor: 'rgba(89, 212, 153, 0.35)',
      }}
    >
      <audio
        ref={audioRef}
        onPlaying={() => {
          setPlaying(true);
          setStatus('live');
        }}
        onWaiting={() => setStatus('buffering')}
        onError={() => {
          const audio = audioRef.current;
          if (station && audio && !fallbackAttemptedRef.current) {
            fallbackAttemptedRef.current = true;
            const proxyUrl = toProxyUrl(station.url);
            if (!audio.src.includes('/api/radio/proxy')) {
              setStatus('buffering');
              audio.src = proxyUrl;
              void audio.play().catch(() => {
                setPlaying(false);
                setStatus('error');
              });
              return;
            }
          }
          setPlaying(false);
          setStatus('error');
        }}
      />

      <button
        type="button"
        className="tactile-btn"
        onClick={togglePlay}
        style={{
          width: 34,
          height: 34,
          borderRadius: 9,
          background: 'rgba(89, 212, 153, 0.16)',
          borderColor: 'rgba(89, 212, 153, 0.45)',
          color: 'var(--accent-radio)',
          flexShrink: 0,
        }}
      >
        {playing ? <Pause size={15} /> : <Play size={15} />}
      </button>

      <div style={{ minWidth: 0, flex: 1 }}>
        <div
          style={{
            fontSize: 12.5,
            fontWeight: 600,
            color: 'var(--ink)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {station.name}
        </div>
        <div className="mono" style={{ fontSize: 10.5, color: status === 'error' ? 'var(--accent-disasters)' : 'var(--accent-radio)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
          <Radio size={11} />
          <span>
            {status === 'live'
              ? `LIVE · ${station.countrycode}`
              : status === 'buffering'
                ? 'CONNECTING STREAM…'
                : status === 'error'
                  ? 'STREAM BLOCKED / OFFLINE'
                  : 'PAUSED'}
          </span>
        </div>
      </div>

      <button
        type="button"
        className="tactile-btn"
        onClick={toggleMute}
        style={{ padding: 6, borderRadius: 7 }}
        title={muted ? 'Unmute' : 'Mute'}
      >
        {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
      </button>

      <button
        type="button"
        className="tactile-btn"
        onClick={() => {
          audioRef.current?.pause();
          onClose();
        }}
        style={{ padding: 6, borderRadius: 7 }}
        title="Stop radio"
      >
        <X size={14} />
      </button>
    </div>
  );
}
