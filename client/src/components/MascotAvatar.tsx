export interface MascotConfig {
  name: string;
  gender: 'masculine' | 'feminine' | 'neutral';
  skinTone: string;
  hairStyle: 'short' | 'bob' | 'long' | 'fade' | 'quiff';
  hairColor: string;
  outfit: 'hoodie' | 'blazer' | 'jacket' | 'kurta';
  outfitColor: string;
  accessory: 'none' | 'glasses' | 'headphones' | 'visor';
  facialHair: 'none' | 'stubble' | 'beard';
}

export const DEFAULT_MASCOT: MascotConfig = {
  name: 'Aarav',
  gender: 'masculine',
  skinTone: '#D89C6D',
  hairStyle: 'quiff',
  hairColor: '#1f1b18',
  outfit: 'jacket',
  outfitColor: '#0abab5',
  accessory: 'none',
  facialHair: 'stubble',
};

export const SKIN_TONES = [
  { label: 'Porcelain', hex: '#F9DEC9' },
  { label: 'Warm Peach', hex: '#F1C29B' },
  { label: 'Golden Tan', hex: '#D89C6D' },
  { label: 'Caramel', hex: '#A96E44' },
  { label: 'Chestnut', hex: '#7A4829' },
  { label: 'Deep Espresso', hex: '#4E2C1B' },
];

export const HAIR_COLORS = [
  { label: 'Jet Black', hex: '#1f1b18' },
  { label: 'Espresso', hex: '#4b3022' },
  { label: 'Auburn', hex: '#8b3a2b' },
  { label: 'Honey', hex: '#c88d42' },
  { label: 'Silver', hex: '#cbd5e1' },
  { label: 'Cyber Cyan', hex: '#00a8c6' },
];

export const OUTFIT_COLORS = [
  { label: 'Tiffany', hex: '#0abab5' },
  { label: 'Cyan', hex: '#00a8c6' },
  { label: 'Lime', hex: '#65b800' },
  { label: 'Orange', hex: '#ff7300' },
  { label: 'Charcoal', hex: '#2f2b26' },
];

interface MascotAvatarProps {
  config: MascotConfig;
  speaking: boolean;
  listening: boolean;
  size?: number;
}

export function MascotAvatar({ config, speaking, listening, size = 84 }: MascotAvatarProps) {
  const { gender, skinTone, hairStyle, hairColor, outfit, outfitColor, accessory, facialHair } = config;
  const isFem = gender === 'feminine';
  const isMasc = gender === 'masculine';
  const neckShadow = 'rgba(0,0,0,0.14)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className="mascot-float"
      style={{ display: 'block', overflow: 'visible' }}
    >
      {(speaking || listening) && (
        <circle
          cx="60"
          cy="62"
          r="54"
          fill="none"
          stroke={listening ? '#ff7300' : '#0abab5'}
          strokeWidth="2.5"
          strokeDasharray="6 4"
          opacity="0.75"
        />
      )}

      {/* Back Hair Layer (only for bob / long) */}
      {hairStyle === 'long' && (
        <path
          d="M 28 45 C 24 72, 24 96, 33 108 L 87 108 C 96 96, 96 72, 92 45 C 88 22, 32 22, 28 45 Z"
          fill={hairColor}
        />
      )}
      {hairStyle === 'bob' && (
        <path
          d="M 30 44 C 27 65, 29 78, 36 82 L 84 82 C 91 78, 93 65, 90 44 C 86 20, 34 20, 30 44 Z"
          fill={hairColor}
        />
      )}

      {/* Shoulders & Torso Outfit */}
      <path
        d={
          isMasc
            ? 'M 14 118 C 16 88, 34 83, 60 83 C 86 83, 104 88, 106 118 Z'
            : isFem
              ? 'M 24 118 C 26 92, 40 85, 60 85 C 80 85, 94 92, 96 118 Z'
              : 'M 20 118 C 22 90, 37 84, 60 84 C 83 84, 98 90, 100 118 Z'
        }
        fill={outfitColor}
      />

      {/* Outfit Details */}
      {outfit === 'blazer' && (
        <>
          <polygon points="48,85 60,112 72,85" fill="#f7f2e8" />
          <polygon points="45,85 56,112 49,115 39,92" fill="rgba(0,0,0,0.22)" />
          <polygon points="75,85 64,112 71,115 81,92" fill="rgba(0,0,0,0.22)" />
        </>
      )}
      {outfit === 'hoodie' && (
        <>
          <path d="M 41 86 Q 60 100 79 86" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="4" strokeLinecap="round" />
          <line x1="53" y1="95" x2="53" y2="112" stroke="#f7f2e8" strokeWidth="2" strokeLinecap="round" />
          <line x1="67" y1="95" x2="67" y2="112" stroke="#f7f2e8" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {outfit === 'jacket' && (
        <>
          <line x1="60" y1="85" x2="60" y2="118" stroke="rgba(255,255,255,0.55)" strokeWidth="2.5" />
          <path d="M 43 85 L 54 96 L 45 102" fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="2" />
          <path d="M 77 85 L 66 96 L 75 102" fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="2" />
        </>
      )}
      {outfit === 'kurta' && (
        <>
          <rect x="56" y="84" width="8" height="24" rx="3" fill="rgba(255,255,255,0.35)" />
          <circle cx="60" cy="94" r="1.6" fill="#fff7e6" />
          <circle cx="60" cy="101" r="1.6" fill="#fff7e6" />
          <path d="M 47 84 Q 60 93 73 84" fill="none" stroke="rgba(255,247,230,0.75)" strokeWidth="2.5" />
        </>
      )}

      {/* Neck */}
      <rect x={isMasc ? 50 : 52} y="71" width={isMasc ? 20 : 16} height="16" rx="6" fill={skinTone} />
      <path d="M 50 74 Q 60 81 70 74 L 70 79 Q 60 84 50 79 Z" fill={neckShadow} />

      {/* Ears */}
      <circle cx="34" cy="54" r="5.5" fill={skinTone} />
      <circle cx="86" cy="54" r="5.5" fill={skinTone} />

      {/* Head (sharper jaw for Male, softer oval for Female) */}
      <path
        d={
          isMasc
            ? 'M 34 45 C 34 26, 86 26, 86 45 L 84 65 L 72 77 L 48 77 L 36 65 Z'
            : 'M 36 46 C 36 28, 84 28, 84 46 C 84 65, 74 76, 60 78 C 46 76, 36 65, 36 46 Z'
        }
        fill={skinTone}
      />

      {/* Facial Hair (Stubble / Beard) */}
      {facialHair === 'stubble' && (
        <path
          d="M 38 59 Q 42 74 60 77 Q 78 74 82 59 Q 76 69 60 70 Q 44 69 38 59 Z"
          fill={hairColor}
          opacity="0.28"
        />
      )}
      {facialHair === 'beard' && (
        <path
          d="M 36 55 C 36 72, 46 80, 60 81 C 74 80, 84 72, 84 55 C 80 61, 74 63, 60 63 C 46 63, 40 61, 36 55 Z"
          fill={hairColor}
          opacity="0.92"
        />
      )}

      {/* Subtle cheek blush (softer for female/neutral) */}
      {!isMasc && (
        <>
          <ellipse cx="44" cy="59" rx="4.5" ry="2.3" fill="rgba(230, 100, 90, 0.22)" />
          <ellipse cx="76" cy="59" rx="4.5" ry="2.3" fill="rgba(230, 100, 90, 0.22)" />
        </>
      )}

      {/* Eyes & Brows */}
      <path
        d={isFem ? 'M 42 45 Q 48 42 53 45' : 'M 40 43 L 54 44'}
        fill="none"
        stroke={hairColor}
        strokeWidth={isMasc ? '2.8' : '1.8'}
        strokeLinecap="round"
      />
      <path
        d={isFem ? 'M 67 45 Q 72 42 78 45' : 'M 66 44 L 80 43'}
        fill="none"
        stroke={hairColor}
        strokeWidth={isMasc ? '2.8' : '1.8'}
        strokeLinecap="round"
      />

      <circle cx="48" cy="52" r="3.4" fill="#1c1914" />
      <circle cx="72" cy="52" r="3.4" fill="#1c1914" />
      <circle cx="49.2" cy="50.8" r="1.1" fill="#ffffff" />
      <circle cx="73.2" cy="50.8" r="1.1" fill="#ffffff" />
      {isFem && (
        <>
          <line x1="44" y1="49" x2="42" y2="47" stroke="#1c1914" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="76" y1="49" x2="78" y2="47" stroke="#1c1914" strokeWidth="1.2" strokeLinecap="round" />
        </>
      )}

      {/* Nose */}
      <path d="M 60 52 L 58.5 60 L 61.5 60.5" fill="none" stroke="rgba(0,0,0,0.24)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />

      {/* Mouth */}
      {speaking ? (
        <ellipse cx="60" cy="67" rx="5.5" ry="3.6" fill="#d97b84" className="mascot-mouth-talking" />
      ) : (
        <path
          d="M 54 67 Q 60 70 66 67"
          fill="none"
          stroke={facialHair === 'beard' ? '#e7b3a8' : '#8f2d38'}
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}

      {/* Front Hair Layer */}
      {hairStyle === 'short' && (
        <path
          d="M 34 46 C 33 27, 46 19, 61 19 C 76 19, 87 28, 86 46 C 81 36, 70 32, 57 34 C 46 35, 39 39, 34 46 Z"
          fill={hairColor}
        />
      )}
      {hairStyle === 'fade' && (
        <path
          d="M 35 42 C 35 21, 49 16, 60 16 C 72 16, 85 21, 85 42 C 79 29, 68 27, 60 27 C 52 27, 41 29, 35 42 Z"
          fill={hairColor}
        />
      )}
      {hairStyle === 'quiff' && (
        <path
          d="M 34 45 C 34 25, 44 13, 62 12 C 78 11, 88 21, 86 45 C 82 32, 74 26, 62 27 C 50 28, 40 33, 34 45 Z"
          fill={hairColor}
        />
      )}
      {(hairStyle === 'bob' || hairStyle === 'long') && (
        <path
          d="M 33 48 C 33 24, 48 18, 61 18 C 75 18, 87 26, 87 48 C 81 36, 72 30, 62 32 C 51 34, 41 37, 33 48 Z"
          fill={hairColor}
        />
      )}

      {/* Accessories */}
      {accessory === 'glasses' && (
        <g stroke="#1c1914" strokeWidth="2" fill="rgba(255,255,255,0.18)">
          <circle cx="48" cy="52" r="7.5" />
          <circle cx="72" cy="52" r="7.5" />
          <line x1="55.5" y1="52" x2="64.5" y2="52" />
        </g>
      )}
      {accessory === 'visor' && (
        <rect
          x="38"
          y="46"
          width="44"
          height="11"
          rx="5"
          fill="rgba(0, 220, 245, 0.42)"
          stroke="#00b4d8"
          strokeWidth="1.8"
        />
      )}
      {accessory === 'headphones' && (
        <g>
          <path d="M 32 52 C 30 22, 90 22, 88 52" fill="none" stroke="#2a2622" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="28" y="45" width="7" height="16" rx="3.5" fill={outfitColor} stroke="#1c1914" strokeWidth="1.2" />
          <rect x="85" y="45" width="7" height="16" rx="3.5" fill={outfitColor} stroke="#1c1914" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
}
