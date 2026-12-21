import type { ArcadeDifficulty, ArcadeMode, ArcadeQuestion } from './arcadeEngine.js';

interface TriviaApiV2Item {
  id: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  question: { text: string };
  correctAnswer: string;
  incorrectAnswers: string[];
}

interface OpenTdbResponse {
  response_code: number;
  results?: Array<{
    category: string;
    type: string;
    difficulty: 'easy' | 'medium' | 'hard';
    question: string;
    correct_answer: string;
    incorrect_answers: string[];
  }>;
}

interface RestCountryEntry {
  name: { common: string; official: string };
  cca2: string;
  capital?: string[];
  region?: string;
  subregion?: string;
  borders?: string[];
  flag?: string;
  latlng?: [number, number];
}

let cachedRestCountries: { fetchedAt: number; data: RestCountryEntry[] } | null = null;
const REST_COUNTRIES_TTL = 6 * 60 * 60 * 1000;

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '‘')
    .replace(/&ldquo;/g, '“')
    .replace(/&rdquo;/g, '”')
    .replace(/&eacute;/g, 'é')
    .replace(/&uuml;/g, 'ü')
    .replace(/&ntilde;/g, 'ñ')
    .replace(/&deg;/g, '°');
}

function mapDifficultyTier(diff: string): ArcadeDifficulty {
  if (diff === 'easy') return 'Explorer';
  if (diff === 'hard') return 'Geographer';
  return 'Adventurer';
}

function shuffleArr<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function fetchRestCountriesLive(): Promise<RestCountryEntry[]> {
  if (cachedRestCountries && Date.now() - cachedRestCountries.fetchedAt < REST_COUNTRIES_TTL) {
    return cachedRestCountries.data;
  }
  try {
    const res = await fetch(
      'https://restcountries.com/v3.1/all?fields=name,cca2,capital,region,subregion,borders,flag,latlng',
      { signal: AbortSignal.timeout(4200) }
    );
    if (!res.ok) return cachedRestCountries?.data ?? [];
    const data = (await res.json()) as RestCountryEntry[];
    if (Array.isArray(data) && data.length > 100) {
      cachedRestCountries = { fetchedAt: Date.now(), data };
      return data;
    }
  } catch {
    // Graceful fallback if offline or rate-limited
  }
  return cachedRestCountries?.data ?? [];
}

export async function fetchLiveInternetQuestions(params: {
  mode: ArcadeMode;
  subMode?: string;
  difficulty?: ArcadeDifficulty;
  count: number;
  seenIds?: Set<string>;
}): Promise<ArcadeQuestion[]> {
  const results: ArcadeQuestion[] = [];
  const seen = params.seenIds ?? new Set<string>();

  const wantHistory =
    params.difficulty === 'Historian' ||
    params.subMode === 'time-traveller' ||
    params.subMode === 'historical-leaders';

  const triviaCategory = wantHistory ? 'history,geography' : 'geography';
  const triviaDiff =
    params.difficulty === 'Explorer'
      ? 'easy'
      : params.difficulty === 'Geographer' || params.difficulty === 'World Master'
        ? 'hard'
        : 'medium';

  // Fetch The Trivia API v2 & OpenTDB Geography/History in parallel
  const opentdbCat = wantHistory ? 23 : 22;
  const [triviaRes, opentdbRes, restCountries] = await Promise.allSettled([
    fetch(
      `https://the-trivia-api.com/v2/questions?categories=${triviaCategory}&limit=10&difficulties=${triviaDiff}`,
      { signal: AbortSignal.timeout(3800) }
    ).then((r) => (r.ok ? (r.json() as Promise<TriviaApiV2Item[]>) : [])),
    fetch(
      `https://opentdb.com/api.php?amount=10&category=${opentdbCat}&type=multiple`,
      { signal: AbortSignal.timeout(3800) }
    ).then((r) => (r.ok ? (r.json() as Promise<OpenTdbResponse>) : { response_code: 1, results: [] })),
    params.mode === 'map-challenge' || params.mode === 'who-runs-world' || params.mode === 'daily'
      ? fetchRestCountriesLive()
      : Promise.resolve([] as RestCountryEntry[]),
  ]);

  if (triviaRes.status === 'fulfilled' && Array.isArray(triviaRes.value)) {
    for (const item of triviaRes.value) {
      const id = `live-tapi-${item.id}`;
      if (seen.has(id)) continue;
      const options = shuffleArr([item.correctAnswer, ...item.incorrectAnswers.slice(0, 3)]);
      results.push({
        id,
        mode: params.mode,
        subType: 'multiple-choice',
        difficulty: mapDifficultyTier(item.difficulty),
        timerSec: 18,
        prompt: item.question.text,
        clue: `Live Category: ${item.category.replace(/_/g, ' ')}`,
        badge: 'LIVE WORLD TRIVIA · INTERNET FEED',
        sourceAttribution: 'The Trivia API v2 (Live Fetch)',
        options,
        canonicalAnswer: item.correctAnswer,
        acceptedAliases: [],
        explanation: `${item.correctAnswer} — verified live via The Trivia API.`,
      });
    }
  }

  if (opentdbRes.status === 'fulfilled' && opentdbRes.value?.response_code === 0 && opentdbRes.value.results) {
    for (const row of opentdbRes.value.results) {
      const cleanQ = decodeHtmlEntities(row.question);
      const cleanAns = decodeHtmlEntities(row.correct_answer);
      const hash = Buffer.from(cleanQ).toString('base64').slice(0, 12).replace(/[^a-zA-Z0-9]/g, '');
      const id = `live-otdb-${hash}`;
      if (seen.has(id)) continue;

      const options = shuffleArr([cleanAns, ...row.incorrect_answers.map(decodeHtmlEntities)]);
      results.push({
        id,
        mode: params.mode,
        subType: 'multiple-choice',
        difficulty: mapDifficultyTier(row.difficulty),
        timerSec: 18,
        prompt: cleanQ,
        clue: `Live Feed · ${decodeHtmlEntities(row.category)}`,
        badge: 'LIVE OPENTDB · FRESH ROUND',
        sourceAttribution: 'Open Trivia Database (Live Fetch)',
        options,
        canonicalAnswer: cleanAns,
        acceptedAliases: [],
        explanation: `${cleanAns} — fetched fresh from Open Trivia Database.`,
      });
    }
  }

  // Dynamically generate fresh non-repeating Capital / Flag / Subregion / Latitude Compare questions from REST Countries (~250 nations!)
  if (restCountries.status === 'fulfilled' && restCountries.value.length > 40) {
    const withCap = shuffleArr(
      restCountries.value.filter((c) => c.capital?.[0] && c.name?.common && c.latlng?.length === 2)
    );
    for (const c of withCap.slice(0, 5)) {
      const capId = `live-rc-cap-${c.cca2}`;
      if (!seen.has(capId) && (params.mode === 'who-runs-world' || params.mode === 'daily')) {
        const distractors = shuffleArr(
          withCap.filter((x) => x.cca2 !== c.cca2 && x.region === c.region).map((x) => x.capital![0])
        ).slice(0, 3);
        if (distractors.length === 3) {
          results.push({
            id: capId,
            mode: params.mode,
            subType: 'multiple-choice',
            difficulty: 'Explorer',
            timerSec: 16,
            prompt: `What is the capital city of ${c.name.common} ${c.flag ?? ''}?`,
            clue: `Live UN/Territory Index · Subregion: ${c.subregion || c.region}`,
            badge: 'LIVE REST COUNTRIES · CAPITAL',
            sourceAttribution: 'REST Countries v3.1 Live API',
            options: shuffleArr([c.capital![0], ...distractors]),
            canonicalAnswer: c.capital![0],
            acceptedAliases: [c.capital![0]],
            highlightCountry: c.name.common,
            explanation: `${c.capital![0]} is the capital of ${c.name.common} (${c.subregion || c.region}).`,
          });
        }
      }

      const flagId = `live-rc-flag-${c.cca2}`;
      if (!seen.has(flagId) && c.flag && params.mode === 'map-challenge' && params.subMode === 'flag-frenzy') {
        const flagOpts = shuffleArr(
          withCap.filter((x) => x.cca2 !== c.cca2).map((x) => x.name.common)
        ).slice(0, 3);
        results.push({
          id: flagId,
          mode: 'map-challenge',
          subModeTag: 'flag-frenzy',
          subType: 'multiple-choice',
          difficulty: 'Explorer',
          timerSec: 14,
          prompt: `Flag Frenzy (Live): Which nation or territory uses this flag?  ${c.flag}`,
          clue: `Region: ${c.subregion || c.region}`,
          badge: 'FLAG FRENZY · LIVE WORLD FEED',
          sourceAttribution: 'REST Countries v3.1 Live API',
          options: shuffleArr([c.name.common, ...flagOpts]),
          canonicalAnswer: c.name.common,
          acceptedAliases: [c.name.official],
          explanation: `${c.flag} belongs to ${c.name.common} (Capital: ${c.capital?.[0] ?? 'N/A'}).`,
        });
      }
    }
  }

  return shuffleArr(results).slice(0, params.count);
}
