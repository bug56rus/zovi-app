'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import { useParams } from 'next/navigation';
import MainEditor from '../../../components/admin/MainEditor';
import BlocksEditor from '../../../components/admin/BlocksEditor';
import MusicEditor from '../../../components/admin/MusicEditor';
import SurveyEditor from '../../../components/admin/SurveyEditor';
import { FormatEditor, GiftsEditor, PhotoGroupEditor, TransferEditor } from '../../../components/admin/ExtraEditors';
import { resolvePalette } from '../../../lib/palettes';
import { playClick } from '../../../utils/sound';

/**
 * Наполнение приглашения — аккордеон из тринадцати разделов.
 * hasBody работает только с данными, body — только с JSX.
 * Программа и дресс-код встроены здесь, дресс-код с рейлом вешалок.
 */

type MusicValue = ComponentProps<typeof MusicEditor>['value'];
type SurveyValue = ComponentProps<typeof SurveyEditor>['value'];
type BlocksValue = ComponentProps<typeof BlocksEditor>['blocks'];
type BlockRow = BlocksValue[number];

interface TimingItem { id: string; time: string; title: string; note: string; iconKey: string }
interface DressValue { palette: string[]; womenText: string; menText: string; womenLooks: string[]; menLooks: string[] }
interface FormatValue { chips: string[]; note: string }
interface GiftsValue { chips: string[]; note: string; avoid: string[] }
interface PhotoValue { albumUrl: string; hashtag: string; note: string }
interface TransferValue { meetPoint: string; departTime: string; returnTime: string; vehicle: string; note: string }

interface ContentShape {
  blocks: BlocksValue;
  greeting: string;
  greetingSignature: string;
  venue: { name: string; address: string };
  timing: TimingItem[];
  dressCode: DressValue;
  format: FormatValue;
  gifts: GiftsValue;
  photoGroup: PhotoValue;
  transfer: TransferValue;
  outro: string;
  outroSignature: string;
  survey: SurveyValue;
  music: MusicValue;
}

const SECTIONS = [
  { id: 'main', label: 'Основное', icon: '⚙️', hint: 'Название, дата, обложка и палитра' },
  { id: 'order', label: 'Секции', icon: '🧩', hint: 'Порядок и видимость у гостя' },
  { id: 'greeting', label: 'Обращение', icon: '✉️', hint: 'Письмо и подпись' },
  { id: 'timing', label: 'Программа дня', icon: '🕒', hint: 'Тайминг и иконки' },
  { id: 'dressCode', label: 'Дресс-код', icon: '🎨', hint: 'Палитра и образы' },
  { id: 'venue', label: 'Место', icon: '📍', hint: 'Площадка и адрес' },
  { id: 'format', label: 'Формат', icon: '🥂', hint: 'Как пройдёт вечер' },
  { id: 'gifts', label: 'Подарки и цветы', icon: '🎁', hint: 'Пожелания гостям' },
  { id: 'photoGroup', label: 'Фото-группа', icon: '📸', hint: 'Альбом и хештег' },
  { id: 'transfer', label: 'Трансфер', icon: '🚌', hint: 'Точка сбора и рейсы' },
  { id: 'rsvp', label: 'Анкета гостя', icon: '✍️', hint: 'Вопросы и ответы' },
  { id: 'outro', label: 'Финал', icon: '✨', hint: 'Прощание и подпись' },
  { id: 'music', label: 'Музыка', icon: '🎵', hint: 'Трек и громкость' },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

const GUEST_BLOCKS = [
  { kind: 'envelope', label: 'Конверт', icon: '💌' },
  { kind: 'greeting', label: 'Обращение', icon: '✉️' },
  { kind: 'calendar', label: 'Календарь', icon: '📅' },
  { kind: 'venue', label: 'Место', icon: '📍' },
  { kind: 'timing', label: 'Программа дня', icon: '🕒' },
  { kind: 'dressCode', label: 'Дресс-код', icon: '🎨' },
  { kind: 'format', label: 'Формат', icon: '🥂' },
  { kind: 'gifts', label: 'Подарки и цветы', icon: '🎁' },
  { kind: 'photoGroup', label: 'Фото-группа', icon: '📸' },
  { kind: 'transfer', label: 'Трансфер', icon: '🚌' },
  { kind: 'rsvp', label: 'Анкета гостя', icon: '✍️' },
  { kind: 'outro', label: 'Финал', icon: '✨' },
  { kind: 'countdown', label: 'Таймер', icon: '⏳' },
];

const ALL_KINDS = ['envelope', 'hero', ...GUEST_BLOCKS.map((b) => b.kind)];
const BOUND: ReadonlySet<string> = new Set(['greeting', 'timing', 'dressCode', 'venue', 'format', 'gifts', 'photoGroup', 'transfer', 'rsvp', 'outro']);
const DEFAULT_ENABLED: ReadonlySet<string> = new Set(['envelope', 'hero', 'greeting', 'calendar', 'venue', 'timing', 'rsvp', 'outro', 'countdown']);
const TIMING_ICONS = [
  { key: 'gathering', label: 'Сбор гостей' },
  { key: 'ceremony', label: 'Церемония' },
  { key: 'banquet', label: 'Банкет' },
  { key: 'dance', label: 'Танцы' },
  { key: 'cake', label: 'Торт' },
  { key: 'finish', label: 'Финал' },
];

function text(v: unknown): string { return typeof v === 'string' ? v : ''; }
function strList(v: unknown): string[] { return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; }
function obj(v: unknown): Record<string, unknown> { return v && typeof v === 'object' ? (v as Record<string, unknown>) : {}; }
function filled(v: unknown): boolean {
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === 'string') return v.trim().length > 0;
  if (v && typeof v === 'object') return Object.values(v as Record<string, unknown>).some(filled);
  return v === true;
}
function uid(prefix: string): string { return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`; }

function completeBlocks(raw: unknown): BlocksValue {
  const stored = Array.isArray(raw) ? (raw as Partial<BlockRow>[]).filter((b) => b && typeof b.kind === 'string') : [];
  const byKind = new Map<string, Partial<BlockRow>>();
  for (const b of stored) byKind.set(String(b.kind), b);
  const out: BlockRow[] = [];
  ALL_KINDS.forEach((kind, index) => {
    const saved = byKind.get(kind);
    byKind.delete(kind);
    out.push({ kind, enabled: saved ? saved.enabled === true : DEFAULT_ENABLED.has(kind), order: typeof saved?.order === 'number' ? saved.order : index, kicker: text(saved?.kicker), title: text(saved?.title) } as unknown as BlockRow);
  });
  let tail = ALL_KINDS.length;
  for (const b of byKind.values()) out.push({ kind: String(b.kind), enabled: b.enabled === true, order: typeof b.order === 'number' ? b.order : tail++, kicker: text(b.kicker), title: text(b.title) } as unknown as BlockRow);
  return out.sort((a, b) => a.order - b.order).map((b, i) => ({ ...b, order: i })) as BlocksValue;
}

function shape(source: Record<string, unknown>, legacy: Record<string, unknown>): ContentShape {
  const venue = obj(source.venue);
  const dress = obj(source.dressCode);
  const survey = obj(source.survey);
  const music = obj(source.music);
  const format = obj(source.format);
  const gifts = obj(source.gifts);
  const photo = obj(source.photoGroup);
  const transfer = obj(source.transfer);
  const timing = Array.isArray(source.timing) ? source.timing : [];
  return {
    blocks: completeBlocks(source.blocks),
    greeting: text(source.greeting) || text(legacy.description),
    greetingSignature: text(source.greetingSignature),
    venue: { name: text(venue.name), address: text(venue.address) || text(legacy.location) },
    timing: timing.map((row, i) => { const r = obj(row); return { id: text(r.id) || uid(`t${i}`), time: text(r.time), title: text(r.title), note: text(r.note), iconKey: text(r.iconKey) || 'gathering' }; }),
    dressCode: { palette: strList(dress.palette), womenText: text(dress.womenText), menText: text(dress.menText), womenLooks: strList(dress.womenLooks), menLooks: strList(dress.menLooks) },
    format: { chips: strList(format.chips), note: text(format.note) },
    gifts: { chips: strList(gifts.chips), note: text(gifts.note), avoid: strList(gifts.avoid) },
    photoGroup: { albumUrl: text(photo.albumUrl), hashtag: text(photo.hashtag), note: text(photo.note) },
    transfer: { meetPoint: text(transfer.meetPoint), departTime: text(transfer.departTime), returnTime: text(transfer.returnTime), vehicle: text(transfer.vehicle), note: text(transfer.note) },
    outro: text(source.outro),
    outroSignature: text(source.outroSignature),
    survey: { enabled: survey.enabled === true, questions: Array.isArray(survey.questions) ? survey.questions : [] } as unknown as SurveyValue,
    music: { enabled: music.enabled === true, customUrl: text(music.customUrl), volume: typeof music.volume === 'number' ? music.volume : 40, startAfterUnlock: music.startAfterUnlock !== false } as unknown as MusicValue,
  };
}

function hasBody(c: ContentShape, id: string): boolean {
  switch (id) {
    case 'greeting': return Boolean(c.greeting.trim() || c.greetingSignature.trim());
    case 'venue': return Boolean(c.venue.name.trim() || c.venue.address.trim());
    case 'timing': return c.timing.some((r) => r.title.trim() || r.time.trim());
    case 'dressCode': return Boolean(c.dressCode.palette.length || c.dressCode.womenText.trim() || c.dressCode.menText.trim() || c.dressCode.womenLooks.length || c.dressCode.menLooks.length);
    case 'format': return c.format.chips.length > 0 || c.format.note.trim().length > 0;
    case 'gifts': return c.gifts.chips.length > 0 || c.gifts.note.trim().length > 0 || c.gifts.avoid.length > 0;
    case 'photoGroup': return Boolean(c.photoGroup.albumUrl.trim() || c.photoGroup.hashtag.trim() || c.photoGroup.note.trim());
    case 'transfer': return Boolean(c.transfer.meetPoint.trim() || c.transfer.departTime.trim() || c.transfer.returnTime.trim() || c.transfer.note.trim());
    case 'rsvp': return filled(c.survey);
    case 'outro': return Boolean(c.outro.trim() || c.outroSignature.trim());
    case 'music': return obj(c.music).enabled === true;
    default: return true;
  }
}

const CSS = `
  .zovi-scroll { scrollbar-width: thin; scrollbar-color: var(--zovi-thumb) transparent; }
  .zovi-scroll::-webkit-scrollbar { width: 10px; height: 8px; }
  .zovi-scroll::-webkit-scrollbar-track { background: transparent; }
  .zovi-scroll::-webkit-scrollbar-thumb { background: var(--zovi-thumb); border-radius: 999px; border: 3px solid transparent; background-clip: content-box; }
  .zovi-scroll::-webkit-scrollbar-thumb:hover { background: var(--zovi-thumb-hover); background-clip: content-box; }
  .zovi-acc { display: grid; transition: grid-template-rows .34s cubic-bezier(.16,1,.3,1); }
  .zovi-acc > div { overflow: hidden; }
  @keyframes zovi-sec-in { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
  .zovi-sec-in { animation: zovi-sec-in .45s cubic-bezier(.16,1,.3,1) both; }
  @keyframes zovi-flash { 0%{opacity:0;transform:translateY(-6px)} 15%{opacity:1;transform:none} 85%{opacity:1} 100%{opacity:0} }
  .zovi-flash { animation: zovi-flash 2.2s ease both; }
  @media (prefers-reduced-motion: reduce) { .zovi-sec-in, .zovi-flash { animation: none; } .zovi-acc { transition: none; } }
`;

function Switch({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className={`relative h-7 w-12 shrink-0 rounded-full transition active:scale-95 ${on ? 'bg-stone-900' : 'bg-stone-300'}`}>
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  );
}

function Field({ label, hint, value, onChange, placeholder, multiline }: {
  label: string; hint?: string; value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-stone-500">{label}</label>
      {multiline ? (
        <textarea rows={4} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-[14px] leading-relaxed text-stone-900 placeholder:text-stone-300 focus:border-stone-400 focus:outline-none" />
      ) : (
        <input type="text" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-[14px] text-stone-900 placeholder:text-stone-300 focus:border-stone-400 focus:outline-none" />
      )}
      {hint ? <p className="mt-1 text-[11px] text-stone-500">{hint}</p> : null}
    </div>
  );
}

function ListEditor({ label, items, onChange, placeholder }: { label: string; items: string[]; onChange: (n: string[]) => void; placeholder: string }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3">
      <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-stone-400">{label}</p>
      <div className="flex flex-col gap-2">
        {items.map((item, index) => (
          <div key={index} className="flex items-center gap-2">
            <input type="text" value={item} placeholder={placeholder}
              onChange={(e) => onChange(items.map((v, i) => (i === index ? e.target.value : v)))}
              className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[12px] text-stone-900 focus:border-stone-400 focus:outline-none" />
            <button type="button" aria-label="Удалить" onClick={() => onChange(items.filter((_, i) => i !== index))}
              className="h-7 w-7 shrink-0 rounded-lg border border-stone-200 bg-white text-stone-500 transition hover:bg-rose-50 hover:text-rose-600 active:scale-95">✕</button>
          </div>
        ))}
        {items.length === 0 ? <p className="text-[11px] text-stone-400">Пока пусто</p> : null}
      </div>
      <button type="button" onClick={() => onChange([...items, ''])}
        className="mt-2 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-700 transition hover:bg-stone-50 active:scale-95">+ Добавить</button>
    </div>
  );
}

function HangerRail({ colors }: { colors: string[] }) {
  const shown = colors.length ? colors.slice(0, 6) : ['#d8c7b8', '#b9a08c', '#8d6f5d'];
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-3">
      <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-stone-400">Рейл образов</p>
      <div className="relative flex items-end justify-center gap-3 pt-6">
        <span className="absolute left-2 right-2 top-3 h-0.5 rounded bg-stone-300" aria-hidden="true" />
        {shown.map((color, index) => (
          <div key={index} className="flex flex-col items-center">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M7 2 a2 2 0 1 1 2 2 v2" fill="none" stroke="#a8a29e" strokeWidth="1.4" />
              <path d="M2 8 L7 6 L12 8" fill="none" stroke="#a8a29e" strokeWidth="1.4" />
            </svg>
            <svg width="40" height="56" viewBox="0 0 40 56" aria-hidden="true">
              {index % 2 === 0 ? (
                <path d="M14 6 L26 6 L30 16 L26 20 L28 52 L12 52 L14 20 L10 16 Z" fill={color} stroke="#00000022" />
              ) : (
                <path d="M13 6 L20 10 L27 6 L31 16 L27 18 L27 52 L13 52 L13 18 L9 16 Z" fill={color} stroke="#00000022" />
              )}
            </svg>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ContentEditor() {
  const params = useParams();
  const eventId = String(params?.eventId ?? '');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState(false);
  const [title, setTitle] = useState('Приглашение');
  const [paletteId, setPaletteId] = useState('mint');
  const [content, setContent] = useState<ContentShape | null>(null);
  const [baseline, setBaseline] = useState('');
  const [open, setOpen] = useState<SectionId | null>('main');
  const [active, setActive] = useState<SectionId>('main');
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);
  const [openHeading, setOpenHeading] = useState<string | null>(null);

  const headerRef = useRef<HTMLElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const frame = useRef<number | null>(null);
  const flashTimer = useRef<number | null>(null);
  const scrollTimer = useRef<number | null>(null);

  const token = typeof window !== 'undefined' ? localStorage.getItem(`admin_token_${eventId}`) : null;
  const palette = resolvePalette(paletteId);
  const accent = palette.scroll[2];
  const onAccent = palette.dark ? '#141414' : '#ffffff';

  const refreshEvent = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/events/${eventId}`, { headers: { 'X-Admin-Token': token }, cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json();
      setTitle(json.event?.title ?? 'Приглашение');
      setPaletteId(json.event?.templateId ?? 'mint');
    } catch { /* прежние значения */ }
  }, [eventId, token]);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (!token) { setError('Нет ключа доступа. Откройте наполнение по ссылке с ключом.'); setLoading(false); return; }
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/events/${eventId}`, { headers: { 'X-Admin-Token': token }, cache: 'no-store' });
        if (!res.ok) throw new Error(String(res.status));
        const json = await res.json();
        if (!alive) return;
        const shaped = shape(obj(json.event?.content), obj(json.event));
        setTitle(json.event?.title ?? 'Приглашение');
        setPaletteId(json.event?.templateId ?? 'mint');
        setContent(shaped);
        setBaseline(JSON.stringify(shaped));
      } catch { if (alive) setError('Не удалось загрузить наполнение. Проверьте связь.'); }
      finally { if (alive) setLoading(false); }
    };
    void load();
    return () => { alive = false; };
  }, [eventId, token]);

  const dirty = content !== null && JSON.stringify(content) !== baseline;

  const patch = useCallback((changes: Partial<ContentShape>) => {
    setContent((current) => {
      if (!current) return current;
      const next: ContentShape = { ...current, ...changes };
      const watched = ['greeting', 'timing', 'dressCode', 'venue', 'format', 'gifts', 'photoGroup', 'transfer', 'outro'];
      const gained = watched.filter((id) => !hasBody(current, id) && hasBody(next, id));
      if (gained.length > 0) {
        next.blocks = next.blocks.map((b) => (gained.includes(b.kind) && !b.enabled ? ({ ...b, enabled: true } as BlockRow) : b)) as BlocksValue;
      }
      return next;
    });
  }, []);

  const setBlock = useCallback((kind: string, enabled: boolean) => {
    setContent((c) => (c ? { ...c, blocks: c.blocks.map((b) => (b.kind === kind ? ({ ...b, enabled } as BlockRow) : b)) as BlocksValue } : c));
  }, []);

  const setHeading = useCallback((kind: string, changes: Partial<BlockRow>) => {
    setContent((c) => (c ? { ...c, blocks: c.blocks.map((b) => (b.kind === kind ? ({ ...b, ...changes } as BlockRow) : b)) as BlocksValue } : c));
  }, []);

  const move = useCallback((kind: string, dir: -1 | 1) => {
    setContent((c) => {
      if (!c) return c;
      const visible = GUEST_BLOCKS.map((g) => c.blocks.find((b) => b.kind === g.kind)).filter((b): b is BlockRow => Boolean(b));
      const index = visible.findIndex((b) => b.kind === kind);
      const target = index + dir;
      if (index < 0 || target < 0 || target >= visible.length) return c;
      const next = [...visible];
      const swap = next[target]; next[target] = next[index]; next[index] = swap;
      const orderOf = new Map(next.map((b, i) => [b.kind, i]));
      return { ...c, blocks: c.blocks.map((b) => (orderOf.has(b.kind) ? ({ ...b, order: orderOf.get(b.kind) as number } as BlockRow) : b)).sort((a, b) => a.order - b.order).map((b, i) => ({ ...b, order: i })) as BlocksValue };
    });
  }, []);

  const isEnabled = useCallback((kind: string) => content?.blocks.find((b) => b.kind === kind)?.enabled === true, [content]);

  const save = useCallback(async () => {
    if (!content || !token || saving) return;
    setSaving(true); setError('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/events/${eventId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json', 'X-Admin-Token': token },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setBaseline(JSON.stringify(content));
      setFlash(true);
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setFlash(false), 2200);
    } catch { setError('Не удалось сохранить наполнение. Проверьте связь.'); }
    finally { setSaving(false); }
  }, [content, token, saving, eventId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); void save(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save]);

  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, [dirty]);

  useEffect(() => {
    const measure = () => {
      frame.current = null;
      const line = window.scrollY + (headerRef.current?.offsetHeight ?? 112) + 24;
      let current: SectionId = 'main';
      for (const s of SECTIONS) {
        const node = sectionRefs.current[s.id];
        if (node && node.getBoundingClientRect().top + window.scrollY <= line) current = s.id;
      }
      setActive(current);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
      setShowTop(window.scrollY > 500);
    };
    const onScroll = () => { if (frame.current === null) frame.current = window.requestAnimationFrame(measure); };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame.current !== null) window.cancelAnimationFrame(frame.current);
    };
  }, [loading, open]);

  useEffect(() => { chipRefs.current[active]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }, [active]);
  useEffect(() => () => {
    if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    if (scrollTimer.current !== null) window.clearTimeout(scrollTimer.current);
  }, []);

  const reveal = useCallback((id: SectionId) => {
    setOpen(id);
    if (scrollTimer.current !== null) window.clearTimeout(scrollTimer.current);
    scrollTimer.current = window.setTimeout(() => {
      const node = sectionRefs.current[id];
      if (!node) return;
      const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: node.getBoundingClientRect().top + window.scrollY - ((headerRef.current?.offsetHeight ?? 112) + 16), behavior: reduce ? 'auto' : 'smooth' });
    }, 220);
  }, []);

  const vars = { '--zovi-thumb': `${accent}66`, '--zovi-thumb-hover': accent } as CSSProperties;

  const shell = (child: ReactNode) => (
    <main className={`zovi-scroll relative min-h-screen font-sans ${palette.tokens.page}`} style={vars}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="pointer-events-none fixed inset-0 z-0" style={{ backgroundImage: palette.glowImage }} aria-hidden="true" />
      <div className="relative z-10">{child}</div>
    </main>
  );

  if (loading) return shell(<div className="flex min-h-[70vh] items-center justify-center text-sm opacity-70">Загружаем наполнение…</div>);
  if (!content) {
    return shell(
      <div className="flex min-h-[70vh] items-center justify-center p-6">
        <div className="rounded-3xl bg-white p-7 text-center shadow-xl">
          <p className="text-lg font-bold text-stone-900">{error || 'Наполнение недоступно'}</p>
          <a href={`/admin/${eventId}`} className="mt-5 inline-block rounded-full bg-stone-900 px-5 py-2.5 text-sm font-bold text-white">К событию</a>
        </div>
      </div>,
    );
  }

  const headingFields = (kind: string): ReactNode => {
    if (!BOUND.has(kind)) return null;
    const row = content.blocks.find((b) => b.kind === kind);
    const isOpen = openHeading === kind;
    const custom = Boolean(row?.kicker.trim() || row?.title.trim());
    return (
      <div className="mt-4 rounded-2xl border border-stone-200 bg-stone-50 p-3">
        <button type="button" onClick={() => setOpenHeading(isOpen ? null : kind)} aria-expanded={isOpen}
          className="flex w-full items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-stone-500">
          <span>Свой заголовок {custom ? <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] text-emerald-700">задан</span> : null}</span>
          <span className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}>▾</span>
        </button>
        {isOpen ? (
          <div className="mt-3 flex flex-col gap-3">
            <Field label="Надзаголовок" value={row?.kicker ?? ''} placeholder="Например: Сохраните дату" onChange={(kicker) => setHeading(kind, { kicker } as Partial<BlockRow>)} />
            <Field label="Заголовок" value={row?.title ?? ''} placeholder="Пусто — возьмётся стандартный" onChange={(t) => setHeading(kind, { title: t } as Partial<BlockRow>)} />
            {custom ? (
              <button type="button" onClick={() => setHeading(kind, { kicker: '', title: '' } as Partial<BlockRow>)}
                className="self-start rounded-full border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-700 transition hover:bg-stone-50 active:scale-95">Вернуть стандартный</button>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  };

  const timing = content.timing;
  const setTiming = (next: TimingItem[]) => patch({ timing: next });
  const dress = content.dressCode;
  const setDress = (changes: Partial<DressValue>) => patch({ dressCode: { ...dress, ...changes } });

  const body = (id: SectionId): ReactNode => {
    switch (id) {
      case 'main': return <MainEditor eventId={eventId} onSaved={refreshEvent} />;
      case 'order':
        return (
          <div className="flex flex-col gap-2">
            {GUEST_BLOCKS.map((guest, index) => {
              const on = isEnabled(guest.kind);
              return (
                <div key={guest.kind} className={`flex items-center gap-2 rounded-xl border px-3 py-2 transition ${on ? 'border-stone-200 bg-white' : 'border-stone-200 bg-stone-50 opacity-60'}`}>
                  <span className="w-4 shrink-0 text-[10px] font-bold text-stone-400">{index + 1}</span>
                  <span className="shrink-0 text-base" aria-hidden="true">{guest.icon}</span>
                  <span className="min-w-0 flex-1 truncate text-[12px] font-bold text-stone-800">{guest.label}</span>
                  <button type="button" aria-label="Выше" disabled={index === 0} onClick={() => { playClick(); move(guest.kind, -1); }}
                    className="h-7 w-7 shrink-0 rounded-lg border border-stone-200 bg-white text-stone-600 transition hover:bg-stone-50 active:scale-95 disabled:opacity-25">↑</button>
                  <button type="button" aria-label="Ниже" disabled={index === GUEST_BLOCKS.length - 1} onClick={() => { playClick(); move(guest.kind, 1); }}
                    className="h-7 w-7 shrink-0 rounded-lg border border-stone-200 bg-white text-stone-600 transition hover:bg-stone-50 active:scale-95 disabled:opacity-25">↓</button>
                  <Switch on={on} label={guest.label} onClick={() => { playClick(); setBlock(guest.kind, !on); }} />
                </div>
              );
            })}
            <p className="mt-1 text-[11px] text-stone-500">Обложка ссылки настраивается в «Основном». Порядок здесь — тот же, что у гостя.</p>
          </div>
        );
      case 'greeting':
        return (
          <div className="flex flex-col gap-4">
            <Field label="Текст сообщения" hint="До 240 знаков — по центру письма, длиннее — по левому краю" value={content.greeting} multiline
              placeholder="Дорогие гости! Будем счастливы разделить с вами этот день…" onChange={(greeting) => patch({ greeting })} />
            <Field label="Подпись" hint="Пишется рукописным шрифтом справа" value={content.greetingSignature} placeholder="Виктория и Владимир" onChange={(greetingSignature) => patch({ greetingSignature })} />
          </div>
        );
      case 'timing':
        return (
          <div className="flex flex-col gap-3">
            {timing.length === 0 ? <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-5 text-center text-sm text-stone-500">Пока пусто. Добавьте первый пункт дня.</p> : null}
            {timing.map((row, index) => (
              <div key={row.id} className="rounded-2xl border border-stone-200 bg-white p-3">
                <div className="flex items-center gap-2">
                  <span className="w-5 shrink-0 text-[10px] font-bold text-stone-400">{index + 1}</span>
                  <input type="time" value={row.time} onChange={(e) => setTiming(timing.map((r, i) => (i === index ? { ...r, time: e.target.value } : r)))}
                    className="shrink-0 rounded-lg border border-stone-200 px-2 py-1.5 text-[12px] font-bold text-stone-900 focus:border-stone-400 focus:outline-none" />
                  <input type="text" value={row.title} placeholder="Название пункта" onChange={(e) => setTiming(timing.map((r, i) => (i === index ? { ...r, title: e.target.value } : r)))}
                    className="min-w-0 flex-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-[13px] font-semibold text-stone-900 focus:border-stone-400 focus:outline-none" />
                  <button type="button" aria-label="Выше" disabled={index === 0} onClick={() => { const n = [...timing]; const t = n[index - 1]; n[index - 1] = n[index]; n[index] = t; setTiming(n); }}
                    className="h-8 w-8 shrink-0 rounded-lg border border-stone-200 text-stone-600 transition hover:bg-stone-50 active:scale-95 disabled:opacity-25">↑</button>
                  <button type="button" aria-label="Ниже" disabled={index === timing.length - 1} onClick={() => { const n = [...timing]; const t = n[index + 1]; n[index + 1] = n[index]; n[index] = t; setTiming(n); }}
                    className="h-8 w-8 shrink-0 rounded-lg border border-stone-200 text-stone-600 transition hover:bg-stone-50 active:scale-95 disabled:opacity-25">↓</button>
                  <button type="button" aria-label="Удалить" onClick={() => setTiming(timing.filter((_, i) => i !== index))}
                    className="h-8 w-8 shrink-0 rounded-lg bg-rose-50 font-bold text-rose-600 transition hover:bg-rose-100 active:scale-95">✕</button>
                </div>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <select value={row.iconKey} onChange={(e) => setTiming(timing.map((r, i) => (i === index ? { ...r, iconKey: e.target.value } : r)))}
                    className="shrink-0 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[12px] font-bold text-stone-700 focus:outline-none">
                    {TIMING_ICONS.map((icon) => <option key={icon.key} value={icon.key}>{icon.label}</option>)}
                  </select>
                  <input type="text" value={row.note} placeholder="Пояснение для гостя" onChange={(e) => setTiming(timing.map((r, i) => (i === index ? { ...r, note: e.target.value } : r)))}
                    className="min-w-0 flex-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-[12px] text-stone-700 focus:border-stone-400 focus:outline-none" />
                </div>
              </div>
            ))}
            <button type="button" onClick={() => setTiming([...timing, { id: uid('t'), time: '', title: '', note: '', iconKey: 'gathering' }])}
              className="rounded-full bg-stone-900 px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:brightness-110 active:scale-95">+ Добавить пункт</button>
          </div>
        );
      case 'dressCode':
        return (
          <div className="flex flex-col gap-4">
            <HangerRail colors={dress.palette} />
            <div className="rounded-2xl border border-stone-200 bg-white p-3">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-stone-400">Палитра образов</p>
              <div className="flex flex-wrap gap-2">
                {dress.palette.map((hex, index) => (
                  <div key={index} className="flex flex-col items-center gap-1">
                    <input type="color" value={hex} aria-label={`Цвет ${index + 1}`}
                      onChange={(e) => setDress({ palette: dress.palette.map((v, i) => (i === index ? e.target.value : v)) })}
                      className="h-12 w-12 cursor-pointer rounded-full border border-stone-200 bg-white p-0.5" />
                    <button type="button" onClick={() => setDress({ palette: dress.palette.filter((_, i) => i !== index) })}
                      className="text-[10px] font-bold text-stone-400 transition hover:text-rose-600">убрать</button>
                  </div>
                ))}
                {dress.palette.length < 10 ? (
                  <button type="button" onClick={() => setDress({ palette: [...dress.palette, '#d9c7a7'] })}
                    className="h-12 w-12 rounded-full border border-dashed border-stone-300 text-lg font-bold text-stone-400 transition hover:bg-stone-50 active:scale-95">+</button>
                ) : null}
              </div>
            </div>
            <Field label="Для неё" value={dress.womenText} multiline placeholder="Оттенки палитры, длина любая, устойчивый каблук…" onChange={(womenText) => setDress({ womenText })} />
            <Field label="Для него" value={dress.menText} multiline placeholder="Костюм или рубашка в природных оттенках…" onChange={(menText) => setDress({ menText })} />
            <ListEditor label="Образы для неё" items={dress.womenLooks} placeholder="Платье миди оттенка шалфея" onChange={(womenLooks) => setDress({ womenLooks })} />
            <ListEditor label="Образы для него" items={dress.menLooks} placeholder="Костюм песочного оттенка" onChange={(menLooks) => setDress({ menLooks })} />
          </div>
        );
      case 'venue':
        return (
          <div className="flex flex-col gap-4">
            <Field label="Название площадки" value={content.venue.name} placeholder="Эко-отель RRodnik · Green Hall" onChange={(name) => patch({ venue: { ...content.venue, name } })} />
            <Field label="Адрес" hint="По нему открываются Яндекс Карты, Google Maps и 2ГИС" value={content.venue.address} placeholder="Самарская область, Клявлинский район, Новые Сосны, зд. 9" onChange={(address) => patch({ venue: { ...content.venue, address } })} />
          </div>
        );
      case 'format': return <FormatEditor value={content.format} onChange={(format) => patch({ format })} />;
      case 'gifts': return <GiftsEditor value={content.gifts} onChange={(gifts) => patch({ gifts })} />;
      case 'photoGroup': return <PhotoGroupEditor value={content.photoGroup} onChange={(photoGroup) => patch({ photoGroup })} />;
      case 'transfer': return <TransferEditor value={content.transfer} onChange={(transfer) => patch({ transfer })} />;
      case 'rsvp': return <SurveyEditor value={content.survey} onChange={(survey) => patch({ survey })} />;
      case 'outro':
        return (
          <div className="flex flex-col gap-4">
            <Field label="Прощальный текст" value={content.outro} multiline placeholder="Обнимаем и очень ждём…" onChange={(outro) => patch({ outro })} />
            <Field label="Подпись" value={content.outroSignature} placeholder="Виктория и Владимир" onChange={(outroSignature) => patch({ outroSignature })} />
          </div>
        );
      case 'music': return <MusicEditor value={content.music} onChange={(music) => patch({ music })} />;
      default: return null;
    }
  };

  return shell(
    <>
      <header ref={headerRef} className="sticky top-0 z-40 border-b border-black/5 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-2.5">
          <a href={`/admin/${eventId}`} onClick={() => playClick()}
            className="shrink-0 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-700 transition hover:bg-stone-50 active:scale-95">← Событие</a>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-bold text-stone-900">{title}</p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">Наполнение приглашения</p>
          </div>
          <span className={`hidden shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold sm:inline ${dirty ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{dirty ? 'не сохранено' : 'сохранено'}</span>
          <button type="button" onClick={() => { playClick(); void save(); }} disabled={!dirty || saving}
            className="shrink-0 rounded-full px-4 py-2 text-[12px] font-bold shadow-lg transition hover:brightness-110 active:scale-95 disabled:opacity-40"
            style={{ backgroundColor: accent, color: onAccent }}>{saving ? 'Сохраняем…' : 'Сохранить'}</button>
        </div>
        <nav className="zovi-scroll mx-auto flex max-w-3xl gap-1.5 overflow-x-auto px-4 pb-2">
          {SECTIONS.map((s) => {
            const on = active === s.id;
            const dot = BOUND.has(s.id) ? isEnabled(s.id) && hasBody(content, s.id) : hasBody(content, s.id);
            return (
              <button key={s.id} ref={(n) => { chipRefs.current[s.id] = n; }} type="button" onClick={() => { playClick(); reveal(s.id); }}
                aria-current={on ? 'true' : undefined}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition active:scale-95 ${on ? 'shadow' : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-50'}`}
                style={on ? { backgroundColor: accent, color: onAccent } : undefined}>
                <span aria-hidden="true">{s.icon}</span>{s.label}
                <span className={`h-1.5 w-1.5 rounded-full ${dot ? 'bg-emerald-400' : on ? 'bg-white/50' : 'bg-stone-300'}`} />
              </button>
            );
          })}
        </nav>
        <div className="h-0.5 w-full bg-stone-200/70">
          <div className="h-full transition-[width] duration-150" style={{ width: `${progress * 100}%`, backgroundColor: accent }} />
        </div>
        {flash ? (
          <div className="zovi-flash pointer-events-none absolute inset-x-0 -bottom-9 flex justify-center">
            <span className="rounded-full bg-emerald-600 px-4 py-1.5 text-[11px] font-bold text-white shadow-lg">✓ Наполнение сохранено</span>
          </div>
        ) : null}
      </header>

      <div className="mx-auto max-w-3xl px-4 pb-24 pt-6">
        {error ? <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] font-semibold text-rose-700">{error}</p> : null}
        {SECTIONS.map((s, i) => {
          const bound = BOUND.has(s.id);
          const on = isEnabled(s.id);
          const isOpen = open === s.id;
          const done = bound ? on && hasBody(content, s.id) : hasBody(content, s.id);
          return (
            <section key={s.id} id={s.id} ref={(n) => { sectionRefs.current[s.id] = n; }}
              className="zovi-sec-in mb-3 overflow-hidden rounded-3xl border bg-white shadow-sm"
              style={{ animationDelay: `${Math.min(i, 8) * 45}ms`, scrollMarginTop: 140, borderColor: isOpen ? `${accent}66` : 'rgb(231 229 228)', boxShadow: isOpen ? `0 10px 30px ${accent}1f` : undefined }}>
              <div role="button" tabIndex={0} aria-expanded={isOpen} aria-controls={`panel-${s.id}`}
                onClick={() => { playClick(); setOpen(isOpen ? null : s.id); }}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(isOpen ? null : s.id); } }}
                className="flex w-full cursor-pointer items-center gap-3 p-4 text-left transition hover:bg-stone-50 sm:p-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-lg transition-colors"
                  style={{ backgroundColor: isOpen ? accent : `${accent}1f`, color: isOpen ? onAccent : undefined }} aria-hidden="true">{s.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-[15px] font-bold text-stone-900">{s.label}</h2>
                    {done ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" title="Заполнено" /> : null}
                  </div>
                  <p className="truncate text-[11px] text-stone-500">{s.hint}</p>
                </div>
                {bound ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <span className={`hidden text-[10px] font-bold uppercase tracking-wider sm:inline ${on ? 'text-emerald-600' : 'text-stone-400'}`}>{on ? 'включена' : 'выключена'}</span>
                    <Switch on={on} label={s.label} onClick={() => { playClick(); setBlock(s.id, !on); }} />
                  </div>
                ) : null}
                <span className={`shrink-0 text-stone-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true">▾</span>
              </div>
              <div id={`panel-${s.id}`} className="zovi-acc" style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}>
                <div>
                  <div className={`border-t border-stone-100 p-4 sm:p-5 ${isOpen ? '' : 'invisible'}`}>
                    {bound && !on ? <p className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-700">Секция выключена — гость её не увидит. Наполнение сохраняется.</p> : null}
                    {body(s.id)}
                    {headingFields(s.id)}
                  </div>
                </div>
              </div>
            </section>
          );
        })}
        <p className="mt-6 text-center text-[11px] text-stone-500">Нажмите на раздел, чтобы раскрыть его. Сохранить всё: кнопка сверху или ⌘S</p>
      </div>

      {showTop ? (
        <button type="button" onClick={() => reveal('main')}
          className="fixed bottom-5 right-5 z-40 rounded-full px-4 py-3 text-[12px] font-bold shadow-xl transition hover:scale-105 active:scale-95"
          style={{ backgroundColor: accent, color: onAccent }}>↑ В начало</button>
      ) : null}
    </>,
  );
}
