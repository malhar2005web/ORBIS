import {
  Compass,
  ExternalLink,
  Film,
  MapPin,
  Mountain,
  Navigation,
  Network,
  Plane,
  Satellite,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  CachedEnvelope,
  EventCluster,
  KnowledgeGraphPayload,
  LiveAircraft,
  LiveSatellite,
  NewsArticle,
  RichMediaBundle,
} from '../types/atlas';

export type ContextSelection =
  | {
      kind: 'news-cluster';
      cluster: EventCluster;
      country: string;
    }
  | {
      kind: 'news-article';
      article: NewsArticle;
      country: string;
    }
  | {
      kind: 'history';
      landmarkId?: string;
      title: string;
      subtitle: string;
      badge: string;
      localSummary: string;
      wikiQuery: string;
      lat?: number;
      lon?: number;
    }
  | {
      kind: 'travel';
      landmarkId?: string;
      title: string;
      subtitle: string;
      badge: string;
      localSummary: string;
      hours: string;
      feeNote: string;
      wikiQuery: string;
      lat: number;
      lon: number;
    }
  | {
      kind: 'flight';
      flight: LiveAircraft;
    }
  | {
      kind: 'satellite';
      satellite: LiveSatellite;
    };

interface DetailContextModalProps {
  selection: ContextSelection | null;
  onClose: () => void;
  onFlyToCoords: (lat: number, lon: number, label: string) => void;
  onSpeak: (text: string, title?: string) => void;
  onSelectContext?: (selection: ContextSelection) => void;
}

interface ArticlePreview {
  finalUrl: string;
  title?: string;
  description?: string;
  image?: string;
  paragraphs: string[];
  relatedDispatches?: Array<{ title: string; domain: string; url: string }>;
  topicBackground?: { title: string; summary: string; url: string } | null;
  notice?: string;
}

interface WikiDeepDive {
  title: string;
  description: string;
  image?: string;
  url: string;
  paragraphs: string[];
}

export function DetailContextModal({
  selection,
  onClose,
  onFlyToCoords,
  onSpeak,
  onSelectContext,
}: DetailContextModalProps) {
  const [loading, setLoading] = useState(false);
  const [articlePreview, setArticlePreview] = useState<ArticlePreview | null>(null);
  const [wikiData, setWikiData] = useState<WikiDeepDive | null>(null);
  const [knowledgeGraph, setKnowledgeGraph] = useState<KnowledgeGraphPayload | null>(null);
  const [mediaBundle, setMediaBundle] = useState<RichMediaBundle | null>(null);

  useEffect(() => {
    if (!selection) {
      setArticlePreview(null);
      setWikiData(null);
      setKnowledgeGraph(null);
      setMediaBundle(null);
      return;
    }

    let cancelled = false;
    setArticlePreview(null);
    setWikiData(null);
    setKnowledgeGraph(null);
    setMediaBundle(null);

    if (selection.kind === 'flight' || selection.kind === 'satellite') {
      setLoading(false);
      return;
    }

    setLoading(true);

    if (selection.kind === 'news-cluster' || selection.kind === 'news-article') {
      const targetUrl =
        selection.kind === 'news-cluster'
          ? selection.cluster.publishers[0]?.url
          : selection.article.url;
      const targetTitle =
        selection.kind === 'news-cluster'
          ? selection.cluster.leadTitle
          : selection.article.title;

      if (targetUrl) {
        fetch(`/api/news/context?url=${encodeURIComponent(targetUrl)}&title=${encodeURIComponent(targetTitle)}`)
          .then((r) => r.json())
          .then((env: CachedEnvelope<ArticlePreview>) => {
            if (!cancelled) setArticlePreview(env.data);
          })
          .catch(() => {})
          .finally(() => {
            if (!cancelled) setLoading(false);
          });
      } else {
        setLoading(false);
      }
    } else {
      const graphLookup = selection.landmarkId || selection.title;
      Promise.allSettled([
        fetch(`/api/explore/wiki?topic=${encodeURIComponent(selection.wikiQuery)}`).then((r) => r.json()),
        fetch(`/api/explore/graph/${encodeURIComponent(graphLookup)}`).then((r) =>
          r.ok ? r.json() : null
        ),
        fetch(
          `/api/dimensions/media?q=${encodeURIComponent(selection.title)}&wikiQuery=${encodeURIComponent(
            selection.wikiQuery
          )}`
        ).then((r) => (r.ok ? r.json() : null)),
      ])
        .then(([wikiRes, graphRes, mediaRes]) => {
          if (cancelled) return;
          if (wikiRes.status === 'fulfilled' && wikiRes.value?.data) {
            setWikiData(wikiRes.value.data as WikiDeepDive);
          }
          if (graphRes.status === 'fulfilled' && graphRes.value?.data) {
            setKnowledgeGraph(graphRes.value.data as KnowledgeGraphPayload);
          }
          if (mediaRes.status === 'fulfilled' && mediaRes.value?.data) {
            setMediaBundle(mediaRes.value.data as RichMediaBundle);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [selection]);

  if (!selection) return null;

  const isNews = selection.kind === 'news-cluster' || selection.kind === 'news-article';
  const isFlight = selection.kind === 'flight';
  const isSatellite = selection.kind === 'satellite';
  const isSpacecraft = isFlight || isSatellite;

  const headerTitle =
    selection.kind === 'news-cluster'
      ? selection.cluster.leadTitle
      : selection.kind === 'news-article'
        ? selection.article.title
        : selection.kind === 'flight'
          ? `Flight ${selection.flight.callsign || selection.flight.icao24.toUpperCase()}`
          : selection.kind === 'satellite'
            ? selection.satellite.name
            : selection.title;

  const headerSubtitle =
    selection.kind === 'flight'
      ? `${selection.flight.originCountry} · ICAO24 ${selection.flight.icao24.toUpperCase()}`
      : selection.kind === 'satellite'
        ? `${selection.satellite.operator} · NORAD ${selection.satellite.id}`
        : !isNews
          ? selection.subtitle
          : '';

  const headerBadge =
    selection.kind === 'news-cluster'
      ? `${selection.cluster.category.toUpperCase()} · ${selection.cluster.sentiment.toUpperCase()}`
      : selection.kind === 'news-article'
        ? `${selection.article.category.toUpperCase()} · ${selection.article.domain}`
        : selection.kind === 'flight'
          ? `LIVE AVIATION · ${selection.flight.source.toUpperCase()}`
          : selection.kind === 'satellite'
            ? `ORBITAL TRACKING · ${selection.satellite.source.toUpperCase()}`
            : selection.badge;

  const primaryUrl =
    selection.kind === 'news-cluster'
      ? articlePreview?.finalUrl ?? selection.cluster.publishers[0]?.url
      : selection.kind === 'news-article'
        ? articlePreview?.finalUrl ?? selection.article.url
        : selection.kind === 'flight'
          ? `https://opensky-network.org/`
          : selection.kind === 'satellite'
            ? `https://celestrak.org/`
            : wikiData?.url;

  const targetLat =
    selection.kind === 'flight'
      ? selection.flight.lat
      : selection.kind === 'satellite'
        ? selection.satellite.lat
        : !isNews
          ? selection.lat
          : undefined;

  const targetLon =
    selection.kind === 'flight'
      ? selection.flight.lon
      : selection.kind === 'satellite'
        ? selection.satellite.lon
        : !isNews
          ? selection.lon
          : undefined;

  const heroImage = isNews ? articlePreview?.image : !isSpacecraft ? wikiData?.image : undefined;

  // Avoid showing duplicate regional summary if it's identical to the first Wikipedia paragraph
  const firstWikiPara = wikiData?.paragraphs?.[0] ?? '';
  const localSummaryText = !isNews && !isSpacecraft ? selection.localSummary : '';
  const showDistinctLocalNote =
    !isNews &&
    !isSpacecraft &&
    Boolean(localSummaryText) &&
    (!firstWikiPara || firstWikiPara.slice(0, 60) !== localSummaryText.slice(0, 60));

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: 'rgba(42, 34, 22, 0.38)',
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
          width: 'min(760px, 95vw)',
          maxHeight: '88vh',
          borderRadius: 16,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '15px 20px',
            borderBottom: '1px solid var(--hairline)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 12,
            background: 'rgba(255, 252, 246, 0.5)',
            flexShrink: 0,
          }}
        >
          <div>
            <span
              className="mono"
              style={{
                display: 'inline-block',
                fontSize: 10.5,
                fontWeight: 600,
                padding: '3px 8px',
                borderRadius: 5,
                background: isNews ? 'rgba(0, 210, 235, 0.16)' : 'rgba(255, 115, 0, 0.16)',
                color: isNews ? 'var(--cyan-electric)' : 'var(--orange-highlighter)',
                marginBottom: 7,
              }}
            >
              {headerBadge}
            </span>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, lineHeight: 1.3, color: 'var(--ink)' }}>
              {headerTitle}
            </h2>
            {!isNews && headerSubtitle && (
              <div className="mono" style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
                {headerSubtitle}
              </div>
            )}
          </div>

          <button type="button" className="tactile-btn" onClick={onClose} style={{ padding: 6, borderRadius: 8 }}>
            <X size={15} />
          </button>
        </div>

        {/* Clean Non-Squishing Scrollable Body */}
        <div className="hud-scroll" style={{ flex: 1, padding: '16px 20px' }}>
          {heroImage && (
            <div style={{ borderRadius: 11, overflow: 'hidden', border: '1px solid var(--hairline)', marginBottom: 14 }}>
              <img
                src={heroImage}
                alt={headerTitle}
                style={{ width: '100%', maxHeight: 260, objectFit: 'cover', display: 'block' }}
              />
            </div>
          )}

          {mediaBundle && (mediaBundle.videos.length > 0 || mediaBundle.images.length > 1) && (
            <div
              className="card-orange"
              style={{
                padding: '12px 14px',
                borderRadius: 10,
                borderWidth: 1,
                borderStyle: 'solid',
                marginBottom: 14,
              }}
            >
              <div className="mono" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 700, color: 'var(--orange-highlighter)', marginBottom: 8 }}>
                <Film size={12} />
                <span>PHOTOS &amp; VIDEO ARCHIVE</span>
              </div>
              {mediaBundle.videos[0] && (
                <div style={{ borderRadius: 8, overflow: 'hidden', marginBottom: 8, background: '#0e131a', border: '1px solid var(--hairline)' }}>
                  <video
                    src={mediaBundle.videos[0].url}
                    poster={mediaBundle.videos[0].poster}
                    controls
                    playsInline
                    preload="metadata"
                    style={{ width: '100%', maxHeight: 220, display: 'block' }}
                  />
                  <div className="mono" style={{ fontSize: 9.5, padding: '5px 8px', background: 'rgba(255,252,246,0.9)', color: 'var(--ink)' }}>
                    ▶ {mediaBundle.videos[0].title} · {mediaBundle.videos[0].source}
                  </div>
                </div>
              )}
              {mediaBundle.images.length > 0 && (
                <div style={{ display: 'flex', gap: 7, overflowX: 'auto', paddingBottom: 3 }}>
                  {mediaBundle.images.map((im, idx) => (
                    <a
                      key={idx}
                      href={im.url}
                      target="_blank"
                      rel="noreferrer"
                      title={im.caption}
                      style={{ flexShrink: 0, width: 120, height: 78, borderRadius: 7, overflow: 'hidden', border: '1px solid var(--hairline)', display: 'block' }}
                    >
                      <img src={im.url} alt={im.caption} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {showDistinctLocalNote && !isNews && !isSpacecraft && (
            <div
              className="card-tiffany"
              style={{
                padding: '12px 14px',
                borderRadius: 10,
                borderWidth: 1,
                borderStyle: 'solid',
                marginBottom: 14,
              }}
            >
              <div className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--tiffany-blue)', marginBottom: 4 }}>
                KEY OVERVIEW
              </div>
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.58, color: 'var(--ink)' }}>
                {selection.localSummary}
              </p>
              {selection.kind === 'travel' && (
                <div className="mono" style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 11, color: 'var(--muted)', marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--hairline)' }}>
                  <span>Hours: {selection.hours}</span>
                  <span>Entry: {selection.feeNote}</span>
                </div>
              )}
            </div>
          )}

          {/* Live Aircraft Telemetry */}
          {selection.kind === 'flight' && (
            <div
              className="card-orange"
              style={{
                padding: '14px 16px',
                borderRadius: 10,
                borderWidth: 1,
                borderStyle: 'solid',
                marginBottom: 14,
              }}
            >
              <div className="mono" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 600, color: 'var(--orange-highlighter)', marginBottom: 10 }}>
                <Plane size={13} />
                <span>REAL-TIME ADS-B TELEMETRY</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                <div style={{ padding: '9px 11px', borderRadius: 8, background: 'rgba(255,252,246,0.78)', border: '1px solid var(--hairline)' }}>
                  <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>ALTITUDE</div>
                  <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>
                    {Math.round(selection.flight.altitudeM).toLocaleString()} m
                  </div>
                  <div className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>
                    ~{Math.round(selection.flight.altitudeM * 3.28084).toLocaleString()} ft
                  </div>
                </div>
                <div style={{ padding: '9px 11px', borderRadius: 8, background: 'rgba(255,252,246,0.78)', border: '1px solid var(--hairline)' }}>
                  <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>GROUND SPEED</div>
                  <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>
                    {Math.round(selection.flight.velocityMs * 3.6)} km/h
                  </div>
                  <div className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>
                    {Math.round(selection.flight.velocityMs)} m/s
                  </div>
                </div>
                <div style={{ padding: '9px 11px', borderRadius: 8, background: 'rgba(255,252,246,0.78)', border: '1px solid var(--hairline)' }}>
                  <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>HEADING BEARING</div>
                  <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>
                    {Math.round(selection.flight.heading)}°
                  </div>
                </div>
                <div style={{ padding: '9px 11px', borderRadius: 8, background: 'rgba(255,252,246,0.78)', border: '1px solid var(--hairline)' }}>
                  <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>REGISTRATION COUNTRY</div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>
                    {selection.flight.originCountry}
                  </div>
                </div>
              </div>
              <div className="mono" style={{ fontSize: 10.5, color: 'var(--muted)', marginTop: 10 }}>
                Source: {selection.flight.source} · Position {selection.flight.lat.toFixed(3)}°, {selection.flight.lon.toFixed(3)}°
              </div>
            </div>
          )}

          {/* Live Satellite Orbital Telemetry */}
          {selection.kind === 'satellite' && (
            <div
              className="card-cyan"
              style={{
                padding: '14px 16px',
                borderRadius: 10,
                borderWidth: 1,
                borderStyle: 'solid',
                marginBottom: 14,
              }}
            >
              <div className="mono" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 600, color: 'var(--cyan-electric)', marginBottom: 10 }}>
                <Satellite size={13} />
                <span>ORBITAL PROPAGATION TELEMETRY</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                <div style={{ padding: '9px 11px', borderRadius: 8, background: 'rgba(255,252,246,0.78)', border: '1px solid var(--hairline)' }}>
                  <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>ORBITAL ALTITUDE</div>
                  <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>
                    {Math.round(selection.satellite.altitudeKm).toLocaleString()} km
                  </div>
                </div>
                <div style={{ padding: '9px 11px', borderRadius: 8, background: 'rgba(255,252,246,0.78)', border: '1px solid var(--hairline)' }}>
                  <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>VELOCITY</div>
                  <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>
                    {Math.round(selection.satellite.velocityKmh).toLocaleString()} km/h
                  </div>
                </div>
                <div style={{ padding: '9px 11px', borderRadius: 8, background: 'rgba(255,252,246,0.78)', border: '1px solid var(--hairline)' }}>
                  <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>INCLINATION</div>
                  <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>
                    {selection.satellite.inclinationDeg.toFixed(1)}°
                  </div>
                </div>
                <div style={{ padding: '9px 11px', borderRadius: 8, background: 'rgba(255,252,246,0.78)', border: '1px solid var(--hairline)' }}>
                  <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>VISIBILITY STATUS</div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>
                    {selection.satellite.visibility}
                  </div>
                </div>
              </div>
              <div className="mono" style={{ fontSize: 10.5, color: 'var(--muted)', marginTop: 10 }}>
                Operator: {selection.satellite.operator} · Source: {selection.satellite.source}
              </div>
            </div>
          )}

          {loading && (
            <div className="mono" style={{ padding: 20, textAlign: 'center', fontSize: 12, color: 'var(--muted)' }}>
              {isNews ? 'Loading full story context…' : 'Loading full encyclopedia context…'}
            </div>
          )}

          {/* Clean Full-Text News Section */}
          {isNews && articlePreview && (
            <div
              className="card-cyan"
              style={{
                padding: '14px 16px',
                borderRadius: 10,
                borderWidth: 1,
                borderStyle: 'solid',
                marginBottom: 14,
              }}
            >
              {articlePreview.description && (
                <p style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 600, lineHeight: 1.55, color: 'var(--ink)' }}>
                  {articlePreview.description}
                </p>
              )}
              {articlePreview.paragraphs.length > 0 ? (
                articlePreview.paragraphs.map((p, i) => (
                  <p key={i} style={{ margin: i === 0 ? 0 : '10px 0 0', fontSize: 13.5, lineHeight: 1.65, color: 'var(--body)' }}>
                    {p}
                  </p>
                ))
              ) : (
                <>
                  {articlePreview.topicBackground && (
                    <div style={{ marginBottom: 10 }}>
                      <div className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--tiffany-blue)', marginBottom: 5 }}>
                        SUBJECT CONTEXT · {articlePreview.topicBackground.title.toUpperCase()}
                      </div>
                      <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: 'var(--body)' }}>
                        {articlePreview.topicBackground.summary}
                      </p>
                    </div>
                  )}
                  {articlePreview.relatedDispatches && articlePreview.relatedDispatches.length > 0 && (
                    <div>
                      <div className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--cyan-electric)', marginBottom: 6 }}>
                        RELATED DISPATCHES
                      </div>
                      {articlePreview.relatedDispatches.map((rd, idx) => (
                        <a
                          key={idx}
                          href={rd.url}
                          target="_blank"
                          rel="noreferrer"
                          style={{ display: 'block', fontSize: 12.5, color: 'var(--ink)', textDecoration: 'none', marginTop: idx === 0 ? 0 : 6 }}
                        >
                          <strong className="mono" style={{ fontSize: 10.5, color: 'var(--cyan-electric)' }}>{rd.domain}:</strong>{' '}
                          {rd.title}
                        </a>
                      ))}
                    </div>
                  )}
                  {!articlePreview.topicBackground && (!articlePreview.relatedDispatches || articlePreview.relatedDispatches.length === 0) && (
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)', lineHeight: 1.55 }}>
                      {articlePreview.notice ?? 'Click "Read Original Dispatch" below to view the full publisher page.'}
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          {/* Corroborating Publishers */}
          {selection.kind === 'news-cluster' && selection.cluster.publishers.length > 1 && (
            <div
              className="card-lime"
              style={{
                padding: '13px 15px',
                borderRadius: 10,
                borderWidth: 1,
                borderStyle: 'solid',
                marginBottom: 14,
              }}
            >
              <div className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--lime-neon)', marginBottom: 8 }}>
                CORROBORATING OUTLETS ({selection.cluster.publishers.length})
              </div>
              {selection.cluster.publishers.map((pub, idx) => (
                <a
                  key={idx}
                  href={pub.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    padding: '7px 9px',
                    borderRadius: 7,
                    background: 'rgba(255, 252, 246, 0.78)',
                    border: '1px solid var(--hairline)',
                    textDecoration: 'none',
                    color: 'inherit',
                    marginTop: idx === 0 ? 0 : 6,
                  }}
                >
                  <div>
                    <div className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--tiffany-blue)' }}>
                      {pub.domain}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink)', marginTop: 2 }}>{pub.title}</div>
                  </div>
                  <ExternalLink size={13} color="var(--muted)" style={{ flexShrink: 0 }} />
                </a>
              ))}
            </div>
          )}

          {/* Travel & Trekking Route Intelligence */}
          {!isNews && !isSpacecraft && knowledgeGraph?.landmark && (knowledgeGraph.landmark.travelIntel || knowledgeGraph.landmark.visitorInfo) && (
            <div
              className="card-lime"
              style={{
                padding: '13px 15px',
                borderRadius: 10,
                borderWidth: 1,
                borderStyle: 'solid',
                marginBottom: 14,
              }}
            >
              <div className="mono" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 600, color: 'var(--lime-neon)', marginBottom: 8 }}>
                <Mountain size={13} />
                <span>TRAVEL & ROUTE INTELLIGENCE</span>
              </div>

              {knowledgeGraph.landmark.travelIntel && (
                <div style={{ marginBottom: 10 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 7, marginBottom: 8 }}>
                    <div style={{ padding: '7px 8px', borderRadius: 7, background: 'rgba(255,252,246,0.78)', border: '1px solid var(--hairline)' }}>
                      <div className="mono" style={{ fontSize: 9, color: 'var(--muted)' }}>DIFFICULTY</div>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>
                        {knowledgeGraph.landmark.travelIntel.difficulty}
                      </div>
                    </div>
                    <div style={{ padding: '7px 8px', borderRadius: 7, background: 'rgba(255,252,246,0.78)', border: '1px solid var(--hairline)' }}>
                      <div className="mono" style={{ fontSize: 9, color: 'var(--muted)' }}>ROUTE DIST</div>
                      <div className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>
                        {knowledgeGraph.landmark.travelIntel.distanceKm} km
                      </div>
                    </div>
                    <div style={{ padding: '7px 8px', borderRadius: 7, background: 'rgba(255,252,246,0.78)', border: '1px solid var(--hairline)' }}>
                      <div className="mono" style={{ fontSize: 9, color: 'var(--muted)' }}>ELEVATION</div>
                      <div className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>
                        {knowledgeGraph.landmark.travelIntel.elevationM} m
                      </div>
                    </div>
                    <div style={{ padding: '7px 8px', borderRadius: 7, background: 'rgba(255,252,246,0.78)', border: '1px solid var(--hairline)' }}>
                      <div className="mono" style={{ fontSize: 9, color: 'var(--muted)' }}>DURATION</div>
                      <div className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>
                        {knowledgeGraph.landmark.travelIntel.durationHours}
                      </div>
                    </div>
                  </div>
                  <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: 'var(--ink)' }}>
                    {knowledgeGraph.landmark.travelIntel.routeSummary}
                  </p>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6, fontSize: 11.5, color: 'var(--body)' }}>
                <div>
                  <strong className="mono" style={{ fontSize: 10, color: 'var(--lime-neon)' }}>BEST SEASON: </strong>
                  {knowledgeGraph.landmark.visitorInfo.bestSeason}
                </div>
                <div>
                  <strong className="mono" style={{ fontSize: 10, color: 'var(--lime-neon)' }}>HOURS: </strong>
                  {knowledgeGraph.landmark.visitorInfo.hours}
                </div>
                <div>
                  <strong className="mono" style={{ fontSize: 10, color: 'var(--lime-neon)' }}>ENTRY FEE: </strong>
                  {knowledgeGraph.landmark.visitorInfo.feeNote}
                </div>
                <div>
                  <strong className="mono" style={{ fontSize: 10, color: 'var(--lime-neon)' }}>ACCESS: </strong>
                  {knowledgeGraph.landmark.visitorInfo.transportTip}
                </div>
              </div>
            </div>
          )}

          {/* Location Knowledge Graph */}
          {!isNews && !isSpacecraft && knowledgeGraph && (
            <div
              className="card-cyan"
              style={{
                padding: '13px 15px',
                borderRadius: 10,
                borderWidth: 1,
                borderStyle: 'solid',
                marginBottom: 14,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 600, color: 'var(--cyan-electric)' }}>
                  <Network size={13} />
                  <span>LOCATION KNOWLEDGE GRAPH</span>
                </span>
                <span className="mono" style={{ fontSize: 10, padding: '2px 7px', borderRadius: 4, background: 'rgba(255,252,246,0.8)', border: '1px solid var(--hairline)', color: 'var(--tiffany-blue)' }}>
                  {knowledgeGraph.landmark.unescoStatus}
                </span>
              </div>

              {knowledgeGraph.landmark.associatedPeople.length > 0 && (
                <div style={{ marginBottom: 10 }}>
                  <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)', marginBottom: 5 }}>
                    ASSOCIATED RULERS & HISTORICAL FIGURES
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {knowledgeGraph.landmark.associatedPeople.map((person) => (
                      <button
                        key={person}
                        type="button"
                        className="tactile-btn"
                        onClick={() =>
                          onSelectContext?.({
                            kind: 'history',
                            title: person,
                            subtitle: `${knowledgeGraph.landmark.country} · ${knowledgeGraph.landmark.historicalPeriod}`,
                            badge: 'KNOWLEDGE GRAPH · BIOGRAPHY',
                            localSummary: `Historically connected to ${knowledgeGraph.landmark.name} (${knowledgeGraph.landmark.year}).`,
                            wikiQuery: person,
                            lat: knowledgeGraph.landmark.lat,
                            lon: knowledgeGraph.landmark.lon,
                          })
                        }
                        style={{ padding: '4px 9px', borderRadius: 999, fontSize: 11, fontWeight: 600 }}
                      >
                        {person}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {knowledgeGraph.landmark.associatedEvents.length > 0 && (
                <div style={{ marginBottom: 10 }}>
                  <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)', marginBottom: 5 }}>
                    KEY HISTORICAL EVENTS
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {knowledgeGraph.landmark.associatedEvents.map((ev) => (
                      <span
                        key={ev}
                        className="mono"
                        style={{
                          fontSize: 10.5,
                          padding: '3px 8px',
                          borderRadius: 6,
                          background: 'rgba(255,252,246,0.78)',
                          border: '1px solid var(--hairline)',
                          color: 'var(--ink)',
                        }}
                      >
                        {ev}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {knowledgeGraph.connectedLandmarks.length > 0 && (
                <div style={{ marginBottom: knowledgeGraph.relatedNews.length > 0 ? 10 : 0 }}>
                  <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)', marginBottom: 5 }}>
                    CONNECTED NEARBY & RELATED SITES
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 6 }}>
                    {knowledgeGraph.connectedLandmarks.map((conn) => (
                      <button
                        key={conn.id}
                        type="button"
                        className="tactile-btn"
                        onClick={() => {
                          onFlyToCoords(conn.lat, conn.lon, conn.name);
                          onSelectContext?.({
                            kind: conn.group,
                            landmarkId: conn.id,
                            title: conn.name,
                            subtitle: `${conn.category} · ${conn.year}`,
                            badge: `KNOWLEDGE GRAPH · ${conn.category.toUpperCase()}`,
                            localSummary: `Connected to ${knowledgeGraph.landmark.name} (${conn.distanceKm} km away).`,
                            hours: 'See Visitor Guide',
                            feeNote: 'See Visitor Guide',
                            wikiQuery: conn.name,
                            lat: conn.lat,
                            lon: conn.lon,
                          });
                        }}
                        style={{
                          justifyContent: 'space-between',
                          padding: '6px 9px',
                          borderRadius: 8,
                          textAlign: 'left',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, fontWeight: 600 }}>
                          <Compass size={11} color="var(--tiffany-blue)" />
                          {conn.name}
                        </span>
                        <span className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>
                          {conn.distanceKm} km
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {knowledgeGraph.relatedNews.length > 0 && (
                <div style={{ marginBottom: 8 }}>
                  <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)', marginBottom: 4 }}>
                    LIVE REGIONAL NEWS CONNECTIONS
                  </div>
                  {knowledgeGraph.relatedNews.map((item, idx) => (
                    <a
                      key={idx}
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: 'block',
                        fontSize: 11.5,
                        color: 'var(--ink)',
                        textDecoration: 'none',
                        marginTop: idx === 0 ? 0 : 4,
                      }}
                    >
                      <strong className="mono" style={{ fontSize: 10, color: 'var(--cyan-electric)' }}>
                        {item.domain}:
                      </strong>{' '}
                      {item.title}
                    </a>
                  ))}
                </div>
              )}

              <div className="mono" style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10, color: 'var(--muted)', paddingTop: 7, borderTop: '1px solid var(--hairline)' }}>
                <ShieldCheck size={12} color="var(--lime-neon)" />
                <span>
                  {knowledgeGraph.landmark.dataSource} · Verified {knowledgeGraph.landmark.verifiedAt}
                </span>
              </div>
            </div>
          )}

          {/* Clean Full-Text Encyclopedia Context */}
          {!isNews && !isSpacecraft && wikiData && (
            <div
              className="card-orange"
              style={{
                padding: '14px 16px',
                borderRadius: 10,
                borderWidth: 1,
                borderStyle: 'solid',
              }}
            >
              <div className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--orange-highlighter)', marginBottom: 8 }}>
                COMPLETE HISTORICAL & REGIONAL CONTEXT · {wikiData.title.toUpperCase()}
              </div>
              {wikiData.paragraphs.length > 0 ? (
                wikiData.paragraphs.map((p, i) => (
                  <p key={i} style={{ margin: i === 0 ? 0 : '11px 0 0', fontSize: 13.5, lineHeight: 1.66, color: 'var(--ink)' }}>
                    {p}
                  </p>
                ))
              ) : (
                <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>
                  {selection.localSummary}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '11px 20px',
            borderTop: '1px solid var(--hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            background: 'rgba(255, 252, 246, 0.5)',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {!isNews && targetLat !== undefined && targetLon !== undefined && (
              <button
                type="button"
                className="tactile-btn"
                onClick={() => {
                  onFlyToCoords(targetLat, targetLon, headerTitle);
                  onClose();
                }}
                style={{
                  padding: '7px 12px',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 600,
                  background: 'rgba(163, 255, 18, 0.2)',
                  borderColor: 'rgba(116, 204, 0, 0.5)',
                  color: 'var(--lime-neon)',
                }}
              >
                <Navigation size={13} />
                <span>Fly Globe to Site</span>
              </button>
            )}
            {!isNews && targetLat !== undefined && targetLon !== undefined && (
              <span className="mono" style={{ fontSize: 11, color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <MapPin size={11} />
                {targetLat.toFixed(3)}°, {targetLon.toFixed(3)}°
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="tactile-btn"
              onClick={() => {
                const bodyText = isNews
                  ? [
                      headerTitle,
                      articlePreview?.description,
                      ...(articlePreview?.paragraphs ?? []),
                      articlePreview?.topicBackground?.summary,
                    ]
                      .filter(Boolean)
                      .join('. ')
                  : selection.kind === 'flight'
                    ? `${headerTitle}, registered in ${selection.flight.originCountry}, cruising at ${Math.round(selection.flight.altitudeM)} meters altitude and ${Math.round(selection.flight.velocityMs * 3.6)} kilometers per hour on heading ${Math.round(selection.flight.heading)} degrees.`
                    : selection.kind === 'satellite'
                      ? `${headerTitle}, operated by ${selection.satellite.operator}, orbiting at ${Math.round(selection.satellite.altitudeKm)} kilometers altitude at ${Math.round(selection.satellite.velocityKmh)} kilometers per hour.`
                      : [
                          headerTitle,
                          selection.localSummary,
                          knowledgeGraph?.landmark.travelIntel?.routeSummary,
                          ...(wikiData?.paragraphs ?? []),
                        ]
                          .filter(Boolean)
                          .join('. ');
                onSpeak(bodyText, headerTitle);
              }}
              style={{
                padding: '7px 12px',
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 600,
                background: 'rgba(10, 186, 181, 0.18)',
                borderColor: 'rgba(10, 186, 181, 0.5)',
                color: 'var(--tiffany-blue)',
              }}
            >
              <Volume2 size={13} />
              <span>Listen</span>
            </button>
            {primaryUrl && (
              <a
                href={primaryUrl}
                target="_blank"
                rel="noreferrer"
                className="tactile-btn"
                style={{
                  padding: '7px 13px',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 600,
                  textDecoration: 'none',
                  background: 'rgba(0, 210, 235, 0.18)',
                  borderColor: 'rgba(0, 175, 200, 0.48)',
                  color: 'var(--cyan-electric)',
                }}
              >
                <span>
                  {isNews
                    ? 'Read Original Dispatch'
                    : isFlight
                      ? 'OpenSky Telemetry'
                      : isSatellite
                        ? 'CelesTrak Source'
                        : 'Open Full Wikipedia'}
                </span>
                <ExternalLink size={13} />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
