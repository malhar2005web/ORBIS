export interface ZodiacSign {
  id: string;
  name: string;
  symbol: string;
  dates: string;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
}

export interface DailyHoroscope {
  sign: ZodiacSign;
  dayRating: string;
  outlook: string;
  focusTip: string;
  luckyColorName: string;
  luckyColorHex: string;
  luckyNumber: number;
  peakHours: string;
  moonNote: string;
}

export const ZODIAC_SIGNS: ZodiacSign[] = [
  { id: 'aries', name: 'Aries', symbol: '♈', dates: 'Mar 21 – Apr 19', element: 'Fire' },
  { id: 'taurus', name: 'Taurus', symbol: '♉', dates: 'Apr 20 – May 20', element: 'Earth' },
  { id: 'gemini', name: 'Gemini', symbol: '♊', dates: 'May 21 – Jun 20', element: 'Air' },
  { id: 'cancer', name: 'Cancer', symbol: '♋', dates: 'Jun 21 – Jul 22', element: 'Water' },
  { id: 'leo', name: 'Leo', symbol: '♌', dates: 'Jul 23 – Aug 22', element: 'Fire' },
  { id: 'virgo', name: 'Virgo', symbol: '♍', dates: 'Aug 23 – Sep 22', element: 'Earth' },
  { id: 'libra', name: 'Libra', symbol: '♎', dates: 'Sep 23 – Oct 22', element: 'Air' },
  { id: 'scorpio', name: 'Scorpio', symbol: '♏', dates: 'Oct 23 – Nov 21', element: 'Water' },
  { id: 'sagittarius', name: 'Sagittarius', symbol: '♐', dates: 'Nov 22 – Dec 21', element: 'Fire' },
  { id: 'capricorn', name: 'Capricorn', symbol: '♑', dates: 'Dec 22 – Jan 19', element: 'Earth' },
  { id: 'aquarius', name: 'Aquarius', symbol: '♒', dates: 'Jan 20 – Feb 18', element: 'Air' },
  { id: 'pisces', name: 'Pisces', symbol: '♓', dates: 'Feb 19 – Mar 20', element: 'Water' },
];

const LUCKY_COLORS = [
  { name: 'Electric Cyan', hex: '#00b4d8' },
  { name: 'Tiffany Teal', hex: '#0abab5' },
  { name: 'Saffron Gold', hex: '#ff8c00' },
  { name: 'Emerald Lime', hex: '#65b800' },
  { name: 'Crimson Coral', hex: '#e63946' },
  { name: 'Royal Indigo', hex: '#4361ee' },
  { name: 'Warm Sand Ivory', hex: '#d4a373' },
  { name: 'Sunburst Amber', hex: '#f4a261' },
];

const OUTLOOKS: Record<ZodiacSign['element'], string[]> = {
  Fire: [
    'High momentum day — bold conversations and creative builds land cleanly if you pace your energy after afternoon.',
    'Strong leadership alignment; tackle the hardest technical or strategic decision before noon while clarity peaks.',
    'Unexpected opportunity sparks through a quick connection — stay open to spontaneous plans today.',
  ],
  Earth: [
    'Steady, grounded progress — organizing systems, finances, or long-term plans brings satisfying wins today.',
    'Practical precision works in your favor; double-check details and lock in tangible milestones.',
    'A calm rhythm carries you past noisy distractions — prioritize quality over speed.',
  ],
  Air: [
    'Sharp communication and fast ideas — writing, pitching, or brainstorming flows effortlessly today.',
    'Curiosity opens a fresh perspective; connect two unrelated concepts and watch it click.',
    'Social and collaborative energy is bright — reach out to someone you have been meaning to sync with.',
  ],
  Water: [
    'Intuitive clarity is elevated — trust your gut read on people and creative direction today.',
    'Emotional balance and quiet focus help you resolve something that felt tangled earlier this week.',
    'Meaningful conversations deepen trust; protect an hour tonight for calm reflection.',
  ],
};

const FOCUS_TIPS = [
  'Finish one open loop before starting anything new.',
  'Step outside for 15 minutes of sunlight to reset focus.',
  'Say yes to one unfamiliar idea and no to unnecessary noise.',
  'Back up key work and keep your evening light.',
];

const PEAK_WINDOWS = ['09:30 – 12:00', '11:00 – 14:00', '15:30 – 18:00', '17:00 – 20:00'];

export function getDailyHoroscope(signId: string, moonPhaseName = 'First Quarter'): DailyHoroscope {
  const sign = ZODIAC_SIGNS.find((s) => s.id === signId) ?? ZODIAC_SIGNS[4]; // default Leo
  const now = new Date();
  const daySeed = now.getFullYear() * 1000 + now.getMonth() * 40 + now.getDate();
  const idx = (daySeed + sign.name.length * 7 + sign.id.charCodeAt(0)) >>> 0;

  const color = LUCKY_COLORS[idx % LUCKY_COLORS.length];
  const elementOutlooks = OUTLOOKS[sign.element];
  const outlook = elementOutlooks[idx % elementOutlooks.length];
  const focusTip = FOCUS_TIPS[(idx + 2) % FOCUS_TIPS.length];
  const peakHours = PEAK_WINDOWS[(idx + 1) % PEAK_WINDOWS.length];
  const luckyNumber = ((idx % 9) + 1);
  const ratings = ['Vibrant & Focused', 'Steady Momentum', 'Creative Flow', 'Balanced & Clear'];

  return {
    sign,
    dayRating: ratings[idx % ratings.length],
    outlook,
    focusTip,
    luckyColorName: color.name,
    luckyColorHex: color.hex,
    luckyNumber,
    peakHours,
    moonNote: `Aligned with ${moonPhaseName} lunar phase — ideal for ${
      moonPhaseName.includes('Waxing') || moonPhaseName.includes('First')
        ? 'building momentum & launching ideas'
        : moonPhaseName.includes('Full')
          ? 'visibility, milestones & celebration'
          : 'refining, editing & recharging'
    }.`,
  };
}
