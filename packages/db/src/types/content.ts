/**
 * Event invitation content model.
 *
 * Stored as a single `jsonb` column on `events`, so the database keeps
 * only two tables: `events` and `invites`.
 *
 * PRIVACY BOUNDARY
 * ----------------
 * No personal contact data is stored here at all: no organizer phone,
 * no WhatsApp, no Telegram handle. Guests already have a channel to the
 * organizer - the messenger the invite link arrived in.
 * Guest identities never live here either: the organizer keeps the
 * "inviteToken -> guest name" map on their own device only.
 * Venue address IS stored on purpose: it describes the event, not a person,
 * and it is printed on the invitation anyway.
 * Free-text guest answers are encrypted client-side before they reach the API.
 *
 * PURITY RULES
 * ------------
 * Every function in this file is pure and deterministic. No I/O, no Date.now(),
 * no Math.random(). The same input must produce the same output on the server
 * and in the browser, otherwise React hydration breaks and the PWA goes black.
 */

export const CONTENT_SCHEMA_VERSION = 1;

/* ------------------------------------------------------------------ */
/* Block kinds                                                         */
/* ------------------------------------------------------------------ */

export type BlockKind =
  | 'envelope'
  | 'hero'
  | 'greeting'
  | 'calendar'
  | 'venue'
  | 'timing'
  | 'dressCode'
  | 'countdown'
  | 'gifts'
  | 'format'
  | 'transfer'
  | 'rsvp'
  | 'photoGroup'
  | 'outro';

export interface BlockMeta {
  kind: BlockKind;
  /** Russian UI label, used by the block editor. */
  label: string;
  hint: string;
  /** Cannot be switched off: the invitation breaks without it. */
  essential: boolean;
}

export const BLOCK_KINDS: readonly BlockKind[] = [
  'envelope',
  'hero',
  'greeting',
  'calendar',
  'venue',
  'timing',
  'dressCode',
  'countdown',
  'gifts',
  'format',
  'transfer',
  'rsvp',
  'photoGroup',
  'outro',
];

export const BLOCK_META: readonly BlockMeta[] = [
  {
    kind: 'envelope',
    label: 'Конверт',
    hint: 'Экран-разблокировка. Он же даёт разрешение на музыку в iOS Safari',
    essential: false,
  },
  {
    kind: 'hero',
    label: 'Обложка',
    hint: 'Открытка 3:4: заголовок, дата, место',
    essential: true,
  },
  {
    kind: 'greeting',
    label: 'Обращение',
    hint: '«Дорогие гости!» и текст приглашения',
    essential: false,
  },
  {
    kind: 'calendar',
    label: 'Календарь',
    hint: 'Сетка месяца с выделенной датой события',
    essential: false,
  },
  {
    kind: 'venue',
    label: 'Место',
    hint: 'Площадка, адрес и кнопка карты',
    essential: false,
  },
  {
    kind: 'timing',
    label: 'Программа дня',
    hint: 'Тайминг: сбор гостей, церемония, банкет, торт',
    essential: false,
  },
  {
    kind: 'dressCode',
    label: 'Дресс-код',
    hint: 'Палитра и примеры образов',
    essential: false,
  },
  {
    kind: 'countdown',
    label: 'Таймер',
    hint: 'Обратный отсчёт до начала',
    essential: false,
  },
  {
    kind: 'gifts',
    label: 'Подарки и цветы',
    hint: 'Пожелания по подаркам',
    essential: false,
  },
  {
    kind: 'format',
    label: 'Формат',
    hint: 'Например 18+ или «без детей»',
    essential: false,
  },
  {
    kind: 'transfer',
    label: 'Трансфер',
    hint: 'Точка сбора и время',
    essential: false,
  },
  {
    kind: 'rsvp',
    label: 'Анкета гостя',
    hint: 'Присутствие, число человек, вопросы. Без ввода ФИО',
    essential: false,
  },
  {
    kind: 'photoGroup',
    label: 'Фото-группа',
    hint: 'Ссылка на чат для фото и видео',
    essential: false,
  },
  {
    kind: 'outro',
    label: 'Финал',
    hint: '«Ждём вас!» и подпись',
    essential: false,
  },
];

const BLOCK_KIND_SET: ReadonlySet<string> = new Set(BLOCK_KINDS);

export function isBlockKind(value: unknown): value is BlockKind {
  return typeof value === 'string' && BLOCK_KIND_SET.has(value);
}

export function blockMeta(kind: BlockKind): BlockMeta {
  return BLOCK_META.find((meta) => meta.kind === kind) ?? BLOCK_META[1];
}

/* ------------------------------------------------------------------ */
/* Block descriptor                                                    */
/* ------------------------------------------------------------------ */

export interface ContentBlock {
  /** Stable literal id. Never generate randomly during render. */
  id: string;
  kind: BlockKind;
  enabled: boolean;
  /** Integer, contiguous, zero-based. */
  order: number;
  /** Optional overrides of the default section headings. */
  kicker: string;
  title: string;
}

/* ------------------------------------------------------------------ */
/* Venue                                                               */
/* ------------------------------------------------------------------ */

export type MapProvider = 'yandex' | 'google' | 'link';

export interface VenueContent {
  name: string;
  address: string;
  /**
   * WGS-84 degrees. MUST stay fractional.
   * Never store these in an INTEGER column and never Math.round() them:
   * rounding moves the venue by up to ~80 km.
   */
  lat: number | null;
  lng: number | null;
  mapProvider: MapProvider;
  /** Used when mapProvider === 'link' or no API key is configured. */
  mapUrl: string;
  taxiUrl: string;
}

/* ------------------------------------------------------------------ */
/* Timing                                                              */
/* ------------------------------------------------------------------ */

export type TimingIconKey =
  | 'gathering'
  | 'ceremony'
  | 'banquet'
  | 'cake'
  | 'dance'
  | 'photo'
  | 'music'
  | 'fireworks'
  | 'gift'
  | 'toast'
  | 'bouquet'
  | 'candles'
  | 'balloons'
  | 'surprise'
  | 'karaoke'
  | 'confetti'
  | 'cocktail'
  | 'dj'
  | 'medal'
  | 'speech'
  | 'keynote'
  | 'coffee'
  | 'networking'
  | 'transfer'
  | 'finish';

export const TIMING_ICON_KEYS: readonly TimingIconKey[] = [
  'gathering',
  'ceremony',
  'banquet',
  'cake',
  'dance',
  'photo',
  'music',
  'fireworks',
  'gift',
  'toast',
  'bouquet',
  'candles',
  'balloons',
  'surprise',
  'karaoke',
  'confetti',
  'cocktail',
  'dj',
  'medal',
  'speech',
  'keynote',
  'coffee',
  'networking',
  'transfer',
  'finish',
];

export interface TimingItem {
  id: string;
  /** 'HH:mm', 24h. Kept as text to avoid timezone drift. */
  time: string;
  title: string;
  note: string;
  iconKey: TimingIconKey;
}

/* ------------------------------------------------------------------ */
/* Dress code                                                          */
/* ------------------------------------------------------------------ */

export interface DressCodeContent {
  /** Hex colors, e.g. '#B7A99A'. */
  palette: string[];
  womenText: string;
  menText: string;
  womenLooks: string[];
  menLooks: string[];
}


/* ------------------------------------------------------------------ */
/* Gifts                                                               */
/* ------------------------------------------------------------------ */

export interface GiftsContent {
  chips: string[];
  note: string;
  avoid: string[];
}

/* ------------------------------------------------------------------ */
/* Transfer                                                            */
/* ------------------------------------------------------------------ */

export interface TransferContent {
  meetPoint: string;
  departTime: string;
  returnTime: string;
  vehicle: string;
  note: string;
}

/* ------------------------------------------------------------------ */
/* Format                                                              */
/* ------------------------------------------------------------------ */

export interface FormatContent {
  chips: string[];
  note: string;
}

/* ------------------------------------------------------------------ */
/* Photo Group                                                         */
/* ------------------------------------------------------------------ */

export interface PhotoGroupContent {
  albumUrl: string;
  hashtag: string;
  note: string;
}

/* ------------------------------------------------------------------ */
/* Music (global floating player, not a scroll section)                */
/* ------------------------------------------------------------------ */

export interface MusicContent {
  enabled: boolean;
  /** Id from the web app track preset list, or empty for none. */
  trackId: string;
  /** Absolute https URL to a custom mp3. Overrides trackId when set. */
  customUrl: string;
  /** 0..100, integer. */
  volume: number;
  /**
   * iOS Safari rejects play() outside a user gesture.
   * The envelope unlock click is that gesture. Keep this true when
   * the envelope block is enabled.
   */
  startAfterUnlock: boolean;
}

/* ------------------------------------------------------------------ */
/* Guest survey                                                        */
/* ------------------------------------------------------------------ */

export type SurveyQuestionKind = 'single' | 'multi' | 'text';

export interface SurveyQuestion {
  id: string;
  label: string;
  kind: SurveyQuestionKind;
  options: string[];
  required: boolean;
  note: string;
}

export interface SurveyContent {
  enabled: boolean;
  /** ISO 8601 UTC string, or null for "no deadline". */
  deadline: string | null;
  allowChangeAnswer: boolean;
  /** Guest picks 1..allowedSeats. Server stores an integer, never a name. */
  askPartySize: boolean;
  questions: SurveyQuestion[];
  thankYouText: string;
}

/**
 * Built-in question ids. The presence question is rendered by the RSVP block
 * itself and is never editable as free text, so the organizer cannot
 * accidentally ask for a full name.
 */
export const PRESENCE_QUESTION_ID = 'q-presence';
export const DRINKS_QUESTION_ID = 'q-drinks';

/* ------------------------------------------------------------------ */
/* Root content object                                                 */
/* ------------------------------------------------------------------ */

export interface EventContent {
  schemaVersion: number;
  blocks: ContentBlock[];
  greeting: string;
  greetingSignature: string;
  venue: VenueContent;
  timing: TimingItem[];
  dressCode: DressCodeContent;
  gifts: GiftsContent;
  format: FormatContent;
  transfer: TransferContent;
  photoGroup: PhotoGroupContent;
  outro: string;
  outroSignature: string;
  music: MusicContent;
  survey: SurveyContent;
}

/* ------------------------------------------------------------------ */
/* Defaults                                                            */
/* ------------------------------------------------------------------ */

interface BlockSeed {
  kind: BlockKind;
  enabled: boolean;
}

const DEFAULT_BLOCK_SEEDS: readonly { kind: BlockKind; enabled: boolean }[] = [
  { kind: 'envelope', enabled: true },
  { kind: 'hero', enabled: true },
  { kind: 'greeting', enabled: true },
  { kind: 'calendar', enabled: true },
  { kind: 'venue', enabled: true },
  { kind: 'timing', enabled: true },
  { kind: 'dressCode', enabled: false },
  { kind: 'rsvp', enabled: true },
  { kind: 'format', enabled: false },
  { kind: 'gifts', enabled: false },
  { kind: 'photoGroup', enabled: false },
  { kind: 'transfer', enabled: false },
  { kind: 'outro', enabled: true },
  { kind: 'countdown', enabled: true },
];

export function emptyContent(): EventContent {
  return {
    schemaVersion: CONTENT_SCHEMA_VERSION,
    blocks: DEFAULT_BLOCK_SEEDS.map((seed, index) => ({
      id: `blk-${seed.kind}`,
      kind: seed.kind,
      enabled: seed.enabled,
      order: index,
      kicker: '',
      title: '',
    })),
    greeting: '',
    greetingSignature: '',
    venue: {
      name: '',
      address: '',
      lat: null,
      lng: null,
      mapProvider: 'yandex',
      mapUrl: '',
      taxiUrl: '',
    },
    timing: [],
    dressCode: {
      palette: [],
      womenText: '',
      menText: '',
      womenLooks: [],
      menLooks: [],
    },
    gifts: '',
    formatNote: '',
    transfer: '',
    photoGroupUrl: '',
    photoGroupText: '',
    outro: '',
    outroSignature: '',
    music: {
      enabled: false,
      trackId: '',
      customUrl: '',
      volume: 40,
      startAfterUnlock: true,
    },
    survey: {
      enabled: true,
      deadline: null,
      allowChangeAnswer: true,
      askPartySize: true,
      questions: [
        {
          id: DRINKS_QUESTION_ID,
          label: 'Что предпочитаете из напитков?',
          kind: 'multi',
          options: [
            'Вино',
            'Шампанское',
            'Крепкие напитки',
            'Безалкогольные',
          ],
          required: false,
          note: '',
        },
      ],
      thankYouText: 'Спасибо! Ваш ответ сохранён.',
    },
  };
}

/* ------------------------------------------------------------------ */
/* Safe readers (unknown -> typed, no `any`)                           */
/* ------------------------------------------------------------------ */

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function readBool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function readInt(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = typeof value === 'number' ? value : Number.NaN;
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

function readFloatOrNull(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return value;
}

function readStringArray(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .slice(0, limit);
}

function readEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

/* ------------------------------------------------------------------ */
/* Normalization                                                       */
/* ------------------------------------------------------------------ */

const MAP_PROVIDERS: readonly MapProvider[] = ['yandex', 'google', 'link'];
const QUESTION_KINDS: readonly SurveyQuestionKind[] = ['single', 'multi', 'text'];

function normalizeBlocks(value: unknown, fallback: ContentBlock[]): ContentBlock[] {
  if (!Array.isArray(value)) return fallback;

  const seenIds = new Set<string>();
  const seenKinds = new Set<BlockKind>();
  const result: ContentBlock[] = [];

  for (const raw of value) {
    const record = asRecord(raw);
    if (!record) continue;
    if (!isBlockKind(record.kind)) continue;
    if (seenKinds.has(record.kind)) continue;

    const id = readString(record.id, `blk-${record.kind}`);
    if (seenIds.has(id)) continue;

    seenIds.add(id);
    seenKinds.add(record.kind);
    result.push({
      id,
      kind: record.kind,
      enabled: blockMeta(record.kind).essential
        ? true
        : readBool(record.enabled, false),
      order: readInt(record.order, result.length, 0, 999),
      kicker: readString(record.kicker, ''),
      title: readString(record.title, ''),
    });
  }

  if (result.length === 0) return fallback;

  for (const seed of DEFAULT_BLOCK_SEEDS) {
    if (!blockMeta(seed.kind).essential) continue;
    if (seenKinds.has(seed.kind)) continue;
    result.push({
      id: `blk-${seed.kind}`,
      kind: seed.kind,
      enabled: true,
      order: result.length,
      kicker: '',
      title: '',
    });
    seenKinds.add(seed.kind);
  }

  return sortBlocks(result).map((block, index) => ({ ...block, order: index }));
}

function normalizeTiming(value: unknown): TimingItem[] {
  if (!Array.isArray(value)) return [];
  const result: TimingItem[] = [];
  value.forEach((raw, index) => {
    const record = asRecord(raw);
    if (!record) return;
    result.push({
      id: readString(record.id, `timing-${index}`),
      time: readString(record.time, ''),
      title: readString(record.title, ''),
      note: readString(record.note, ''),
      iconKey: readEnum(record.iconKey, TIMING_ICON_KEYS, 'gathering'),
    });
  });
  return result.slice(0, 24);
}

function normalizeQuestions(value: unknown, fallback: SurveyQuestion[]): SurveyQuestion[] {
  if (!Array.isArray(value)) return fallback;
  const result: SurveyQuestion[] = [];
  const seen = new Set<string>([PRESENCE_QUESTION_ID]);

  value.forEach((raw, index) => {
    const record = asRecord(raw);
    if (!record) return;
    const id = readString(record.id, `q-${index}`);
    if (seen.has(id)) return;
    seen.add(id);
    result.push({
      id,
      label: readString(record.label, ''),
      kind: readEnum(record.kind, QUESTION_KINDS, 'single'),
      options: readStringArray(record.options, 12),
      required: readBool(record.required, false),
      note: readString(record.note, ''),
    });
  });

  return result.slice(0, 12);
}

/**
 * Accepts anything that came out of the jsonb column (including null for
 * legacy rows) and returns a complete, valid EventContent.
 * Unknown block kinds are dropped, so a removed block like the old
 * organizer contacts section disappears cleanly.
 * Pure: safe to call during SSR and in the browser.
 */
export function normalizeContent(raw: unknown): EventContent {
  const base = emptyContent();
  const record = asRecord(raw);
  if (!record) return base;

  const venue = asRecord(record.venue);
  const dress = asRecord(record.dressCode);
  const music = asRecord(record.music);
  const survey = asRecord(record.survey);

  return { ...(raw as any),
    schemaVersion: CONTENT_SCHEMA_VERSION,
    blocks: normalizeBlocks(record.blocks, base.blocks),
    greeting: readString(record.greeting, base.greeting),
    greetingSignature: readString(record.greetingSignature, base.greetingSignature),
    venue: venue
      ? {
          name: readString(venue.name, ''),
          address: readString(venue.address, ''),
          lat: readFloatOrNull(venue.lat),
          lng: readFloatOrNull(venue.lng),
          mapProvider: readEnum(venue.mapProvider, MAP_PROVIDERS, 'yandex'),
          mapUrl: readString(venue.mapUrl, ''),
          taxiUrl: readString(venue.taxiUrl, ''),
        }
      : base.venue,
    timing: normalizeTiming(record.timing),
    dressCode: dress
      ? {
          palette: readStringArray(dress.palette, 10),
          womenText: readString(dress.womenText, ''),
          menText: readString(dress.menText, ''),
          womenLooks: readStringArray(dress.womenLooks, 8),
          menLooks: readStringArray(dress.menLooks, 8),
        }
      : base.dressCode,
    gifts: asRecord(record.gifts)
      ? {
          chips: readStringArray((record.gifts as any).chips, 20),
          note: readString((record.gifts as any).note, ''),
          avoid: readStringArray((record.gifts as any).avoid, 20),
        }
      : base.gifts,
    format: asRecord(record.format)
      ? {
          chips: readStringArray((record.format as any).chips, 20),
          note: readString((record.format as any).note, ''),
        }
      : base.format,
    transfer: asRecord(record.transfer)
      ? {
          meetPoint: readString((record.transfer as any).meetPoint, ''),
          departTime: readString((record.transfer as any).departTime, ''),
          returnTime: readString((record.transfer as any).returnTime, ''),
          vehicle: readString((record.transfer as any).vehicle, ''),
          note: readString((record.transfer as any).note, ''),
        }
      : base.transfer,
    photoGroup: asRecord(record.photoGroup)
      ? {
          albumUrl: readString((record.photoGroup as any).albumUrl, ''),
          hashtag: readString((record.photoGroup as any).hashtag, ''),
          note: readString((record.photoGroup as any).note, ''),
        }
      : base.photoGroup,
    outro: readString(record.outro, ''),
    outroSignature: readString(record.outroSignature, ''),
    music: music
      ? {
          enabled: readBool(music.enabled, false),
          trackId: readString(music.trackId, ''),
          customUrl: readString(music.customUrl, ''),
          volume: readInt(music.volume, 40, 0, 100),
          startAfterUnlock: readBool(music.startAfterUnlock, true),
        }
      : base.music,
    survey: survey
      ? {
          enabled: readBool(survey.enabled, true),
          deadline: typeof survey.deadline === 'string' ? survey.deadline : null,
          allowChangeAnswer: readBool(survey.allowChangeAnswer, true),
          askPartySize: readBool(survey.askPartySize, true),
          questions: normalizeQuestions(survey.questions, base.survey.questions),
          thankYouText: readString(survey.thankYouText, base.survey.thankYouText),
        }
      : base.survey,
  };
}

/* ------------------------------------------------------------------ */
/* Selectors                                                           */
/* ------------------------------------------------------------------ */

export function sortBlocks(blocks: readonly ContentBlock[]): ContentBlock[] {
  return [...blocks].sort((a, b) => a.order - b.order);
}

export function enabledBlocks(content: EventContent): ContentBlock[] {
  return sortBlocks(content.blocks).filter((block) => block.enabled);
}

export function findBlock(
  content: EventContent,
  kind: BlockKind,
): ContentBlock | undefined {
  return content.blocks.find((block) => block.kind === kind);
}

export function isBlockEnabled(content: EventContent, kind: BlockKind): boolean {
  return findBlock(content, kind)?.enabled === true;
}