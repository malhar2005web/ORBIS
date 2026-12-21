import {
  Award,
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  Flag,
  Gamepad2,
  Globe2,
  History,
  Lock,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
  Trophy,
  Users,
  Waves,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArcadeDifficulty,
  ArcadeMode,
  ArcadeQuestion,
  ArcadeRoom,
  ArcadeValidationResult,
  ClientNameThemAllMeta,
  FamilyFeudBoardSpec,
  LeaderboardEntry,
  RareCup,
} from '../types/atlas';

export interface GlobeArcadeVisuals {
  highlightCountry: string | null;
  countryOverlays: Array<{ name: string; color: string; borderColor?: string }>;
  river: { name: string; points: Array<[number, number]>; color?: string } | null;
  riversOverlay: Array<{ name: string; points: Array<[number, number]>; color?: string }>;
  pin: { lat: number; lon: number; label?: string } | null;
  focusTarget: { lat: number; lon: number; dist?: number; key: number } | null;
  eraYearOverride: number | null;
  hideHoverLabels: boolean;
  pickMode: boolean;
}

interface ArcadeDrawerProps {
  open: boolean;
  onClose: () => void;
  onSyncGlobeVisuals: (visuals: GlobeArcadeVisuals) => void;
  lastGlobePick: {
    lat: number;
    lon: number;
    country: string;
    iso2: string;
    nearestCity?: string;
    seq: number;
  } | null;
  onExplorePlace: (placeName: string, lat?: number, lon?: number, country?: string) => void;
  onSpeak?: (text: string, title?: string) => void;
}

type ScreenState = 'hub' | 'namethemall' | 'board' | 'globle' | 'state-explorer' | 'quiz' | 'summary';

interface StateExplorerCard {
  name: string;
  country: 'India' | 'United States';
  capital: string;
  majorCities: string[];
  lat: number;
  lon: number;
  summary: string;
  isBonus?: boolean;
}

interface RevealedSlotItem {
  index: number;
  canonical: string;
  globeName?: string;
  hint?: string;
  territoryStatus?: string;
  riverPoints?: Array<[number, number]>;
  missed?: boolean;
}

const DIFFICULTIES: Array<{ id: ArcadeDifficulty; label: string; tier: string; summary: string }> = [
  { id: 'Explorer', label: 'Explorer', tier: 'Easy', summary: 'Countries, capitals, flags, states & UTs' },
  { id: 'Adventurer', label: 'Adventurer', tier: 'Medium', summary: 'Cities, landmarks, rivers, mountains' },
  { id: 'Geographer', label: 'Geographer', tier: 'Hard', summary: 'Borders, tributaries, neighbouring countries' },
  { id: 'Historian', label: 'Historian', tier: 'Expert', summary: '1674, 1850 & 300 BCE empires & historical rulers' },
  { id: 'World Master', label: 'World Master', tier: 'Legendary', summary: 'PMs, presidents, geopolitics & live trivia' },
];

const MODE_CARDS: Array<{
  id: ArcadeMode;
  title: string;
  tag: string;
  desc: string;
  cardClass: string;
  accent: string;
}> = [
  {
    id: 'name-them-all',
    title: 'Name Them All',
    tag: 'SERVER-VALIDATED · ALL N',
    desc: 'Africa, Asia, Europe, Natural Earth 110m, India 28 States + 8 UTs, US States & Rivers.',
    cardClass: 'card-cyan',
    accent: 'var(--cyan-electric)',
  },
  {
    id: 'where-am-i',
    title: 'Where Am I?',
    tag: '10 / 5 / 3 PROGRESSIVE',
    desc: 'Landmark photo + clue: City (10), State (5), Country (3) + 20s timer.',
    cardClass: 'card-orange',
    accent: 'var(--orange-highlighter)',
  },
  {
    id: 'river-master',
    title: 'River Master',
    tag: '3D RIVER ROUTES',
    desc: 'Origin, sea/ocean, tributaries & route ordering traced live across Earth.',
    cardClass: 'card-tiffany',
    accent: 'var(--tiffany-blue)',
  },
  {
    id: 'landmark-hunter',
    title: 'Landmark Hunter',
    tag: 'CLICK THE 3D GLOBE',
    desc: 'Find UNESCO forts, parks & mountains directly on the globe + explore Weather & History.',
    cardClass: 'card-lime',
    accent: 'var(--lime-neon)',
  },
  {
    id: 'who-runs-world',
    title: 'Who Runs the World?',
    tag: 'HARD · DATED INTEL',
    desc: 'Live REST Countries capitals + dated As-Of current officeholders & historical leaders.',
    cardClass: 'card-orange',
    accent: 'var(--orange-highlighter)',
  },
  {
    id: 'map-challenge',
    title: 'Map Challenge',
    tag: 'HASHED GLOBE + GLOBLE',
    desc: 'Zero-leak globe highlights, GLOBLE heat mode, Farther North? & Historical Battle.',
    cardClass: 'card-cyan',
    accent: 'var(--cyan-electric)',
  },
];

function computeTitle(xp: number): string {
  if (xp >= 1200) return 'World Master';
  if (xp >= 750) return 'Historian';
  if (xp >= 400) return 'Geographer';
  if (xp >= 150) return 'Adventurer';
  return 'Explorer';
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function ArcadeDrawer({
  open,
  onClose,
  onSyncGlobeVisuals,
  lastGlobePick,
  onExplorePlace,
  onSpeak,
}: ArcadeDrawerProps) {
  const [screen, setScreen] = useState<ScreenState>('hub');
  const [difficulty, setDifficulty] = useState<ArcadeDifficulty>('Adventurer');
  const [playerName, setPlayerName] = useState<string>(() => {
    try {
      return localStorage.getItem('earth_live_arcade_name') || 'Explorer 1';
    } catch {
      return 'Explorer 1';
    }
  });
  const [playerRegion, setPlayerRegion] = useState<LeaderboardEntry['region']>('India');
  const [xp, setXp] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('earth_live_arcade_xp') || '0');
    } catch {
      return 0;
    }
  });
  const [unlockedCups, setUnlockedCups] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('earth_live_arcade_cups') || '[]') as string[];
    } catch {
      return [];
    }
  });
  const [dailyStreak, setDailyStreak] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('earth_live_daily_streak') || '0');
    } catch {
      return 0;
    }
  });
  const [seenIds, setSeenIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('earth_live_arcade_seen') || '[]') as string[];
    } catch {
      return [];
    }
  });

  // Hub metadata
  const [challengesMeta, setChallengesMeta] = useState<ClientNameThemAllMeta[]>([]);
  const [boards, setBoards] = useState<FamilyFeudBoardSpec[]>([]);
  const [cupsCatalog, setCupsCatalog] = useState<RareCup[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [lbRegion, setLbRegion] = useState<LeaderboardEntry['region']>('Worldwide');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [roomError, setRoomError] = useState<string | null>(null);

  // Server-Validated Name Them All
  const [ntaSessionId, setNtaSessionId] = useState<string | null>(null);
  const [ntaMeta, setNtaMeta] = useState<ClientNameThemAllMeta | null>(null);
  const [ntaSlots, setNtaSlots] = useState<Record<number, RevealedSlotItem>>({});
  const [ntaSolvedCount, setNtaSolvedCount] = useState(0);
  const [ntaInput, setNtaInput] = useState('');
  const [ntaTimeLeft, setNtaTimeLeft] = useState(300);
  const [ntaGivenUp, setNtaGivenUp] = useState(false);
  const [ntaLastNotice, setNtaLastNotice] = useState<string | null>(null);
  const [ntaFocusKey, setNtaFocusKey] = useState(0);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Family Feud 5-Sprint
  const [activeBoard, setActiveBoard] = useState<FamilyFeudBoardSpec | null>(null);
  const [discovered, setDiscovered] = useState<Array<{ slotIdx: number; canonical: string; hint?: string; points: number }>>([]);
  const [slotOrder, setSlotOrder] = useState<number[]>([]);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [boardScore, setBoardScore] = useState(0);
  const [boardNotice, setBoardNotice] = useState<string | null>(null);
  const [boardTimeLeft, setBoardTimeLeft] = useState(30);
  const [boardGuess, setBoardGuess] = useState('');

  // GLOBLE Proximity
  const [globleId, setGlobleId] = useState<string | null>(null);
  const [globleInput, setGlobleInput] = useState('');
  const [globleError, setGlobleError] = useState<string | null>(null);
  const [globleWon, setGlobleWon] = useState(false);
  const [globleGuesses, setGlobleGuesses] = useState<
    Array<{ guessName: string; globeName: string; distanceKm: number; heatColor: string; sameContinent: boolean }>
  >([]);

  // State Explorer Challenge (India States & US States)
  const [seSessionId, setSeSessionId] = useState<string | null>(null);
  const [seCountry, setSeCountry] = useState<'India' | 'United States'>('India');
  const [seTarget, setSeTarget] = useState<StateExplorerCard | null>(null);
  const [seTotalNeighbors, setSeTotalNeighbors] = useState(0);
  const [seBonusCount, setSeBonusCount] = useState(0);
  const [seStandardNote, setSeStandardNote] = useState('');
  const [seFoundNeighbors, setSeFoundNeighbors] = useState<StateExplorerCard[]>([]);
  const [seMissedNeighbors, setSeMissedNeighbors] = useState<StateExplorerCard[]>([]);
  const [seDiscoveredCount, setSeDiscoveredCount] = useState(0);
  const [seInput, setSeInput] = useState('');
  const [seNotice, setSeNotice] = useState<{ text: string; tone: 'success' | 'warn' | 'error' } | null>(null);
  const [seStreak, setSeStreak] = useState(0);
  const [sePoints, setSePoints] = useState(0);
  const [seRevealed, setSeRevealed] = useState(false);
  const [seSeenStates, setSeSeenStates] = useState<string[]>([]);
  const [seFocusKey, setSeFocusKey] = useState(0);

  // Quiz & 2–8 Player World Battle State
  const [activeMode, setActiveMode] = useState<ArcadeMode>('where-am-i');
  const [questions, setQuestions] = useState<ArcadeQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [answerInput, setAnswerInput] = useState('');
  const [routePick, setRoutePick] = useState<string[]>([]);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<ArcadeValidationResult | null>(null);
  const [activeRoom, setActiveRoom] = useState<ArcadeRoom | null>(null);
  const [loading, setLoading] = useState(false);
  const [landmarkPhoto, setLandmarkPhoto] = useState<string | null>(null);
  const [newlyEarnedCup, setNewlyEarnedCup] = useState<string | null>(null);

  const currentQuestion = questions[qIdx] ?? null;

  const persistProfile = useCallback((name: string, nextXp: number) => {
    try {
      localStorage.setItem('earth_live_arcade_name', name);
      localStorage.setItem('earth_live_arcade_xp', String(nextXp));
    } catch {
      // ignore
    }
  }, []);

  const awardCup = useCallback((cupId: string) => {
    setUnlockedCups((prev) => {
      if (prev.includes(cupId)) return prev;
      const next = [...prev, cupId];
      try {
        localStorage.setItem('earth_live_arcade_cups', JSON.stringify(next));
      } catch {
        // ignore
      }
      setNewlyEarnedCup(cupId);
      return next;
    });
  }, []);

  const recordSeenIds = useCallback((ids: string[]) => {
    setSeenIds((prev) => {
      const merged = Array.from(new Set([...prev, ...ids])).slice(-150);
      try {
        localStorage.setItem('earth_live_arcade_seen', JSON.stringify(merged));
      } catch {
        // ignore
      }
      return merged;
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    fetch('/api/arcade/meta')
      .then((r) => r.json())
      .then((j) => {
        if (j.data?.challenges) setChallengesMeta(j.data.challenges);
        if (j.data?.boards) setBoards(j.data.boards);
        if (j.data?.cups) setCupsCatalog(j.data.cups);
      })
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    if (!open) return;
    fetch(`/api/arcade/leaderboard?region=${encodeURIComponent(lbRegion)}`)
      .then((r) => r.json())
      .then((j) => {
        if (Array.isArray(j.data)) setLeaderboard(j.data);
      })
      .catch(() => {});
  }, [open, lbRegion, screen]);

  // Live poll 2–8 player World Battle standings while in room summary
  useEffect(() => {
    if (!open || !activeRoom || (screen !== 'summary' && screen !== 'quiz')) return;
    const id = setInterval(() => {
      fetch(`/api/arcade/rooms/${encodeURIComponent(activeRoom.code)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (j?.data) setActiveRoom(j.data);
        })
        .catch(() => {});
    }, 3000);
    return () => clearInterval(id);
  }, [open, activeRoom?.code, screen]);

  // Fetch Wikipedia photo for Mode 2 & Mode 4
  useEffect(() => {
    setLandmarkPhoto(null);
    if (!open || screen !== 'quiz' || !currentQuestion?.exploreLandmarkName) return;
    if (currentQuestion.mode !== 'where-am-i' && currentQuestion.mode !== 'landmark-hunter') return;
    let cancelled = false;
    fetch(`/api/explore/wiki?topic=${encodeURIComponent(currentQuestion.exploreLandmarkName)}`)
      .then((r) => r.json())
      .then((j) => {
        if (!cancelled && j.data?.image) setLandmarkPhoto(j.data.image as string);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, screen, currentQuestion]);

  // Sync 3D Globe visuals cleanly
  useEffect(() => {
    const emptyVisuals: GlobeArcadeVisuals = {
      highlightCountry: null,
      countryOverlays: [],
      river: null,
      riversOverlay: [],
      pin: null,
      focusTarget: null,
      eraYearOverride: null,
      hideHoverLabels: false,
      pickMode: false,
    };

    if (!open || screen === 'hub') {
      onSyncGlobeVisuals(emptyVisuals);
      return;
    }

    if (screen === 'namethemall' && ntaMeta) {
      const overlays: Array<{ name: string; color: string; borderColor?: string }> = [];
      const rivers: Array<{ name: string; points: Array<[number, number]>; color?: string }> = [];

      if (ntaMeta.focusCountry) {
        if (ntaMeta.colorOnGlobe === 'state-in-country') {
          overlays.push({
            name: ntaMeta.focusCountry,
            color: 'border-only-admin1',
            borderColor: 'rgba(255, 255, 255, 0.72)',
          });
        } else {
          overlays.push({
            name: ntaMeta.focusCountry,
            color: 'rgba(10, 186, 181, 0.25)',
            borderColor: '#1fe4d7',
          });
        }
      }

      for (const slot of Object.values(ntaSlots)) {
        if (ntaMeta.colorOnGlobe === 'country' && slot.globeName) {
          overlays.push({
            name: slot.globeName,
            color: slot.missed ? 'rgba(249, 115, 22, 0.65)' : 'rgba(239, 28, 28, 0.92)',
            borderColor: slot.missed ? '#fed7aa' : '#ffffff',
          });
        } else if (ntaMeta.colorOnGlobe === 'state-in-country') {
          overlays.push({
            name: slot.canonical,
            color: slot.missed ? 'rgba(249, 115, 22, 0.65)' : 'rgba(239, 28, 28, 0.92)',
            borderColor: slot.missed ? '#fed7aa' : '#ffffff',
          });
        }
        if (ntaMeta.colorOnGlobe === 'river' && slot.riverPoints) {
          rivers.push({
            name: slot.canonical,
            points: slot.riverPoints,
            color: slot.missed ? '#fb923c' : '#ef4444',
          });
        }
      }

      onSyncGlobeVisuals({
        highlightCountry: null,
        countryOverlays: overlays,
        river: null,
        riversOverlay: rivers,
        pin: null,
        focusTarget: ntaFocusKey ? { ...ntaMeta.focusCenter, key: ntaFocusKey } : null,
        eraYearOverride: null,
        hideHoverLabels: true,
        pickMode: false,
      });
      return;
    }

    if (screen === 'board') {
      onSyncGlobeVisuals({
        ...emptyVisuals,
        countryOverlays: discovered.map((d) => ({
          name: d.canonical,
          color: 'rgba(239, 28, 28, 0.92)',
          borderColor: '#ffffff',
        })),
        hideHoverLabels: true,
      });
      return;
    }

    if (screen === 'globle') {
      onSyncGlobeVisuals({
        ...emptyVisuals,
        countryOverlays: globleGuesses.map((g) => ({
          name: g.globeName,
          color: g.distanceKm === 0 ? 'rgba(34, 197, 94, 0.85)' : `${g.heatColor}bb`,
          borderColor: g.distanceKm === 0 ? '#a3ff12' : '#ffffff',
        })),
        hideHoverLabels: true,
      });
      return;
    }

    if (screen === 'state-explorer' && seTarget) {
      const roundDone = seRevealed || (seTotalNeighbors > 0 && seDiscoveredCount >= seTotalNeighbors);
      const overlays: Array<{ name: string; color: string; borderColor?: string }> = [
        {
          name: seTarget.country,
          color: 'border-only-admin1',
          borderColor: 'rgba(255, 255, 255, 0.72)',
        },
        {
          name: seTarget.name,
          color: 'rgba(239, 28, 28, 0.92)',
          borderColor: '#ffffff',
        },
      ];
      for (const nb of seFoundNeighbors) {
        overlays.push({
          name: nb.name,
          color: 'rgba(34, 197, 94, 0.84)',
          borderColor: '#ffffff',
        });
      }
      for (const missed of seMissedNeighbors) {
        overlays.push({
          name: missed.name,
          color: 'rgba(249, 115, 22, 0.72)',
          borderColor: '#fed7aa',
        });
      }
      onSyncGlobeVisuals({
        highlightCountry: null,
        countryOverlays: overlays,
        river: null,
        riversOverlay: [],
        pin: null,
        focusTarget: seFocusKey
          ? {
              lat: seTarget.lat,
              lon: seTarget.lon,
              dist: seTarget.country === 'United States' ? 1.72 : 1.65,
              key: seFocusKey,
            }
          : null,
        eraYearOverride: null,
        hideHoverLabels: !roundDone,
        pickMode: false,
      });
      return;
    }

    if (screen === 'quiz' && currentQuestion) {
      onSyncGlobeVisuals({
        highlightCountry: currentQuestion.highlightCountryHash
          ? `#hash:${currentQuestion.highlightCountryHash}`
          : null,
        countryOverlays: [],
        river: currentQuestion.riverOverlay
          ? { name: currentQuestion.riverOverlay.name, points: currentQuestion.riverOverlay.points, color: '#00f0ff' }
          : null,
        riversOverlay: [],
        pin: feedback?.targetCoords
          ? { lat: feedback.targetCoords.lat, lon: feedback.targetCoords.lon, label: feedback.targetCoords.label }
          : null,
        focusTarget: null,
        eraYearOverride: currentQuestion.eraYearOverride ?? null,
        hideHoverLabels: true,
        pickMode: currentQuestion.subType === 'globe-click' && !feedback,
      });
      return;
    }

    onSyncGlobeVisuals(emptyVisuals);
  }, [
    open,
    screen,
    ntaMeta,
    ntaSlots,
    ntaGivenUp,
    ntaSolvedCount,
    ntaFocusKey,
    discovered,
    globleGuesses,
    globleWon,
    seTarget,
    seFoundNeighbors,
    seMissedNeighbors,
    seDiscoveredCount,
    seTotalNeighbors,
    seRevealed,
    seFocusKey,
    currentQuestion,
    feedback,
    onSyncGlobeVisuals,
  ]);

  // Reset route pick when question changes
  useEffect(() => {
    setRoutePick([]);
  }, [currentQuestion?.id]);

  // Countdown for Name Them All
  useEffect(() => {
    if (!open || screen !== 'namethemall' || !ntaMeta || ntaGivenUp) return;
    if (ntaSolvedCount >= ntaMeta.totalCount || ntaTimeLeft <= 0) return;
    const id = setTimeout(() => setNtaTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [open, screen, ntaMeta, ntaGivenUp, ntaSolvedCount, ntaTimeLeft]);

  // Countdown for Quiz
  useEffect(() => {
    if (!open || screen !== 'quiz' || !currentQuestion || feedback) return;
    if (timeLeft <= 0) {
      void handleValidateAnswer('');
      return;
    }
    const id = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(id);
  });

  // Countdown for Family Feud Sprint
  useEffect(() => {
    if (!open || screen !== 'board' || !activeBoard) return;
    if (boardTimeLeft <= 0 || discovered.length >= activeBoard.slotsTotal) return;
    const id = setTimeout(() => setBoardTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [open, screen, activeBoard, boardTimeLeft, discovered.length]);

  const startNameThemAll = async (challengeId: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/arcade/nta/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId }),
      });
      const json = await res.json();
      const { sessionId, meta } = json.data as { sessionId: string; meta: ClientNameThemAllMeta };
      setNtaSessionId(sessionId);
      setNtaMeta(meta);
      setNtaSlots({});
      setNtaSolvedCount(0);
      setNtaInput('');
      setNtaTimeLeft(meta.timerSec);
      setNtaGivenUp(false);
      setNtaLastNotice(null);
      setNtaFocusKey(Date.now());
      setScreen('namethemall');
    } finally {
      setLoading(false);
    }
  };

  const submitNtaGuess = useCallback(
    async (rawGuess: string, explicitEnter = false) => {
      if (!ntaSessionId || !ntaMeta || ntaGivenUp || ntaTimeLeft <= 0) return;
      const trimmed = rawGuess.trim();
      if (trimmed.length < 2) return;

      const res = await fetch('/api/arcade/nta/guess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: ntaSessionId, guess: trimmed }),
      });
      const j = await res.json();
      const d = j.data as {
        matched: boolean;
        duplicate?: boolean;
        index?: number;
        canonical?: string;
        globeName?: string;
        hint?: string;
        territoryStatus?: string;
        riverPoints?: Array<[number, number]>;
        solvedCount?: number;
      };

      if (d.matched && d.index !== undefined && d.canonical) {
        setNtaSlots((prev) => ({
          ...prev,
          [d.index!]: {
            index: d.index!,
            canonical: d.canonical!,
            globeName: d.globeName,
            hint: d.hint,
            territoryStatus: d.territoryStatus,
            riverPoints: d.riverPoints,
          },
        }));
        setNtaSolvedCount(d.solvedCount ?? 0);
        setNtaLastNotice(`✓ Locked & Colored: ${d.canonical}`);
        setNtaInput('');
        const nextXp = xp + 5;
        setXp(nextXp);
        persistProfile(playerName, nextXp);
        if (ntaMeta.id === 'world-rivers' && (d.solvedCount ?? 0) >= 6) {
          awardCup('cup-abyssal');
        }
      } else if (d.duplicate && explicitEnter && d.canonical) {
        setNtaLastNotice(`Already solved: ${d.canonical}`);
        setNtaInput('');
      } else if (explicitEnter) {
        setNtaLastNotice(`"${trimmed}" not matched on this map`);
      }
    },
    [ntaSessionId, ntaMeta, ntaGivenUp, ntaTimeLeft, xp, playerName, persistProfile, awardCup]
  );

  const handleNtaTyping = (val: string) => {
    setNtaInput(val);
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    if (val.trim().length >= 3) {
      debounceTimerRef.current = setTimeout(() => {
        void submitNtaGuess(val, false);
      }, 150);
    }
  };

  const handleNtaGiveUp = async () => {
    if (!ntaSessionId) return;
    setNtaGivenUp(true);
    const res = await fetch('/api/arcade/nta/reveal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: ntaSessionId }),
    });
    const j = await res.json();
    const missed = (j.data?.missed ?? []) as RevealedSlotItem[];
    setNtaSlots((prev) => {
      const next = { ...prev };
      for (const m of missed) {
        next[m.index] = { ...m, missed: true };
      }
      return next;
    });
  };

  const startBoardMode = (board: FamilyFeudBoardSpec) => {
    const indices = Array.from({ length: board.slotsTotal }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    setActiveBoard(board);
    setSlotOrder(indices);
    setDiscovered([]);
    setWrongAttempts(0);
    setBoardScore(0);
    setBoardNotice(null);
    setBoardTimeLeft(30);
    setBoardGuess('');
    setScreen('board');
  };

  const handleBoardSubmit = async () => {
    if (!activeBoard || !boardGuess.trim() || boardTimeLeft <= 0) return;
    const res = await fetch('/api/arcade/boards/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        boardId: activeBoard.boardId,
        guess: boardGuess,
        discoveredCanonicals: discovered.map((d) => d.canonical),
      }),
    });
    const json = await res.json();
    const d = json.data as { matched: boolean; duplicate: boolean; canonical?: string; hint?: string; points?: number };
    if (d.duplicate && d.canonical) {
      setBoardNotice(`Already discovered: ${d.canonical} (alias normalized).`);
      setBoardGuess('');
      return;
    }
    if (d.matched && d.canonical) {
      const nextSlot = slotOrder[discovered.length] ?? discovered.length;
      const pts = d.points ?? 15;
      setDiscovered((prev) => [...prev, { slotIdx: nextSlot, canonical: d.canonical!, hint: d.hint, points: pts }]);
      setBoardScore((s) => s + pts);
      setBoardNotice(`✓ ${d.canonical} (+${pts} pts)`);
      const nextXp = xp + pts;
      setXp(nextXp);
      persistProfile(playerName, nextXp);
    } else {
      setWrongAttempts((w) => w + 1);
      setBoardNotice('✗ Not on this board — try another!');
    }
    setBoardGuess('');
  };

  const startGloble = async () => {
    setLoading(true);
    setGlobleError(null);
    try {
      const res = await fetch('/api/arcade/globle/start', { method: 'POST' });
      const j = await res.json();
      setGlobleId(j.data.gameId);
      setGlobleGuesses([]);
      setGlobleWon(false);
      setGlobleInput('');
      setScreen('globle');
    } finally {
      setLoading(false);
    }
  };

  const handleGlobleGuess = async () => {
    if (!globleId || !globleInput.trim() || globleWon) return;
    setGlobleError(null);
    const res = await fetch('/api/arcade/globle/guess', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameId: globleId, guess: globleInput }),
    });
    const j = await res.json();
    const d = j.data;
    if (!d.valid) {
      setGlobleError(d.reason || 'Country not recognized');
      return;
    }
    setGlobleInput('');
    setGlobleGuesses((prev) => {
      if (prev.some((x) => x.guessName === d.guessName)) return prev;
      return [{ guessName: d.guessName, globeName: d.globeName, distanceKm: d.distanceKm, heatColor: d.heatColor, sameContinent: d.sameContinent }, ...prev];
    });
    if (d.won) {
      setGlobleWon(true);
      const pts = Math.max(20, 120 - globleGuesses.length * 10);
      const nextXp = xp + pts;
      setXp(nextXp);
      persistProfile(playerName, nextXp);
      if (globleGuesses.length <= 4) awardCup('cup-abyssal');
    }
  };

  const startStateExplorer = async (country: 'India' | 'United States', keepScore = false) => {
    setLoading(true);
    try {
      const res = await fetch('/api/arcade/state-explorer/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ country, seenStates: seSeenStates }),
      });
      const j = await res.json();
      const d = j.data as {
        sessionId: string;
        country: 'India' | 'United States';
        target: StateExplorerCard;
        totalNeighbors: number;
        bonusCount: number;
        standardNote: string;
      };
      setSeSessionId(d.sessionId);
      setSeCountry(d.country);
      setSeTarget(d.target);
      setSeTotalNeighbors(d.totalNeighbors);
      setSeBonusCount(d.bonusCount ?? 0);
      setSeStandardNote(d.standardNote);
      setSeFoundNeighbors([]);
      setSeMissedNeighbors([]);
      setSeDiscoveredCount(0);
      setSeInput('');
      setSeNotice(null);
      setSeRevealed(false);
      if (!keepScore) {
        setSePoints(0);
        setSeStreak(0);
      }
      setSeSeenStates((prev) => Array.from(new Set([...prev, d.target.name])).slice(-60));
      setSeFocusKey(Date.now());
      setScreen('state-explorer');
    } finally {
      setLoading(false);
    }
  };

  const handleStateExplorerGuess = async () => {
    if (!seSessionId || !seInput.trim() || seRevealed) return;
    const guess = seInput.trim();
    const res = await fetch('/api/arcade/state-explorer/guess', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: seSessionId, guess, streakBefore: seStreak }),
    });
    const j = await res.json();
    const d = j.data as {
      matched: boolean;
      duplicate?: boolean;
      alreadyTarget?: boolean;
      isBonus?: boolean;
      neighbor?: StateExplorerCard | null;
      recognizedName?: string | null;
      discoveredCount?: number;
      totalNeighbors?: number;
      allFound?: boolean;
      awardedPoints?: number;
      newStreak?: number;
      multiplier?: number;
      error?: string;
    };

    if (d.error) {
      setSeNotice({ text: d.error, tone: 'error' });
      return;
    }

    if (d.alreadyTarget) {
      setSeNotice({ text: `${d.recognizedName ?? seTarget?.name} is the highlighted RED target state! Name its neighbours.`, tone: 'warn' });
      setSeInput('');
      return;
    }

    if (d.duplicate && d.neighbor) {
      setSeNotice({ text: `${d.neighbor.name} already discovered.`, tone: 'warn' });
      setSeInput('');
      return;
    }

    if (d.matched && d.neighbor) {
      const nb = d.neighbor;
      const pts = d.awardedPoints ?? 10;
      setSeFoundNeighbors((prev) => (prev.some((x) => x.name === nb.name) ? prev : [nb, ...prev]));
      setSeDiscoveredCount(d.discoveredCount ?? seDiscoveredCount + 1);
      setSeStreak(d.newStreak ?? seStreak + 1);
      setSePoints((p) => p + pts);
      const nextXp = xp + pts;
      setXp(nextXp);
      persistProfile(playerName, nextXp);
      if ((d.newStreak ?? 0) >= 5) awardCup('cup-sahyadri');
      if (d.allFound) awardCup('cup-deccan');

      setSeNotice({
        text: `${d.isBonus ? '★ Bonus Neighbour: ' : '✓ Correct: '}${nb.name} (+${pts} pts · ${d.multiplier ?? 1}x) — Capital: ${nb.capital}`,
        tone: 'success',
      });
      setSeInput('');
      return;
    }

    setSeStreak(0);
    setSeNotice({
      text: d.recognizedName
        ? `✗ ${d.recognizedName} does not border ${seTarget?.name}. Streak reset.`
        : `✗ "${guess}" did not match a neighbouring state. Streak reset.`,
      tone: 'error',
    });
  };

  const handleStateExplorerReveal = async () => {
    if (!seSessionId || seRevealed) return;
    const res = await fetch('/api/arcade/state-explorer/reveal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: seSessionId }),
    });
    const j = await res.json();
    const d = j.data as { missed: StateExplorerCard[]; bonusMissed: StateExplorerCard[] };
    setSeMissedNeighbors([...(d.missed ?? []), ...(d.bonusMissed ?? [])]);
    setSeRevealed(true);
    setSeNotice({
      text: `Revealed ${d.missed?.length ?? 0} remaining neighbour(s) + capitals & major cities. Click any state to explore on the Atlas!`,
      tone: 'warn',
    });
  };

  const startQuizMode = async (mode: ArcadeMode, room?: ArcadeRoom, subMode?: string) => {
    setRoomError(null);
    setLoading(true);
    setNewlyEarnedCup(null);
    try {
      let loadedQuestions: ArcadeQuestion[] = [];
      if (room) {
        loadedQuestions = room.questions;
        setActiveRoom(room);
      } else {
        setActiveRoom(null);
        const res = await fetch('/api/arcade/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode,
            subMode,
            difficulty,
            count: 10,
            seenIds,
          }),
        });
        const json = await res.json();
        loadedQuestions = json.data?.questions ?? [];
      }

      if (loadedQuestions.length === 0) return;
      recordSeenIds(loadedQuestions.map((q) => q.id));
      setActiveMode(room ? room.mode : mode);
      setQuestions(loadedQuestions);
      setQIdx(0);
      setTimeLeft(loadedQuestions[0].timerSec || 20);
      setAnswerInput('');
      setStreak(0);
      setBestStreak(0);
      setScore(0);
      setCorrectCount(0);
      setFeedback(null);
      setScreen('quiz');
    } finally {
      setLoading(false);
    }
  };

  const handleValidateAnswer = useCallback(
    async (
      submittedText: string,
      pickedCoords?: { lat: number; lon: number; country?: string; nearestCity?: string },
      orderedRoute?: string[]
    ) => {
      if (!currentQuestion || feedback) return;
      const res = await fetch('/api/arcade/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          answerText: submittedText,
          pickedCoords,
          orderedRoute,
          streakBefore: streak,
        }),
      });
      const json = (await res.json()) as { data: ArcadeValidationResult };
      const r = json.data;
      setFeedback(r);
      setStreak(r.newStreak);
      setBestStreak((b) => Math.max(b, r.newStreak));

      if (r.correct) {
        setScore((s) => s + r.awardedPoints);
        setCorrectCount((c) => c + 1);
        const nextXp = xp + r.awardedPoints;
        setXp(nextXp);
        persistProfile(playerName, nextXp);

        // Award Krilion Rare Cups cleanly
        if (currentQuestion.eraYearOverride !== undefined || currentQuestion.difficulty === 'Historian') {
          awardCup('cup-pataliputra');
        }
        if (r.tier === 'city') awardCup('cup-deccan');
        if (r.newStreak >= 5) awardCup('cup-sahyadri');
        if (currentQuestion.subType === 'route-order') awardCup('cup-abyssal');
        if (r.newStreak >= 10) awardCup('cup-krilion');
      }
    },
    [currentQuestion, feedback, streak, xp, playerName, persistProfile, awardCup]
  );

  useEffect(() => {
    if (!lastGlobePick || screen !== 'quiz' || !currentQuestion || feedback) return;
    if (currentQuestion.subType !== 'globe-click') return;
    void handleValidateAnswer(lastGlobePick.country, {
      lat: lastGlobePick.lat,
      lon: lastGlobePick.lon,
      country: lastGlobePick.country,
      nearestCity: lastGlobePick.nearestCity,
    });
  }, [lastGlobePick, screen, currentQuestion, feedback, handleValidateAnswer]);

  const handleNextQuestion = async () => {
    if (qIdx + 1 < questions.length) {
      const next = questions[qIdx + 1];
      setQIdx(qIdx + 1);
      setTimeLeft(next.timerSec || 20);
      setAnswerInput('');
      setFeedback(null);
    } else {
      const accuracyPct = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

      if (activeMode === 'daily') {
        const nextDaily = dailyStreak + 1;
        setDailyStreak(nextDaily);
        try {
          localStorage.setItem('earth_live_daily_streak', String(nextDaily));
        } catch {
          // ignore
        }
        if (accuracyPct >= 90) awardCup('cup-krilion');
      }

      if (activeRoom) {
        const res = await fetch(`/api/arcade/rooms/${encodeURIComponent(activeRoom.code)}/score`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerName, score, bestStreak, accuracyPct, region: playerRegion }),
        });
        const j = await res.json();
        if (j.data) {
          setActiveRoom(j.data);
          if (j.data.players?.[0]?.playerName?.toLowerCase() === playerName.toLowerCase()) {
            awardCup('cup-krilion');
          }
        }
      } else {
        await fetch('/api/arcade/leaderboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerName, region: playerRegion, score, mode: activeMode, difficulty }),
        });
      }
      setScreen('summary');
    }
  };

  const handleCreateRoom = async () => {
    setRoomError(null);
    const res = await fetch('/api/arcade/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hostName: playerName, mode: 'where-am-i', difficulty }),
    });
    const j = await res.json();
    if (j.data) await startQuizMode(j.data.mode, j.data as ArcadeRoom);
  };

  const handleJoinRoom = async () => {
    setRoomError(null);
    const code = joinCodeInput.trim().toUpperCase();
    if (!code) return;
    const res = await fetch(`/api/arcade/rooms/${encodeURIComponent(code)}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerName }),
    });
    const j = await res.json();
    if (!res.ok) {
      setRoomError(j.error || `Room "${code}" not found.`);
      return;
    }
    if (j.data) await startQuizMode(j.data.mode, j.data as ArcadeRoom);
  };

  const currentMultiplier = useMemo(() => {
    if (streak >= 10) return '2.0x MAX';
    if (streak >= 5) return '1.5x';
    if (streak >= 3) return '1.2x';
    return '1.0x';
  }, [streak]);

  if (!open) return null;

  return (
    <aside
      className="glass-panel hud-item"
      style={{
        position: 'fixed',
        top: 66,
        left: 16,
        bottom: 16,
        width: screen === 'namethemall' ? 'min(480px, calc(100vw - 32px))' : 'min(445px, calc(100vw - 32px))',
        zIndex: 45,
        borderRadius: 15,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '12px 15px',
          borderBottom: '1px solid var(--hairline)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(255, 252, 246, 0.56)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <span
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: 'rgba(255, 115, 0, 0.16)',
              border: '1px solid rgba(217, 87, 0, 0.42)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Gamepad2 size={16} color="var(--orange-highlighter)" />
          </span>
          <div>
            <div className="mono" style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>
              EARTH//LIVE ARCADE
            </div>
            <div className="mono" style={{ fontSize: 10, color: 'var(--tiffany-blue)' }}>
              {computeTitle(xp)} · {xp.toLocaleString()} XP · {unlockedCups.length}/{cupsCatalog.length || 5} Cups
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {screen !== 'hub' && (
            <button type="button" className="tactile-btn mono" onClick={() => setScreen('hub')} style={{ padding: '4px 8px', borderRadius: 7, fontSize: 10.5 }}>
              Hub
            </button>
          )}
          <button type="button" className="tactile-btn" onClick={onClose} style={{ padding: 6, borderRadius: 8 }}>
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="hud-scroll" style={{ flex: 1, padding: '12px 14px' }}>
        {screen === 'hub' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {/* Daily Geo Challenge & Krilion Streak */}
            <div className="card-tiffany spotlight-card" style={{ padding: 11, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--tiffany-blue)' }}>
                  DAILY GEO CHALLENGE · STREAK {dailyStreak}D
                </span>
                <span className="mono" style={{ fontSize: 10, color: 'var(--lime-neon)', fontWeight: 700 }}>
                  {computeTitle(xp).toUpperCase()}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 6, marginBottom: 8 }}>
                <input
                  value={playerName}
                  onChange={(e) => {
                    setPlayerName(e.target.value);
                    persistProfile(e.target.value, xp);
                  }}
                  placeholder="Player nickname"
                  style={{
                    padding: '6px 9px',
                    borderRadius: 7,
                    border: '1px solid var(--hairline)',
                    background: 'rgba(255,252,246,0.88)',
                    fontSize: 12,
                    color: 'var(--ink)',
                  }}
                />
                <select
                  value={playerRegion}
                  onChange={(e) => setPlayerRegion(e.target.value as LeaderboardEntry['region'])}
                  style={{
                    padding: '6px 8px',
                    borderRadius: 7,
                    border: '1px solid var(--hairline)',
                    background: 'rgba(255,252,246,0.88)',
                    fontSize: 11.5,
                    color: 'var(--ink)',
                  }}
                >
                  <option value="India">India</option>
                  <option value="Asia">Asia</option>
                  <option value="Africa">Africa</option>
                  <option value="Worldwide">Worldwide</option>
                </select>
              </div>
              <button
                type="button"
                className="tactile-btn"
                onClick={() => void startQuizMode('daily')}
                disabled={loading}
                style={{
                  width: '100%',
                  justifyContent: 'space-between',
                  padding: '8px 11px',
                  borderRadius: 8,
                  background: 'rgba(255, 115, 0, 0.16)',
                  borderColor: 'rgba(217, 87, 0, 0.45)',
                  color: 'var(--orange-highlighter)',
                  fontWeight: 700,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                  <Sparkles size={14} />
                  Daily 10 Challenge (Fresh Live Internet Questions)
                </span>
                <span className="mono" style={{ fontSize: 10 }}>PLAY →</span>
              </button>
            </div>

            {/* Krilion Rare Trophy Cups Shelf */}
            {cupsCatalog.length > 0 && (
              <div className="spotlight-card" style={{ padding: 10, borderRadius: 10, background: 'rgba(255,252,246,0.78)', border: '1px solid var(--hairline)' }}>
                <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontWeight: 700, color: 'var(--orange-highlighter)', marginBottom: 6 }}>
                  <span>KRILION TROPHY CUP CABINET</span>
                  <span>{unlockedCups.length} / {cupsCatalog.length} UNLOCKED</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {cupsCatalog.map((cup) => {
                    const hasCup = unlockedCups.includes(cup.id);
                    return (
                      <div
                        key={cup.id}
                        title={`${cup.name} (${cup.rarity}) — ${cup.requirement}`}
                        style={{
                          flex: '1 1 46%',
                          padding: '6px 8px',
                          borderRadius: 8,
                          border: `1px solid ${hasCup ? cup.color : 'var(--hairline)'}`,
                          background: hasCup ? `${cup.color}18` : 'rgba(244,238,225,0.45)',
                          opacity: hasCup ? 1 : 0.62,
                        }}
                      >
                        <div className="mono" style={{ fontSize: 9, fontWeight: 700, color: cup.color }}>
                          🏆 {cup.rarity.toUpperCase()}
                        </div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink)' }}>{cup.name}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 5 Difficulty Progression Tiers */}
            <div style={{ flexShrink: 0 }}>
              <div className="mono" style={{ fontSize: 10, fontWeight: 600, color: 'var(--muted)', marginBottom: 5 }}>
                DIFFICULTY PROGRESSION (5 TIERS)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {DIFFICULTIES.map((d) => {
                  const active = difficulty === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      className="tactile-btn"
                      onClick={() => setDifficulty(d.id)}
                      title={d.summary}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 7,
                        fontSize: 10.5,
                        fontWeight: 600,
                        background: active ? 'rgba(0, 210, 235, 0.2)' : 'rgba(255,252,246,0.75)',
                        borderColor: active ? 'rgba(0, 175, 200, 0.55)' : 'var(--hairline)',
                        color: active ? 'var(--cyan-electric)' : 'var(--ink)',
                      }}
                    >
                      {d.label} <span className="mono" style={{ fontSize: 9, color: 'var(--muted)' }}>({d.tier})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Core Modes */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 7, flexShrink: 0 }}>
              {MODE_CARDS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`${m.cardClass} spotlight-card`}
                  onClick={() => {
                    if (m.id === 'name-them-all' && challengesMeta[0]) {
                      void startNameThemAll(challengesMeta[0].id);
                    } else {
                      void startQuizMode(m.id);
                    }
                  }}
                  style={{ textAlign: 'left', padding: '9px 10px', borderRadius: 10, borderWidth: 1, borderStyle: 'solid', cursor: 'pointer' }}
                >
                  <div className="mono" style={{ fontSize: 8.8, fontWeight: 700, color: m.accent }}>{m.tag}</div>
                  <div style={{ fontSize: 12.8, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>{m.title}</div>
                  <p style={{ margin: '3px 0 0', fontSize: 10.8, lineHeight: 1.38, color: 'var(--body)' }}>{m.desc}</p>
                </button>
              ))}
            </div>

            {/* Name Them All Complete Challenge Sets */}
            {challengesMeta.length > 0 && (
              <div className="spotlight-card" style={{ padding: 10, borderRadius: 10, background: 'rgba(255,252,246,0.75)', border: '1px solid var(--hairline)' }}>
                <div className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--cyan-electric)', marginBottom: 6 }}>
                  MODE 1: NAME THEM ALL (SERVER-VALIDATED, NO SPOILERS)
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {challengesMeta.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      className="tactile-btn"
                      onClick={() => void startNameThemAll(ch.id)}
                      style={{ padding: '4px 8px', borderRadius: 7, fontSize: 11, fontWeight: 600 }}
                    >
                      {ch.title}
                    </button>
                  ))}
                  {boards[0] && (
                    <button
                      type="button"
                      className="tactile-btn"
                      onClick={() => startBoardMode(boards[0])}
                      style={{ padding: '4px 8px', borderRadius: 7, fontSize: 11, fontWeight: 700, background: 'rgba(255, 115, 0, 0.14)', color: 'var(--orange-highlighter)' }}
                    >
                      ⚡ Family Feud 5-Sprint
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Specialized Map Challenge & Historical Geography Battle Launchers */}
            <div className="spotlight-card" style={{ padding: 10, borderRadius: 10, background: 'rgba(255,252,246,0.75)', border: '1px solid var(--hairline)' }}>
              <div className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--orange-highlighter)', marginBottom: 6 }}>
                MAP CHALLENGES & HISTORICAL GEOGRAPHY BATTLE
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                <button
                  type="button"
                  className="tactile-btn"
                  onClick={() => void startQuizMode('map-challenge', undefined, 'time-traveller')}
                  style={{
                    padding: '5px 9px',
                    borderRadius: 7,
                    fontSize: 11,
                    fontWeight: 700,
                    background: 'rgba(255, 115, 0, 0.14)',
                    color: 'var(--orange-highlighter)',
                  }}
                >
                  <History size={11} /> Historical Battle (1674 / 1850 / 300 BCE)
                </button>
                <button type="button" className="tactile-btn" onClick={() => void startQuizMode('map-challenge', undefined, 'map-quiz')} style={{ padding: '4px 8px', borderRadius: 7, fontSize: 11, fontWeight: 700, color: 'var(--cyan-electric)' }}>
                  🗺 What Country Is It?
                </button>
                <button type="button" className="tactile-btn" onClick={() => void startGloble()} style={{ padding: '4px 8px', borderRadius: 7, fontSize: 11, fontWeight: 700, color: 'var(--orange-highlighter)' }}>
                  🔥 GLOBLE Proximity
                </button>
                <button type="button" className="tactile-btn" onClick={() => void startQuizMode('map-challenge', undefined, 'farther-north')} style={{ padding: '4px 8px', borderRadius: 7, fontSize: 11 }}>
                  🧭 Farther North?
                </button>
                <button type="button" className="tactile-btn" onClick={() => void startQuizMode('map-challenge', undefined, 'border-battle')} style={{ padding: '4px 8px', borderRadius: 7, fontSize: 11 }}>
                  🛡 Border Battle
                </button>
                <button type="button" className="tactile-btn" onClick={() => void startQuizMode('map-challenge', undefined, 'flag-frenzy')} style={{ padding: '4px 8px', borderRadius: 7, fontSize: 11 }}>
                  <Flag size={11} /> Flag Frenzy (Live)
                </button>
                <button type="button" className="tactile-btn" onClick={() => void startQuizMode('map-challenge', undefined, 'geo-connections')} style={{ padding: '4px 8px', borderRadius: 7, fontSize: 11 }}>
                  🔗 Geo Connections
                </button>
                <button
                  type="button"
                  className="tactile-btn"
                  onClick={() => void startStateExplorer('India')}
                  style={{
                    padding: '5px 9px',
                    borderRadius: 7,
                    fontSize: 11,
                    fontWeight: 700,
                    background: 'rgba(239, 28, 28, 0.14)',
                    borderColor: 'rgba(239, 28, 28, 0.42)',
                    color: '#dc2626',
                  }}
                >
                  🇮🇳 India State Explorer
                </button>
                <button
                  type="button"
                  className="tactile-btn"
                  onClick={() => void startStateExplorer('United States')}
                  style={{
                    padding: '5px 9px',
                    borderRadius: 7,
                    fontSize: 11,
                    fontWeight: 700,
                    background: 'rgba(239, 28, 28, 0.14)',
                    borderColor: 'rgba(239, 28, 28, 0.42)',
                    color: '#dc2626',
                  }}
                >
                  🇺🇸 US State Explorer
                </button>
              </div>
            </div>

            {/* 2–8 Player Multiplayer World Battle */}
            <div className="card-lime spotlight-card" style={{ padding: 10, borderRadius: 10, borderWidth: 1, borderStyle: 'solid' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Users size={13} color="var(--lime-neon)" />
                <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--lime-neon)' }}>
                  2–8 PLAYER WORLD BATTLE · 10 Qs × 15s SYNCED
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button type="button" className="tactile-btn" onClick={() => void handleCreateRoom()} style={{ padding: '6px 10px', borderRadius: 7, fontSize: 11.5, fontWeight: 700 }}>
                  + Create Room (2–8P)
                </button>
                <input
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="Room code (e.g. X7K9M2)"
                  style={{
                    flex: 1,
                    minWidth: 110,
                    padding: '5px 8px',
                    borderRadius: 7,
                    border: '1px solid var(--hairline)',
                    background: 'rgba(255,252,246,0.88)',
                    fontSize: 11.5,
                    color: 'var(--ink)',
                  }}
                />
                <button type="button" className="tactile-btn" onClick={() => void handleJoinRoom()} style={{ padding: '6px 10px', borderRadius: 7, fontSize: 11.5, fontWeight: 600 }}>
                  Join
                </button>
              </div>
              {roomError && <div className="mono" style={{ fontSize: 10.5, color: 'var(--danger)', marginTop: 6 }}>{roomError}</div>}
            </div>

            {/* Regional Leaderboard */}
            <div className="spotlight-card" style={{ padding: 10, borderRadius: 10, background: 'rgba(255,252,246,0.72)', border: '1px solid var(--hairline)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10, fontWeight: 700, color: 'var(--ink)' }}>
                  <Trophy size={12} color="var(--orange-highlighter)" /> LEADERBOARD
                </span>
                <div style={{ display: 'flex', gap: 3 }}>
                  {(['Worldwide', 'India', 'Asia', 'Africa'] as const).map((reg) => (
                    <button
                      key={reg}
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => setLbRegion(reg)}
                      style={{
                        padding: '2px 6px',
                        borderRadius: 5,
                        fontSize: 9.5,
                        background: lbRegion === reg ? 'rgba(0, 210, 235, 0.2)' : 'transparent',
                        color: lbRegion === reg ? 'var(--cyan-electric)' : 'var(--muted)',
                      }}
                    >
                      {reg}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {leaderboard.slice(0, 5).map((entry, idx) => (
                  <div
                    key={`${entry.playerName}-${idx}`}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, padding: '4px 6px', borderRadius: 6, background: 'rgba(255,255,255,0.55)' }}
                  >
                    <span>
                      <strong className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>#{idx + 1}</strong> {entry.playerName}{' '}
                      <span className="mono" style={{ fontSize: 9.5, color: 'var(--tiffany-blue)' }}>[{entry.titleBadge}]</span>
                    </span>
                    <span className="mono" style={{ fontWeight: 700, color: 'var(--orange-highlighter)' }}>{entry.score} pts</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 1B: SERVER-VALIDATED "NAME THEM ALL" (NO ANSWER LIST IN BROWSER!) */}
        {screen === 'namethemall' && ntaMeta && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div className="card-cyan spotlight-card" style={{ padding: 11, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span className="mono" style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--cyan-electric)' }}>
                  <Timer size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  {formatClock(ntaTimeLeft)}
                </span>
                <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: 'var(--lime-neon)' }}>
                  {ntaSolvedCount} / {ntaMeta.totalCount} SOLVED
                </span>
              </div>

              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>{ntaMeta.title}</div>
              <div style={{ fontSize: 11, color: 'var(--body)', marginTop: 2 }}>{ntaMeta.subtitle}</div>
              {ntaMeta.standardNote && (
                <div className="mono" style={{ fontSize: 9.5, color: 'var(--tiffany-blue)', marginTop: 4 }}>
                  <ShieldCheck size={10} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                  {ntaMeta.standardNote}
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 7 }}>
                {challengesMeta.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="tactile-btn"
                    onClick={() => void startNameThemAll(c.id)}
                    style={{
                      padding: '2px 6px',
                      borderRadius: 6,
                      fontSize: 9.5,
                      background: c.id === ntaMeta.id ? 'rgba(0, 210, 235, 0.22)' : 'rgba(255,255,255,0.65)',
                      color: c.id === ntaMeta.id ? 'var(--cyan-electric)' : 'var(--muted)',
                    }}
                  >
                    {c.title.replace('Countries in ', '').replace('Countries Bordering ', 'Borders: ')}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                <input
                  value={ntaInput}
                  onChange={(e) => handleNtaTyping(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void submitNtaGuess(ntaInput, true);
                  }}
                  disabled={ntaGivenUp || ntaTimeLeft <= 0 || ntaSolvedCount >= ntaMeta.totalCount}
                  placeholder="Type name (server-validated & fills globe live)..."
                  autoFocus
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--hairline)',
                    background: 'rgba(255,252,246,0.95)',
                    fontSize: 13,
                    color: 'var(--ink)',
                  }}
                />
                {!ntaGivenUp && ntaSolvedCount < ntaMeta.totalCount && (
                  <button type="button" className="tactile-btn" onClick={() => void handleNtaGiveUp()} style={{ padding: '7px 9px', borderRadius: 8, fontSize: 11, color: 'var(--danger)' }}>
                    Give Up
                  </button>
                )}
                <button type="button" className="tactile-btn" onClick={() => void startNameThemAll(ntaMeta.id)} style={{ padding: '7px 9px', borderRadius: 8 }}>
                  <RotateCcw size={13} />
                </button>
              </div>

              {ntaLastNotice && (
                <div className="mono" style={{ fontSize: 10.5, color: ntaLastNotice.startsWith('✓') ? 'var(--lime-neon)' : 'var(--muted)', marginTop: 5, fontWeight: 700 }}>
                  {ntaLastNotice}
                </div>
              )}
            </div>

            {/* All N Fields Grid — Only solved or revealed items appear! */}
            <div style={{ display: 'grid', gridTemplateColumns: ntaMeta.totalCount > 60 ? 'repeat(3, minmax(0, 1fr))' : 'repeat(2, minmax(0, 1fr))', gap: 5 }}>
              {Array.from({ length: ntaMeta.totalCount }, (_, idx) => {
                const slot = ntaSlots[idx];
                const isSolved = slot && !slot.missed;
                const isMissed = slot && slot.missed;
                return (
                  <div
                    key={idx}
                    title={slot?.territoryStatus || slot?.hint || undefined}
                    style={{
                      padding: '5px 7px',
                      borderRadius: 6,
                      border: '1px solid var(--hairline)',
                      background: isSolved ? 'rgba(163, 255, 18, 0.22)' : isMissed ? 'rgba(225, 29, 72, 0.14)' : 'rgba(255, 252, 246, 0.72)',
                      fontSize: 11,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      overflow: 'hidden',
                    }}
                  >
                    <span className="mono" style={{ fontSize: 9, color: 'var(--muted)', minWidth: 16 }}>{idx + 1}.</span>
                    <span
                      style={{
                        fontWeight: slot ? 700 : 400,
                        color: isSolved ? 'var(--ink)' : isMissed ? 'var(--danger)' : 'var(--muted)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {slot ? `${slot.canonical}${slot.territoryStatus === 'Union Territory' ? ' (UT)' : ''}` : '________'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Family Feud Sprint */}
        {screen === 'board' && activeBoard && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="card-cyan spotlight-card" style={{ padding: 12, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--cyan-electric)' }}>FAMILY FEUD · {boardTimeLeft}s</span>
                <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: 'var(--lime-neon)' }}>Discovered {discovered.length}/{activeBoard.slotsTotal}</span>
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>{activeBoard.prompt}</div>
              <div style={{ display: 'flex', gap: 6, marginTop: 9 }}>
                <input
                  value={boardGuess}
                  onChange={(e) => setBoardGuess(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleBoardSubmit();
                  }}
                  placeholder="Type answer & press Lock..."
                  disabled={boardTimeLeft <= 0 || discovered.length >= activeBoard.slotsTotal}
                  style={{ flex: 1, padding: '7px 9px', borderRadius: 7, border: '1px solid var(--hairline)', background: 'rgba(255,252,246,0.9)', fontSize: 12.5, color: 'var(--ink)' }}
                />
                <button type="button" className="tactile-btn" onClick={() => void handleBoardSubmit()} style={{ padding: '7px 11px', borderRadius: 7, fontWeight: 700, color: 'var(--cyan-electric)' }}>Lock</button>
              </div>
              {boardNotice && <div className="mono" style={{ fontSize: 10.5, marginTop: 6 }}>{boardNotice}</div>}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
              {Array.from({ length: activeBoard.slotsTotal }, (_, slotPos) => {
                const hit = discovered.find((d) => d.slotIdx === slotPos);
                return (
                  <div key={slotPos} style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--hairline)', background: hit ? 'rgba(163, 255, 18, 0.16)' : 'rgba(255, 252, 246, 0.72)', display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span>{hit ? hit.canonical : `Answer ${slotPos + 1} · ?`}</span>
                    <span className="mono">{hit ? `+${hit.points}` : '—'}</span>
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>Wrong: {wrongAttempts} · {boardScore} pts</span>
              <button type="button" className="tactile-btn" onClick={() => startBoardMode(activeBoard)} style={{ padding: '5px 9px', borderRadius: 7, fontSize: 11 }}>Reset Demo</button>
            </div>
          </div>
        )}

        {/* GLOBLE Proximity */}
        {screen === 'globle' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="card-orange spotlight-card" style={{ padding: 12, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
              <div className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--orange-highlighter)' }}>MAP CHALLENGE · GLOBLE PROXIMITY</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--ink)', marginTop: 3 }}>
                {globleWon ? `🎉 Mystery Country Found: ${globleGuesses[0]?.guessName}!` : 'Guess the Mystery Country — heat colors reflect km distance!'}
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 9 }}>
                <input
                  value={globleInput}
                  onChange={(e) => setGlobleInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleGlobleGuess();
                  }}
                  disabled={globleWon}
                  placeholder="Enter country name..."
                  style={{ flex: 1, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--hairline)', background: 'rgba(255,252,246,0.92)', fontSize: 13, color: 'var(--ink)' }}
                />
                <button type="button" className="tactile-btn" onClick={() => void handleGlobleGuess()} style={{ padding: '8px 12px', borderRadius: 8, fontWeight: 700, color: 'var(--orange-highlighter)' }}>Enter</button>
                <button type="button" className="tactile-btn" onClick={() => void startGloble()} style={{ padding: '8px 9px', borderRadius: 8 }}><RotateCcw size={13} /></button>
              </div>
              {globleError && <div className="mono" style={{ fontSize: 10.5, color: 'var(--danger)', marginTop: 5 }}>{globleError}</div>}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {globleGuesses.map((g, idx) => (
                <div key={`${g.guessName}-${idx}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 10px', borderRadius: 8, border: '1px solid var(--hairline)', background: 'rgba(255,252,246,0.82)', fontSize: 12.5 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 700 }}>
                    <span style={{ width: 12, height: 12, borderRadius: 3, background: g.heatColor, display: 'inline-block' }} />
                    {g.guessName}
                    {g.sameContinent && g.distanceKm > 0 && <span className="mono" style={{ fontSize: 9.5, color: 'var(--tiffany-blue)' }}>SAME CONTINENT</span>}
                  </span>
                  <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: g.heatColor }}>{g.distanceKm === 0 ? 'FOUND!' : `${g.distanceKm.toLocaleString()} km`}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* State Explorer Challenge (India States & US States) */}
        {screen === 'state-explorer' && seTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="card-orange spotlight-card" style={{ padding: 12, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <span className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: '#dc2626' }}>
                  ● RED HIGHLIGHT · {seTarget.country.toUpperCase()} STATE EXPLORER
                </span>
                <span className="mono" style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--lime-neon)' }}>
                  {seDiscoveredCount}/{seTotalNeighbors} NEIGHBOURS · {sePoints} PTS · 🔥{seStreak}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--ink)' }}>{seTarget.name}</div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--body)', marginTop: 2 }}>
                    Identify all {seTotalNeighbors} neighbouring state{seTotalNeighbors === 1 ? '' : 's'}
                    {seBonusCount > 0 ? ` (+${seBonusCount} bonus territory)` : ''}.
                  </div>
                </div>
                {onSpeak && (
                  <button
                    type="button"
                    className="tactile-btn mono"
                    onClick={() =>
                      onSpeak(
                        `State Explorer: ${seTarget.name} in ${seTarget.country} is highlighted in red on the globe. ${seTarget.summary} Name its ${seTotalNeighbors} neighbouring states.`,
                        `State Explorer: ${seTarget.name}`
                      )
                    }
                    style={{ padding: '4px 8px', borderRadius: 7, fontSize: 10, flexShrink: 0 }}
                  >
                    Speak
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', gap: 5, marginTop: 9, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="tactile-btn"
                  onClick={() => void startStateExplorer(seCountry, true)}
                  style={{ padding: '5px 9px', borderRadius: 7, fontSize: 11, fontWeight: 700, color: 'var(--cyan-electric)' }}
                >
                  <RotateCcw size={11} /> Next {seCountry === 'India' ? 'Indian' : 'U.S.'} State
                </button>
                <button
                  type="button"
                  className="tactile-btn"
                  onClick={() => void startStateExplorer(seCountry === 'India' ? 'United States' : 'India', false)}
                  style={{ padding: '5px 9px', borderRadius: 7, fontSize: 11, fontWeight: 600 }}
                >
                  Switch to {seCountry === 'India' ? '🇺🇸 U.S. States' : '🇮🇳 India States'}
                </button>
                {!seRevealed && seDiscoveredCount < seTotalNeighbors && (
                  <button
                    type="button"
                    className="tactile-btn"
                    onClick={() => void handleStateExplorerReveal()}
                    style={{ padding: '5px 9px', borderRadius: 7, fontSize: 11, fontWeight: 600, color: 'var(--orange-highlighter)' }}
                  >
                    Reveal Missed
                  </button>
                )}
              </div>

              <div className="mono" style={{ fontSize: 9.2, color: 'var(--muted)', marginTop: 7, lineHeight: 1.38 }}>
                {seStandardNote}
              </div>
            </div>

            {!seRevealed && seDiscoveredCount < seTotalNeighbors && (
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  value={seInput}
                  onChange={(e) => setSeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleStateExplorerGuess();
                  }}
                  placeholder={`Type a neighbour of ${seTarget.name} (names or abbreviations like ${seCountry === 'India' ? 'KA, MP, GJ' : 'WI, IA, CO'})...`}
                  style={{
                    flex: 1,
                    padding: '9px 11px',
                    borderRadius: 8,
                    border: '1px solid var(--hairline-strong)',
                    background: 'rgba(255,255,255,0.88)',
                    fontSize: 12.5,
                    color: 'var(--ink)',
                  }}
                  autoFocus
                />
                <button
                  type="button"
                  className="tactile-btn"
                  onClick={() => void handleStateExplorerGuess()}
                  style={{
                    padding: '0 13px',
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 700,
                    background: 'rgba(0, 210, 235, 0.2)',
                    color: 'var(--cyan-electric)',
                  }}
                >
                  Guess
                </button>
              </div>
            )}

            {seNotice && (
              <div
                className="mono"
                style={{
                  fontSize: 10.8,
                  fontWeight: 700,
                  padding: '7px 10px',
                  borderRadius: 8,
                  background:
                    seNotice.tone === 'success'
                      ? 'rgba(34, 197, 94, 0.14)'
                      : seNotice.tone === 'warn'
                        ? 'rgba(249, 115, 22, 0.14)'
                        : 'rgba(220, 38, 38, 0.12)',
                  border: `1px solid ${
                    seNotice.tone === 'success'
                      ? 'rgba(34, 197, 94, 0.4)'
                      : seNotice.tone === 'warn'
                        ? 'rgba(249, 115, 22, 0.4)'
                        : 'rgba(220, 38, 38, 0.35)'
                  }`,
                  color:
                    seNotice.tone === 'success'
                      ? '#15803d'
                      : seNotice.tone === 'warn'
                        ? '#c2410c'
                        : '#b91c1c',
                }}
              >
                {seNotice.text}
              </div>
            )}

            {/* Target State Explore Card (always unlocked once round completes/reveals, or directly accessible) */}
            {(seDiscoveredCount >= seTotalNeighbors || seRevealed) && (
              <div className="card-tiffany spotlight-card" style={{ padding: 11, borderRadius: 10, borderWidth: 1, borderStyle: 'solid' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <span className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--tiffany-blue)' }}>
                    {seDiscoveredCount >= seTotalNeighbors ? '🏆 ROUND COMPLETE · TARGET INTELLIGENCE' : 'TARGET STATE INTELLIGENCE'}
                  </span>
                  <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: '#dc2626' }}>
                    Capital: {seTarget.capital}
                  </span>
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)' }}>{seTarget.name}</div>
                <p style={{ margin: '3px 0 6px', fontSize: 11.5, lineHeight: 1.42, color: 'var(--body)' }}>{seTarget.summary}</p>
                <div style={{ fontSize: 11, color: 'var(--ink)', marginBottom: 8 }}>
                  <strong>Major Cities:</strong> {seTarget.majorCities.join(' · ')}
                </div>
                <button
                  type="button"
                  className="tactile-btn"
                  onClick={() => onExplorePlace(seTarget.name, seTarget.lat, seTarget.lon, seTarget.country)}
                  style={{
                    width: '100%',
                    justifyContent: 'center',
                    padding: '7px 10px',
                    borderRadius: 8,
                    fontSize: 11.5,
                    fontWeight: 700,
                    background: 'rgba(10, 186, 181, 0.16)',
                    color: 'var(--tiffany-blue)',
                  }}
                >
                  <Compass size={13} /> Explore {seTarget.name} on EARTH//LIVE Atlas
                </button>
              </div>
            )}

            {/* Guessed & Revealed Neighbours with Capitals, Major Cities & Explore */}
            {(seFoundNeighbors.length > 0 || seMissedNeighbors.length > 0) && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--muted)' }}>
                  NEIGHBOURING STATES · CAPITALS & MAJOR CITIES
                </div>

                {seFoundNeighbors.map((nb) => (
                  <div
                    key={nb.name}
                    className="card-lime spotlight-card"
                    style={{ padding: '9px 10px', borderRadius: 10, borderWidth: 1, borderStyle: 'solid' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)' }}>{nb.name}</span>
                      <span className="mono" style={{ fontSize: 9.2, fontWeight: 700, color: '#15803d' }}>
                        {nb.isBonus ? '★ BONUS' : '✓ GUESSED'}
                      </span>
                    </div>
                    <div className="mono" style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--tiffany-blue)', marginTop: 3 }}>
                      Capital: {nb.capital}
                    </div>
                    {nb.majorCities.length > 0 && (
                      <div style={{ fontSize: 11.2, color: 'var(--body)', marginTop: 2 }}>
                        <strong>Major Cities:</strong> {nb.majorCities.join(' · ')}
                      </div>
                    )}
                    <p style={{ margin: '4px 0 6px', fontSize: 11, lineHeight: 1.38, color: 'var(--muted)' }}>{nb.summary}</p>
                    <button
                      type="button"
                      className="tactile-btn"
                      onClick={() => onExplorePlace(nb.name, nb.lat, nb.lon, nb.country)}
                      style={{ padding: '4px 8px', borderRadius: 7, fontSize: 10.5, fontWeight: 700, color: 'var(--cyan-electric)' }}
                    >
                      <MapPin size={11} /> Explore {nb.name}
                    </button>
                  </div>
                ))}

                {seMissedNeighbors.map((nb) => (
                  <div
                    key={`missed-${nb.name}`}
                    className="card-orange spotlight-card"
                    style={{ padding: '9px 10px', borderRadius: 10, borderWidth: 1, borderStyle: 'solid', opacity: 0.92 }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)' }}>{nb.name}</span>
                      <span className="mono" style={{ fontSize: 9.2, fontWeight: 700, color: 'var(--orange-highlighter)' }}>
                        {nb.isBonus ? 'BONUS' : 'MISSED'}
                      </span>
                    </div>
                    <div className="mono" style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--tiffany-blue)', marginTop: 3 }}>
                      Capital: {nb.capital}
                    </div>
                    {nb.majorCities.length > 0 && (
                      <div style={{ fontSize: 11.2, color: 'var(--body)', marginTop: 2 }}>
                        <strong>Major Cities:</strong> {nb.majorCities.join(' · ')}
                      </div>
                    )}
                    <p style={{ margin: '4px 0 6px', fontSize: 11, lineHeight: 1.38, color: 'var(--muted)' }}>{nb.summary}</p>
                    <button
                      type="button"
                      className="tactile-btn"
                      onClick={() => onExplorePlace(nb.name, nb.lat, nb.lon, nb.country)}
                      style={{ padding: '4px 8px', borderRadius: 7, fontSize: 10.5, fontWeight: 700, color: 'var(--orange-highlighter)' }}
                    >
                      <MapPin size={11} /> Explore {nb.name}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Quiz Screen */}
        {screen === 'quiz' && currentQuestion && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, padding: '7px 10px', borderRadius: 9, background: 'rgba(255,252,246,0.78)', border: '1px solid var(--hairline)' }}>
              <span className="mono" style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--ink)' }}>
                Q {qIdx + 1}/{questions.length}
                {activeRoom ? ` · ROOM ${activeRoom.code} (${activeRoom.players.length}/${activeRoom.maxPlayers}P)` : ''}
              </span>
              <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 700, color: timeLeft <= 5 ? 'var(--danger)' : 'var(--cyan-electric)' }}>
                <Timer size={12} /> {timeLeft}s
              </span>
              <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10.5, fontWeight: 700, color: 'var(--orange-highlighter)' }}>
                <Flame size={12} /> {streak} ({currentMultiplier})
              </span>
              <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: 'var(--lime-neon)' }}>{score} pts</span>
            </div>

            <div className="card-orange spotlight-card" style={{ padding: 12, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 5 }}>
                <span className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--orange-highlighter)' }}>{currentQuestion.badge}</span>
                <span className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>{currentQuestion.difficulty}</span>
              </div>

              {landmarkPhoto && (
                <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--hairline)', marginBottom: 8 }}>
                  <img src={landmarkPhoto} alt={currentQuestion.exploreLandmarkName ?? 'Landmark'} style={{ width: '100%', maxHeight: 150, objectFit: 'cover', display: 'block' }} />
                </div>
              )}

              <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.38, color: 'var(--ink)' }}>{currentQuestion.prompt}</div>
              {currentQuestion.clue && <p style={{ margin: '5px 0 0', fontSize: 11.8, lineHeight: 1.45, color: 'var(--body)' }}>{currentQuestion.clue}</p>}

              {(currentQuestion.asOfDate || currentQuestion.sourceAttribution) && (
                <div className="mono" style={{ fontSize: 9.5, color: 'var(--tiffany-blue)', marginTop: 6 }}>
                  {currentQuestion.asOfDate ? `As of ${currentQuestion.asOfDate} · ` : ''}
                  {currentQuestion.sourceAttribution}
                </div>
              )}
            </div>

            {!feedback && (
              <>
                {currentQuestion.subType === 'globe-click' && (
                  <div className="card-lime spotlight-card" style={{ padding: 11, borderRadius: 10, borderWidth: 1, borderStyle: 'solid' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>
                      <Globe2 size={16} color="var(--lime-neon)" />
                      <span>Click directly on the 3D Globe!</span>
                    </div>
                    <p style={{ margin: '4px 0 0', fontSize: 11.5, color: 'var(--body)' }}>Within 350 km = 10 pts · Within 1,100 km = 5 pts · Matching country = 3 pts.</p>
                  </div>
                )}

                {currentQuestion.subType === 'multiple-choice' && currentQuestion.options && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {currentQuestion.options.map((opt) => (
                      <button key={opt} type="button" className="tactile-btn" onClick={() => void handleValidateAnswer(opt)} style={{ justifyContent: 'space-between', padding: '9px 11px', borderRadius: 8, fontSize: 12.5, fontWeight: 600 }}>
                        <span>{opt}</span>
                        <span className="mono" style={{ fontSize: 10, color: 'var(--cyan-electric)' }}>SELECT</span>
                      </button>
                    ))}
                  </div>
                )}

                {currentQuestion.subType === 'route-order' && currentQuestion.routeStagesPool && (
                  <div className="card-tiffany spotlight-card" style={{ padding: 11, borderRadius: 10, borderWidth: 1, borderStyle: 'solid' }}>
                    <div className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--tiffany-blue)', marginBottom: 6 }}>TAP STAGES IN SOURCE → MOUTH ORDER:</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 8 }}>
                      {currentQuestion.routeStagesPool.map((stage) => {
                        const selectedIdx = routePick.indexOf(stage);
                        return (
                          <button
                            key={stage}
                            type="button"
                            className="tactile-btn"
                            onClick={() => {
                              if (selectedIdx === -1) setRoutePick((p) => [...p, stage]);
                            }}
                            style={{ padding: '5px 9px', borderRadius: 7, fontSize: 11.5, opacity: selectedIdx !== -1 ? 0.5 : 1 }}
                          >
                            {selectedIdx !== -1 ? `${selectedIdx + 1}. ` : ''}{stage}
                          </button>
                        );
                      })}
                    </div>
                    {routePick.length > 0 && <div className="mono" style={{ fontSize: 11, color: 'var(--ink)', marginBottom: 8 }}>{routePick.join(' → ')}</div>}
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="tactile-btn" onClick={() => setRoutePick([])} style={{ padding: '6px 9px', borderRadius: 7, fontSize: 11 }}>Clear</button>
                      <button
                        type="button"
                        className="tactile-btn"
                        disabled={routePick.length !== currentQuestion.routeStagesPool.length}
                        onClick={() => void handleValidateAnswer('', undefined, routePick)}
                        style={{ flex: 1, justifyContent: 'center', padding: '6px 10px', borderRadius: 7, fontWeight: 700, color: 'var(--tiffany-blue)' }}
                      >
                        Verify Route
                      </button>
                    </div>
                  </div>
                )}

                {(currentQuestion.subType === 'progressive-text' ||
                  currentQuestion.subType === 'text-input' ||
                  currentQuestion.subType === 'river-challenge' ||
                  currentQuestion.subType === 'border-match') && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    <input
                      value={answerInput}
                      onChange={(e) => setAnswerInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && answerInput.trim()) void handleValidateAnswer(answerInput);
                      }}
                      placeholder={currentQuestion.subType === 'progressive-text' ? 'Enter City (10), State/UT (5) or Country (3)...' : 'Type your answer...'}
                      style={{ width: '100%', padding: '9px 11px', borderRadius: 8, border: '1px solid var(--hairline)', background: 'rgba(255,252,246,0.92)', fontSize: 13, color: 'var(--ink)' }}
                    />
                    <button type="button" className="tactile-btn" onClick={() => void handleValidateAnswer(answerInput)} style={{ justifyContent: 'center', padding: '8px 12px', borderRadius: 8, fontWeight: 700, background: 'rgba(0, 210, 235, 0.2)', borderColor: 'rgba(0, 175, 200, 0.5)', color: 'var(--cyan-electric)' }}>
                      Submit Answer
                    </button>
                  </div>
                )}
              </>
            )}

            {feedback && (
              <div className={feedback.correct ? 'card-lime spotlight-card' : 'card-orange spotlight-card'} style={{ padding: 12, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: feedback.correct ? 'var(--lime-neon)' : 'var(--danger)' }}>
                    {feedback.correct ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                    {feedback.correct ? `+${feedback.awardedPoints} pts (${feedback.tier.toUpperCase()} ×${feedback.multiplier})` : 'Time / Miss (0 pts)'}
                  </span>
                  {feedback.distanceKm !== undefined && <span className="mono" style={{ fontSize: 10.5, color: 'var(--tiffany-blue)' }}>{feedback.distanceKm.toLocaleString()} km offset</span>}
                </div>

                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink)', marginBottom: 4 }}>Answer: {feedback.canonicalAnswer}</div>
                <p style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: 'var(--body)' }}>{feedback.explanation}</p>

                {newlyEarnedCup && (
                  <div className="mono" style={{ marginTop: 7, padding: '4px 8px', borderRadius: 6, background: 'rgba(255, 115, 0, 0.16)', color: 'var(--orange-highlighter)', fontSize: 10.5, fontWeight: 700 }}>
                    🏆 RARE CUP UNLOCKED: {cupsCatalog.find((c) => c.id === newlyEarnedCup)?.name ?? newlyEarnedCup}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                  {(currentQuestion.exploreLandmarkName || feedback.targetCoords) && (
                    <button
                      type="button"
                      className="tactile-btn"
                      onClick={() => {
                        const target = feedback.targetCoords;
                        onExplorePlace(
                          currentQuestion.exploreLandmarkName ?? target?.label ?? feedback.canonicalAnswer,
                          target?.lat,
                          target?.lon,
                          target?.country
                        );
                      }}
                      style={{ padding: '6px 9px', borderRadius: 7, fontSize: 11, fontWeight: 700 }}
                    >
                      <Compass size={12} color="var(--tiffany-blue)" />
                      <span>Explore Weather & History on Atlas</span>
                    </button>
                  )}
                  {onSpeak && (
                    <button type="button" className="tactile-btn" onClick={() => onSpeak(feedback.explanation, feedback.canonicalAnswer)} style={{ padding: '6px 9px', borderRadius: 7, fontSize: 11 }}>
                      Hear Fact
                    </button>
                  )}
                  <button
                    type="button"
                    className="tactile-btn"
                    onClick={() => void handleNextQuestion()}
                    style={{ marginLeft: 'auto', padding: '6px 12px', borderRadius: 7, fontSize: 12, fontWeight: 700, background: 'rgba(163, 255, 18, 0.22)', borderColor: 'rgba(116, 204, 0, 0.5)', color: 'var(--lime-neon)' }}
                  >
                    {qIdx + 1 < questions.length ? 'Next Question →' : 'Finish Match →'}
                  </button>
                </div>
              </div>
            )}

            {currentQuestion.riverOverlay && (
              <div className="mono" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: 'var(--cyan-electric)' }}>
                <Waves size={12} /> <span>3D Globe traced {currentQuestion.riverOverlay.name}</span>
              </div>
            )}
          </div>
        )}

        {/* Summary */}
        {screen === 'summary' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            <div className="card-tiffany spotlight-card" style={{ padding: 14, borderRadius: 11, borderWidth: 1, borderStyle: 'solid', textAlign: 'center' }}>
              <Crown size={24} color="var(--orange-highlighter)" style={{ marginBottom: 4 }} />
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--ink)' }}>Match Complete — {score} Points</div>
              <div className="mono" style={{ fontSize: 11, color: 'var(--tiffany-blue)', marginTop: 4 }}>
                {correctCount}/{questions.length} Correct · Best Streak {bestStreak} · {unlockedCups.length} Rare Cups
              </div>
            </div>

            {activeRoom && (
              <div className="card-lime spotlight-card" style={{ padding: 12, borderRadius: 10, borderWidth: 1, borderStyle: 'solid' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                  <span className="mono" style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--lime-neon)' }}>
                    WORLD BATTLE ROOM {activeRoom.code} ({activeRoom.players.length}/{activeRoom.maxPlayers} PLAYERS)
                  </span>
                  <span className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>LIVE AUTO-SYNC</span>
                </div>
                {activeRoom.players.map((p, idx) => (
                  <div key={p.playerName} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 8px', borderRadius: 6, background: 'rgba(255,252,246,0.8)', marginTop: idx === 0 ? 0 : 5, fontSize: 12 }}>
                    <span><strong>#{idx + 1}</strong> {p.playerName} {!p.finished && <em className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>(playing…)</em>}</span>
                    <span className="mono" style={{ fontWeight: 700, color: 'var(--orange-highlighter)' }}>{p.score} pts ({p.accuracyPct}%)</span>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="tactile-btn" onClick={() => void startQuizMode(activeMode)} style={{ flex: 1, justifyContent: 'center', padding: '8px 10px', borderRadius: 8, fontWeight: 700, color: 'var(--cyan-electric)' }}>
                <RotateCcw size={13} /> <span>Fresh Non-Repeating Set</span>
              </button>
              <button type="button" className="tactile-btn" onClick={() => setScreen('hub')} style={{ padding: '8px 12px', borderRadius: 8, fontWeight: 600 }}>
                <Award size={13} /> <span>All Modes</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="mono" style={{ padding: '8px 14px', borderTop: '1px solid var(--hairline)', fontSize: 9.5, color: 'var(--muted)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(255,252,246,0.52)', flexShrink: 0 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          {screen !== 'hub' ? <Lock size={10} color="var(--lime-neon)" /> : <MapPin size={10} color="var(--cyan-electric)" />}
          {screen !== 'hub' ? 'Server-Validated · Anti-Cheat Active' : 'Live Internet Feed + Deterministic Grading'}
        </span>
        <span>Max 2.0x Streak</span>
      </div>
    </aside>
  );
}
