import { Router } from 'express';
import { getArcadeKnowledge, matchesCandidate } from '../services/arcadeDb.js';
import {
  ArcadeDifficulty,
  ArcadeMode,
  createArcadeRoom,
  generateDynamicDeck,
  getArcadeRoom,
  getClientNameThemAllMeta,
  getFamilyFeudBoards,
  getLeaderboards,
  guessGlobleCountry,
  guessNtaItem,
  joinArcadeRoom,
  KRILION_CUPS,
  LeaderboardEntry,
  recordLeaderboardScore,
  revealNtaMissed,
  revealStateExplorerMissed,
  startGlobleGame,
  startNtaSession,
  startStateExplorerSession,
  submitRoomScore,
  validateArcadeAnswer,
  guessStateExplorerNeighbor,
} from '../services/arcadeEngine.js';

export const arcadeRouter = Router();

arcadeRouter.get('/meta', (_req, res) => {
  const db = getArcadeKnowledge();
  res.json({
    data: {
      challenges: getClientNameThemAllMeta(),
      boards: getFamilyFeudBoards().map((b) => ({
        boardId: b.boardId,
        prompt: b.prompt,
        slotsTotal: b.slotsTotal,
        hintText: b.hintText,
      })),
      cups: KRILION_CUPS,
      difficulties: [
        { id: 'Explorer', label: 'Explorer', tier: 'Easy', summary: 'Countries, capitals, flags, states' },
        { id: 'Adventurer', label: 'Adventurer', tier: 'Medium', summary: 'Cities, landmarks, rivers, mountains' },
        { id: 'Geographer', label: 'Geographer', tier: 'Hard', summary: 'Borders, tributaries, neighbouring countries' },
        { id: 'Historian', label: 'Historian', tier: 'Expert', summary: 'Kings, dynasties, wars, historical geography' },
        { id: 'World Master', label: 'World Master', tier: 'Legendary', summary: 'PMs, presidents, geopolitics, current affairs' },
      ],
      riversCount: db.rivers.length,
      countriesCount: db.countries.length,
    },
    fetchedAt: new Date().toISOString(),
  });
});

arcadeRouter.get('/session', async (req, res) => {
  const mode = (String(req.query.mode ?? 'where-am-i') as ArcadeMode) || 'where-am-i';
  const subMode = req.query.subMode ? String(req.query.subMode) : undefined;
  const difficulty = req.query.difficulty ? (String(req.query.difficulty) as ArcadeDifficulty) : undefined;
  const seedKey =
    mode === 'daily'
      ? `daily-${new Date().toISOString().slice(0, 10)}`
      : String(req.query.seed ?? Date.now());
  const count = Math.min(15, Math.max(5, Number(req.query.count ?? 10)));
  const seenIds = req.query.seen
    ? String(req.query.seen)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const questions = await generateDynamicDeck({
    mode,
    subMode,
    difficulty,
    seedKey,
    count,
    seenIds,
    includeLiveInternet: true,
  });
  res.json({
    data: {
      mode,
      subMode,
      difficulty: difficulty ?? 'Mixed',
      seedKey,
      questions,
    },
    fetchedAt: new Date().toISOString(),
  });
});

arcadeRouter.post('/session', async (req, res) => {
  const { mode, subMode, difficulty, count, seenIds, seedKey } = (req.body ?? {}) as {
    mode?: ArcadeMode;
    subMode?: string;
    difficulty?: ArcadeDifficulty;
    count?: number;
    seenIds?: string[];
    seedKey?: string;
  };
  const resolvedMode = mode ?? 'where-am-i';
  const resolvedSeed =
    resolvedMode === 'daily'
      ? `daily-${new Date().toISOString().slice(0, 10)}`
      : seedKey ?? String(Date.now());
  const questions = await generateDynamicDeck({
    mode: resolvedMode,
    subMode,
    difficulty,
    seedKey: resolvedSeed,
    count: Math.min(15, Math.max(5, Number(count ?? 10))),
    seenIds: seenIds ?? [],
    includeLiveInternet: true,
  });
  res.json({
    data: { mode: resolvedMode, subMode, difficulty: difficulty ?? 'Mixed', seedKey: resolvedSeed, questions },
    fetchedAt: new Date().toISOString(),
  });
});

// Server-side validated Name Them All endpoints (no full answer list sent to client!)
arcadeRouter.post('/nta/start', (req, res) => {
  const { challengeId } = (req.body ?? {}) as { challengeId?: string };
  res.json({ data: startNtaSession(challengeId ?? 'all-africa'), fetchedAt: new Date().toISOString() });
});

arcadeRouter.post('/nta/guess', (req, res) => {
  const { sessionId, guess } = (req.body ?? {}) as { sessionId?: string; guess?: string };
  if (!sessionId || !guess?.trim()) {
    res.json({ data: { matched: false, duplicate: false } });
    return;
  }
  res.json({ data: guessNtaItem(sessionId, guess) });
});

arcadeRouter.post('/nta/reveal', (req, res) => {
  const { sessionId } = (req.body ?? {}) as { sessionId?: string };
  if (!sessionId) {
    res.status(400).json({ error: 'sessionId required' });
    return;
  }
  res.json({ data: revealNtaMissed(sessionId) });
});

arcadeRouter.post('/globle/start', (_req, res) => {
  res.json({ data: startGlobleGame(), fetchedAt: new Date().toISOString() });
});

arcadeRouter.post('/globle/guess', (req, res) => {
  const { gameId, guess } = (req.body ?? {}) as { gameId?: string; guess?: string };
  if (!gameId || !guess?.trim()) {
    res.status(400).json({ error: 'gameId and guess are required' });
    return;
  }
  res.json({ data: guessGlobleCountry(gameId, guess), fetchedAt: new Date().toISOString() });
});

arcadeRouter.post('/validate', (req, res) => {
  const result = validateArcadeAnswer(req.body ?? {});
  res.json({ data: result, fetchedAt: new Date().toISOString() });
});

arcadeRouter.post('/boards/check', (req, res) => {
  const { boardId, guess, discoveredCanonicals } = (req.body ?? {}) as {
    boardId?: string;
    guess?: string;
    discoveredCanonicals?: string[];
  };
  const board = getFamilyFeudBoards().find((b) => b.boardId === boardId);
  if (!board || !guess?.trim()) {
    res.json({ data: { matched: false, duplicate: false } });
    return;
  }

  const found = board.acceptedItems.find((item) =>
    matchesCandidate(guess, item.canonical, item.aliases)
  );
  if (!found) {
    res.json({ data: { matched: false, duplicate: false } });
    return;
  }

  const already = (discoveredCanonicals ?? []).includes(found.canonical);
  res.json({
    data: {
      matched: !already,
      duplicate: already,
      canonical: found.canonical,
      hint: found.hint,
      points: found.points,
    },
  });
});

arcadeRouter.post('/rooms', (req, res) => {
  const { hostName, mode, difficulty } = (req.body ?? {}) as {
    hostName?: string;
    mode?: ArcadeMode;
    difficulty?: ArcadeDifficulty;
  };
  const room = createArcadeRoom(
    hostName ?? 'Player 1',
    mode ?? 'where-am-i',
    difficulty ?? 'Adventurer'
  );
  res.json({ data: room });
});

arcadeRouter.post('/rooms/:code/join', (req, res) => {
  const { playerName } = (req.body ?? {}) as { playerName?: string };
  const result = joinArcadeRoom(req.params.code, playerName ?? 'Explorer');
  if (result.error || !result.room) {
    res.status(result.error?.includes('full') ? 409 : 404).json({ error: result.error ?? 'Room code not found' });
    return;
  }
  res.json({ data: result.room });
});

arcadeRouter.get('/rooms/:code', (req, res) => {
  const room = getArcadeRoom(req.params.code);
  if (!room) {
    res.status(404).json({ error: 'Room code not found' });
    return;
  }
  res.json({ data: room });
});

arcadeRouter.post('/rooms/:code/score', (req, res) => {
  const { playerName, score, bestStreak, accuracyPct, region } = (req.body ?? {}) as {
    playerName?: string;
    score?: number;
    bestStreak?: number;
    accuracyPct?: number;
    region?: LeaderboardEntry['region'];
  };
  const room = submitRoomScore(
    req.params.code,
    playerName ?? 'Explorer',
    Number(score ?? 0),
    Number(bestStreak ?? 0),
    Number(accuracyPct ?? 0),
    region ?? 'Worldwide'
  );
  if (!room) {
    res.status(404).json({ error: 'Room code not found' });
    return;
  }
  res.json({ data: room });
});

arcadeRouter.get('/leaderboard', (req, res) => {
  const region = req.query.region ? String(req.query.region) : 'Worldwide';
  res.json({ data: getLeaderboards(region) });
});

arcadeRouter.post('/leaderboard', (req, res) => {
  const { playerName, region, score, mode, difficulty } = (req.body ?? {}) as {
    playerName?: string;
    region?: LeaderboardEntry['region'];
    score?: number;
    mode?: ArcadeMode;
    difficulty?: ArcadeDifficulty;
  };
  const updated = recordLeaderboardScore({
    playerName: playerName ?? 'Explorer',
    region: region ?? 'Worldwide',
    score: Number(score ?? 0),
    mode: mode ?? 'where-am-i',
    difficulty: difficulty ?? 'Adventurer',
  });
  res.json({ data: updated });
});

arcadeRouter.post('/state-explorer/start', (req, res) => {
  const { country, seenStates } = (req.body ?? {}) as {
    country?: string;
    seenStates?: string[];
  };
  const resolvedCountry: 'India' | 'United States' =
    country === 'United States' || country === 'US' || country === 'USA'
      ? 'United States'
      : 'India';
  res.json({
    data: startStateExplorerSession(resolvedCountry, Array.isArray(seenStates) ? seenStates : []),
    fetchedAt: new Date().toISOString(),
  });
});

arcadeRouter.post('/state-explorer/guess', (req, res) => {
  const { sessionId, guess, streakBefore } = (req.body ?? {}) as {
    sessionId?: string;
    guess?: string;
    streakBefore?: number;
  };
  if (!sessionId || !guess?.trim()) {
    res.json({ data: { matched: false, duplicate: false } });
    return;
  }
  res.json({
    data: guessStateExplorerNeighbor(sessionId, guess, Number(streakBefore ?? 0)),
    fetchedAt: new Date().toISOString(),
  });
});

arcadeRouter.post('/state-explorer/reveal', (req, res) => {
  const { sessionId } = (req.body ?? {}) as { sessionId?: string };
  if (!sessionId) {
    res.status(400).json({ error: 'sessionId is required' });
    return;
  }
  res.json({
    data: revealStateExplorerMissed(sessionId),
    fetchedAt: new Date().toISOString(),
  });
});
