import {
  Bookmark,
  CalendarPlus,
  Check,
  Compass,
  ExternalLink,
  EyeOff,
  Flame,
  Flag,
  HelpCircle,
  Info,
  MapPin,
  Navigation,
  Plus,
  RotateCcw,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  UserCircle2,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GLOBAL_CITIES } from '../data/locations';
import {
  AroundYouSpot,
  CulturePulseItem,
  ItineraryBlock,
  MyDayPayload,
  SavedTrip,
  SavedYourWorldItem,
  UnifiedNormalizedEvent,
  WeekendDestination,
  YourWorldNewsItem,
  YourWorldProfile,
  YourWorldTab,
} from '../types/atlas';

function downloadEventIcs(ev: { title: string; venue?: string; city?: string; dateLabel?: string; summary?: string; url?: string }) {
  const tomorrow = new Date(Date.now() + 86400000 * 3);
  const dt = ev.dateLabel?.match(/\d{4}-\d{2}-\d{2}/)?.[0]?.replace(/-/g, '') || tomorrow.toISOString().slice(0, 10).replace(/-/g, '');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EARTH//LIVE//CommunityPulse//EN',
    'BEGIN:VEVENT',
    `SUMMARY:${ev.title.replace(/\n/g, ' ')}`,
    `DTSTART:${dt}T090000`,
    `DTEND:${dt}T120000`,
    `LOCATION:${(ev.venue || ev.city || 'EARTH//LIVE').replace(/\n/g, ' ')}`,
    `DESCRIPTION:${(ev.summary || ev.title).replace(/\n/g, ' ')} ${ev.url || ''}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${ev.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 36)}.ics`;
  a.click();
}

interface YourWorldDrawerProps {
  open: boolean;
  initialTab?: YourWorldTab;
  onClose: () => void;
  onFlyToSpot: (params: {
    name: string;
    country: string;
    lat: number;
    lon: number;
    summary?: string;
    openRightPanel?: boolean;
  }) => void;
  onSpeak?: (text: string, title?: string) => void;
}

const ALL_INTERESTS = [
  'Technology & AI',
  'Startups',
  'Formula 1',
  'Cricket',
  'Football',
  'Running & Fitness',
  'Travel',
  'Geopolitics',
  'Memes & Internet',
  'Music & Concerts',
  'Food & Cafes',
  'Art & Workshops',
];

const RADIUS_OPTIONS = [10, 25, 50, 100, 200, 300];
const WEEKEND_INTERESTS = ['Trekking', 'Nature', 'Food', 'Adventure', 'History', 'Camping'];

function formatTravelDuration(mins: number): string {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function getUserId(): string {
  try {
    let uid = localStorage.getItem('earth_live_yw_uid');
    if (!uid) {
      uid = 'default-explorer';
      localStorage.setItem('earth_live_yw_uid', uid);
    }
    return uid;
  } catch {
    return 'default-explorer';
  }
}

export function YourWorldDrawer({
  open,
  initialTab = 'my-day',
  onClose,
  onFlyToSpot,
  onSpeak,
}: YourWorldDrawerProps) {
  const userId = useMemo(() => getUserId(), []);
  const headersWithUser = useMemo(
    () => ({ 'Content-Type': 'application/json', 'x-yourworld-user': userId }),
    [userId]
  );

  const [tab, setTab] = useState<YourWorldTab>(initialTab);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profile, setProfile] = useState<YourWorldProfile | null>(null);
  const [hiddenSources, setHiddenSources] = useState<string[]>([]);
  const [citySearch, setCitySearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [whyOpenId, setWhyOpenId] = useState<string | null>(null);

  // Feed States
  const [myDay, setMyDay] = useState<MyDayPayload | null>(null);
  const [forYouItems, setForYouItems] = useState<YourWorldNewsItem[]>([]);
  const [cultureItems, setCultureItems] = useState<CulturePulseItem[]>([]);
  const [cultureCategories, setCultureCategories] = useState<string[]>([]);
  const [cultureSources, setCultureSources] = useState<Array<{ id: string; label: string }>>([]);
  const [cultureCat, setCultureCat] = useState('All');
  const [cultureSource, setCultureSource] = useState('all');
  const [cultureCityScope, setCultureCityScope] = useState<'all' | 'near-city'>('all');
  const [cultureQuery, setCultureQuery] = useState('');
  const [windowDays, setWindowDays] = useState<7 | 30 | 60 | 90 | 365>(60);
  const [selectedInterestsFilter, setSelectedInterestsFilter] = useState<string[]>([]);

  const toggleInterestFilter = (interestId: string) => {
    if (interestId === 'All') {
      setSelectedInterestsFilter([]);
      return;
    }
    setSelectedInterestsFilter((prev) =>
      prev.includes(interestId) ? prev.filter((x) => x !== interestId) : [...prev, interestId]
    );
  };

  const [aroundItems, setAroundItems] = useState<AroundYouSpot[]>([]);
  const [aroundCategories, setAroundCategories] = useState<string[]>([]);
  const [aroundCat, setAroundCat] = useState('All');
  const [aroundRadius, setAroundRadius] = useState(100);
  const [aroundQuery, setAroundQuery] = useState('');

  // Weekend Planner States
  const [wkRadius, setWkRadius] = useState(220);
  const [wkDuration, setWkDuration] = useState<1 | 2>(2);
  const [wkBudget, setWkBudget] = useState(6000);
  const [wkStyle, setWkStyle] = useState<'Bike' | 'Car' | 'Public Transport'>('Bike');
  const [wkInterests, setWkInterests] = useState<string[]>(['Trekking', 'Nature', 'Food']);
  const [weekendDests, setWeekendDests] = useState<WeekendDestination[]>([]);
  const [activeItinerary, setActiveItinerary] = useState<{
    destinationId: string;
    destinationName: string;
    country: string;
    lat: number;
    lon: number;
    durationDays: 1 | 2;
    travelStyle: 'Bike' | 'Car' | 'Public Transport';
    roadDistanceKm: number;
    estimatedCostLabel: string;
    blocks: ItineraryBlock[];
  } | null>(null);
  const [customStopText, setCustomStopText] = useState('');

  // Saved Bucket List
  const [savedItems, setSavedItems] = useState<SavedYourWorldItem[]>([]);
  const [savedTrips, setSavedTrips] = useState<SavedTrip[]>([]);
  const [loading, setLoading] = useState(false);

  // COMMUNITY//PULSE State
  const [communityEvents, setCommunityEvents] = useState<UnifiedNormalizedEvent[]>([]);
  const [orgAnalytics, setOrgAnalytics] = useState<{
    listingsCount: number;
    totalClicks: number;
    totalInterested: number;
    totalGoing: number;
  } | null>(null);
  const [commSubView, setCommSubView] = useState<'feed' | 'submit' | 'analytics'>('feed');
  const [commContribType, setCommContribType] = useState<'organizing' | 'attending' | 'discovered'>('organizing');
  const [commTitle, setCommTitle] = useState('');
  const [commCategory, setCommCategory] = useState('Workshops');
  const [commDescription, setCommDescription] = useState('');
  const [commDate, setCommDate] = useState(() => new Date(Date.now() + 86400000 * 4).toISOString().slice(0, 10));
  const [commTime, setCommTime] = useState('10:00');
  const [commCity, setCommCity] = useState('Pune');
  const [commVenue, setCommVenue] = useState('');
  const [commPrice, setCommPrice] = useState('₹499');
  const [commRegUrl, setCommRegUrl] = useState('');
  const [commSourceUrl, setCommSourceUrl] = useState('');
  const [commImageUrl, setCommImageUrl] = useState('');
  const [commImageName, setCommImageName] = useState('');
  const [commImageBusy, setCommImageBusy] = useState(false);
  const commImageInputRef = useRef<HTMLInputElement | null>(null);
  const [commOrgName, setCommOrgName] = useState('');
  const [commIgHandle, setCommIgHandle] = useState('');
  const [commIgPublic, setCommIgPublic] = useState(false);
  const [commTier, setCommTier] = useState<'basic' | 'featured'>('basic');
  const [commPreview, setCommPreview] = useState<{
    event: UnifiedNormalizedEvent;
    geocodedSource: string;
    moderation: { ok: boolean; reason?: string; warnings: string[] };
  } | null>(null);
  const [commError, setCommError] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  }, []);

  const loadProfile = useCallback(async () => {
    const res = await fetch('/api/yourworld/profile', { headers: { 'x-yourworld-user': userId } });
    const j = await res.json();
    if (j.data?.profile) {
      setProfile(j.data.profile);
      setHiddenSources(j.data.hiddenSources ?? []);
      setSavedItems(j.data.savedItems ?? []);
      setSavedTrips(j.data.trips ?? []);
      setCommCity(j.data.profile.homeCity || 'Pune');
    }
  }, [userId]);

  const handleEventEngage = async (
    eventId: string,
    action: 'interested' | 'going' | 'track_click' | 'report' | 'claim',
    extra?: { reason?: string; organizerName?: string }
  ) => {
    const r = await fetch(`/api/yourworld/community/${encodeURIComponent(eventId)}/engage`, {
      method: 'POST',
      headers: headersWithUser,
      body: JSON.stringify({ action, ...extra }),
    });
    const j = await r.json();
    const d = j.data as {
      interestedCount: number;
      goingCount: number;
      clickCount: number;
      isInterested?: boolean;
      isGoing?: boolean;
      claimedByOrganizer?: string;
    };
    if (!d) return;
    setCultureItems((prev) =>
      prev.map((it) =>
        it.id === eventId
          ? {
              ...it,
              interestedCount: d.interestedCount,
              goingCount: d.goingCount,
              isInterested: d.isInterested,
              isGoing: d.isGoing,
              claimedByOrganizer: d.claimedByOrganizer,
            }
          : it
      )
    );
    setCommunityEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId
          ? {
              ...ev,
              interested_count: d.interestedCount,
              going_count: d.goingCount,
              click_count: d.clickCount,
              organizer_name: d.claimedByOrganizer ?? ev.organizer_name,
              verification_status: d.claimedByOrganizer ? 'verified_organizer' : ev.verification_status,
            }
          : ev
      )
    );
    if (action === 'interested') showToast(d.isInterested ? 'Marked Interested!' : 'Removed Interested');
    if (action === 'going') showToast(d.isGoing ? 'Marked Going!' : 'Removed Going');
    if (action === 'report') showToast('Report logged for moderation review');
    if (action === 'claim') showToast('Listing claimed & verified as Organizer!');
  };

  const handlePosterFileSelect = async (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCommError('Please select a valid image file (PNG, JPG, WEBP, or GIF).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setCommError('Image file is larger than 15 MB. Please choose a smaller photo.');
      return;
    }
    setCommError(null);
    setCommImageBusy(true);
    try {
      const rawDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
      });

      if (file.type === 'image/gif' && rawDataUrl.length <= 2_500_000) {
        setCommImageUrl(rawDataUrl);
        setCommImageName(file.name);
        return;
      }

      const compressed = await new Promise<string>((resolve) => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 1080;
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.onerror = () => resolve(rawDataUrl);
        img.src = rawDataUrl;
      });
      setCommImageUrl(compressed);
      setCommImageName(file.name);
    } catch {
      setCommError('Could not load selected image from device.');
    } finally {
      setCommImageBusy(false);
    }
  };

  const buildCommPayload = () => ({
    title: commTitle,
    category: commCategory,
    description: commDescription,
    startDate: commDate,
    startTime: commTime,
    city: commCity || profile?.homeCity || 'Pune',
    country: profile?.homeCountry || 'India',
    venue: commVenue,
    priceLabel: commPrice,
    registrationUrl: commRegUrl,
    sourceUrl: commSourceUrl,
    image: commImageUrl,
    contributionType: commContribType,
    organizerName: commOrgName,
    instagramHandle: commIgHandle,
    instagramPublic: commIgPublic,
    listingTier: commTier,
  });

  const handlePreviewCommunityEvent = async () => {
    setCommError(null);
    const res = await fetch('/api/yourworld/community/preview', {
      method: 'POST',
      headers: headersWithUser,
      body: JSON.stringify(buildCommPayload()),
    });
    const j = await res.json();
    if (j.data) {
      setCommPreview(j.data);
      if (!j.data.moderation?.ok && j.data.moderation?.reason) {
        setCommError(j.data.moderation.reason);
      } else if (j.data.event) {
        onFlyToSpot({
          name: j.data.event.title,
          country: j.data.event.country,
          lat: j.data.event.latitude,
          lon: j.data.event.longitude,
          openRightPanel: false,
        });
      }
    }
  };

  const handlePublishCommunityEvent = async () => {
    setCommError(null);
    const res = await fetch('/api/yourworld/community', {
      method: 'POST',
      headers: headersWithUser,
      body: JSON.stringify(buildCommPayload()),
    });
    const j = await res.json();
    if (!res.ok || !j.data?.published) {
      setCommError(j.error || j.data?.reason || 'Could not publish event');
      return;
    }
    const created = j.data.event as UnifiedNormalizedEvent;
    setCommunityEvents((prev) => [created, ...prev]);
    setCommTitle('');
    setCommDescription('');
    setCommVenue('');
    setCommRegUrl('');
    setCommSourceUrl('');
    setCommImageUrl('');
    setCommImageName('');
    setCommIgHandle('');
    setCommIgPublic(false);
    setCommPreview(null);
    setCommSubView('feed');
    showToast(`Published "${created.title}" on EARTH//LIVE & mapped on Globe!`);
    onFlyToSpot({
      name: created.title,
      country: created.country,
      lat: created.latitude,
      lon: created.longitude,
      openRightPanel: false,
    });
  };

  const loadActiveTab = useCallback(
    async (targetTab: YourWorldTab) => {
      setLoading(true);
      try {
        if (targetTab === 'my-day') {
          const r = await fetch(
            `/api/yourworld/my-day?windowDays=${windowDays}&interests=${encodeURIComponent(selectedInterestsFilter.join(','))}`,
            { headers: { 'x-yourworld-user': userId } }
          );
          const j = await r.json();
          if (j.data) {
            setMyDay(j.data);
            setProfile(j.data.profile);
          }
        } else if (targetTab === 'for-you') {
          const r = await fetch('/api/yourworld/for-you', { headers: { 'x-yourworld-user': userId } });
          const j = await r.json();
          setForYouItems(j.data?.items ?? []);
        } else if (targetTab === 'culture-pulse') {
          const r = await fetch(
            `/api/yourworld/culture-pulse?category=${encodeURIComponent(cultureCat)}&source=${encodeURIComponent(cultureSource)}&cityScope=${cultureCityScope}&windowDays=${windowDays}&interests=${encodeURIComponent(selectedInterestsFilter.join(','))}&q=${encodeURIComponent(cultureQuery)}`,
            { headers: { 'x-yourworld-user': userId } }
          );
          const j = await r.json();
          setCultureItems(j.data?.items ?? []);
          setCultureCategories(j.data?.categories ?? []);
          if (Array.isArray(j.data?.sources)) setCultureSources(j.data.sources);
        } else if (targetTab === 'around-you') {
          const r = await fetch(
            `/api/yourworld/around-you?radiusKm=${aroundRadius}&category=${encodeURIComponent(aroundCat)}&q=${encodeURIComponent(aroundQuery)}`,
            { headers: { 'x-yourworld-user': userId } }
          );
          const j = await r.json();
          setAroundItems(j.data?.items ?? []);
          setAroundCategories(j.data?.categories ?? []);
        } else if (targetTab === 'weekend') {
          const r = await fetch(
            `/api/yourworld/weekend?radiusKm=${wkRadius}&durationDays=${wkDuration}&budgetMax=${wkBudget}&travelStyle=${encodeURIComponent(wkStyle)}&interests=${encodeURIComponent(wkInterests.join(','))}`,
            { headers: { 'x-yourworld-user': userId } }
          );
          const j = await r.json();
          setWeekendDests(j.data?.destinations ?? []);
        } else if (targetTab === 'community') {
          const r = await fetch('/api/yourworld/community', { headers: { 'x-yourworld-user': userId } });
          const j = await r.json();
          setCommunityEvents(j.data?.events ?? []);
          setOrgAnalytics(j.data?.analytics ?? null);
        } else if (targetTab === 'saved') {
          const r = await fetch('/api/yourworld/saved', { headers: { 'x-yourworld-user': userId } });
          const j = await r.json();
          setSavedItems(j.data?.savedItems ?? []);
          setSavedTrips(j.data?.trips ?? []);
          setHiddenSources(j.data?.hiddenSources ?? []);
        }
      } finally {
        setLoading(false);
      }
    },
    [
      userId,
      windowDays,
      selectedInterestsFilter,
      cultureCat,
      cultureSource,
      cultureCityScope,
      cultureQuery,
      aroundRadius,
      aroundCat,
      aroundQuery,
      wkRadius,
      wkDuration,
      wkBudget,
      wkStyle,
      wkInterests,
    ]
  );

  useEffect(() => {
    if (!open) return;
    void loadProfile();
  }, [open, loadProfile]);

  useEffect(() => {
    if (!open) return;
    void loadActiveTab(tab);
  }, [open, tab, loadActiveTab]);

  const handleUpdateProfile = async (patch: Partial<YourWorldProfile>) => {
    const res = await fetch('/api/yourworld/profile', {
      method: 'POST',
      headers: headersWithUser,
      body: JSON.stringify(patch),
    });
    const j = await res.json();
    if (j.data?.profile) {
      setProfile(j.data.profile);
      showToast('Profile & preferences updated');
      void loadActiveTab(tab);
    }
  };

  const handleToggleInterest = (topic: string) => {
    if (!profile) return;
    const exists = profile.interests.includes(topic);
    const next = exists ? profile.interests.filter((t) => t !== topic) : [...profile.interests, topic];
    void handleUpdateProfile({ interests: next });
  };

  const handleFeedback = async (params: {
    action: 'more' | 'less' | 'save' | 'unsave' | 'hide_source' | 'unhide_source' | 'reset';
    itemId?: string;
    kind?: 'news' | 'culture' | 'around-you' | 'weekend';
    title?: string;
    subtitle?: string;
    city?: string;
    country?: string;
    lat?: number;
    lon?: number;
    url?: string;
    domain?: string;
    tags?: string[];
  }) => {
    const res = await fetch('/api/yourworld/feedback', {
      method: 'POST',
      headers: headersWithUser,
      body: JSON.stringify(params),
    });
    const j = await res.json();
    if (params.action === 'reset') {
      showToast('Recommendation learning history reset');
      void loadProfile();
      void loadActiveTab(tab);
      return;
    }
    if (params.action === 'save') showToast('Saved to Your World bucket list');
    if (params.action === 'more') showToast('Preference boosted — feed tuning live');
    if (params.action === 'less') showToast('Downranked similar stories');
    if (params.action === 'hide_source') showToast(`Hidden source: ${params.domain}`);
    if (j.data?.savedItems) setSavedItems(j.data.savedItems);
    if (j.data?.hiddenSources) setHiddenSources(j.data.hiddenSources);
    if (params.action !== 'save') {
      void loadActiveTab(tab);
    } else if (tab === 'for-you') {
      setForYouItems((prev) => prev.map((it) => (it.id === params.itemId ? { ...it, saved: true } : it)));
    }
  };

  const handleBuildItinerary = async (dest: WeekendDestination) => {
    const res = await fetch('/api/yourworld/weekend/itinerary', {
      method: 'POST',
      headers: headersWithUser,
      body: JSON.stringify({
        destinationId: dest.id,
        durationDays: wkDuration,
        travelStyle: wkStyle,
        startCity: profile?.homeCity ?? 'Pune',
      }),
    });
    const j = await res.json();
    if (j.data) {
      setActiveItinerary({
        ...j.data,
        roadDistanceKm: dest.roadDistanceKm,
        estimatedCostLabel: `₹${dest.estimatedTotalInr.toLocaleString()}`,
      });
      onFlyToSpot({
        name: dest.name,
        country: dest.country,
        lat: dest.lat,
        lon: dest.lon,
        summary: dest.summary,
        openRightPanel: false,
      });
    }
  };

  const handleSaveTrip = async () => {
    if (!activeItinerary) return;
    const res = await fetch('/api/yourworld/trips', {
      method: 'POST',
      headers: headersWithUser,
      body: JSON.stringify({
        title: `${profile?.homeCity ?? 'Home'} → ${activeItinerary.destinationName} (${activeItinerary.durationDays}D ${activeItinerary.travelStyle})`,
        startCity: profile?.homeCity ?? 'Pune',
        destinationName: activeItinerary.destinationName,
        country: activeItinerary.country,
        lat: activeItinerary.lat,
        lon: activeItinerary.lon,
        durationDays: activeItinerary.durationDays,
        travelStyle: activeItinerary.travelStyle,
        budgetLabel: `Up to ₹${wkBudget.toLocaleString()}`,
        estimatedCostLabel: activeItinerary.estimatedCostLabel,
        roadDistanceKm: activeItinerary.roadDistanceKm,
        blocks: activeItinerary.blocks,
      }),
    });
    const j = await res.json();
    if (j.data?.trips) {
      setSavedTrips(j.data.trips);
      showToast('Weekend trip saved to Saved Places & Trips!');
    }
  };

  const handleDeleteTrip = async (tripId: string) => {
    const res = await fetch(`/api/yourworld/trips/${encodeURIComponent(tripId)}`, {
      method: 'DELETE',
      headers: { 'x-yourworld-user': userId },
    });
    const j = await res.json();
    if (j.data?.trips) {
      setSavedTrips(j.data.trips);
      showToast('Trip removed');
    }
  };

  const handleUseBrowserGPS = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation unavailable — select a home city manually');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        let nearest = GLOBAL_CITIES[0];
        let bestD = Infinity;
        for (const c of GLOBAL_CITIES) {
          const d = Math.hypot(c.lat - latitude, c.lon - longitude);
          if (d < bestD) {
            bestD = d;
            nearest = c;
          }
        }
        void handleUpdateProfile({
          homeCity: nearest.name,
          homeCountry: nearest.country,
          homeLat: Number(latitude.toFixed(4)),
          homeLon: Number(longitude.toFixed(4)),
        });
      },
      () => showToast('Location permission declined — choose home city below')
    );
  };

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    const preferred = ['Pune', 'Mumbai', 'Bengaluru', 'New Delhi', 'Tokyo', 'London', 'New York'];
    if (!q) {
      return GLOBAL_CITIES.filter((c) => preferred.includes(c.name));
    }
    return GLOBAL_CITIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.country.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [citySearch]);

  if (!open) return null;

  return (
    <aside
      className="glass-panel hud-item"
      style={{
        position: 'fixed',
        top: 66,
        left: 16,
        bottom: 16,
        width: 'min(515px, calc(100vw - 32px))',
        zIndex: 44,
        borderRadius: 15,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '11px 14px',
          borderBottom: '1px solid var(--hairline)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(255, 252, 246, 0.62)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <span
            style={{
              width: 30,
              height: 30,
              borderRadius: 9,
              background: 'rgba(0, 210, 235, 0.16)',
              border: '1px solid rgba(0, 175, 200, 0.45)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Sparkles size={15} color="var(--cyan-electric)" />
          </span>
          <div>
            <div className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink)' }}>
              EARTH//LIVE · YOUR WORLD
            </div>
            <div className="mono" style={{ fontSize: 10, color: 'var(--tiffany-blue)' }}>
              {profile?.name ?? 'Explorer'} · 📍 {profile?.homeCity ?? 'Pune'} ·{' '}
              {profile?.authMode === 'google-oauth' ? 'Google Profile' : 'Local Profile'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <button
            type="button"
            className="tactile-btn mono"
            onClick={() => setProfileOpen((v) => !v)}
            style={{
              padding: '4px 8px',
              borderRadius: 7,
              fontSize: 10.2,
              background: profileOpen ? 'rgba(10, 186, 181, 0.2)' : undefined,
              color: profileOpen ? 'var(--tiffany-blue)' : 'var(--ink)',
            }}
          >
            <SlidersHorizontal size={11} /> Profile & Interests
          </button>
          <button type="button" className="tactile-btn" onClick={onClose} style={{ padding: 6, borderRadius: 8 }}>
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        style={{
          display: 'flex',
          gap: 4,
          padding: '7px 10px',
          borderBottom: '1px solid var(--hairline)',
          background: 'rgba(246, 239, 227, 0.55)',
          overflowX: 'auto',
          flexShrink: 0,
        }}
      >
        {(
          [
            { id: 'my-day', label: 'My Day' },
            { id: 'for-you', label: 'For You' },
            { id: 'culture-pulse', label: 'Culture Pulse' },
            { id: 'around-you', label: 'Around You' },
            { id: 'weekend', label: 'Weekend' },
            { id: 'community', label: `Community (${communityEvents.length})` },
            { id: 'saved', label: `Saved (${savedItems.length + savedTrips.length})` },
          ] as Array<{ id: YourWorldTab; label: string }>
        ).map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              className="tactile-btn mono"
              onClick={() => setTab(t.id)}
              style={{
                padding: '5px 9px',
                borderRadius: 8,
                fontSize: 10.5,
                fontWeight: active ? 700 : 600,
                whiteSpace: 'nowrap',
                background: active ? 'rgba(0, 210, 235, 0.2)' : 'rgba(255,252,246,0.72)',
                borderColor: active ? 'rgba(0, 175, 200, 0.58)' : 'var(--hairline)',
                color: active ? 'var(--cyan-electric)' : 'var(--ink)',
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {toast && (
        <div
          className="mono"
          style={{
            margin: '8px 12px 0',
            padding: '6px 10px',
            borderRadius: 8,
            fontSize: 10.5,
            fontWeight: 700,
            background: 'rgba(10, 186, 181, 0.16)',
            border: '1px solid rgba(10, 186, 181, 0.45)',
            color: 'var(--tiffany-blue)',
            flexShrink: 0,
          }}
        >
          ✓ {toast}
        </div>
      )}

      {/* Profile & Interest Onboarding Drawer Section */}
      {profileOpen && profile && (
        <div
          className="hud-scroll"
          style={{
            maxHeight: 330,
            padding: '10px 12px',
            borderBottom: '1px solid var(--hairline)',
            background: 'rgba(255, 250, 240, 0.85)',
            display: 'flex',
            flexDirection: 'column',
            gap: 9,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <UserCircle2 size={16} color="var(--orange-highlighter)" />
              <span className="mono" style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--ink)' }}>
                YOUR EARTH//LIVE PROFILE & ACCOUNT
              </span>
            </div>
            <button
              type="button"
              className="tactile-btn mono"
              onClick={() =>
                void handleUpdateProfile({
                  authMode: profile.authMode === 'google-oauth' ? 'local' : 'google-oauth',
                  email:
                    profile.authMode === 'google-oauth'
                      ? undefined
                      : `${profile.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'explorer'}@gmail.com`,
                })
              }
              style={{
                padding: '4px 8px',
                borderRadius: 7,
                fontSize: 10,
                fontWeight: 700,
                background: 'rgba(255, 115, 0, 0.14)',
                color: 'var(--orange-highlighter)',
              }}
            >
              {profile.authMode === 'google-oauth' ? 'Connected (Google Identity)' : 'Connect Google Identity'}
            </button>
          </div>

          <p style={{ margin: 0, fontSize: 10.8, color: 'var(--muted)', lineHeight: 1.38 }}>
            Identity uses minimal profile scope only (never Gmail or YouTube). Google has no public Google News personal-likes API, so your EARTH//LIVE interest engine learns directly from your picks and feedback below.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 6 }}>
            <input
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              onBlur={() => void handleUpdateProfile({ name: profile.name })}
              placeholder="Display name"
              style={{
                padding: '6px 9px',
                borderRadius: 7,
                border: '1px solid var(--hairline-strong)',
                background: 'rgba(255,255,255,0.85)',
                fontSize: 12,
                color: 'var(--ink)',
              }}
            />
            <button type="button" className="tactile-btn mono" onClick={handleUseBrowserGPS} style={{ padding: '6px 9px', borderRadius: 7, fontSize: 10 }}>
              <Navigation size={11} /> Use GPS
            </button>
          </div>

          <div>
            <div className="mono" style={{ fontSize: 9.8, fontWeight: 700, color: 'var(--muted)', marginBottom: 4 }}>
              HOME CITY (MANUAL SELECTION): {profile.homeCity}, {profile.homeCountry}
            </div>
            <input
              value={citySearch}
              onChange={(e) => setCitySearch(e.target.value)}
              placeholder="Switch home city (Pune, Mumbai, Bengaluru, Tokyo, London, New York...)"
              style={{
                width: '100%',
                padding: '6px 9px',
                borderRadius: 7,
                border: '1px solid var(--hairline)',
                background: 'rgba(255,255,255,0.85)',
                fontSize: 11.5,
                marginBottom: 5,
              }}
            />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {filteredCities.map((c) => {
                const active = c.name === profile.homeCity;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className="tactile-btn"
                    onClick={() => {
                      void handleUpdateProfile({
                        homeCity: c.name,
                        homeCountry: c.country,
                        homeLat: c.lat,
                        homeLon: c.lon,
                      });
                      onFlyToSpot({ name: c.name, country: c.country, lat: c.lat, lon: c.lon, openRightPanel: false });
                    }}
                    style={{
                      padding: '3px 7px',
                      borderRadius: 6,
                      fontSize: 10.5,
                      background: active ? 'rgba(0, 210, 235, 0.2)' : 'rgba(255,255,255,0.75)',
                      color: active ? 'var(--cyan-electric)' : 'var(--ink)',
                    }}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span className="mono" style={{ fontSize: 9.8, fontWeight: 700, color: 'var(--muted)' }}>
                INTEREST GRAPH ({profile.interests.length} ACTIVE)
              </span>
              <button
                type="button"
                className="tactile-btn mono"
                onClick={() => void handleFeedback({ action: 'reset' })}
                style={{ padding: '2px 7px', borderRadius: 6, fontSize: 9.5, color: 'var(--orange-highlighter)' }}
              >
                <RotateCcw size={10} /> Reset Learning
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {ALL_INTERESTS.map((topic) => {
                const active = profile.interests.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    className="tactile-btn"
                    onClick={() => handleToggleInterest(topic)}
                    style={{
                      padding: '3px 7px',
                      borderRadius: 6,
                      fontSize: 10.5,
                      fontWeight: active ? 700 : 500,
                      background: active ? 'rgba(163, 255, 18, 0.2)' : 'rgba(255,255,255,0.72)',
                      borderColor: active ? 'rgba(124, 210, 0, 0.5)' : 'var(--hairline)',
                      color: active ? 'var(--lime-neon)' : 'var(--muted)',
                    }}
                  >
                    {active ? '✓ ' : '+ '}
                    {topic}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Body */}
      <div className="hud-scroll" style={{ flex: 1, padding: '12px 13px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {loading && (
          <div className="mono" style={{ padding: 14, textAlign: 'center', fontSize: 11, color: 'var(--tiffany-blue)' }}>
            Syncing personalized world feeds…
          </div>
        )}

        {/* TAB 1: MY DAY BRIEFING */}
        {!loading && tab === 'my-day' && myDay && (
          <>
            {/* Visible Date-Bound + Event Category Filter Bar directly inside My Day */}
            <div className="spotlight-card" style={{ padding: '8px 10px', borderRadius: 10, background: 'rgba(255,252,246,0.84)', display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
                <span className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--tiffany-blue)' }}>
                  DATE BOUND (LATEST / NEAR FUTURE)
                </span>
                <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                  {(
                    [
                      { d: 7, label: 'Next 7d' },
                      { d: 30, label: 'Next 30d' },
                      { d: 60, label: 'Next 60d' },
                      { d: 90, label: 'Next 90d' },
                      { d: 365, label: 'All 12M' },
                    ] as const
                  ).map((w) => (
                    <button
                      key={w.d}
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => setWindowDays(w.d)}
                      style={{
                        padding: '2.5px 6px',
                        borderRadius: 6,
                        fontSize: 9.2,
                        fontWeight: windowDays === w.d ? 700 : 500,
                        background: windowDays === w.d ? 'rgba(0, 210, 235, 0.22)' : 'rgba(255,255,255,0.72)',
                        color: windowDays === w.d ? 'var(--cyan-electric)' : 'var(--body)',
                      }}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
                <span className="mono" style={{ fontSize: 9.2, fontWeight: 700, color: 'var(--muted)', marginRight: 2 }}>
                  INTERESTS:
                </span>
                {(
                  [
                    { id: 'All', label: 'All' },
                    { id: 'Cycling', label: '🚴 Cycling' },
                    { id: 'Running', label: '🏃 Running' },
                    { id: 'Movies', label: '🎬 Movies' },
                    { id: 'Memes', label: '🐸 Memes' },
                    { id: 'Trekking', label: '🥾 Trekking' },
                    { id: 'Cafes & Food', label: '☕ Cafes & Food' },
                    { id: 'Music', label: '🎵 Music' },
                    { id: 'Comedy', label: '🎭 Comedy' },
                    { id: 'Sports', label: '🏆 Sports' },
                    { id: 'Workshops', label: '🎨 Workshops' },
                  ] as const
                ).map((cat) => {
                  const active =
                    cat.id === 'All'
                      ? selectedInterestsFilter.length === 0
                      : selectedInterestsFilter.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => toggleInterestFilter(cat.id)}
                      style={{
                        padding: '3px 7px',
                        borderRadius: 6,
                        fontSize: 9.5,
                        fontWeight: active ? 700 : 500,
                        background: active ? 'rgba(10, 186, 181, 0.24)' : 'rgba(255,255,255,0.72)',
                        borderColor: active ? 'rgba(10, 186, 181, 0.6)' : 'var(--hairline)',
                        color: active ? 'var(--tiffany-blue)' : 'var(--ink)',
                      }}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="card-orange spotlight-card" style={{ padding: 11, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--orange-highlighter)' }}>
                  <Sun size={11} /> MY DAY · {myDay.weatherSummary.city.toUpperCase()}
                </span>
                {onSpeak && (
                  <button
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => {
                      const summary = `Good day ${myDay.profile.name}. In ${myDay.weatherSummary.city}: ${myDay.weatherSummary.travelCondition} Top stories: ${myDay.newsStories.map((n) => n.title).join('. ')}. Recommended weekend pick: ${myDay.weekendRecommendation?.name ?? 'explore local trails'}.`;
                      onSpeak(summary, `My Day · ${myDay.weatherSummary.city}`);
                    }}
                    style={{ padding: '4px 8px', borderRadius: 7, fontSize: 10 }}
                  >
                    <Volume2 size={11} /> Narrate
                  </button>
                )}
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)', marginTop: 4 }}>
                {myDay.weatherSummary.tempC !== null
                  ? `${Math.round(myDay.weatherSummary.tempC)}°C Today · High ${myDay.weatherSummary.maxC ?? '--'}° / Low ${myDay.weatherSummary.minC ?? '--'}°`
                  : `Today around ${myDay.weatherSummary.city}`}
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 11.8, lineHeight: 1.42, color: 'var(--body)' }}>
                {myDay.weatherSummary.travelCondition}
              </p>
              <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)', marginTop: 4 }}>
                {myDay.weatherSummary.source}
              </div>
            </div>

            {/* Matching News Stories */}
            {myDay.newsStories.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--cyan-electric)' }}>
                    {selectedInterestsFilter.length > 0
                      ? `NEWS MATCHING ${selectedInterestsFilter.join(', ').toUpperCase()}`
                      : '3 STORIES MATCHING YOUR INTERESTS'}
                  </span>
                  <button type="button" className="tactile-btn mono" onClick={() => setTab('for-you')} style={{ padding: '2px 7px', borderRadius: 6, fontSize: 9.5 }}>
                    Full Feed →
                  </button>
                </div>
                {myDay.newsStories.map((n) => (
                  <div key={n.id} className="card-cyan spotlight-card" style={{ padding: '9px 10px', borderRadius: 10, borderWidth: 1, borderStyle: 'solid' }}>
                    <a
                      href={n.url}
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontSize: 12.8, fontWeight: 700, color: 'var(--ink)', textDecoration: 'none', lineHeight: 1.35, display: 'block' }}
                    >
                      {n.title}
                    </a>
                    <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)', marginTop: 4 }}>
                      {n.domain} · {n.tags.slice(0, 2).join(' · ')} · {n.relevanceScore}% match
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Trending Memes / Movie Hype */}
            {myDay.trendingTopics.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--orange-highlighter)' }}>
                    LIVE MEMES & BUZZ · KNOWYOURMEME / CINEMA
                  </span>
                  <button type="button" className="tactile-btn mono" onClick={() => setTab('culture-pulse')} style={{ padding: '2px 7px', borderRadius: 6, fontSize: 9.5 }}>
                    Explore All →
                  </button>
                </div>
                {myDay.trendingTopics.map((cp) => (
                  <a
                    key={cp.id}
                    href={cp.bookingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="card-orange spotlight-card"
                    style={{ padding: '9px 10px', borderRadius: 10, borderWidth: 1, borderStyle: 'solid', textDecoration: 'none', display: 'block' }}
                  >
                    <div className="mono" style={{ fontSize: 9, fontWeight: 700, color: 'var(--orange-highlighter)' }}>
                      {cp.verificationStatus} · {cp.dateLabel}
                    </div>
                    <div style={{ fontSize: 12.8, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>{cp.title}</div>
                    <p style={{ margin: '3px 0 0', fontSize: 11.2, color: 'var(--body)', lineHeight: 1.38 }}>{cp.summary}</p>
                  </a>
                ))}
              </div>
            )}

            {/* Filtered Nearby Live Events + Cafes/Trails */}
            {(myDay.nearbyEvents.length > 0 || myDay.cafesAndPlaces.length > 0) && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 6 }}>
                <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--lime-neon)' }}>
                  {selectedInterestsFilter.length > 0
                    ? `${selectedInterestsFilter.join(' · ').toUpperCase()} AROUND ${myDay.profile.homeCity.toUpperCase()}`
                    : `LIVE EVENTS, RUNS & PLACES AROUND ${myDay.profile.homeCity.toUpperCase()}`}
                </span>
                {[...myDay.nearbyEvents, ...myDay.cafesAndPlaces].map((item, idx) => {
                  const title = 'title' in item ? item.title : item.name;
                  const extUrl = 'bookingUrl' in item ? item.bookingUrl : undefined;
                  return (
                    <div
                      key={`${item.id}-${idx}`}
                      className="spotlight-card"
                      style={{ padding: '8px 10px', borderRadius: 9, background: 'rgba(255,252,246,0.82)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 12.2, fontWeight: 700, color: 'var(--ink)' }}>{title}</div>
                        <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)', marginTop: 2 }}>
                          {'priceLabel' in item ? `${item.priceLabel} · ${item.dateLabel} · ` : `${item.category} · `}
                          {item.straightLineKm} km line / ~{item.roadDistanceKm} km road ({formatTravelDuration(item.travelTimeMin)})
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                        {extUrl && (
                          <a
                            href={extUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="tactile-btn mono"
                            style={{ padding: '4px 7px', borderRadius: 7, fontSize: 9.8, textDecoration: 'none', color: 'var(--tiffany-blue)' }}
                          >
                            <ExternalLink size={10} /> Open
                          </a>
                        )}
                        <button
                          type="button"
                          className="tactile-btn mono"
                          onClick={() =>
                            onFlyToSpot({
                              name: title,
                              country: item.country,
                              lat: item.lat,
                              lon: item.lon,
                              summary: item.summary,
                            })
                          }
                          style={{ padding: '4px 7px', borderRadius: 7, fontSize: 9.8 }}
                        >
                          <MapPin size={10} /> Globe
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 1 Weekend Pick */}
            {myDay.weekendRecommendation && (
              <div className="card-lime spotlight-card" style={{ padding: 11, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--lime-neon)' }}>
                    THIS WEEKEND&apos;S PICK
                  </span>
                  <span className="mono" style={{ fontSize: 10, color: 'var(--ink)' }}>
                    ~{myDay.weekendRecommendation.roadDistanceKm} km road · {myDay.weekendRecommendation.trekDifficulty}
                  </span>
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--ink)', marginTop: 3 }}>
                  {myDay.weekendRecommendation.name}
                </div>
                <p style={{ margin: '4px 0 8px', fontSize: 11.5, color: 'var(--body)', lineHeight: 1.4 }}>
                  {myDay.weekendRecommendation.summary}
                </p>
                <button
                  type="button"
                  className="tactile-btn"
                  onClick={() => {
                    setTab('weekend');
                    void handleBuildItinerary(myDay.weekendRecommendation!);
                  }}
                  style={{ width: '100%', justifyContent: 'center', padding: '6px 10px', borderRadius: 8, fontSize: 11.5, fontWeight: 700, color: 'var(--lime-neon)' }}
                >
                  <Compass size={13} /> Build My Weekend Itinerary →
                </button>
              </div>
            )}
          </>
        )}

        {/* TAB 2: FOR YOU (Personalized News with More/Less/Save/Hide/Share & Why Am I Seeing This) */}
        {!loading && tab === 'for-you' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 2px' }}>
              <span className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>
                PERSONALIZED ENGINE · {profile?.homeCity?.toUpperCase()} + {profile?.interests.length ?? 0} INTERESTS
              </span>
              <button
                type="button"
                className="tactile-btn mono"
                onClick={() => void handleFeedback({ action: 'reset' })}
                style={{ padding: '3px 7px', borderRadius: 6, fontSize: 9.5 }}
              >
                <RotateCcw size={10} /> Reset
              </button>
            </div>

            {forYouItems.map((item) => (
              <div key={item.id} className="card-cyan spotlight-card" style={{ padding: '10px 11px', borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <span className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--cyan-electric)' }}>
                    {item.domain} · {item.provider}
                  </span>
                  <button
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => setWhyOpenId((prev) => (prev === item.id ? null : item.id))}
                    style={{ padding: '2px 6px', borderRadius: 6, fontSize: 9.2, color: 'var(--tiffany-blue)' }}
                  >
                    <HelpCircle size={10} /> {item.relevanceScore}% · Why?
                  </button>
                </div>

                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink)', textDecoration: 'none', lineHeight: 1.38, display: 'block' }}
                >
                  {item.title}
                </a>

                {whyOpenId === item.id && (
                  <div
                    className="mono"
                    style={{
                      marginTop: 6,
                      padding: '6px 8px',
                      borderRadius: 7,
                      background: 'rgba(255,255,255,0.75)',
                      border: '1px solid var(--hairline)',
                      fontSize: 9.8,
                      color: 'var(--body)',
                    }}
                  >
                    <strong>Why am I seeing this?</strong> {item.whySeeingThis.join(' · ')}
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
                  <button
                    type="button"
                    className="tactile-btn mono"
                    onClick={() =>
                      void handleFeedback({
                        action: 'more',
                        itemId: item.id,
                        kind: 'news',
                        title: item.title,
                        domain: item.domain,
                        tags: item.tags,
                      })
                    }
                    style={{ padding: '3px 7px', borderRadius: 6, fontSize: 9.8, color: 'var(--lime-neon)' }}
                  >
                    <ThumbsUp size={10} /> More like this
                  </button>
                  <button
                    type="button"
                    className="tactile-btn mono"
                    onClick={() =>
                      void handleFeedback({
                        action: 'less',
                        itemId: item.id,
                        kind: 'news',
                        title: item.title,
                        domain: item.domain,
                        tags: item.tags,
                      })
                    }
                    style={{ padding: '3px 7px', borderRadius: 6, fontSize: 9.8, color: 'var(--orange-highlighter)' }}
                  >
                    <ThumbsDown size={10} /> Less like this
                  </button>
                  <button
                    type="button"
                    className="tactile-btn mono"
                    onClick={() =>
                      void handleFeedback({
                        action: 'save',
                        itemId: item.id,
                        kind: 'news',
                        title: item.title,
                        url: item.url,
                        domain: item.domain,
                        tags: item.tags,
                      })
                    }
                    style={{ padding: '3px 7px', borderRadius: 6, fontSize: 9.8 }}
                  >
                    {item.saved ? <Check size={10} /> : <Bookmark size={10} />} {item.saved ? 'Saved' : 'Save'}
                  </button>
                  <button
                    type="button"
                    className="tactile-btn mono"
                    onClick={() =>
                      void handleFeedback({
                        action: 'hide_source',
                        itemId: item.id,
                        kind: 'news',
                        title: item.title,
                        domain: item.domain,
                        tags: item.tags,
                      })
                    }
                    style={{ padding: '3px 7px', borderRadius: 6, fontSize: 9.8 }}
                  >
                    <EyeOff size={10} /> Hide source
                  </button>
                  <button
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => {
                      void navigator.clipboard?.writeText(`${item.title} — ${item.url}`);
                      showToast('Article link copied to share');
                    }}
                    style={{ padding: '3px 7px', borderRadius: 6, fontSize: 9.8 }}
                  >
                    <Share2 size={10} /> Share
                  </button>
                </div>
              </div>
            ))}
          </>
        )}

        {/* TAB 3: CULTURE PULSE (Filtered Live Feeds: IndiaRunning, Movies, KnowYourMeme, District, BookMyShow) */}
        {!loading && tab === 'culture-pulse' && (
          <>
            <div className="card-tiffany spotlight-card" style={{ padding: 9, borderRadius: 11, borderWidth: 1, borderStyle: 'solid', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                <input
                  value={cultureQuery}
                  onChange={(e) => setCultureQuery(e.target.value)}
                  placeholder="Filter events: Doomsday, 5K, 10K, Comedy, Alan Walker, Pune..."
                  style={{
                    flex: 1,
                    padding: '6px 9px',
                    borderRadius: 7,
                    border: '1px solid var(--hairline-strong)',
                    background: 'rgba(255,255,255,0.88)',
                    fontSize: 11.8,
                    color: 'var(--ink)',
                  }}
                />
                {(cultureCat !== 'All' || cultureSource !== 'all' || cultureCityScope !== 'all' || selectedInterestsFilter.length > 0 || windowDays !== 60 || cultureQuery) && (
                  <button
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => {
                      setCultureCat('All');
                      setCultureSource('all');
                      setCultureCityScope('all');
                      setSelectedInterestsFilter([]);
                      setWindowDays(60);
                      setCultureQuery('');
                    }}
                    style={{ padding: '5px 8px', borderRadius: 7, fontSize: 9.5, color: 'var(--orange-highlighter)' }}
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* Date Window + Scope + Source Provider Filter */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
                {(
                  [
                    { d: 7, label: '7d' },
                    { d: 30, label: '30d' },
                    { d: 60, label: '60d' },
                    { d: 90, label: '90d' },
                    { d: 365, label: '12M' },
                  ] as const
                ).map((w) => (
                  <button
                    key={w.d}
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => setWindowDays(w.d)}
                    style={{
                      padding: '3px 6px',
                      borderRadius: 6,
                      fontSize: 9.2,
                      fontWeight: 700,
                      background: windowDays === w.d ? 'rgba(163, 255, 18, 0.24)' : 'rgba(255,255,255,0.72)',
                      color: windowDays === w.d ? 'var(--lime-neon)' : 'var(--ink)',
                    }}
                  >
                    {w.label}
                  </button>
                ))}
                {(['all', 'near-city'] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => setCultureCityScope(sc)}
                    style={{
                      padding: '3px 7px',
                      borderRadius: 6,
                      fontSize: 9.4,
                      fontWeight: 700,
                      background: cultureCityScope === sc ? 'rgba(255, 115, 0, 0.2)' : 'rgba(255,255,255,0.72)',
                      color: cultureCityScope === sc ? 'var(--orange-highlighter)' : 'var(--ink)',
                    }}
                  >
                    {sc === 'near-city' ? `📍 Near ${profile?.homeCity ?? 'City'}` : '🌏 Pan-India & Global'}
                  </button>
                ))}

                {(cultureSources.length > 0
                  ? cultureSources
                  : [
                      { id: 'all', label: 'All Sources' },
                      { id: 'indiarunning', label: 'IndiaRunning' },
                      { id: 'movies', label: 'Movies / Buzz' },
                      { id: 'district', label: 'District.in' },
                      { id: 'bookmyshow', label: 'BookMyShow' },
                      { id: 'knowyourmeme', label: 'KnowYourMeme' },
                    ]
                ).map((src) => (
                  <button
                    key={src.id}
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => setCultureSource(src.id)}
                    style={{
                      padding: '3px 7px',
                      borderRadius: 6,
                      fontSize: 9.4,
                      background: cultureSource === src.id ? 'rgba(0, 210, 235, 0.22)' : 'rgba(255,255,255,0.68)',
                      color: cultureSource === src.id ? 'var(--cyan-electric)' : 'var(--body)',
                    }}
                  >
                    {src.label}
                  </button>
                ))}
              </div>

              {/* Category / Interest Filter Chips */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {(cultureCategories.length > 0
                  ? cultureCategories
                  : ['All', 'Cycling', 'Running', 'Trekking', 'Movies & Cinema', 'Internet Culture', 'Food & Cafes', 'Music', 'Comedy', 'Sports', 'Festivals', 'Workshops', 'Community']
                ).map((cat) => {
                  const active = cultureCat === cat;
                  const label =
                    cat === 'Internet Culture'
                      ? '🐸 Memes (KnowYourMeme)'
                      : cat === 'Running'
                        ? '🏃 Running (IndiaRunning)'
                        : cat === 'Cycling'
                          ? '🚴 Cycling'
                          : cat === 'Trekking'
                            ? '🥾 Trekking'
                            : cat === 'Movies & Cinema'
                              ? '🎬 Upcoming Movies'
                              : cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => setCultureCat(cat)}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 7,
                        fontSize: 9.6,
                        fontWeight: active ? 700 : 500,
                        background: active ? 'rgba(10, 186, 181, 0.24)' : 'rgba(255,252,246,0.78)',
                        color: active ? 'var(--tiffany-blue)' : 'var(--ink)',
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>
                Showing {cultureItems.length} live result{cultureItems.length === 1 ? '' : 's'}
                {cultureCityScope === 'near-city' ? ` near ${profile?.homeCity ?? 'Home'}` : ''}
              </div>
            </div>

            {cultureItems.length === 0 ? (
              <div className="spotlight-card" style={{ padding: 16, textAlign: 'center', fontSize: 12, color: 'var(--muted)' }}>
                No events matched those active filters — try switching scope to <strong>Pan-India &amp; Global</strong> or clicking Reset.
              </div>
            ) : (
              cultureItems.map((cp) => {
                const isMeme = cp.verificationStatus === 'KNOWYOURMEME LIVE' || cp.verificationStatus === 'SOCIAL TREND';
                const isRun = cp.verificationStatus === 'INDIARUNNING LIVE';
                const isMovie = cp.verificationStatus === 'DISTRICT MOVIES LIVE' || cp.verificationStatus === 'GEN-Z MOVIE BUZZ';
                const ctaText = isMeme
                  ? 'Open on KnowYourMeme'
                  : isRun
                    ? 'Register on IndiaRunning'
                    : isMovie
                      ? 'View Release / Tickets'
                      : cp.verificationStatus === 'DISTRICT LIVE'
                        ? 'Book on District.in'
                        : 'Open Ticket / Redirect';
                const cardClass = isMeme
                  ? 'card-orange'
                  : isRun
                    ? 'card-lime'
                    : isMovie
                      ? 'card-cyan'
                      : 'card-tiffany';
                return (
                  <div
                    key={cp.id}
                    className={`${cardClass} spotlight-card`}
                    style={{ padding: '10px 11px', borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <span
                        className="mono"
                        style={{
                          fontSize: 9.2,
                          fontWeight: 700,
                          color: isMeme
                            ? 'var(--orange-highlighter)'
                            : isRun
                              ? 'var(--lime-neon)'
                              : isMovie
                                ? 'var(--cyan-electric)'
                                : 'var(--tiffany-blue)',
                        }}
                      >
                        {isMeme ? <Flame size={10} /> : <Sparkles size={10} />} {cp.verificationStatus} · {cp.category.toUpperCase()}
                      </span>
                      <span className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>
                        {cp.city} · {cp.priceLabel}
                      </span>
                    </div>

                  {cp.image && (
                    <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--hairline)', marginBottom: 7 }}>
                      <img
                        src={cp.image}
                        alt={cp.title}
                        loading="lazy"
                        onError={(e) => {
                          if (e.currentTarget.parentElement) {
                            e.currentTarget.parentElement.style.display = 'none';
                          }
                        }}
                        style={{ width: '100%', maxHeight: 150, objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                  )}

                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--ink)' }}>{cp.title}</div>
                  <div className="mono" style={{ fontSize: 10, color: 'var(--body)', marginTop: 3 }}>
                    {cp.venue} · {cp.dateLabel}
                  </div>
                  <p style={{ margin: '5px 0', fontSize: 11.8, lineHeight: 1.42, color: 'var(--body)' }}>
                    {cp.summary}
                  </p>
                  <div
                    style={{
                      padding: '5px 8px',
                      borderRadius: 7,
                      background: 'rgba(255,255,255,0.68)',
                      border: '1px solid var(--hairline)',
                      fontSize: 10.6,
                      color: 'var(--muted)',
                      marginBottom: 7,
                    }}
                  >
                    <Info size={10} /> {cp.originNote} · <em>{cp.ticketStatus}</em>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    <a
                      href={cp.bookingUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => void handleEventEngage(cp.id, 'track_click')}
                      className="tactile-btn mono"
                      style={{
                        padding: '4px 9px',
                        borderRadius: 7,
                        fontSize: 10,
                        fontWeight: 700,
                        textDecoration: 'none',
                        background: isMeme ? 'rgba(255, 115, 0, 0.16)' : 'rgba(10, 186, 181, 0.18)',
                        color: isMeme ? 'var(--orange-highlighter)' : 'var(--tiffany-blue)',
                      }}
                    >
                      <ExternalLink size={10} /> {ctaText}
                    </a>
                    {!isMeme && (
                      <>
                        <button
                          type="button"
                          className="tactile-btn mono"
                          onClick={() => void handleEventEngage(cp.id, 'interested')}
                          style={{
                            padding: '4px 7px',
                            borderRadius: 7,
                            fontSize: 9.8,
                            background: cp.isInterested ? 'rgba(163, 255, 18, 0.24)' : undefined,
                            color: cp.isInterested ? 'var(--lime-neon)' : 'var(--ink)',
                          }}
                        >
                          ★ Interested{cp.interestedCount ? ` (${cp.interestedCount})` : ''}
                        </button>
                        <button
                          type="button"
                          className="tactile-btn mono"
                          onClick={() => void handleEventEngage(cp.id, 'going')}
                          style={{
                            padding: '4px 7px',
                            borderRadius: 7,
                            fontSize: 9.8,
                            background: cp.isGoing ? 'rgba(0, 210, 235, 0.22)' : undefined,
                            color: cp.isGoing ? 'var(--cyan-electric)' : 'var(--ink)',
                          }}
                        >
                          ✓ Going{cp.goingCount ? ` (${cp.goingCount})` : ''}
                        </button>
                        <button
                          type="button"
                          className="tactile-btn mono"
                          onClick={() =>
                            downloadEventIcs({
                              title: cp.title,
                              venue: cp.venue,
                              city: cp.city,
                              dateLabel: cp.dateLabel,
                              summary: cp.summary,
                              url: cp.bookingUrl,
                            })
                          }
                          style={{ padding: '4px 7px', borderRadius: 7, fontSize: 9.8 }}
                          title="Save to Calendar (.ics)"
                        >
                          <CalendarPlus size={10} /> Cal
                        </button>
                        <button
                          type="button"
                          className="tactile-btn mono"
                          onClick={() =>
                            onFlyToSpot({
                              name: cp.title,
                              country: cp.country,
                              lat: cp.lat,
                              lon: cp.lon,
                              summary: `${cp.venue} · ${cp.summary}`,
                            })
                          }
                          style={{ padding: '4px 8px', borderRadius: 7, fontSize: 10, color: 'var(--cyan-electric)' }}
                        >
                          <MapPin size={10} /> Globe
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => {
                        void navigator.clipboard?.writeText(`Join me at ${cp.title} (${cp.venue}, ${cp.dateLabel}) — ${cp.bookingUrl}`);
                        showToast('Invite link copied!');
                      }}
                      style={{ padding: '4px 7px', borderRadius: 7, fontSize: 9.8 }}
                    >
                      <Share2 size={10} /> Invite
                    </button>
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() =>
                        void handleFeedback({
                          action: 'save',
                          itemId: cp.id,
                          kind: 'culture',
                          title: cp.title,
                          subtitle: `${cp.venue} · ${cp.dateLabel}`,
                          city: cp.city,
                          country: cp.country,
                          lat: cp.lat,
                          lon: cp.lon,
                          url: cp.bookingUrl,
                          tags: cp.tags,
                          domain: cp.sourceAttribution,
                        })
                      }
                      style={{ padding: '4px 8px', borderRadius: 7, fontSize: 10 }}
                    >
                      <Bookmark size={10} /> Save
                    </button>
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => void handleEventEngage(cp.id, 'report', { reason: 'Flagged by user for detail verification' })}
                      style={{ padding: '4px 7px', borderRadius: 7, fontSize: 9.6, color: 'var(--muted)' }}
                      title="Report incorrect details"
                    >
                      <Flag size={10} />
                    </button>
                    {cp.publicInstagramHandle && (
                      <a
                        href={`https://instagram.com/${cp.publicInstagramHandle.replace(/^@+/, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="tactile-btn mono"
                        style={{
                          padding: '4px 8px',
                          borderRadius: 7,
                          fontSize: 9.8,
                          fontWeight: 700,
                          textDecoration: 'none',
                          background: 'rgba(255, 115, 0, 0.14)',
                          color: 'var(--orange-highlighter)',
                        }}
                      >
                        📷 {cp.publicInstagramHandle}
                      </a>
                    )}
                  </div>
                </div>
              );
            }))}
          </>
        )}

        {/* TAB 4: AROUND YOU (Universal Radius + Straight-line vs Road Distance) */}
        {!loading && tab === 'around-you' && (
          <>
            <div className="card-lime spotlight-card" style={{ padding: 10, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
              <div className="mono" style={{ fontSize: 9.8, fontWeight: 700, color: 'var(--lime-neon)', marginBottom: 6 }}>
                RADIUS FROM {profile?.homeCity?.toUpperCase() ?? 'HOME'} (STRAIGHT-LINE & ROAD ESTIMATE)
              </div>
              <input
                value={aroundQuery}
                onChange={(e) => setAroundQuery(e.target.value)}
                placeholder="Search nearby runs, cafes, forts, viewpoints..."
                style={{
                  width: '100%',
                  padding: '6px 9px',
                  borderRadius: 7,
                  border: '1px solid var(--hairline-strong)',
                  background: 'rgba(255,255,255,0.88)',
                  fontSize: 11.5,
                  color: 'var(--ink)',
                  marginBottom: 7,
                }}
              />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 7 }}>
                {RADIUS_OPTIONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => setAroundRadius(r)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: 7,
                      fontSize: 10.2,
                      fontWeight: 700,
                      background: aroundRadius === r ? 'rgba(163, 255, 18, 0.25)' : 'rgba(255,255,255,0.72)',
                      color: aroundRadius === r ? 'var(--lime-neon)' : 'var(--ink)',
                    }}
                  >
                    {r} km
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {(aroundCategories.length > 0
                  ? aroundCategories
                  : ['All', 'Cafes & Restaurants', 'Workshops', 'Running Events', 'Bike Rides', 'Trekking', 'Camping', 'Music & Concerts', 'Weekend Getaways']
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => setAroundCat(cat)}
                    style={{
                      padding: '3px 7px',
                      borderRadius: 6,
                      fontSize: 9.5,
                      background: aroundCat === cat ? 'rgba(0, 210, 235, 0.2)' : 'rgba(255,255,255,0.68)',
                      color: aroundCat === cat ? 'var(--cyan-electric)' : 'var(--body)',
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {aroundItems.length === 0 ? (
              <div className="spotlight-card" style={{ padding: 14, textAlign: 'center', fontSize: 12, color: 'var(--muted)' }}>
                No spots matched within {aroundRadius} km — try expanding to 200 km or 300 km!
              </div>
            ) : (
              aroundItems.map((spot) => (
                <div key={spot.id} className="spotlight-card" style={{ padding: '10px 11px', borderRadius: 10, background: 'rgba(255,252,246,0.86)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span className="mono" style={{ fontSize: 9.2, fontWeight: 700, color: 'var(--tiffany-blue)' }}>
                      {spot.category.toUpperCase()}
                    </span>
                    <span className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--orange-highlighter)' }}>
                      {spot.straightLineKm} km line · ~{spot.roadDistanceKm} km road ({formatTravelDuration(spot.travelTimeMin)})
                    </span>
                  </div>
                  <div style={{ fontSize: 13.8, fontWeight: 700, color: 'var(--ink)', marginTop: 3 }}>{spot.name}</div>
                  <p style={{ margin: '4px 0 6px', fontSize: 11.5, color: 'var(--body)', lineHeight: 1.4 }}>{spot.summary}</p>
                  <div className="mono" style={{ fontSize: 9.5, color: 'var(--muted)', marginBottom: 6 }}>
                    {spot.bestTime} · {spot.costHint} · {spot.source}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {spot.bookingUrl && (
                      <a
                        href={spot.bookingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="tactile-btn mono"
                        style={{ padding: '4px 8px', borderRadius: 7, fontSize: 10, textDecoration: 'none', color: 'var(--lime-neon)', fontWeight: 700 }}
                      >
                        <ExternalLink size={10} /> Open / Register
                      </a>
                    )}
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() =>
                        onFlyToSpot({
                          name: spot.name,
                          country: spot.country,
                          lat: spot.lat,
                          lon: spot.lon,
                          summary: spot.summary,
                        })
                      }
                      style={{ padding: '4px 8px', borderRadius: 7, fontSize: 10, color: 'var(--cyan-electric)' }}
                    >
                      <MapPin size={10} /> Inspect on Globe
                    </button>
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() =>
                        void handleFeedback({
                          action: 'save',
                          itemId: spot.id,
                          kind: 'around-you',
                          title: spot.name,
                          subtitle: `${spot.roadDistanceKm} km road · ${spot.costHint}`,
                          city: spot.city,
                          country: spot.country,
                          lat: spot.lat,
                          lon: spot.lon,
                          tags: spot.tags,
                          domain: spot.source,
                        })
                      }
                      style={{ padding: '4px 8px', borderRadius: 7, fontSize: 10 }}
                    >
                      <Bookmark size={10} /> Save
                    </button>
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {/* TAB 5: WEEKEND GETAWAY PLANNER & BUILD MY WEEKEND ITINERARY */}
        {!loading && tab === 'weekend' && (
          <>
            <div className="card-orange spotlight-card" style={{ padding: 11, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
              <div className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--orange-highlighter)', marginBottom: 6 }}>
                WEEKEND GETAWAY PLANNER · START: {profile?.homeCity?.toUpperCase()}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 7 }}>
                <div>
                  <label className="mono" style={{ fontSize: 9.2, color: 'var(--muted)' }}>MAX RADIUS: {wkRadius} km</label>
                  <input
                    type="range"
                    min={80}
                    max={300}
                    step={20}
                    value={wkRadius}
                    onChange={(e) => setWkRadius(Number(e.target.value))}
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label className="mono" style={{ fontSize: 9.2, color: 'var(--muted)' }}>BUDGET: ₹{wkBudget.toLocaleString()}</label>
                  <input
                    type="range"
                    min={1000}
                    max={10000}
                    step={500}
                    value={wkBudget}
                    onChange={(e) => setWkBudget(Number(e.target.value))}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 }}>
                {([1, 2] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => setWkDuration(d)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: 6,
                      fontSize: 10,
                      background: wkDuration === d ? 'rgba(0, 210, 235, 0.2)' : 'rgba(255,255,255,0.72)',
                      color: wkDuration === d ? 'var(--cyan-electric)' : 'var(--ink)',
                    }}
                  >
                    {d} Day{d > 1 ? 's' : ''}
                  </button>
                ))}
                {(['Bike', 'Car', 'Public Transport'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => setWkStyle(st)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: 6,
                      fontSize: 10,
                      background: wkStyle === st ? 'rgba(255, 115, 0, 0.18)' : 'rgba(255,255,255,0.72)',
                      color: wkStyle === st ? 'var(--orange-highlighter)' : 'var(--ink)',
                    }}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {WEEKEND_INTERESTS.map((int) => {
                  const active = wkInterests.includes(int);
                  return (
                    <button
                      key={int}
                      type="button"
                      className="tactile-btn mono"
                      onClick={() =>
                        setWkInterests((prev) => (prev.includes(int) ? prev.filter((x) => x !== int) : [...prev, int]))
                      }
                      style={{
                        padding: '3px 7px',
                        borderRadius: 6,
                        fontSize: 9.5,
                        background: active ? 'rgba(163, 255, 18, 0.22)' : 'rgba(255,255,255,0.68)',
                        color: active ? 'var(--lime-neon)' : 'var(--muted)',
                      }}
                    >
                      {int}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeItinerary && (
              <div className="card-cyan spotlight-card" style={{ padding: 11, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--cyan-electric)' }}>
                    BUILD MY WEEKEND · {activeItinerary.destinationName.toUpperCase()}
                  </span>
                  <button type="button" className="tactile-btn mono" onClick={() => setActiveItinerary(null)} style={{ padding: '2px 6px', borderRadius: 6, fontSize: 9.5 }}>
                    Close
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 8 }}>
                  {activeItinerary.blocks.map((blk) => (
                    <div
                      key={blk.id}
                      style={{
                        padding: '6px 8px',
                        borderRadius: 8,
                        background: 'rgba(255,255,255,0.82)',
                        border: '1px solid var(--hairline)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 3,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--orange-highlighter)' }}>
                          {blk.day.toUpperCase()} · {blk.slot}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveItinerary((prev) =>
                              prev ? { ...prev, blocks: prev.blocks.filter((b) => b.id !== blk.id) } : null
                            )
                          }
                          style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}
                          title="Remove stop"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                      <input
                        value={blk.activity}
                        onChange={(e) => {
                          const val = e.target.value;
                          setActiveItinerary((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  blocks: prev.blocks.map((b) => (b.id === blk.id ? { ...b, activity: val } : b)),
                                }
                              : null
                          );
                        }}
                        style={{
                          width: '100%',
                          border: 'none',
                          background: 'transparent',
                          fontSize: 11.8,
                          fontWeight: 600,
                          color: 'var(--ink)',
                          outline: 'none',
                        }}
                      />
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 5, marginBottom: 8 }}>
                  <input
                    value={customStopText}
                    onChange={(e) => setCustomStopText(e.target.value)}
                    placeholder="Add custom cafe, viewpoint or detour..."
                    style={{
                      flex: 1,
                      padding: '6px 8px',
                      borderRadius: 7,
                      border: '1px solid var(--hairline)',
                      background: 'rgba(255,255,255,0.88)',
                      fontSize: 11.5,
                    }}
                  />
                  <button
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => {
                      if (!customStopText.trim()) return;
                      setActiveItinerary((prev) =>
                        prev
                          ? {
                              ...prev,
                              blocks: [
                                ...prev.blocks,
                                {
                                  id: `blk-${Date.now()}`,
                                  day: prev.durationDays === 2 ? 'Sunday' : 'Saturday',
                                  slot: 'Custom Stop',
                                  activity: customStopText.trim(),
                                },
                              ],
                            }
                          : null
                      );
                      setCustomStopText('');
                    }}
                    style={{ padding: '5px 8px', borderRadius: 7, fontSize: 10 }}
                  >
                    <Plus size={11} /> Add
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="tactile-btn"
                    onClick={() => void handleSaveTrip()}
                    style={{ flex: 1, justifyContent: 'center', padding: '7px 10px', borderRadius: 8, fontSize: 11.5, fontWeight: 700, background: 'rgba(10, 186, 181, 0.18)', color: 'var(--tiffany-blue)' }}
                  >
                    <Bookmark size={12} /> Save Shareable Trip
                  </button>
                  <button
                    type="button"
                    className="tactile-btn"
                    onClick={() => {
                      const text = `${activeItinerary.destinationName} (${activeItinerary.durationDays}D by ${activeItinerary.travelStyle}):\n` +
                        activeItinerary.blocks.map((b) => `- ${b.day} ${b.slot}: ${b.activity}`).join('\n');
                      void navigator.clipboard?.writeText(text);
                      showToast('Itinerary copied to clipboard!');
                    }}
                    style={{ padding: '7px 10px', borderRadius: 8, fontSize: 11 }}
                  >
                    <Share2 size={12} /> Copy
                  </button>
                </div>
              </div>
            )}

            {weekendDests.map((dest) => (
              <div key={dest.id} className="card-tiffany spotlight-card" style={{ padding: 11, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--tiffany-blue)' }}>
                    ~{dest.roadDistanceKm} KM ROAD ({formatTravelDuration(dest.travelTimeMin)}) · ELEV {dest.elevationM}M
                  </span>
                  <span className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: dest.withinBudget ? 'var(--lime-neon)' : 'var(--orange-highlighter)' }}>
                    EST. ₹{dest.estimatedTotalInr.toLocaleString()} ({wkStyle})
                  </span>
                </div>

                <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--ink)', marginTop: 3 }}>{dest.name}</div>
                <p style={{ margin: '4px 0 6px', fontSize: 11.6, lineHeight: 1.42, color: 'var(--body)' }}>{dest.summary}</p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 7, fontSize: 10.8, color: 'var(--body)' }}>
                  <div style={{ padding: '6px 8px', borderRadius: 7, background: 'rgba(255,255,255,0.68)' }}>
                    <strong>Difficulty & Season:</strong> {dest.trekDifficulty} · {dest.bestSeason}
                  </div>
                  <div style={{ padding: '6px 8px', borderRadius: 7, background: 'rgba(255,255,255,0.68)' }}>
                    <strong>Forecast:</strong>{' '}
                    {dest.forecast?.tempC !== null && dest.forecast
                      ? `${Math.round(dest.forecast.tempC)}°C (Rain ${dest.forecast.rainProbPct}%)`
                      : 'Check radar'}
                  </div>
                </div>

                <div style={{ fontSize: 11, color: 'var(--ink)', marginBottom: 4 }}>
                  <strong>Route & Transport:</strong> {dest.roadRoute} (Fuel/Transit ~₹{dest.estimatedTransportInr})
                </div>
                <div style={{ fontSize: 11, color: 'var(--ink)', marginBottom: 4 }}>
                  <strong>Stay & Cafes:</strong> {dest.campingStay} · {dest.cafesFood.slice(0, 2).join(', ')}
                </div>
                <div className="mono" style={{ fontSize: 9.8, color: '#b45309', marginBottom: 8 }}>
                  ⚠ {dest.safetyWarning}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  <button
                    type="button"
                    className="tactile-btn"
                    onClick={() => void handleBuildItinerary(dest)}
                    style={{ padding: '5px 9px', borderRadius: 7, fontSize: 11, fontWeight: 700, background: 'rgba(0, 210, 235, 0.18)', color: 'var(--cyan-electric)' }}
                  >
                    <Sparkles size={11} /> Build My Weekend
                  </button>
                  <button
                    type="button"
                    className="tactile-btn"
                    onClick={() =>
                      onFlyToSpot({
                        name: dest.name,
                        country: dest.country,
                        lat: dest.lat,
                        lon: dest.lon,
                        summary: dest.summary,
                      })
                    }
                    style={{ padding: '5px 9px', borderRadius: 7, fontSize: 11 }}
                  >
                    <MapPin size={11} /> Fly Globe
                  </button>
                  <a
                    href={dest.bookingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="tactile-btn"
                    style={{ padding: '5px 9px', borderRadius: 7, fontSize: 11, textDecoration: 'none' }}
                  >
                    <ExternalLink size={11} /> Tourism Info
                  </a>
                </div>
              </div>
            ))}
          </>
        )}

        {/* TAB 6: COMMUNITY//PULSE — Share Events, Organizer Studio & Analytics */}
        {!loading && tab === 'community' && (
          <>
            <div className="card-cyan spotlight-card" style={{ padding: 10, borderRadius: 11, borderWidth: 1, borderStyle: 'solid', display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span className="mono" style={{ fontSize: 10.2, fontWeight: 700, color: 'var(--cyan-electric)' }}>
                  <Users size={11} /> COMMUNITY//PULSE · ORGANIZER & USER SUBMISSIONS
                </span>
                <span className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>
                  {communityEvents.length} LIVE LISTINGS
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {(
                  [
                    { id: 'feed', label: 'Community Feed' },
                    { id: 'submit', label: '+ Share / Create Event' },
                    { id: 'analytics', label: 'Organizer Analytics' },
                  ] as const
                ).map((sv) => (
                  <button
                    key={sv.id}
                    type="button"
                    className="tactile-btn mono"
                    onClick={() => setCommSubView(sv.id)}
                    style={{
                      padding: '4px 9px',
                      borderRadius: 7,
                      fontSize: 10.2,
                      fontWeight: commSubView === sv.id ? 700 : 500,
                      background: commSubView === sv.id ? 'rgba(0, 210, 235, 0.22)' : 'rgba(255,255,255,0.75)',
                      color: commSubView === sv.id ? 'var(--cyan-electric)' : 'var(--ink)',
                    }}
                  >
                    {sv.label}
                  </button>
                ))}
              </div>
            </div>

            {commSubView === 'submit' && (
              <div className="spotlight-card" style={{ padding: 11, borderRadius: 11, background: 'rgba(255,252,246,0.9)', display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div className="mono" style={{ fontSize: 9.8, fontWeight: 700, color: 'var(--orange-highlighter)' }}>
                  1. CONTRIBUTION TYPE
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {(
                    [
                      { id: 'organizing', label: "🏢 I'm Organizing" },
                      { id: 'attending', label: "🏃 I'm Attending" },
                      { id: 'discovered', label: '🔍 I Discovered This' },
                    ] as const
                  ).map((ct) => (
                    <button
                      key={ct.id}
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => setCommContribType(ct.id)}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 7,
                        fontSize: 10,
                        fontWeight: 700,
                        background: commContribType === ct.id ? 'rgba(255, 115, 0, 0.18)' : 'rgba(255,255,255,0.75)',
                        color: commContribType === ct.id ? 'var(--orange-highlighter)' : 'var(--ink)',
                      }}
                    >
                      {ct.label}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <input
                    value={commTitle}
                    onChange={(e) => setCommTitle(e.target.value)}
                    placeholder="Event title (e.g., Sunday Pottery Studio)"
                    style={{ gridColumn: '1 / -1', padding: '7px 9px', borderRadius: 7, border: '1px solid var(--hairline-strong)', background: '#fff', fontSize: 12 }}
                  />
                  <select
                    value={commCategory}
                    onChange={(e) => setCommCategory(e.target.value)}
                    style={{ padding: '7px 9px', borderRadius: 7, border: '1px solid var(--hairline-strong)', background: '#fff', fontSize: 11.5 }}
                  >
                    {['Workshops', 'Running', 'Cycling', 'Trekking', 'Music', 'Comedy', 'Food & Cafes', 'Sports', 'Festivals', 'Community'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    value={commPrice}
                    onChange={(e) => setCommPrice(e.target.value)}
                    placeholder="Price (Free / ₹499)"
                    style={{ padding: '7px 9px', borderRadius: 7, border: '1px solid var(--hairline-strong)', background: '#fff', fontSize: 11.5 }}
                  />
                  <input
                    type="date"
                    value={commDate}
                    onChange={(e) => setCommDate(e.target.value)}
                    style={{ padding: '7px 9px', borderRadius: 7, border: '1px solid var(--hairline-strong)', background: '#fff', fontSize: 11.5 }}
                  />
                  <input
                    type="time"
                    value={commTime}
                    onChange={(e) => setCommTime(e.target.value)}
                    style={{ padding: '7px 9px', borderRadius: 7, border: '1px solid var(--hairline-strong)', background: '#fff', fontSize: 11.5 }}
                  />
                  <input
                    value={commCity}
                    onChange={(e) => setCommCity(e.target.value)}
                    placeholder="City (Pune, Mumbai, etc.)"
                    style={{ padding: '7px 9px', borderRadius: 7, border: '1px solid var(--hairline-strong)', background: '#fff', fontSize: 11.5 }}
                  />
                  <input
                    value={commVenue}
                    onChange={(e) => setCommVenue(e.target.value)}
                    placeholder="Venue (auto-geocoded on globe)"
                    style={{ padding: '7px 9px', borderRadius: 7, border: '1px solid var(--hairline-strong)', background: '#fff', fontSize: 11.5 }}
                  />
                  {commContribType === 'organizing' && (
                    <>
                      <input
                        value={commOrgName}
                        onChange={(e) => setCommOrgName(e.target.value)}
                        placeholder="Studio / Organizer Name"
                        style={{ padding: '7px 9px', borderRadius: 7, border: '1px solid var(--hairline-strong)', background: '#fff', fontSize: 11.5 }}
                      />
                      <select
                        value={commTier}
                        onChange={(e) => setCommTier(e.target.value === 'featured' ? 'featured' : 'basic')}
                        style={{ padding: '7px 9px', borderRadius: 7, border: '1px solid var(--hairline-strong)', background: '#fff', fontSize: 11.5 }}
                      >
                        <option value="basic">Free Basic Listing</option>
                        <option value="featured">★ Featured Listing</option>
                      </select>
                    </>
                  )}
                  <input
                    value={commRegUrl}
                    onChange={(e) => setCommRegUrl(e.target.value)}
                    placeholder="Registration / Tickets URL (https://...)"
                    style={{ gridColumn: '1 / -1', padding: '7px 9px', borderRadius: 7, border: '1px solid var(--hairline-strong)', background: '#fff', fontSize: 11.5 }}
                  />
                  <input
                    value={commSourceUrl}
                    onChange={(e) => setCommSourceUrl(e.target.value)}
                    placeholder="Original Source URL (recommended for Discovered / Attending)"
                    style={{ gridColumn: '1 / -1', padding: '7px 9px', borderRadius: 7, border: '1px solid var(--hairline-strong)', background: '#fff', fontSize: 11.5 }}
                  />
                  <div
                    style={{
                      gridColumn: '1 / -1',
                      borderRadius: 9,
                      border: commImageUrl ? '1px solid rgba(10, 186, 181, 0.45)' : '1.5px dashed var(--hairline-strong)',
                      background: commImageUrl ? 'rgba(255, 255, 255, 0.78)' : 'rgba(255, 255, 255, 0.56)',
                      padding: commImageUrl ? '7px 9px' : '11px 10px',
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const dropped = e.dataTransfer.files?.[0];
                      if (dropped) void handlePosterFileSelect(dropped);
                    }}
                  >
                    <input
                      ref={commImageInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const selected = e.target.files?.[0];
                        if (selected) void handlePosterFileSelect(selected);
                        e.target.value = '';
                      }}
                    />
                    {!commImageUrl ? (
                      <button
                        type="button"
                        onClick={() => commImageInputRef.current?.click()}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          background: 'transparent',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <span
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 9,
                            background: 'rgba(0, 210, 235, 0.16)',
                            border: '1px solid rgba(0, 175, 200, 0.45)',
                            color: 'var(--cyan-electric)',
                            display: 'grid',
                            placeItems: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Plus size={18} strokeWidth={2.4} />
                        </span>
                        <span style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>
                            {commImageBusy ? 'Preparing image...' : 'Add Event Poster / Photo (optional)'}
                          </span>
                          <span className="mono" style={{ fontSize: 9.4, color: 'var(--muted)' }}>
                            Tap + to upload from Phone or Laptop · or drag &amp; drop (JPG, PNG, WEBP)
                          </span>
                        </span>
                      </button>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 9 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                          <img
                            src={commImageUrl}
                            alt="Uploaded poster preview"
                            style={{
                              width: 48,
                              height: 48,
                              borderRadius: 7,
                              objectFit: 'cover',
                              border: '1px solid var(--hairline)',
                              flexShrink: 0,
                            }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {commImageName || 'Event poster ready'}
                            </div>
                            <div className="mono" style={{ fontSize: 9.2, color: 'var(--tiffany-blue)' }}>
                              ✓ Image attached &amp; optimized for feed
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                          <button
                            type="button"
                            className="tactile-btn mono"
                            onClick={() => commImageInputRef.current?.click()}
                            style={{ padding: '4px 8px', borderRadius: 6, fontSize: 9.8, color: 'var(--cyan-electric)' }}
                          >
                            <Plus size={10} /> Change
                          </button>
                          <button
                            type="button"
                            className="tactile-btn mono"
                            onClick={() => {
                              setCommImageUrl('');
                              setCommImageName('');
                            }}
                            style={{ padding: '4px 7px', borderRadius: 6, fontSize: 9.8, color: '#b91c1c' }}
                            title="Remove photo"
                          >
                            <Trash2 size={10} /> Remove
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  <div
                    style={{
                      gridColumn: '1 / -1',
                      padding: '7px 9px',
                      borderRadius: 8,
                      border: '1px solid var(--hairline)',
                      background: 'rgba(255,255,255,0.72)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                    }}
                  >
                    <input
                      value={commIgHandle}
                      onChange={(e) => setCommIgHandle(e.target.value)}
                      placeholder="Instagram handle (optional, e.g. @malhar_runs)"
                      style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: '1px solid var(--hairline-strong)', background: '#fff', fontSize: 11.5 }}
                    />
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                        fontSize: 11,
                        fontWeight: 600,
                        color: 'var(--ink)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={commIgPublic}
                        onChange={(e) => setCommIgPublic(e.target.checked)}
                        style={{ accentColor: 'var(--orange-highlighter)', width: 14, height: 14, cursor: 'pointer' }}
                      />
                      <span>Visible to public — let interested people DM you on Instagram</span>
                    </label>
                    <span className="mono" style={{ fontSize: 9.2, color: commIgPublic ? 'var(--tiffany-blue)' : 'var(--muted)' }}>
                      {commIgPublic
                        ? '✓ Public: @handle link will appear on the event card so attendees can connect.'
                        : '🔒 Private (default): handle is hidden from public feeds to protect privacy.'}
                    </span>
                  </div>
                  <textarea
                    value={commDescription}
                    onChange={(e) => setCommDescription(e.target.value)}
                    rows={2}
                    placeholder="Describe the event, route, timing, or what participants need..."
                    style={{ gridColumn: '1 / -1', padding: '7px 9px', borderRadius: 7, border: '1px solid var(--hairline-strong)', background: '#fff', fontSize: 11.5, resize: 'vertical' }}
                  />
                </div>

                {commError && (
                  <div className="mono" style={{ padding: '6px 9px', borderRadius: 7, background: 'rgba(220,38,38,0.12)', color: '#b91c1c', fontSize: 10.5, fontWeight: 700 }}>
                    ⚠ Moderation: {commError}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="tactile-btn" onClick={() => void handlePreviewCommunityEvent()} style={{ flex: 1, justifyContent: 'center', padding: '7px 10px', borderRadius: 8, fontSize: 11.5, fontWeight: 600 }}>
                    Preview &amp; Geocode
                  </button>
                  <button
                    type="button"
                    className="tactile-btn"
                    onClick={() => void handlePublishCommunityEvent()}
                    style={{ flex: 1, justifyContent: 'center', padding: '7px 10px', borderRadius: 8, fontSize: 11.5, fontWeight: 700, background: 'rgba(0, 210, 235, 0.22)', color: 'var(--cyan-electric)' }}
                  >
                    Publish Event
                  </button>
                </div>

                {commPreview && (
                  <div className="card-tiffany spotlight-card" style={{ padding: 9, borderRadius: 9, borderWidth: 1, borderStyle: 'solid' }}>
                    <div className="mono" style={{ fontSize: 9.2, fontWeight: 700, color: 'var(--tiffany-blue)' }}>
                      PREVIEW · {commPreview.geocodedSource} ({commPreview.event.latitude.toFixed(4)}, {commPreview.event.longitude.toFixed(4)})
                    </div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 3 }}>{commPreview.event.title}</div>
                    {commPreview.event.image && (
                      <div style={{ marginTop: 6, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--hairline)' }}>
                        <img
                          src={commPreview.event.image}
                          alt={commPreview.event.title}
                          style={{ width: '100%', maxHeight: 140, objectFit: 'cover', display: 'block' }}
                        />
                      </div>
                    )}
                    <div className="mono" style={{ fontSize: 9.8, color: 'var(--body)', marginTop: 2 }}>
                      {commPreview.event.category} · {commPreview.event.start_date} {commPreview.event.start_time} · {commPreview.event.venue}, {commPreview.event.city} · {commPreview.event.price_label}
                    </div>
                    <div className="mono" style={{ fontSize: 9.5, color: 'var(--orange-highlighter)', marginTop: 3 }}>
                      Badge: {commPreview.event.contribution_type === 'organizing' ? "I'm Organizing" : commPreview.event.contribution_type === 'attending' ? 'Shared by Attendee (Not Organizer)' : 'Community Discovered'}
                      {commPreview.event.public_instagram_handle
                        ? ` · 📷 ${commPreview.event.public_instagram_handle} (Public)`
                        : ' · 🔒 Instagram Private'}
                    </div>
                  </div>
                )}
              </div>
            )}

            {commSubView === 'analytics' && (
              <div className="card-lime spotlight-card" style={{ padding: 11, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
                <div className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--lime-neon)', marginBottom: 7 }}>
                  ORGANIZER &amp; SUBMISSION ANALYTICS
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, marginBottom: 9 }}>
                  {[
                    { k: 'Listings', v: orgAnalytics?.listingsCount ?? 0 },
                    { k: 'Reg Clicks', v: orgAnalytics?.totalClicks ?? 0 },
                    { k: 'Interested', v: orgAnalytics?.totalInterested ?? 0 },
                    { k: 'Going', v: orgAnalytics?.totalGoing ?? 0 },
                  ].map((m) => (
                    <div key={m.k} style={{ padding: '6px 8px', borderRadius: 8, background: 'rgba(255,255,255,0.75)', textAlign: 'center' }}>
                      <div className="mono" style={{ fontSize: 14, fontWeight: 800, color: 'var(--ink)' }}>{m.v}</div>
                      <div className="mono" style={{ fontSize: 9, color: 'var(--muted)' }}>{m.k}</div>
                    </div>
                  ))}
                </div>
                <p style={{ margin: 0, fontSize: 11, color: 'var(--body)', lineHeight: 1.4 }}>
                  Organizers can publish Free Basic or ★ Featured listings, verify venue pins on the globe, track registration click-throughs, and claim community-discovered listings.
                </p>
              </div>
            )}

            {commSubView === 'feed' && (
              <>
                {communityEvents.length === 0 ? (
                  <div className="spotlight-card" style={{ padding: 16, textAlign: 'center', fontSize: 12, color: 'var(--muted)' }}>
                    No community-submitted events yet — click <strong>+ Share / Create Event</strong> above to publish a Pune pottery workshop, local meetup, or running event you&apos;re attending!
                  </div>
                ) : (
                  communityEvents.map((ev) => (
                    <div key={ev.id} className="card-tiffany spotlight-card" style={{ padding: 10, borderRadius: 11, borderWidth: 1, borderStyle: 'solid' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span className="mono" style={{ fontSize: 9.2, fontWeight: 700, color: ev.verification_status === 'verified_organizer' ? 'var(--lime-neon)' : 'var(--tiffany-blue)' }}>
                          {ev.listing_tier === 'featured' ? '★ FEATURED · ' : ''}
                          {ev.contribution_type === 'organizing'
                            ? `ORGANIZER: ${ev.organizer_name || 'HOST'}`
                            : ev.contribution_type === 'attending'
                              ? 'ATTENDEE SHARED (NOT ORGANIZER)'
                              : 'COMMUNITY DISCOVERED'}
                        </span>
                        <span className="mono" style={{ fontSize: 9.5, color: 'var(--muted)' }}>{ev.price_label}</span>
                      </div>
                      <div style={{ fontSize: 14.2, fontWeight: 700, marginTop: 3 }}>{ev.title}</div>
                      {ev.image && (
                        <div style={{ margin: '6px 0 4px', borderRadius: 8, overflow: 'hidden', border: '1px solid var(--hairline)' }}>
                          <img
                            src={ev.image}
                            alt={ev.title}
                            loading="lazy"
                            style={{ width: '100%', maxHeight: 155, objectFit: 'cover', display: 'block' }}
                          />
                        </div>
                      )}
                      <div className="mono" style={{ fontSize: 9.8, color: 'var(--body)', marginTop: 2 }}>
                        {ev.category} · {ev.start_date} {ev.start_time} · {ev.venue}, {ev.city}
                      </div>
                      <p style={{ margin: '4px 0 7px', fontSize: 11.5, color: 'var(--body)', lineHeight: 1.4 }}>{ev.description}</p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        <button type="button" className="tactile-btn mono" onClick={() => void handleEventEngage(ev.id, 'interested')} style={{ padding: '4px 7px', borderRadius: 6, fontSize: 9.8 }}>
                          ★ Interested ({ev.interested_count})
                        </button>
                        <button type="button" className="tactile-btn mono" onClick={() => void handleEventEngage(ev.id, 'going')} style={{ padding: '4px 7px', borderRadius: 6, fontSize: 9.8 }}>
                          ✓ Going ({ev.going_count})
                        </button>
                        <button
                          type="button"
                          className="tactile-btn mono"
                          onClick={() => onFlyToSpot({ name: ev.title, country: ev.country, lat: ev.latitude, lon: ev.longitude, summary: ev.description })}
                          style={{ padding: '4px 7px', borderRadius: 6, fontSize: 9.8, color: 'var(--cyan-electric)' }}
                        >
                          <MapPin size={10} /> Globe
                        </button>
                        <button
                          type="button"
                          className="tactile-btn mono"
                          onClick={() => downloadEventIcs({ title: ev.title, venue: ev.venue, city: ev.city, dateLabel: ev.start_date, summary: ev.description, url: ev.registration_url })}
                          style={{ padding: '4px 7px', borderRadius: 6, fontSize: 9.8 }}
                        >
                          <CalendarPlus size={10} /> Cal
                        </button>
                        {ev.registration_url && (
                          <a
                            href={ev.registration_url}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => void handleEventEngage(ev.id, 'track_click')}
                            className="tactile-btn mono"
                            style={{ padding: '4px 7px', borderRadius: 6, fontSize: 9.8, textDecoration: 'none', color: 'var(--tiffany-blue)' }}
                          >
                            <ExternalLink size={10} /> Register
                          </a>
                        )}
                        {ev.public_instagram_handle && (
                          <a
                            href={`https://instagram.com/${ev.public_instagram_handle.replace(/^@+/, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="tactile-btn mono"
                            style={{
                              padding: '4px 7px',
                              borderRadius: 6,
                              fontSize: 9.8,
                              fontWeight: 700,
                              textDecoration: 'none',
                              background: 'rgba(255, 115, 0, 0.14)',
                              color: 'var(--orange-highlighter)',
                            }}
                          >
                            📷 {ev.public_instagram_handle}
                          </a>
                        )}
                        {ev.contribution_type !== 'organizing' && (
                          <button
                            type="button"
                            className="tactile-btn mono"
                            onClick={() => void handleEventEngage(ev.id, 'claim', { organizerName: profile?.name || 'Verified Host' })}
                            style={{ padding: '4px 7px', borderRadius: 6, fontSize: 9.6, color: 'var(--orange-highlighter)' }}
                          >
                            <ShieldCheck size={10} /> Claim Organizer
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </>
            )}
          </>
        )}

        {/* TAB 7: SAVED PLACES, EVENTS & TRIPS */}
        {!loading && tab === 'saved' && (
          <>
            {savedTrips.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--cyan-electric)' }}>
                  SAVED WEEKEND TRIPS ({savedTrips.length})
                </div>
                {savedTrips.map((tr) => (
                  <div key={tr.id} className="card-cyan spotlight-card" style={{ padding: 10, borderRadius: 10, borderWidth: 1, borderStyle: 'solid' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: 13 }}>{tr.title}</strong>
                      <button type="button" className="tactile-btn mono" onClick={() => void handleDeleteTrip(tr.id)} style={{ padding: '2px 6px', borderRadius: 6, fontSize: 9.5 }}>
                        <Trash2 size={10} />
                      </button>
                    </div>
                    <div className="mono" style={{ fontSize: 9.8, color: 'var(--tiffany-blue)', margin: '3px 0 5px' }}>
                      ~{tr.roadDistanceKm} km road · Est. {tr.estimatedCostLabel}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--body)', display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {tr.blocks.map((b) => (
                        <div key={b.id}>
                          <strong>{b.day} {b.slot}:</strong> {b.activity}
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => onFlyToSpot({ name: tr.destinationName, country: tr.country, lat: tr.lat, lon: tr.lon })}
                      style={{ marginTop: 7, padding: '4px 8px', borderRadius: 6, fontSize: 9.8 }}
                    >
                      <MapPin size={10} /> Fly to {tr.destinationName}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--lime-neon)' }}>
              SAVED PLACES, EVENTS & STORIES ({savedItems.length})
            </div>
            {savedItems.length === 0 ? (
              <div className="spotlight-card" style={{ padding: 14, textAlign: 'center', fontSize: 12, color: 'var(--muted)' }}>
                Save articles, Culture Pulse events, or Around You spots to keep your personal bucket list.
              </div>
            ) : (
              savedItems.map((sv) => (
                <div key={sv.id} className="spotlight-card" style={{ padding: '9px 10px', borderRadius: 9, background: 'rgba(255,252,246,0.85)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span className="mono" style={{ fontSize: 9.2, color: 'var(--tiffany-blue)', fontWeight: 700 }}>
                      {sv.kind.toUpperCase()} {sv.city ? `· ${sv.city}` : ''}
                    </span>
                    <button
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => void handleFeedback({ action: 'unsave', itemId: sv.id })}
                      style={{ padding: '2px 6px', borderRadius: 6, fontSize: 9.5 }}
                    >
                      Remove
                    </button>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink)', marginTop: 2 }}>{sv.title}</div>
                  {sv.subtitle && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{sv.subtitle}</div>}
                  <div style={{ display: 'flex', gap: 5, marginTop: 6 }}>
                    {sv.lat !== undefined && sv.lon !== undefined && (
                      <button
                        type="button"
                        className="tactile-btn mono"
                        onClick={() => onFlyToSpot({ name: sv.title, country: sv.country || 'World', lat: sv.lat!, lon: sv.lon! })}
                        style={{ padding: '3px 7px', borderRadius: 6, fontSize: 9.8, color: 'var(--cyan-electric)' }}
                      >
                        <MapPin size={10} /> Globe
                      </button>
                    )}
                    {sv.url && (
                      <a href={sv.url} target="_blank" rel="noreferrer" className="tactile-btn mono" style={{ padding: '3px 7px', borderRadius: 6, fontSize: 9.8, textDecoration: 'none' }}>
                        <ExternalLink size={10} /> Open
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}

            {hiddenSources.length > 0 && (
              <div style={{ marginTop: 6 }}>
                <div className="mono" style={{ fontSize: 9.8, fontWeight: 700, color: 'var(--muted)', marginBottom: 4 }}>
                  HIDDEN PUBLISHERS ({hiddenSources.length})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {hiddenSources.map((dom) => (
                    <button
                      key={dom}
                      type="button"
                      className="tactile-btn mono"
                      onClick={() => void handleFeedback({ action: 'unhide_source', domain: dom })}
                      style={{ padding: '3px 7px', borderRadius: 6, fontSize: 9.5 }}
                    >
                      Restore {dom} ×
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
