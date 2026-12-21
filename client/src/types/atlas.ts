export type LayerId =
  | 'news'
  | 'radio'
  | 'weather'
  | 'disasters'
  | 'pulse'
  | 'arcs'
  | 'flights'
  | 'satellites'
  | 'infrastructure'
  | 'history'
  | 'travel';

export type GlobeMode = 'earth' | 'moon';

export type Timespan = '24h' | '7d' | '30d';

export type NewsCategory =
  | 'all'
  | 'technology'
  | 'politics'
  | 'economy'
  | 'sports'
  | 'disasters'
  | 'culture';

export type NewsScope = 'about' | 'local';

export type SentimentLabel = 'positive' | 'neutral' | 'critical';

export interface SelectedLocation {
  id: string;
  name: string;
  country: string;
  iso2: string;
  lat: number;
  lon: number;
  kind: 'city' | 'country' | 'event';
  region?: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  url: string;
  domain: string;
  sourceCountry: string;
  publishedAt: string;
  image?: string;
  category: string;
  language?: string;
  sentiment?: SentimentLabel;
}

export interface EventCluster {
  clusterId: string;
  leadTitle: string;
  category: string;
  sentiment: SentimentLabel;
  latestAt: string;
  keywords: string[];
  publishers: Array<{
    domain: string;
    title: string;
    url: string;
    publishedAt: string;
  }>;
}

export interface StoryArc {
  id: string;
  fromCountry: string;
  fromLat: number;
  fromLon: number;
  toCountry: string;
  toLat: number;
  toLon: number;
  headline: string;
  url: string;
  domain: string;
  count: number;
}

export interface SentimentSummary {
  positive: number;
  neutral: number;
  critical: number;
}

export interface EconomicIndicators {
  iso2: string;
  gdpGrowthPct: number | null;
  gdpGrowthYear: string | null;
  inflationPct: number | null;
  inflationYear: string | null;
  unemploymentPct: number | null;
  unemploymentYear: string | null;
  gdpPerCapitaUsd: number | null;
}

export interface NewsCluster {
  topic: string;
  count: number;
  sampleHeadline: string;
}

export interface NewsPayload {
  country: string;
  scope: NewsScope;
  category: string;
  timespan: string;
  provider: 'GDELT' | 'GoogleNewsRSS';
  articles: NewsArticle[];
  eventClusters: EventCluster[];
  storyArcs: StoryArc[];
  sentiment: SentimentSummary;
  clusters: NewsCluster[];
  topDomains: { domain: string; count: number }[];
  briefing: string[];
}

export interface WorldBriefingPayload {
  generatedAt: string;
  timespan: string;
  headline: string;
  sections: Array<{
    region: string;
    iso2: string;
    summary: string;
    citationIndices: number[];
    sentiment: SentimentSummary;
  }>;
  citations: Array<{
    index: number;
    title: string;
    domain: string;
    url: string;
    region: string;
  }>;
  storyArcs: StoryArc[];
}

export interface RadioStation {
  stationuuid: string;
  name: string;
  url: string;
  homepage: string;
  favicon: string;
  tags: string[];
  country: string;
  countrycode: string;
  state: string;
  codec: string;
  bitrate: number;
  votes: number;
}

export interface WeatherPayload {
  latitude: number;
  longitude: number;
  timezone: string;
  condition: string;
  current: {
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    precipitation: number;
    weather_code: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    is_day: number;
  } | null;
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
  } | null;
  airQuality: {
    us_aqi?: number;
    pm2_5?: number;
    pm10?: number;
    ozone?: number;
  } | null;
  provenance?: {
    weatherSource: string;
    aqiSource: string;
    measuredAt: string;
  };
}

export interface GlobalEvent {
  id: string;
  kind: 'earthquake' | 'wildfire' | 'storm' | 'volcano' | 'natural';
  title: string;
  place: string;
  lat: number;
  lon: number;
  magnitude?: number;
  depthKm?: number;
  tsunami?: boolean;
  time: string;
  url: string;
}

export interface LiveAircraft {
  icao24: string;
  callsign: string;
  originCountry: string;
  lon: number;
  lat: number;
  altitudeM: number;
  velocityMs: number;
  heading: number;
  source: string;
}

export interface LiveSatellite {
  id: string;
  name: string;
  operator: string;
  lat: number;
  lon: number;
  altitudeKm: number;
  velocityKmh: number;
  inclinationDeg: number;
  visibility: string;
  source: string;
}

export interface LunarSite {
  id: string;
  name: string;
  kind: 'mission' | 'crater' | 'mare';
  lat: number;
  lon: number;
  year?: string;
  agency?: string;
  summary: string;
}

export interface MoonTelemetry {
  phaseName: string;
  illuminationPct: number;
  ageDays: number;
  distanceKm: number;
  timestamp: string;
}

export interface InfrastructureNetwork {
  cables: Array<{
    id: string;
    name: string;
    capacityTbps: string;
    points: Array<[number, number]>;
  }>;
  shippingLanes: Array<{
    id: string;
    name: string;
    corridor: string;
    points: Array<[number, number]>;
  }>;
}

export interface HistoricalEmpireEra {
  year: number;
  label: string;
  disclaimer: string;
  polities: Array<{
    name: string;
    region: string;
    lat: number;
    lon: number;
    radiusDeg: number;
    color: string;
    summary: string;
    dateRange?: string;
    source?: string;
    confidenceLevel?: string;
    boundary?: Array<[number, number]>;
  }>;
}

export interface EraStop {
  year: number;
  label: string;
  eraTitle: string;
  summary: string;
}

export interface LandmarkPin {
  id: string;
  name: string;
  group: 'history' | 'travel';
  kind: string;
  year?: string;
  eraYearMin?: number;
  eraYearMax?: number;
  historicalPeriod?: string;
  associatedPeople?: string[];
  associatedEvents?: string[];
  unescoStatus?: string;
  rating?: string;
  hours?: string;
  feeNote?: string;
  bestSeason?: string;
  transportTip?: string;
  travelIntel?: {
    difficulty: string;
    distanceKm: number;
    elevationM: number;
    durationHours: string;
    routeSummary: string;
  };
  lat: number;
  lon: number;
  country: string;
  iso2?: string;
  description: string;
  dataSource?: string;
  verifiedAt?: string;
}

export interface KnowledgeGraphPayload {
  landmark: {
    id: string;
    name: string;
    group: 'history' | 'travel';
    category: string;
    lat: number;
    lon: number;
    country: string;
    region: string;
    historicalPeriod: string;
    year: string;
    associatedPeople: string[];
    associatedEvents: string[];
    unescoStatus: string;
    visitorInfo: {
      hours: string;
      feeNote: string;
      bestSeason: string;
      transportTip: string;
    };
    travelIntel?: {
      difficulty: string;
      distanceKm: number;
      elevationM: number;
      durationHours: string;
      routeSummary: string;
    };
    description: string;
    dataSource: string;
    verifiedAt: string;
  };
  connectedLandmarks: Array<{
    id: string;
    name: string;
    group: 'history' | 'travel';
    category: string;
    year: string;
    lat: number;
    lon: number;
    distanceKm: number;
  }>;
  relatedNews: Array<{
    title: string;
    domain: string;
    url: string;
  }>;
}

export interface ExploreDossier {
  label: string;
  eraStops?: EraStop[];
  wikiSummary: {
    title: string;
    extract: string;
    thumbnail?: string;
    url: string;
  } | null;
  history: {
    note: string;
    milestones: Array<{
      year: string;
      era: string;
      title: string;
      summary: string;
      dynastyOrPower: string;
      lat?: number;
      lon?: number;
    }>;
    famousPeople: string[];
    sites: Array<{
      name: string;
      kind: string;
      year: string;
      lat: number;
      lon: number;
      description: string;
    }>;
  };
  travel: {
    currency: string;
    language: string;
    bestSeason: string;
    visaNote: string;
    budgetPerDayUsd: string;
    attractions: Array<{
      name: string;
      category: 'Heritage' | 'Nature' | 'Adventure' | 'City Guide';
      lat: number;
      lon: number;
      rating: string;
      hours: string;
      feeNote: string;
      description: string;
      source: string;
    }>;
  };
  atmosphericBaseline: {
    co2GlobalPpm: number;
    o2AmbientPct: number;
    co2Source: string;
    o2Note: string;
  };
}

export interface CachedEnvelope<T> {
  data: T;
  cached: boolean;
  stale: boolean;
  fetchedAt: string;
}

export type ArcadeMode =
  | 'name-them-all'
  | 'where-am-i'
  | 'river-master'
  | 'landmark-hunter'
  | 'who-runs-world'
  | 'map-challenge'
  | 'daily';

export type ArcadeDifficulty =
  | 'Explorer'
  | 'Adventurer'
  | 'Geographer'
  | 'Historian'
  | 'World Master';

export interface ArcadeQuestion {
  id: string;
  mode: ArcadeMode;
  subModeTag?: string;
  subType:
    | 'progressive-text'
    | 'multiple-choice'
    | 'text-input'
    | 'globe-click'
    | 'river-challenge'
    | 'route-order'
    | 'border-match';
  difficulty: ArcadeDifficulty;
  timerSec: number;
  prompt: string;
  clue?: string;
  badge: string;
  sourceAttribution?: string;
  asOfDate?: string;
  isHistoricalOfficeholder?: boolean;
  options?: string[];
  highlightCountryHash?: string;
  eraYearOverride?: number;
  riverOverlay?: {
    id: string;
    name: string;
    points: Array<[number, number]>;
    fact: string;
  };
  routeStagesPool?: string[];
  exploreLandmarkName?: string;
}

export interface ClientNameThemAllMeta {
  id: string;
  category: 'continent' | 'world' | 'states' | 'rivers' | 'capitals' | 'borders';
  title: string;
  subtitle: string;
  standardNote?: string;
  totalCount: number;
  timerSec: number;
  focusCenter: { lat: number; lon: number; dist?: number };
  focusCountry?: string;
  colorOnGlobe: 'country' | 'river' | 'state-in-country';
}

export interface RareCup {
  id: string;
  name: string;
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Krilion Mythic';
  color: string;
  requirement: string;
}

export interface FamilyFeudBoardSpec {
  boardId: string;
  prompt: string;
  slotsTotal: number;
  hintText: string;
}

export interface ArcadeValidationResult {
  correct: boolean;
  tier: 'city' | 'state' | 'country' | 'exact' | 'close' | 'wrong';
  basePoints: number;
  multiplier: number;
  awardedPoints: number;
  newStreak: number;
  distanceKm?: number;
  canonicalAnswer: string;
  explanation: string;
  targetCoords?: { lat: number; lon: number; label: string; country: string; state?: string };
  sourceAttribution?: string;
}

export interface ArcadeRoom {
  code: string;
  hostName: string;
  mode: ArcadeMode;
  difficulty: ArcadeDifficulty;
  maxPlayers: number;
  timerPerQuestionSec: number;
  questions: ArcadeQuestion[];
  players: Array<{
    playerName: string;
    score: number;
    bestStreak: number;
    accuracyPct: number;
    finished: boolean;
    updatedAt: string;
  }>;
  createdAt: string;
}

export interface LeaderboardEntry {
  playerName: string;
  region: 'India' | 'Asia' | 'Africa' | 'Worldwide';
  score: number;
  mode: ArcadeMode;
  difficulty: ArcadeDifficulty;
  titleBadge: string;
  recordedAt: string;
}

// --- EARTH//LIVE — YOUR WORLD ---
export type YourWorldTab =
  | 'my-day'
  | 'for-you'
  | 'culture-pulse'
  | 'around-you'
  | 'weekend'
  | 'community'
  | 'saved';

export interface YourWorldProfile {
  id: string;
  name: string;
  email?: string;
  authMode: 'local' | 'google-oauth';
  avatarUrl?: string;
  homeCity: string;
  homeCountry: string;
  homeLat: number;
  homeLon: number;
  interests: string[];
  disabledCategories: string[];
  updatedAt: string;
}

export interface YourWorldNewsItem {
  id: string;
  kind: 'news';
  title: string;
  domain: string;
  url: string;
  publishedAt: string;
  category: string;
  tags: string[];
  sentiment: string;
  provider: string;
  relevanceScore: number;
  whySeeingThis: string[];
  saved: boolean;
}

export interface CulturePulseItem {
  id: string;
  category: string;
  providerKey?: string;
  title: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  venue: string;
  dateLabel: string;
  ticketStatus: string;
  priceLabel: string;
  bookingUrl: string;
  image?: string;
  verificationStatus:
    | 'KNOWYOURMEME LIVE'
    | 'INDIARUNNING LIVE'
    | 'DISTRICT MOVIES LIVE'
    | 'GEN-Z MOVIE BUZZ'
    | 'DISTRICT LIVE'
    | 'BOOKMYSHOW / LIVE LISTING'
    | 'VERIFIED ORGANIZER'
    | 'COMMUNITY SHARED'
    | 'VERIFIED EVENT'
    | 'CURATED LOCAL EVENT'
    | 'CURATED LOCAL SPOT'
    | 'SOCIAL TREND';
  interestedCount?: number;
  goingCount?: number;
  clickCount?: number;
  isInterested?: boolean;
  isGoing?: boolean;
  claimedByOrganizer?: string;
  publicInstagramHandle?: string;
  originNote: string;
  summary: string;
  tags: string[];
  sourceAttribution: string;
  straightLineKm: number;
  roadDistanceKm: number;
  travelTimeMin: number;
  relevanceScore: number;
  whySeeingThis: string[];
  saved: boolean;
}

export interface AroundYouSpot {
  id: string;
  name: string;
  category: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  summary: string;
  bestTime: string;
  costHint: string;
  tags: string[];
  source: string;
  bookingUrl?: string;
  straightLineKm: number;
  roadDistanceKm: number;
  travelTimeMin: number;
  relevanceScore: number;
  whySeeingThis: string[];
  saved: boolean;
}

export interface WeekendDestination {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  straightLineKm: number;
  roadDistanceKm: number;
  travelTimeMin: number;
  trekDifficulty: string;
  elevationM: number;
  bestSeason: string;
  roadRoute: string;
  estimatedTransportInr: number;
  estimatedTotalInr: number;
  withinBudget: boolean;
  budgetTierInr: string;
  interests: string[];
  nearbyAttractions: string[];
  campingStay: string;
  cafesFood: string[];
  safetyWarning: string;
  bookingUrl: string;
  summary: string;
  forecast: {
    tempC: number | null;
    windKmh: number | null;
    maxC: number | null;
    minC: number | null;
    rainProbPct: number;
    source: string;
  } | null;
  saved: boolean;
}

export interface ItineraryBlock {
  id: string;
  day: 'Saturday' | 'Sunday' | 'Day 1' | 'Day 2';
  slot: string;
  activity: string;
  notes?: string;
}

export interface SavedTrip {
  id: string;
  title: string;
  startCity: string;
  destinationName: string;
  country: string;
  lat: number;
  lon: number;
  durationDays: 1 | 2;
  travelStyle: 'Bike' | 'Car' | 'Public Transport';
  budgetLabel: string;
  estimatedCostLabel: string;
  roadDistanceKm: number;
  blocks: ItineraryBlock[];
  createdAt: string;
}

export interface SavedYourWorldItem {
  id: string;
  kind: 'news' | 'culture' | 'around-you' | 'weekend';
  title: string;
  subtitle?: string;
  city?: string;
  country?: string;
  lat?: number;
  lon?: number;
  url?: string;
  tags: string[];
  source?: string;
  savedAt: string;
}

export interface MyDayPayload {
  generatedAt: string;
  profile: YourWorldProfile;
  newsStories: YourWorldNewsItem[];
  trendingTopics: CulturePulseItem[];
  nearbyEvents: Array<CulturePulseItem | AroundYouSpot>;
  cafesAndPlaces: Array<CulturePulseItem | AroundYouSpot>;
  weekendRecommendation: WeekendDestination | null;
  weatherSummary: {
    city: string;
    tempC: number | null;
    maxC: number | null;
    minC: number | null;
    windKmh: number | null;
    rainProbPct: number | null;
    travelCondition: string;
    source: string;
  };
}

export interface UnifiedNormalizedEvent {
  id: string;
  title: string;
  category: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  venue: string;
  start_date: string;
  start_time: string;
  expires_at: string;
  price_label: string;
  description: string;
  image?: string;
  source: string;
  source_event_id: string;
  source_url: string;
  registration_url: string;
  contribution_type: 'organizing' | 'attending' | 'discovered';
  organizer_name?: string;
  instagram_public?: boolean;
  public_instagram_handle?: string;
  listing_tier: 'basic' | 'featured';
  verification_status: 'verified_organizer' | 'community_approved' | 'flagged_review' | 'pending';
  last_verified_at: string;
  interested_count: number;
  going_count: number;
  click_count: number;
  report_count: number;
}

export type NightLightsDataset = 'modern' | '2012' | 'summer' | 'winter';

export type DimensionId =
  | 'ocean'
  | 'earth-obs'
  | 'space-missions'
  | 'lights-of-earth'
  | 'economy'
  | 'human-geo'
  | 'resources-energy'
  | 'governance'
  | 'climate-env'
  | 'geology'
  | 'sports'
  | 'startups'
  | 'agriculture'
  | 'megaprojects'
  | 'wildlife'
  | 'astronomy'
  | 'culture'
  | 'cyber'
  | 'trade'
  | 'diplomacy';

export interface DimensionSummaryMetric {
  label: string;
  value: string;
  detail: string;
  accent: 'cyan' | 'lime' | 'tiffany' | 'orange';
}

export interface DimensionSatelliteCompare {
  beforeLabel: string;
  afterLabel: string;
  beforeUrl: string;
  afterUrl: string;
  caption: string;
}

export interface DimensionFeature {
  id: string;
  dimensionId: DimensionId;
  title: string;
  subtitle: string;
  category: string;
  country: string;
  lat: number;
  lon: number;
  metricLabel: string;
  metricValue: string;
  description: string;
  facts: string[];
  wikiQuery?: string;
  imageUrl?: string;
  source: string;
  isLive?: boolean;
  verifiedAt: string;
  color: string;
  compareImagery?: DimensionSatelliteCompare;
}

export interface MediaImageItem {
  url: string;
  caption: string;
  source: string;
}

export interface MediaVideoItem {
  url: string;
  title: string;
  mime: string;
  poster?: string;
  source: string;
}

export interface RichMediaBundle {
  query: string;
  images: MediaImageItem[];
  videos: MediaVideoItem[];
}

export interface DimensionArc {
  id: string;
  label: string;
  category: string;
  fromLat: number;
  fromLon: number;
  toLat: number;
  toLon: number;
  metric: string;
  color: string;
}

export interface DimensionModuleCatalogItem {
  id: DimensionId;
  code: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  accent: 'cyan' | 'lime' | 'tiffany' | 'orange';
  sprintPick?: boolean;
  hasLiveFeed: boolean;
  sourceNote: string;
}

export interface DimensionPayload {
  module: DimensionModuleCatalogItem;
  generatedAt: string;
  summaryMetrics: DimensionSummaryMetric[];
  categories: string[];
  features: DimensionFeature[];
  arcs: DimensionArc[];
}

export interface ProvenanceValue {
  value: number | null;
  formatted: string;
  year: string;
  source: string;
  scope: string;
  updatedAt: string;
}

export interface CountryKnowledgeProfile {
  iso2: string;
  iso3: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  blocs: string[];
  governance: {
    systemType: string;
    federalStructure: string;
    upperHouse: string;
    lowerHouse: string;
    constitutionYear: string;
    electoralSystem: string;
    judiciaryApex: string;
    localGovernance: string;
    source: string;
    year: string;
  };
  humanGeography: {
    hdi: number;
    hdiYear: string;
    hdiSource: string;
    medianAge: number;
    medianAgeYear: string;
    birthRatePer1k: number;
    deathRatePer1k: number;
    urbanizationPct: number;
    majorLanguages: string[];
    migrationNote: string;
    source: string;
    year: string;
  };
  economyExtra: {
    fxReservesUsdB: number;
    fxReservesYear: string;
    publicDebtPctGdp: number;
    publicDebtYear: string;
    majorExports: string[];
    majorImports: string[];
    tradeAgreements: string[];
    energyMixRenewablePct: number;
    energyMixYear: string;
    source: string;
  };
}

export type RelationCategory =
  | 'Trade Partner'
  | 'Diplomatic Partner'
  | 'Regional Organization'
  | 'Bilateral Agreement'
  | 'Economic Corridor';

export interface InternationalRelationEdge {
  id: string;
  fromIso2: string;
  fromCountry: string;
  toCountry: string;
  toIso2: string;
  fromLat: number;
  fromLon: number;
  toLat: number;
  toLon: number;
  relationType: RelationCategory;
  agreementOrBloc: string;
  signedOrActiveYear: string;
  officialSource: string;
  summary: string;
  color: string;
}

export interface GlobalCaseStudy {
  id: string;
  title: string;
  country: string;
  iso2: string;
  theme: 'Flood & Water' | 'Port & Urban' | 'Seismic Engineering' | 'Mega Dams' | 'Canals & Trade' | 'Arctic & Climate';
  lat: number;
  lon: number;
  headlineMetric: string;
  geography: string;
  historicalBackground: string;
  economicImpact: string;
  environmentalImplications: string;
  currentDevelopments: string;
  source: string;
  year: string;
}

export interface WorldBankIndicatorMeta {
  code: string;
  category: 'Economy & GDP' | 'Human Geography' | 'Climate & Energy' | 'Trade & Labour';
  label: string;
  unit: string;
  source: string;
}

export interface CountryComparisonResult {
  countries: Array<{
    iso2: string;
    iso3: string;
    name: string;
    profile: CountryKnowledgeProfile;
    metrics: Record<string, ProvenanceValue>;
    radarNormalized: {
      gdpScale: number;
      gdpPerCapita: number;
      lifeExpectancy: number;
      urbanization: number;
      renewables: number;
      exportsShare: number;
    };
  }>;
  seriesIndicator: WorldBankIndicatorMeta;
  seriesByIso2: Record<string, Array<{ year: number; value: number }>>;
  generatedAt: string;
}

export interface NewsKnowledgeBriefing {
  headline: string;
  country: string;
  topicTag: string;
  geographicalContext: string;
  historicalContext: string;
  economicContext: string;
  environmentalContext: string;
  internationalContext: string;
  sources: string[];
  generatedAt: string;
}
