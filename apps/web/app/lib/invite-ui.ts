/**
 * Shared design tokens and pure helpers for the invitation scroll page.
 *
 * PURITY / HYDRATION
 * ------------------
 * Every function here is deterministic. Calendar math uses UTC getters so the
 * server and the browser produce identical grids regardless of timezone.
 * Nothing in this file calls Date.now() implicitly: countdown takes `nowMs`
 * as an explicit argument. This keeps React hydration stable.
 */

export interface ThemeTokens {
  /** Page background + base text color. */
  page: string;
  /** Frosted panel used by RSVP and secondary sections. */
  sheet: string;
  /** Solid card surface for calendar / venue blocks. */
  card: string;
  /** Muted captions and labels. */
  muted: string;
  /** Hairline borders. */
  border: string;
  /** Accent background (highlighted calendar day, badges). */
  accent: string;
  /** Subtle accent background. */
  accentSoft: string;
  /** Divider line between sections. */
  divider: string;
}

/**
 * Keys match `events.templateId`. Values preserve the palette already used
 * on the live guest page, so existing invitations keep their look.
 */
export const THEMES: Record<string, ThemeTokens> = {
  classic: {
    page: 'bg-[#0a0a0a] text-white',
    sheet: 'bg-[#1a1a1a]/95 border border-white/10',
    card: 'bg-white/[0.04] border border-white/10',
    muted: 'text-gray-400',
    border: 'border-white/10',
    accent: 'bg-white text-black',
    accentSoft: 'bg-white/10 text-white',
    divider: 'bg-white/10',
  },
  light: {
    page: 'bg-gray-100 text-gray-900',
    sheet: 'bg-white/95 border border-gray-200',
    card: 'bg-white border border-gray-200',
    muted: 'text-gray-600',
    border: 'border-gray-200',
    accent: 'bg-gray-900 text-white',
    accentSoft: 'bg-gray-900/[0.06] text-gray-900',
    divider: 'bg-gray-200',
  },
  kids: {
    page: 'bg-[#fef08a] text-indigo-900',
    sheet: 'bg-white/95 border border-white/50',
    card: 'bg-white/90 border border-white/60',
    muted: 'text-indigo-700',
    border: 'border-indigo-900/10',
    accent: 'bg-indigo-600 text-white',
    accentSoft: 'bg-indigo-600/10 text-indigo-900',
    divider: 'bg-indigo-900/10',
  },
};

/** Same fallback as the current live page: unknown templateId -> kids. */
export function resolveTheme(templateId: unknown): ThemeTokens {
  if (typeof templateId === 'string' && THEMES[templateId]) return THEMES[templateId];
  return THEMES.kids;
}

/** Must stay in sync with the fonts loaded in app/layout.tsx. */
export const FONT_MAP: Record<string, string> = {
  Montserrat: 'var(--font-montserrat)',
  'Playfair Display': 'var(--font-playfair)',
  'Great Vibes': 'var(--font-great-vibes)',
  Caveat: 'var(--font-caveat)',
  Oswald: 'var(--font-oswald)',
  Literata: 'var(--font-literata)',
  'Poiret One': 'var(--font-poiret)',
};

/** Same fallback as the current live page. */
export function resolveFont(fontFamily: unknown): string {
  if (typeof fontFamily === 'string' && FONT_MAP[fontFamily]) return FONT_MAP[fontFamily];
  return FONT_MAP['Great Vibes'];
}

/* ------------------------------------------------------------------ */
/* Date formatting (fixed timezone -> identical on server and client)  */
/* ------------------------------------------------------------------ */

export const EVENT_TIMEZONE = 'Europe/Moscow';

const MONTHS_GENITIVE = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

export const MONTHS_NOMINATIVE = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

/** Monday-first, as used in Russian calendars. */
export const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function toDate(value: unknown): Date | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "24 декабря 2026" */
export function formatEventDate(value: unknown): string {
  const date = toDate(value);
  if (!date) return 'Дата уточняется';
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: EVENT_TIMEZONE,
  }).format(date);
}

/** "15:00" */
export function formatEventTime(value: unknown): string {
  const date = toDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: EVENT_TIMEZONE,
  }).format(date);
}

/** "среда" */
export function formatWeekday(value: unknown): string {
  const date = toDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long',
    timeZone: EVENT_TIMEZONE,
  }).format(date);
}

/* ------------------------------------------------------------------ */
/* Calendar grid                                                       */
/* ------------------------------------------------------------------ */

export interface CalendarCell {
  day: number;
  inMonth: boolean;
  isEventDay: boolean;
}

export interface CalendarGrid {
  monthLabel: string;
  year: number;
  cells: CalendarCell[];
}

/**
 * Builds a 6x42 cell Monday-first grid for the month of the event.
 * Returns null when the date is missing or invalid.
 * All math is UTC-based: no local timezone influence, no hydration drift.
 */
export function buildCalendarGrid(value: unknown): CalendarGrid | null {
  const date = toDate(value);
  if (!date) return null;

  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const eventDay = date.getUTCDate();

  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const lead = (firstWeekday + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const daysInPrevMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const cells: CalendarCell[] = [];

  for (let i = lead - 1; i >= 0; i -= 1) {
    cells.push({ day: daysInPrevMonth - i, inMonth: false, isEventDay: false });
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({ day, inMonth: true, isEventDay: day === eventDay });
  }
  let tail = 1;
  while (cells.length < 42) {
    cells.push({ day: tail, inMonth: false, isEventDay: false });
    tail += 1;
  }

  return { monthLabel: MONTHS_NOMINATIVE[month], year, cells };
}

/** Russian month name in genitive case, e.g. "декабря". */
export function monthGenitive(value: unknown): string {
  const date = toDate(value);
  if (!date) return '';
  return MONTHS_GENITIVE[date.getUTCMonth()];
}

/* ------------------------------------------------------------------ */
/* Countdown                                                           */
/* ------------------------------------------------------------------ */

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

/**
 * `nowMs` is injected on purpose. The component renders a neutral
 * placeholder during SSR and only starts ticking after mount, so the
 * server and client markup always match.
 */
export function countdownParts(target: unknown, nowMs: number): CountdownParts | null {
  const date = toDate(target);
  if (!date) return null;

  const diff = date.getTime() - nowMs;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }

  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    isPast: false,
  };
}

/** "12 дней" / "1 день" / "3 дня" */
export function pluralDays(count: number): string {
  const mod100 = count % 100;
  const mod10 = count % 10;
  if (mod100 >= 11 && mod100 <= 14) return 'дней';
  if (mod10 === 1) return 'день';
  if (mod10 >= 2 && mod10 <= 4) return 'дня';
  return 'дней';
}

/* ------------------------------------------------------------------ */
/* Venue                                                               */
/* ------------------------------------------------------------------ */

export type MapProvider = 'yandex' | 'google';

/**
 * Deep link to a map search by address. No API key required.
 * Coordinates are not used yet: events.location is a plain address string.
 */
export function buildMapUrl(address: unknown, provider: MapProvider = 'yandex'): string {
  const query = typeof address === 'string' ? address.trim() : '';
  if (!query) return '';
  const encoded = encodeURIComponent(query);
  return provider === 'google'
    ? `https://www.google.com/maps/search/?api=1&query=${encoded}`
    : `https://yandex.ru/maps/?text=${encoded}`;
}

/* ------------------------------------------------------------------ */
/* Small utilities                                                     */
/* ------------------------------------------------------------------ */

export function clampPercent(value: unknown, fallback: number): number {
  const parsed = typeof value === 'number' ? value : Number.NaN;
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(95, Math.max(5, Math.round(parsed)));
}

export function nonEmptyString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}