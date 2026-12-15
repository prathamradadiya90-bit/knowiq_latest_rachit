import React, { useEffect, useRef, useState } from 'react';
import { Camera, Shuffle, Sparkles, Upload, X } from 'lucide-react';
import { AvatarRecipe } from '../types/knowiq';
import { isSafeAvatarDataUrl } from '../utils/stateSanitizer';

const ALLOWED_PHOTO_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_UPLOAD_PHOTO_BYTES = 5 * 1024 * 1024;

export const SKIN_TONES: [string, string][] = [
  ['tone_01', '#FFEFE6'],
  ['tone_02', '#FCE2D0'],
  ['tone_03', '#F5CFAF'],
  ['tone_04', '#EAC096'],
  ['tone_05', '#DFAD7F'],
  ['tone_06', '#D19968'],
  ['tone_07', '#BF8352'],
  ['tone_08', '#A96D41'],
  ['tone_09', '#8E5834'],
  ['tone_10', '#744427'],
  ['tone_11', '#5B331D'],
  ['tone_12', '#422313'],
];

export const HAIR_COLORS: [string, string][] = [
  ['black', '#1C1726'],
  ['dark_brown', '#3E261B'],
  ['chestnut', '#6B3E26'],
  ['auburn', '#8C3B24'],
  ['ginger', '#C96028'],
  ['honey', '#D69F4C'],
  ['blonde', '#EDD07E'],
  ['silver', '#C4C6D4'],
  ['violet', '#5C11ED'],
  ['orchid', '#B455FC'],
  ['teal', '#129490'],
  ['lime', '#7DC21A'],
];

export const OUTFIT_COLORS: [string, string][] = [
  ['violet', '#5C11ED'],
  ['orchid', '#B455FC'],
  ['lime', '#9DD000'],
  ['teal', '#0E9F96'],
  ['coral', '#EB6B56'],
  ['amber', '#F4A21A'],
  ['navy', '#28357A'],
  ['charcoal', '#322F42'],
];

export const EYE_COLORS: [string, string][] = [
  ['brown', '#4A2B18'],
  ['hazel', '#7E5A27'],
  ['green', '#2B7A4B'],
  ['blue', '#2B6CB0'],
  ['violet', '#5C11ED'],
];

export const HAIR_STYLES = [
  'short_crop',
  'wavy_bob',
  'side_ponytail',
  'curly_puff',
  'braids',
  'hijab',
  'turban',
  'long_straight',
  'spiky',
  'bald',
];

export const ACCESSORIES = ['none', 'glasses_round', 'cap', 'headphones', 'grad_cap'];
export const PET_TYPES = ['none', 'dog', 'cat', 'bird', 'rabbit'];
export const BACKGROUNDS = ['gradient_violet', 'lavender_soft', 'night_lime', 'sunrise', 'sparkle'];

export const BRANDED_3D_FRAMES = [
  {
    id: 'lime_ring',
    label: 'KnowIQ Neon',
    outerGradient: 'linear-gradient(135deg, #5C11ED 0%, #B455FC 50%, #CEF818 100%)',
    shadow: '0 4px 12px rgba(92, 17, 237, 0.45)',
  },
  {
    id: 'violet_badge',
    label: 'Royal Violet',
    outerGradient: 'linear-gradient(135deg, #3A0AA8 0%, #7C3AED 50%, #E9D5FF 100%)',
    shadow: '0 4px 12px rgba(124, 58, 237, 0.45)',
  },
  {
    id: 'gold_star',
    label: 'Gold Champion',
    outerGradient: 'linear-gradient(135deg, #D97706 0%, #FBBF24 55%, #FEF08A 100%)',
    shadow: '0 4px 12px rgba(245, 158, 11, 0.45)',
  },
  {
    id: 'cyber_prism',
    label: 'Cyber Prism',
    outerGradient: 'linear-gradient(135deg, #06B6D4 0%, #5C11ED 55%, #10B981 100%)',
    shadow: '0 4px 12px rgba(6, 182, 212, 0.45)',
  },
];

export interface Avatar3DPreset {
  id: string;
  label: string;
  src: string;
  genderHint: 'Male' | 'Female' | 'Other';
}

// 9 Men + 9 Women + 9 Other/Different 3D Character Presets (27 total)
export const AVATAR_3D_PRESETS: Avatar3DPreset[] = [
  // 9 Men
  {
    id: 'male_scholar',
    label: 'Aarav 3D',
    src: '/src/assets/images/avatar_3d_male_scholar_1796998263072.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_cyber',
    label: 'Vikram 3D',
    src: '/src/assets/images/avatar_3d_man_cyber_1796999019436.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_cosmos',
    label: 'Kabir 3D',
    src: '/src/assets/images/avatar_3d_man_cosmos_1796999020623.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_jungle',
    label: 'Leo 3D',
    src: '/src/assets/images/avatar_3d_man_jungle_1796999022821.jpg',
    genderHint: 'Male',
  },
  {
    id: 'hindi_mentor',
    label: 'Rishi 3D',
    src: '/src/assets/images/avatar_3d_hindi_mentor_1796998265733.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_classic',
    label: 'Prof. Dev',
    src: '/src/assets/images/avatar_3d_man_classic_1796999022786.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_architect',
    label: 'Arjun 3D',
    src: '/src/assets/images/avatar_3d_man_architect.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_athlete',
    label: 'Mateo 3D',
    src: '/src/assets/images/avatar_3d_man_athlete.jpg',
    genderHint: 'Male',
  },
  {
    id: 'man_artist',
    label: 'Kenji 3D',
    src: '/src/assets/images/avatar_3d_man_artist.jpg',
    genderHint: 'Male',
  },

  // 9 Women
  {
    id: 'female_scholar',
    label: 'Priya 3D',
    src: '/src/assets/images/avatar_3d_female_scholar_1796998263864.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_science',
    label: 'Dr. Maya',
    src: '/src/assets/images/avatar_3d_woman_science_1796999020131.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_jungle',
    label: 'Aria 3D',
    src: '/src/assets/images/avatar_3d_woman_jungle_1796999022669.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_cyber',
    label: 'Zara 3D',
    src: '/src/assets/images/avatar_3d_woman_cyber_1796999021852.jpg',
    genderHint: 'Female',
  },
  {
    id: 'cosmos_pilot',
    label: 'Nova 3D',
    src: '/src/assets/images/avatar_3d_cosmos_pilot_1796998266254.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_royal',
    label: 'Ananya 3D',
    src: '/src/assets/images/avatar_3d_woman_royal_1796999021894.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_architect',
    label: 'Meera 3D',
    src: '/src/assets/images/avatar_3d_woman_architect.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_musician',
    label: 'Chloe 3D',
    src: '/src/assets/images/avatar_3d_woman_musician.jpg',
    genderHint: 'Female',
  },
  {
    id: 'woman_athlete',
    label: 'Sora 3D',
    src: '/src/assets/images/avatar_3d_woman_athlete.jpg',
    genderHint: 'Female',
  },

  // 9 Other / Creative Characters
  {
    id: 'explorer_neutral',
    label: 'Explorer 3D',
    src: '/src/assets/images/avatar_3d_explorer_neutral_1796998263688.jpg',
    genderHint: 'Other',
  },
  {
    id: 'junior_spark',
    label: 'Spark 3D',
    src: '/src/assets/images/avatar_3d_junior_spark_1796998265046.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_bot',
    label: 'Bolt Bot 3D',
    src: '/src/assets/images/avatar_3d_other_bot.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_owl',
    label: 'Sage Owl 3D',
    src: '/src/assets/images/avatar_3d_other_owl.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_fox',
    label: 'Kitsune 3D',
    src: '/src/assets/images/avatar_3d_other_fox.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_panda',
    label: 'Zen Panda 3D',
    src: '/src/assets/images/avatar_3d_other_panda.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_astrocat',
    label: 'Astro Cat 3D',
    src: '/src/assets/images/avatar_3d_other_astrocat.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_wizard',
    label: 'Arcane 3D',
    src: '/src/assets/images/avatar_3d_other_wizard.jpg',
    genderHint: 'Other',
  },
  {
    id: 'other_dragon',
    label: 'Crystal Dragon',
    src: '/src/assets/images/avatar_3d_other_dragon.jpg',
    genderHint: 'Other',
  },
];

export const STARTER_PRESETS: { name: string; recipe: AvatarRecipe }[] = [
  {
    name: 'Explorer 3D',
    recipe: {
      baseId: 'N-C-01', skinToneId: 'tone_05', faceShape: 'oval', eyeShape: 'round', eyeColorId: 'brown',
      hairStyle: 'curly_puff', hairColorId: 'dark_brown', outfitTop: 'hoodie', outfitColorId: 'violet',
      accessory: 'headphones', petType: 'dog', petColorId: 'cream', backgroundId: 'gradient_violet', frameId: 'lime_ring',
      portraitMode: '3d_preset', portraitPresetId: 'explorer_neutral',
    },
  },
  {
    name: 'Aarav 3D',
    recipe: {
      baseId: 'M-C-01', skinToneId: 'tone_07', faceShape: 'oval', eyeShape: 'round', eyeColorId: 'brown',
      hairStyle: 'short_crop', hairColorId: 'black', outfitTop: 'kurta', outfitColorId: 'amber',
      accessory: 'glasses_round', petType: 'none', petColorId: 'cream', backgroundId: 'sunrise', frameId: 'lime_ring',
      portraitMode: '3d_preset', portraitPresetId: 'male_scholar',
    },
  },
  {
    name: 'Priya 3D',
    recipe: {
      baseId: 'F-C-01', skinToneId: 'tone_06', faceShape: 'round', eyeShape: 'bright', eyeColorId: 'brown',
      hairStyle: 'braids', hairColorId: 'black', outfitTop: 'collar', outfitColorId: 'violet',
      accessory: 'none', petType: 'none', petColorId: 'cream', backgroundId: 'lavender_soft', frameId: 'violet_badge',
      portraitMode: '3d_preset', portraitPresetId: 'female_scholar',
    },
  },
  {
    name: 'Rishi 3D',
    recipe: {
      baseId: 'M-T-01', skinToneId: 'tone_07', faceShape: 'oval', eyeShape: 'round', eyeColorId: 'brown',
      hairStyle: 'short_crop', hairColorId: 'black', outfitTop: 'kurta', outfitColorId: 'amber',
      accessory: 'none', petType: 'none', petColorId: 'cream', backgroundId: 'sunrise', frameId: 'gold_star',
      portraitMode: '3d_preset', portraitPresetId: 'hindi_mentor',
    },
  },
  {
    name: 'Nova 3D',
    recipe: {
      baseId: 'F-T-01', skinToneId: 'tone_05', faceShape: 'heart', eyeShape: 'almond', eyeColorId: 'hazel',
      hairStyle: 'wavy_bob', hairColorId: 'violet', outfitTop: 'hoodie', outfitColorId: 'violet',
      accessory: 'none', petType: 'none', petColorId: 'cream', backgroundId: 'night_lime', frameId: 'lime_ring',
      portraitMode: '3d_preset', portraitPresetId: 'cosmos_pilot',
    },
  },
  {
    name: 'Spark 3D',
    recipe: {
      baseId: 'N-J-01', skinToneId: 'tone_04', faceShape: 'round', eyeShape: 'bright', eyeColorId: 'green',
      hairStyle: 'short_crop', hairColorId: 'chestnut', outfitTop: 'hoodie', outfitColorId: 'violet',
      accessory: 'cap', petType: 'none', petColorId: 'cream', backgroundId: 'sparkle', frameId: 'lime_ring',
      portraitMode: '3d_preset', portraitPresetId: 'junior_spark',
    },
  },
];

function findColor(list: [string, string][], id: string, fallback: string): string {
  return list.find(([k]) => k === id)?.[1] ?? fallback;
}

export function getProgressRank(xp: number): { level: number; title: string; ringClass: string } {
  const level = Math.floor(Math.max(0, xp) / 60) + 1;
  if (level >= 8) return { level, title: 'Legend', ringClass: 'ring-[3px] ring-[#CEF818] shadow-[0_0_16px_rgba(206,248,24,0.55)]' };
  if (level >= 5) return { level, title: 'Master', ringClass: 'ring-[3px] ring-[#FFB020] shadow-[0_0_14px_rgba(255,176,32,0.45)]' };
  if (level >= 3) return { level, title: 'Scholar', ringClass: 'ring-[3px] ring-[#12B886] shadow-[0_0_12px_rgba(18,184,134,0.4)]' };
  return { level, title: 'Rising', ringClass: 'ring-[2.5px] ring-[#5C11ED] shadow-[0_4px_12px_rgba(92,17,237,0.28)]' };
}

export const AvatarPortrait: React.FC<{
  recipe: AvatarRecipe;
  size?: number;
  roundedSquare?: boolean;
  xp?: number;
  showLevelBadge?: boolean;
}> = ({ recipe, size = 56, roundedSquare = false, xp, showLevelBadge = false }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [recipe.customPhotoDataUrl, recipe.portraitPresetId, recipe.portraitMode]);

  const skin = findColor(SKIN_TONES, recipe.skinToneId, '#D19968');
  const hair = findColor(HAIR_COLORS, recipe.hairColorId, '#3E261B');
  const outfit = findColor(OUTFIT_COLORS, recipe.outfitColorId, '#5C11ED');
  const eye = findColor(EYE_COLORS, recipe.eyeColorId, '#4A2B18');

  const preset = AVATAR_3D_PRESETS.find((p) => p.id === (recipe.portraitPresetId || 'male_scholar')) ?? AVATAR_3D_PRESETS[0];
  const mode = recipe.portraitMode ?? '3d_preset';
  const safeCustomPhotoUrl = isSafeAvatarDataUrl(recipe.customPhotoDataUrl)
    ? recipe.customPhotoDataUrl
    : undefined;
  const showCustomPhoto = mode === 'custom_photo' && Boolean(safeCustomPhotoUrl) && !imgError;
  const show3DPreset = mode === '3d_preset' && !imgError;

  const rank = xp !== undefined ? getProgressRank(xp) : null;
  const brandedFrame =
    BRANDED_3D_FRAMES.find((f) => f.id === recipe.frameId) ?? BRANDED_3D_FRAMES[0];

  const bgGradient = (() => {
    switch (recipe.backgroundId) {
      case 'lavender_soft':
        return 'from-[#F5F0FF] to-[#DFD0FF]';
      case 'night_lime':
        return 'from-[#1E0B5C] to-[#2E1E6B]';
      case 'sunrise':
        return 'from-[#FFF3DC] to-[#FFD59E]';
      case 'sparkle':
        return 'from-[#3A0AA8] to-[#B455FC]';
      default:
        return 'from-[#5C11ED] to-[#9333EA]';
    }
  })();

  const frameClass = rank
    ? rank.ringClass
    : recipe.frameId === 'lime_ring'
      ? 'ring-2 ring-[#CEF818]'
      : recipe.frameId === 'violet_badge'
        ? 'ring-2 ring-[#5C11ED]'
        : recipe.frameId === 'gold_star'
          ? 'ring-2 ring-[#FFB020]'
          : 'ring-1 ring-white/40';

  if (showCustomPhoto) {
    const outerRadius = roundedSquare ? 'rounded-2xl' : 'rounded-full';
    const innerRadius = roundedSquare ? 'rounded-[13px]' : 'rounded-full';
    const bezelPad = size >= 64 ? 4 : 3;

    return (
      <div className="relative inline-block shrink-0" style={{ width: size, height: size }}>
        {/* 3D KnowIQ Branded Outer Visual Frame */}
        <div
          className={`w-full h-full ${outerRadius} relative`}
          style={{
            padding: `${bezelPad}px`,
            background: brandedFrame.outerGradient,
            boxShadow: `${brandedFrame.shadow}, inset 0 2px 3px rgba(255,255,255,0.55), inset 0 -2px 4px rgba(30,11,92,0.55)`,
          }}
        >
          <div className={`w-full h-full overflow-hidden relative bg-[#1E0B5C] ${innerRadius}`}>
            <img
              src={safeCustomPhotoUrl}
              alt="Your 3D KnowIQ avatar"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover contrast-[1.06] saturate-[1.12] brightness-[1.03]"
            />
            {/* Glossy 3D studio rim & specular glass reflection */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(155deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.03) 38%, rgba(92,17,237,0.12) 78%, rgba(30,11,92,0.38) 100%)',
                boxShadow: 'inset 0 0 8px rgba(206,248,24,0.28)',
              }}
            />
          </div>
        </div>

        {showLevelBadge && rank && size >= 44 && (
          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg bg-[#1E0B5C] text-[#CEF818] border border-[#CEF818] text-[10px] font-bold leading-none whitespace-nowrap shadow-md tabular-nums">
            Lv.{rank.level}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      <div
        className={`w-full h-full overflow-hidden bg-gradient-to-br ${bgGradient} ${frameClass} ${
          roundedSquare ? 'rounded-2xl' : 'rounded-full'
        }`}
      >
        {show3DPreset ? (
          <img
            src={preset.src}
            alt={preset.label}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <defs>
              <radialGradient id="skin3d" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.14" />
              </radialGradient>
            </defs>
            <path d="M18,100 C18,74 82,74 82,100 Z" fill={outfit} />
            <rect x="43" y="64" width="14" height="14" rx="5" fill={skin} />
            <ellipse
              cx="50"
              cy="47"
              rx={recipe.faceShape === 'round' ? 23 : 20}
              ry={recipe.faceShape === 'square' ? 22 : 24}
              fill={skin}
            />
            <ellipse
              cx="50"
              cy="47"
              rx={recipe.faceShape === 'round' ? 23 : 20}
              ry={recipe.faceShape === 'square' ? 22 : 24}
              fill="url(#skin3d)"
            />
            <circle cx="41" cy="46" r={3.5} fill={eye} />
            <circle cx="59" cy="46" r={3.5} fill={eye} />
            <circle cx="42" cy="44.8" r="1.2" fill="#FFFFFF" />
            <circle cx="60" cy="44.8" r="1.2" fill="#FFFFFF" />
            <path d="M42,56 Q50,63 58,56" fill="none" stroke="#5E2D1B" strokeWidth="2.4" strokeLinecap="round" />
            {recipe.hairStyle !== 'bald' && (
              <path d="M29,40 C29,20 71,20 71,40 C65,30 35,30 29,40 Z" fill={hair} />
            )}
            {recipe.accessory === 'glasses_round' && (
              <g stroke="#1E0B5C" strokeWidth="2" fill="none">
                <circle cx="41" cy="46" r="7" />
                <circle cx="59" cy="46" r="7" />
                <line x1="48" y1="46" x2="52" y2="46" />
              </g>
            )}
          </svg>
        )}
      </div>

      {showLevelBadge && rank && size >= 44 && (
        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg bg-[#1E0B5C] text-[#CEF818] border border-[#CEF818] text-[10px] font-bold leading-none whitespace-nowrap shadow-md tabular-nums">
          Lv.{rank.level}
        </span>
      )}
    </div>
  );
};

export const AvatarBuilderModal: React.FC<{
  initialRecipe: AvatarRecipe;
  xp?: number;
  onSave: (recipe: AvatarRecipe) => void;
  onClose: () => void;
}> = ({ initialRecipe, xp = 25, onSave, onClose }) => {
  const [recipe, setRecipe] = useState<AvatarRecipe>({
    ...initialRecipe,
    portraitMode: initialRecipe.portraitMode ?? '3d_preset',
    portraitPresetId: initialRecipe.portraitPresetId ?? 'male_scholar',
  });
  const [genderFilter, setGenderFilter] = useState<'Male' | 'Female' | 'Other'>(() => {
    const cur = AVATAR_3D_PRESETS.find((p) => p.id === (initialRecipe.portraitPresetId ?? 'male_scholar'));
    return cur?.genderHint ?? 'Male';
  });

  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const rank = getProgressRank(xp);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const activeTab = recipe.portraitMode ?? '3d_preset';
  const filteredPresets = AVATAR_3D_PRESETS.filter((p) => p.genderHint === genderFilter);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    if (!ALLOWED_PHOTO_TYPES.has(file.type)) {
      setUploadError('Please choose a PNG, JPG, or WebP photo.');
      return;
    }
    if (file.size > MAX_UPLOAD_PHOTO_BYTES) {
      setUploadError('Photo is too large. Please pick an image under 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      setUploadError('Could not read the selected photo. Please try another image.');
    };
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => {
        setUploadError('Could not decode that image file. Please try a standard PNG or JPG.');
      };
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 280;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.filter = 'contrast(1.06) saturate(1.1) brightness(1.02)';
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        ctx.filter = 'none';

        // Soft studio purple/dark radial vignette around edge for 3D medallion depth
        const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.34, size / 2, size / 2, size * 0.56);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(30,11,92,0.32)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
        if (!isSafeAvatarDataUrl(dataUrl)) {
          setUploadError('Processed photo exceeded size limit. Please try another image.');
          return;
        }
        setRecipe((prev) => ({
          ...prev,
          portraitMode: 'custom_photo',
          frameId: prev.frameId || 'lime_ring',
          customPhotoDataUrl: dataUrl,
        }));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const randomize = () => {
    const pool = filteredPresets.length > 0 ? filteredPresets : AVATAR_3D_PRESETS;
    const randPreset = pool[Math.floor(Math.random() * pool.length)];
    setRecipe((prev) => ({
      ...prev,
      portraitMode: '3d_preset',
      portraitPresetId: randPreset.id,
      skinToneId: SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)][0],
      hairStyle: HAIR_STYLES[Math.floor(Math.random() * HAIR_STYLES.length)],
      hairColorId: HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)][0],
      outfitColorId: OUTFIT_COLORS[Math.floor(Math.random() * OUTFIT_COLORS.length)][0],
    }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="3D Progress Avatar"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-bold text-[var(--kq-text)]">3D Progress Avatar</h2>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-4 p-4 rounded-2xl bg-[var(--kq-surface-tint)]">
          <AvatarPortrait recipe={recipe} size={88} roundedSquare xp={xp} showLevelBadge />
          <div className="space-y-1">
            <p className="text-sm font-bold text-[var(--kq-text)]">
              Lv.{rank.level} · {rank.title} Aura
            </p>
            <p className="text-xs text-[var(--kq-muted)]">
              {activeTab === 'custom_photo'
                ? '3D KnowIQ branded outer frame applied!'
                : 'Pick a 3D character or upload your face to evolve with every task.'}
            </p>
          </div>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)]">
          {[
            { id: '3d_preset' as const, label: '3D Character' },
            { id: 'custom_photo' as const, label: 'Your Face' },
            { id: 'vector' as const, label: 'Custom Studio' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setRecipe((prev) => ({ ...prev, portraitMode: t.id }))}
              className={`min-h-[38px] rounded-lg text-xs font-bold transition-colors ${
                activeTab === t.id ? 'bg-[#5C11ED] text-white' : 'text-[var(--kq-muted)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === '3d_preset' && (
          <div className="space-y-3">
            {/* Gender Filter Tabs */}
            <div className="grid grid-cols-3 gap-1.5">
              {([
                { id: 'Male', label: '👨 Men (9)' },
                { id: 'Female', label: '👩 Women (9)' },
                { id: 'Other', label: '🌟 Other (9)' },
              ] as const).map((g) => (
                <button
                  key={g.id}
                  onClick={() => setGenderFilter(g.id)}
                  className={`min-h-[36px] rounded-xl text-xs font-bold border transition-colors ${
                    genderFilter === g.id
                      ? 'border-[#5C11ED] bg-[#5C11ED]/15 text-[#5C11ED] dark:text-[#CEF818]'
                      : 'border-[var(--kq-border)] bg-[var(--kq-bg)] text-[var(--kq-muted)]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              {filteredPresets.map((preset) => {
                const selected = (recipe.portraitPresetId ?? 'male_scholar') === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() =>
                      setRecipe((prev) => ({
                        ...prev,
                        portraitMode: '3d_preset',
                        portraitPresetId: preset.id,
                      }))
                    }
                    className={`p-2 rounded-2xl border-2 text-center space-y-1.5 transition-all ${
                      selected
                        ? 'border-[#5C11ED] bg-[#5C11ED]/10 scale-[1.02]'
                        : 'border-[var(--kq-border)] bg-[var(--kq-bg)]'
                    }`}
                  >
                    <img
                      src={preset.src}
                      alt={preset.label}
                      referrerPolicy="no-referrer"
                      className="w-full aspect-square rounded-xl object-cover"
                    />
                    <p className="text-xs font-bold text-[var(--kq-text)] truncate">{preset.label}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'custom_photo' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] text-center space-y-4">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <div className="space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-[#5C11ED]/10 text-[#5C11ED] dark:text-[#CEF818] flex items-center justify-center mx-auto">
                <Camera className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-[var(--kq-text)]">
                Your Face in 3D KnowIQ Branding
              </p>
              <button
                onClick={() => fileRef.current?.click()}
                className="min-h-[44px] px-5 rounded-xl bg-[#5C11ED] text-white text-xs font-bold inline-flex items-center gap-2"
              >
                <Upload className="w-4 h-4" />
                {recipe.customPhotoDataUrl ? 'Change Face Photo' : 'Upload Face Photo'}
              </button>
              {uploadError && (
                <p className="text-xs font-semibold text-rose-500 pt-1">{uploadError}</p>
              )}
            </div>

            {/* Branded 3D Outer Frame Picker */}
            <div className="text-left space-y-2 pt-2 border-t border-[var(--kq-border)]">
              <p className="text-xs font-bold text-[var(--kq-muted)]">
                3D Branded Outer Frame
              </p>
              <div className="grid grid-cols-2 gap-2">
                {BRANDED_3D_FRAMES.map((frame) => {
                  const selected = (recipe.frameId || 'lime_ring') === frame.id;
                  return (
                    <button
                      key={frame.id}
                      onClick={() =>
                        setRecipe((prev) => ({
                          ...prev,
                          portraitMode: prev.customPhotoDataUrl ? 'custom_photo' : prev.portraitMode,
                          frameId: frame.id,
                        }))
                      }
                      className={`p-2 rounded-xl border-2 flex items-center gap-2 text-xs font-bold ${
                        selected
                          ? 'border-[#5C11ED] bg-[#5C11ED]/10 text-[var(--kq-text)]'
                          : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-muted)]'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-full shrink-0"
                        style={{ background: frame.outerGradient }}
                      />
                      <span className="truncate">{frame.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'vector' && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold text-[var(--kq-muted)] mb-2">Skin Tone</p>
              <div className="flex flex-wrap gap-2">
                {SKIN_TONES.map(([id, hex]) => (
                  <button
                    key={id}
                    onClick={() => setRecipe({ ...recipe, skinToneId: id, portraitMode: 'vector' })}
                    className={`w-8 h-8 rounded-full border-2 ${
                      recipe.skinToneId === id ? 'border-[#5C11ED] scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={id}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--kq-muted)] mb-2">Hair &amp; Style</p>
              <div className="flex flex-wrap gap-1.5">
                {HAIR_STYLES.slice(0, 6).map((style) => (
                  <button
                    key={style}
                    onClick={() => setRecipe({ ...recipe, hairStyle: style, portraitMode: 'vector' })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize border ${
                      recipe.hairStyle === style
                        ? 'bg-[#5C11ED] text-white border-[#5C11ED]'
                        : 'bg-[var(--kq-surface)] text-[var(--kq-text)] border-[var(--kq-border)]'
                    }`}
                  >
                    {style.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--kq-border)]">
          <button
            onClick={randomize}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5 hover:bg-[var(--kq-surface-tint)]"
          >
            <Shuffle className="w-4 h-4" /> Random
          </button>
          <button
            onClick={() => onSave(recipe)}
            className="min-h-[44px] px-6 py-2 rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white text-sm font-bold flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-[#CEF818]" /> Save 3D Avatar
          </button>
        </div>
      </div>
    </div>
  );
};
