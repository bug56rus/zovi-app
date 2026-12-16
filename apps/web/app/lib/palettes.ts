import type { ThemeTokens } from './invite-ui';

/**
 * Event palettes. The organizer picks one in the event editor; the guest page,
 * the envelope veil and the wax seal all read it, so the choice is visible from
 * the first screen.
 *
 * tier 'free': Мята, Персик, Детская, Графит.
 * tier 'subscription': Пудра, Шампань, Лаванда, Небо, Бордо, Изумрудная ночь,
 * Сапфир, Золото и айвори.
 * Billing is not wired yet, so every palette is selectable; the tier is carried
 * in data and shown in the picker so gating can be switched on later.
 *
 * Tailwind classes are full literals: the JIT scanner cannot see interpolated
 * class names.
 */
export type PaletteTier = 'free' | 'subscription';

export interface Palette {
  id: string;
  label: string;
  tier: PaletteTier;
  dark: boolean;
  tokens: ThemeTokens;
  scroll: readonly [string, string, string];
  glow: readonly [string, string];
  seal: readonly [string, string, string];
}

export const PALETTES: readonly Palette[] = [
  {
    id: 'mint', label: 'Мята', tier: 'free', dark: false,
    tokens: {
      page: 'bg-gradient-to-b from-emerald-50 via-teal-50 to-emerald-100 text-emerald-950',
      card: 'bg-white/70 border-emerald-100',
      sheet: 'bg-white/80 border-emerald-100',
      accent: 'bg-emerald-700 text-white',
      accentSoft: 'bg-emerald-200 text-emerald-900',
      muted: 'text-emerald-900/60',
      border: 'border-emerald-200',
      divider: 'bg-emerald-200',
    },
    scroll: ['#ecfdf5', '#6ee7b7', '#047857'],
    glow: ['rgba(16,185,129,0.16)', 'rgba(6,78,59,0.10)'],
    seal: ['#3f7d5c', '#255239', '#122b1d'],
  },
  {
    id: 'peach', label: 'Персик', tier: 'free', dark: false,
    tokens: {
      page: 'bg-gradient-to-b from-orange-50 via-amber-50 to-orange-100 text-orange-950',
      card: 'bg-white/70 border-orange-100',
      sheet: 'bg-white/80 border-orange-100',
      accent: 'bg-orange-700 text-white',
      accentSoft: 'bg-orange-200 text-orange-900',
      muted: 'text-orange-900/60',
      border: 'border-orange-200',
      divider: 'bg-orange-200',
    },
    scroll: ['#fff7ed', '#fdba74', '#c2410c'],
    glow: ['rgba(249,115,22,0.16)', 'rgba(124,45,18,0.10)'],
    seal: ['#a85a3a', '#6e3520', '#3a1a0f'],
  },
  {
    id: 'kids', label: 'Детская', tier: 'free', dark: false,
    tokens: {
      page: 'bg-gradient-to-br from-yellow-100 via-pink-100 to-indigo-100 text-indigo-900',
      card: 'bg-white/70 border-white',
      sheet: 'bg-white/80 border-white',
      accent: 'bg-indigo-500 text-white',
      accentSoft: 'bg-pink-200 text-indigo-800',
      muted: 'text-indigo-700/70',
      border: 'border-white',
      divider: 'bg-indigo-200',
    },
    scroll: ['#fdf2f8', '#f9a8d4', '#6366f1'],
    glow: ['rgba(250,204,21,0.22)', 'rgba(99,102,241,0.14)'],
    seal: ['#5b4750', '#2c2027', '#171015'],
  },
  {
    id: 'graphite', label: 'Графит', tier: 'free', dark: true,
    tokens: {
      page: 'bg-gradient-to-b from-[#23262b] via-[#181a1e] to-[#0d0e11] text-zinc-50',
      card: 'bg-white/10 border-white/15',
      sheet: 'bg-white/10 border-white/15',
      accent: 'bg-zinc-100 text-zinc-900',
      accentSoft: 'bg-white/15 text-zinc-100',
      muted: 'text-zinc-300/70',
      border: 'border-white/20',
      divider: 'bg-white/20',
    },
    scroll: ['#181a1e', '#5b6068', '#e4e4e7'],
    glow: ['rgba(255,255,255,0.10)', 'rgba(0,0,0,0.40)'],
    seal: ['#5b6068', '#33363c', '#16181b'],
  },
  {
    id: 'powder', label: 'Пудра', tier: 'subscription', dark: false,
    tokens: {
      page: 'bg-gradient-to-b from-rose-50 via-pink-50 to-rose-100 text-rose-950',
      card: 'bg-white/70 border-rose-100',
      sheet: 'bg-white/80 border-rose-100',
      accent: 'bg-rose-600 text-white',
      accentSoft: 'bg-rose-200 text-rose-800',
      muted: 'text-rose-900/60',
      border: 'border-rose-200',
      divider: 'bg-rose-200',
    },
    scroll: ['#fdf2f8', '#f9a8d4', '#ec4899'],
    glow: ['rgba(244,114,182,0.20)', 'rgba(190,24,93,0.10)'],
    seal: ['#8c4a5c', '#5c2735', '#33141d'],
  },
  {
    id: 'champagne', label: 'Шампань', tier: 'subscription', dark: false,
    tokens: {
      page: 'bg-gradient-to-b from-amber-50 via-stone-50 to-amber-100 text-stone-900',
      card: 'bg-white/75 border-amber-100',
      sheet: 'bg-white/85 border-amber-100',
      accent: 'bg-amber-700 text-white',
      accentSoft: 'bg-amber-200 text-amber-900',
      muted: 'text-stone-600',
      border: 'border-amber-200',
      divider: 'bg-amber-200',
    },
    scroll: ['#fffbeb', '#fcd34d', '#b45309'],
    glow: ['rgba(217,119,6,0.16)', 'rgba(120,53,15,0.10)'],
    seal: ['#8a6a3a', '#5a4222', '#2f2211'],
  },
  {
    id: 'lavender', label: 'Лаванда', tier: 'subscription', dark: false,
    tokens: {
      page: 'bg-gradient-to-b from-violet-50 via-purple-50 to-violet-100 text-violet-950',
      card: 'bg-white/70 border-violet-100',
      sheet: 'bg-white/80 border-violet-100',
      accent: 'bg-violet-600 text-white',
      accentSoft: 'bg-violet-200 text-violet-800',
      muted: 'text-violet-900/60',
      border: 'border-violet-200',
      divider: 'bg-violet-200',
    },
    scroll: ['#f5f3ff', '#c4b5fd', '#7c3aed'],
    glow: ['rgba(139,92,246,0.18)', 'rgba(76,29,149,0.10)'],
    seal: ['#6b4a8c', '#412a5c', '#221433'],
  },
  {
    id: 'sky', label: 'Небо', tier: 'subscription', dark: false,
    tokens: {
      page: 'bg-gradient-to-b from-sky-50 via-blue-50 to-sky-100 text-sky-950',
      card: 'bg-white/70 border-sky-100',
      sheet: 'bg-white/80 border-sky-100',
      accent: 'bg-sky-700 text-white',
      accentSoft: 'bg-sky-200 text-sky-900',
      muted: 'text-sky-900/60',
      border: 'border-sky-200',
      divider: 'bg-sky-200',
    },
    scroll: ['#f0f9ff', '#7dd3fc', '#0369a1'],
    glow: ['rgba(14,165,233,0.16)', 'rgba(12,74,110,0.10)'],
    seal: ['#3a6a8c', '#22415c', '#112233'],
  },
  {
    id: 'bordeaux', label: 'Бордо', tier: 'subscription', dark: true,
    tokens: {
      page: 'bg-gradient-to-b from-[#3d121c] via-[#2b0d14] to-[#1a070c] text-rose-50',
      card: 'bg-white/10 border-white/15',
      sheet: 'bg-white/10 border-white/15',
      accent: 'bg-rose-300 text-rose-950',
      accentSoft: 'bg-rose-400/30 text-rose-100',
      muted: 'text-rose-100/70',
      border: 'border-white/20',
      divider: 'bg-white/20',
    },
    scroll: ['#2b0d14', '#b4525f', '#fda4af'],
    glow: ['rgba(180,82,95,0.30)', 'rgba(0,0,0,0.35)'],
    seal: ['#b4525f', '#7a1f2b', '#3d0f16'],
  },
  {
    id: 'emeraldNight', label: 'Изумрудная ночь', tier: 'subscription', dark: true,
    tokens: {
      page: 'bg-gradient-to-b from-[#0f2b21] via-[#0a1f18] to-[#05120e] text-emerald-50',
      card: 'bg-white/10 border-white/15',
      sheet: 'bg-white/10 border-white/15',
      accent: 'bg-emerald-300 text-emerald-950',
      accentSoft: 'bg-emerald-400/30 text-emerald-100',
      muted: 'text-emerald-100/70',
      border: 'border-white/20',
      divider: 'bg-white/20',
    },
    scroll: ['#0a1f18', '#3f7d5c', '#6ee7b7'],
    glow: ['rgba(63,125,92,0.30)', 'rgba(0,0,0,0.35)'],
    seal: ['#3f7d5c', '#255239', '#122b1d'],
  },
  {
    id: 'sapphire', label: 'Сапфир', tier: 'subscription', dark: true,
    tokens: {
      page: 'bg-gradient-to-b from-[#12233d] via-[#0c182b] to-[#060d18] text-sky-50',
      card: 'bg-white/10 border-white/15',
      sheet: 'bg-white/10 border-white/15',
      accent: 'bg-sky-300 text-sky-950',
      accentSoft: 'bg-sky-400/30 text-sky-100',
      muted: 'text-sky-100/70',
      border: 'border-white/20',
      divider: 'bg-white/20',
    },
    scroll: ['#0c182b', '#3a6a8c', '#7dd3fc'],
    glow: ['rgba(58,106,140,0.32)', 'rgba(0,0,0,0.38)'],
    seal: ['#3a6a8c', '#22415c', '#112233'],
  },
  {
    id: 'goldLeaf', label: 'Золото и айвори', tier: 'subscription', dark: false,
    tokens: {
      page: 'bg-gradient-to-b from-[#fbf7ef] via-[#f6efe1] to-[#efe4cf] text-[#3a2f1c]',
      card: 'bg-white/80 border-[#e3d4b4]',
      sheet: 'bg-white/85 border-[#e3d4b4]',
      accent: 'bg-[#8a6a2f] text-white',
      accentSoft: 'bg-[#e8d9b5] text-[#5a4520]',
      muted: 'text-[#6b5a3c]',
      border: 'border-[#e3d4b4]',
      divider: 'bg-[#dcc9a2]',
    },
    scroll: ['#f6efe1', '#d4b878', '#8a6a2f'],
    glow: ['rgba(212,184,120,0.28)', 'rgba(138,106,47,0.12)'],
    seal: ['#a8853f', '#6e5423', '#3a2c10'],
  },
];

export const DEFAULT_PALETTE_ID = 'mint';

/** Legacy templateId values keep working and land on a free palette. */
const LEGACY: Record<string, string> = {
  classic: 'graphite',
  light: 'mint',
};

export interface ResolvedPalette extends Palette {
  css: string;
  glowImage: string;
  sealImage: string;
}

export function resolvePalette(templateId?: string | null): ResolvedPalette {
  const raw = typeof templateId === 'string' ? templateId.trim() : '';
  const mapped = LEGACY[raw] ?? raw;
  const palette =
    PALETTES.find((item) => item.id === mapped) ??
    PALETTES.find((item) => item.id === DEFAULT_PALETTE_ID) ??
    PALETTES[0];

  const [track, thumb, hover] = palette.scroll;
  const [glowA, glowB] = palette.glow;
  const [sealFrom, sealMid, sealTo] = palette.seal;

  const css = `
    html { scroll-behavior: smooth; }
    section[id] { scroll-margin-top: 76px; }
    body { scrollbar-width: thin; scrollbar-color: ${thumb} ${track}; }
    body::-webkit-scrollbar { width: 10px; }
    body::-webkit-scrollbar-track { background: ${track}; }
    body::-webkit-scrollbar-thumb { background: ${thumb}; border-radius: 999px; border: 2px solid ${track}; }
    body::-webkit-scrollbar-thumb:hover { background: ${hover}; }
    @keyframes zovi-rise { from { opacity: 0; transform: translateY(22px); } to { opacity: 1; transform: none; } }
    .zovi-rise { animation: zovi-rise .75s cubic-bezier(.22,1,.36,1) both; }
    @media (prefers-reduced-motion: reduce) {
      html { scroll-behavior: auto; }
      .zovi-rise { animation: none; }
    }
  `;

  return {
    ...palette,
    css,
    glowImage: `radial-gradient(60% 42% at 50% 0%, ${glowA}, transparent 70%), radial-gradient(70% 50% at 50% 100%, ${glowB}, transparent 72%)`,
    sealImage: `radial-gradient(circle at 32% 26%, ${sealFrom} 0%, ${sealMid} 58%, ${sealTo} 100%)`,
  };
}
