'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';

/**
 * Четыре завершающие секции приглашения: формат, подарки и цветы,
 * фото-группа и трансфер. Общий язык: тиснёная карточка палитры,
 * ступенчатое проявление при попадании в вид, живая обратная связь.
 */
export interface FormatSettings { chips: string[]; note: string }
export interface GiftsSettings { chips: string[]; note: string; avoid: string[] }
export interface PhotoGroupSettings { albumUrl: string; hashtag: string; note: string }
export interface TransferSettings {
  meetPoint: string;
  departTime: string;
  returnTime: string;
  vehicle: string;
  note: string;
}

export const FORMAT_PRESETS = [
  { id: 'adults', label: '18+', icon: '🔞' },
  { id: 'noKids', label: 'Без детей', icon: '🧸' },
  { id: 'family', label: 'Только семья', icon: '👨‍👩‍👧' },
  { id: 'chamber', label: 'Камерный вечер', icon: '🕯' },
  { id: 'banquet', label: 'Банкет', icon: '🍽' },
  { id: 'buffet', label: 'Фуршет', icon: '🥂' },
  { id: 'outdoor', label: 'На воздухе', icon: '🌿' },
  { id: 'dancing', label: 'С танцами', icon: '💃' },
];

export const GIFT_PRESETS = [
  { id: 'presence', label: 'Присутствие — подарок', icon: '💛' },
  { id: 'envelope', label: 'Конверт', icon: '✉️' },
  { id: 'noFlowers', label: 'Без цветов', icon: '🚫' },
  { id: 'oneFlower', label: 'Один цветок', icon: '🌸' },
  { id: 'potted', label: 'Растение в горшке', icon: '🪴' },
  { id: 'charity', label: 'Вместо подарка —捐赠', icon: '🤝' },
  { id: 'wine', label: 'Бутылка вина', icon: '🍷' },
  { id: 'book', label: 'Книга с пожеланием', icon: '📖' },
];

export const VEHICLES = ['Автобус', 'Микроавтобус', 'Автомобили', 'Катер', 'Поезд', 'Своим ходом'];

function text(value: unknown): string { return typeof value === 'string' ? value.trim() : ''; }
function list(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0) : [];
}

function readableInk(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return '#ffffff';
  const n = Number.parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#141414' : '#ffffff';
}

function useReveal(steps: number) {
  const ref = useRef<HTMLElement | null>(null);
  const [step, setStep] = useState(0);
  const started = useRef(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setStep(steps); return; }
    const node = ref.current;
    if (!node) { setStep(steps); return; }
    let disposed = false;
    const advance = (next: number) => {
      if (disposed) return;
      setStep(next);
      if (next >= steps) return;
      timers.current.push(window.setTimeout(() => advance(next + 1), next === 1 ? 220 : 260));
    };
    const run = () => {
      if (started.current || disposed) return;
      started.current = true;
      advance(1);
    };
    if (typeof IntersectionObserver !== 'function') { run(); return; }
    const observer = new IntersectionObserver(
      (entries) => { if (entries.some((e) => e.isIntersecting)) { run(); observer.disconnect(); } },
      { threshold: 0.18, rootMargin: '0px 0px -6% 0px' },
    );
    observer.observe(node);
    return () => {
      disposed = true;
      observer.disconnect();
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    };
  }, [steps]);

  useEffect(() => () => { timers.current.forEach((id) => window.clearTimeout(id)); timers.current = []; }, []);
  return { ref, step };
}

const REVEAL_CSS = `
  @keyframes zovi-x-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
  .zovi-x-rise { animation: zovi-x-rise .6s cubic-bezier(.16,1,.3,1) both; }
  .zovi-x-wait { opacity: 0; }
  @media (prefers-reduced-motion: reduce) { .zovi-x-rise { animation: none; } .zovi-x-wait { opacity: 1; } }
`;

interface ShellProps {
  id: string;
  theme: ThemeTokens;
  font: string;
  kicker?: string;
  title?: string;
  fallbackKicker: string;
  fallbackTitle: string;
  steps: number;
  children: (cls: (index: number) => string) => ReactNode;
}

function Section({ id, theme, font, kicker, title, fallbackKicker, fallbackTitle, steps, children }: ShellProps) {
  const { ref, step } = useReveal(steps);
  const cls = (index: number) => (step > index ? 'zovi-x-rise' : 'zovi-x-wait');
  return (
    <section id={id} ref={ref as React.RefObject<HTMLElement>} className="w-full max-w-md mx-auto px-4 py-12 sm:py-16">
      <style dangerouslySetInnerHTML={{ __html: REVEAL_CSS }} />
      <div className={cls(0)}>
        <p className={`text-center text-[10px] font-semibold uppercase tracking-[0.32em] mb-4 ${theme.muted}`}>
          {text(kicker) || fallbackKicker}
        </p>
        <h2 className="text-center text-4xl sm:text-5xl leading-tight" style={{ fontFamily: font }}>
          {text(title) || fallbackTitle}
        </h2>
      </div>
      {children(cls)}
    </section>
  );
}

function Chip({ label, icon, theme }: { label: string; icon?: string; theme: ThemeTokens }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold ${theme.border} ${theme.sheet}`}>
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      {label}
    </span>
  );
}

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);
  const copy = async (value: string, key: string) => {
    try { await navigator.clipboard.writeText(value); }
    catch {
      const area = document.createElement('textarea');
      area.value = value;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setCopied(key);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 2000);
  };
  return { copied, copy };
}

export interface CardProps<T> {
  value?: Partial<T> | null;
  theme: ThemeTokens;
  font: string;
  accent: string;
  kicker?: string;
  title?: string;
}

export function FormatCard({ value, theme, font, accent, kicker, title }: CardProps<FormatSettings>) {
  const chips = list(value?.chips);
  const note = text(value?.note);
  if (chips.length === 0 && !note) return null;
  const ink = readableInk(accent);
  const known = chips.map((id) => FORMAT_PRESETS.find((preset) => preset.id === id) ?? { id, label: id, icon: '•' });

  return (
    <Section id="format" theme={theme} font={font} kicker={kicker} title={title}
      fallbackKicker="Как это будет" fallbackTitle="Формат" steps={3}>
      {(cls) => (
        <div className={`mt-8 rounded-3xl border p-5 shadow-xl backdrop-blur-sm ${theme.card}`}>
          {known.length > 0 ? (
            <div className={`flex flex-wrap justify-center gap-2 ${cls(1)}`}>
              {known.map((preset) => (
                <span key={preset.id} className="inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[12px] font-bold shadow-md"
                  style={{ backgroundColor: accent, color: ink }}>
                  <span aria-hidden="true">{preset.icon}</span>
                  {preset.label}
                </span>
              ))}
            </div>
          ) : null}
          {note ? (
            <p className={`mt-4 text-center text-[13px] leading-relaxed ${theme.muted} ${cls(2)}`}>{note}</p>
          ) : null}
        </div>
      )}
    </Section>
  );
}

export function GiftsCard({ value, theme, font, accent, kicker, title }: CardProps<GiftsSettings>) {
  const chips = list(value?.chips);
  const note = text(value?.note);
  const avoid = list(value?.avoid);
  if (chips.length === 0 && !note && avoid.length === 0) return null;
  const known = chips.map((id) => GIFT_PRESETS.find((preset) => preset.id === id) ?? { id, label: id, icon: '🎁' });

  return (
    <Section id="gifts" theme={theme} font={font} kicker={kicker} title={title}
      fallbackKicker="С теплом" fallbackTitle="Подарки и цветы" steps={4}>
      {(cls) => (
        <div className={`mt-8 rounded-3xl border p-5 shadow-xl backdrop-blur-sm ${theme.card}`}>
          {note ? (
            <p className={`text-center text-[14px] leading-relaxed ${cls(1)}`} style={{ fontFamily: font }}>{note}</p>
          ) : null}
          {known.length > 0 ? (
            <div className={`mt-4 flex flex-wrap justify-center gap-2 ${cls(2)}`}>
              {known.map((preset) => <Chip key={preset.id} label={preset.label} icon={preset.icon} theme={theme} />)}
            </div>
          ) : null}
          {avoid.length > 0 ? (
            <div className={`mt-5 rounded-2xl border p-3 ${theme.border} ${theme.sheet} ${cls(3)}`}>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>Лучше без этого</p>
              <ul className="flex flex-col gap-1">
                {avoid.map((item, index) => (
                  <li key={index} className={`text-[12px] leading-relaxed ${theme.muted}`}>— {item}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}
    </Section>
  );
}

export function PhotoGroupCard({ value, theme, font, accent, kicker, title }: CardProps<PhotoGroupSettings>) {
  const albumUrl = text(value?.albumUrl);
  const hashtag = text(value?.hashtag);
  const note = text(value?.note);
  const { copied, copy } = useCopy();
  if (!albumUrl && !hashtag && !note) return null;
  const ink = readableInk(accent);
  const safeUrl = /^https?:\/\//i.test(albumUrl) ? albumUrl : albumUrl ? `https://${albumUrl}` : '';

  return (
    <Section id="photoGroup" theme={theme} font={font} kicker={kicker} title={title}
      fallbackKicker="Соберём всё вместе" fallbackTitle="Фото-группа" steps={4}>
      {(cls) => (
        <div className={`mt-8 rounded-3xl border p-5 shadow-xl backdrop-blur-sm ${theme.card}`}>
          {hashtag ? (
            <p className={`text-center text-3xl leading-tight ${cls(1)}`} style={{ fontFamily: 'var(--font-great-vibes)', color: accent }}>
              {hashtag.startsWith('#') ? hashtag : `#${hashtag}`}
            </p>
          ) : null}
          {note ? (
            <p className={`mt-3 text-center text-[13px] leading-relaxed ${theme.muted} ${cls(2)}`}>{note}</p>
          ) : null}
          <div className={`mt-5 flex flex-col gap-2 ${cls(3)}`}>
            {safeUrl ? (
              <a href={safeUrl} target="_blank" rel="noopener noreferrer"
                className="rounded-full px-4 py-3 text-center text-[12px] font-bold shadow-lg transition hover:brightness-110 active:scale-95"
                style={{ backgroundColor: accent, color: ink }}>
                📸 Открыть общий альбом
              </a>
            ) : null}
            <div className="grid grid-cols-2 gap-2">
              {safeUrl ? (
                <button type="button" onClick={() => copy(safeUrl, 'url')}
                  className={`rounded-full border px-3 py-2.5 text-[11px] font-bold transition active:scale-95 ${theme.border} ${theme.sheet}`}>
                  {copied === 'url' ? '✓ Ссылка' : '⧉ Ссылка'}
                </button>
              ) : null}
              {hashtag ? (
                <button type="button" onClick={() => copy(hashtag.startsWith('#') ? hashtag : `#${hashtag}`, 'tag')}
                  className={`rounded-full border px-3 py-2.5 text-[11px] font-bold transition active:scale-95 ${theme.border} ${theme.sheet}`}>
                  {copied === 'tag' ? '✓ Хештег' : '# Хештег'}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}

export function TransferCard({ value, theme, font, accent, kicker, title }: CardProps<TransferSettings>) {
  const meetPoint = text(value?.meetPoint);
  const departTime = text(value?.departTime);
  const returnTime = text(value?.returnTime);
  const vehicle = text(value?.vehicle);
  const note = text(value?.note);
  const { copied, copy } = useCopy();
  if (!meetPoint && !departTime && !returnTime && !note) return null;
  const ink = readableInk(accent);
  const mapsUrl = `https://yandex.ru/maps/?text=${encodeURIComponent(meetPoint)}`;

  return (
    <Section id="transfer" theme={theme} font={font} kicker={kicker} title={title}
      fallbackKicker="Как добраться вместе" fallbackTitle="Трансфер" steps={5}>
      {(cls) => (
        <div className={`mt-8 rounded-3xl border p-5 shadow-xl backdrop-blur-sm ${theme.card}`}>
          {vehicle ? (
            <p className={`text-center text-[11px] font-bold uppercase tracking-[0.24em] ${theme.muted} ${cls(1)}`}>{vehicle}</p>
          ) : null}

          <div className={`mt-4 flex flex-col gap-3 ${cls(2)}`}>
            {departTime ? (
              <div className={`flex items-center gap-3 rounded-2xl border p-3 ${theme.border} ${theme.sheet}`}>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base"
                  style={{ backgroundColor: accent, color: ink }} aria-hidden="true">→</span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Туда</p>
                  <p className="text-lg font-bold leading-tight">{departTime}</p>
                </div>
              </div>
            ) : null}
            {returnTime ? (
              <div className={`flex items-center gap-3 rounded-2xl border p-3 ${theme.border} ${theme.sheet}`}>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-base ${theme.border}`} aria-hidden="true">←</span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Обратно</p>
                  <p className="text-lg font-bold leading-tight">{returnTime}</p>
                </div>
              </div>
            ) : null}
          </div>

          {meetPoint ? (
            <p className={`mt-4 text-center text-[13px] leading-relaxed ${theme.muted} ${cls(3)}`}>📍 {meetPoint}</p>
          ) : null}
          {note ? (
            <p className={`mt-2 text-center text-[12px] leading-relaxed ${theme.muted} ${cls(3)}`}>{note}</p>
          ) : null}

          <div className={`mt-5 flex flex-col gap-2 ${cls(4)}`}>
            {meetPoint ? (
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer"
                className="rounded-full px-4 py-3 text-center text-[12px] font-bold shadow-lg transition hover:brightness-110 active:scale-95"
                style={{ backgroundColor: accent, color: ink }}>
                🧭 Точка сбора на карте
              </a>
            ) : null}
            {meetPoint ? (
              <button type="button" onClick={() => copy(meetPoint, 'point')}
                className={`rounded-full border px-4 py-2.5 text-[11px] font-bold transition active:scale-95 ${theme.border} ${theme.sheet}`}>
                {copied === 'point' ? '✓ Адрес скопирован' : '⧉ Скопировать точку сбора'}
              </button>
            ) : null}
          </div>
        </div>
      )}
    </Section>
  );
}


export function ExtraSections({ content, theme, font, accent }: {
  content: any;
  theme: ThemeTokens;
  font: string;
  accent: string;
}) {
  const blocks: any[] = Array.isArray(content?.blocks) ? content.blocks : [];
  const kinds = ['format', 'gifts', 'photoGroup', 'transfer'];
  const rows = blocks
    .filter((b) => b && kinds.includes(b.kind) && b.enabled === true)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  if (rows.length === 0) return null;
  return (
    <>
      {rows.map((row) => {
        const heading = { kicker: row.kicker, title: row.title };
        if (row.kind === 'format') return <FormatCard key="format" value={content?.format} theme={theme} font={font} accent={accent} {...heading} />;
        if (row.kind === 'gifts') return <GiftsCard key="gifts" value={content?.gifts} theme={theme} font={font} accent={accent} {...heading} />;
        if (row.kind === 'photoGroup') return <PhotoGroupCard key="photoGroup" value={content?.photoGroup} theme={theme} font={font} accent={accent} {...heading} />;
        return <TransferCard key="transfer" value={content?.transfer} theme={theme} font={font} accent={accent} {...heading} />;
      })}
    </>
  );
}
