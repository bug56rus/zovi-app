'use client';

import { useEffect, useRef, useState } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';
import { zonedParts } from '../../lib/invite-ui';
import { TimingIcon } from './TimingIcons';

/**
 * «Программа дня» — лента с чередованием сторон.
 * Появление по скроллу: заголовок → иконка → дорожка → иконка.
 * Тап по пункту раскрывает заметку. Интервалы и длительность считаются из времён.
 * Две рабочие кнопки: .ics со всеми пунктами и копирование программы текстом.
 */
export interface TimingItemView {
  id: string;
  time: string;
  title: string;
  note: string;
  iconKey: string;
}

export interface TimingCardProps {
  items: TimingItemView[];
  dateTime: string;
  eventTitle: string;
  place: string;
  theme: ThemeTokens;
  font: string;
  accent: string;
  kicker?: string;
  title?: string;
}

const TIME = /^([01]?\d|2[0-3]):([0-5]\d)$/;

function trim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function minutesOf(value: string): number | null {
  const m = TIME.exec(trim(value));
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

function humanDuration(total: number): string {
  if (total <= 0) return '';
  const h = Math.floor(total / 60);
  const m = total % 60;
  const hours = h > 0 ? `${h} ${plural(h, 'час', 'часа', 'часов')}` : '';
  const mins = m > 0 ? `${m} мин` : '';
  return [hours, mins].filter(Boolean).join(' ');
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

function icsStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function icsEscape(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

const CSS = `
  @keyframes zovi-tc-pop { from { opacity: 0; transform: translateY(14px) scale(.9); } 70% { opacity: 1; } to { opacity: 1; transform: none; } }
  .zovi-tc-pop { animation: zovi-tc-pop .6s cubic-bezier(.16,1,.3,1) both; }
  @keyframes zovi-tc-text { from { opacity: 0; transform: translateY(9px); } to { opacity: 1; transform: none; } }
  .zovi-tc-text { animation: zovi-tc-text .5s cubic-bezier(.16,1,.3,1) both; }
  @keyframes zovi-tc-draw { from { stroke-dashoffset: 130; opacity: 0; } 25% { opacity: .55; } to { stroke-dashoffset: 0; opacity: .55; } }
  .zovi-tc-draw { stroke-dasharray: 130; animation: zovi-tc-draw .85s cubic-bezier(.4,0,.2,1) both; }
  @keyframes zovi-tc-halo { 0%,100% { opacity: .28; transform: scale(1); } 50% { opacity: .5; transform: scale(1.09); } }
  .zovi-tc-halo { animation: zovi-tc-halo 4s ease-in-out infinite; }
  @keyframes zovi-tc-twinkle { 0%,100% { opacity: .2; transform: scale(.8); } 50% { opacity: .85; transform: scale(1.15); } }
  .zovi-tc-spark { animation: zovi-tc-twinkle 3.2s ease-in-out infinite; }
  @keyframes zovi-tc-note { from { opacity: 0; max-height: 0; } to { opacity: 1; max-height: 220px; } }
  .zovi-tc-note { animation: zovi-tc-note .38s cubic-bezier(.16,1,.3,1) both; overflow: hidden; }
  .zovi-tc-wait { opacity: 0; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-tc-pop, .zovi-tc-text, .zovi-tc-halo, .zovi-tc-spark, .zovi-tc-note { animation: none; }
    .zovi-tc-draw { animation: none; stroke-dashoffset: 0; opacity: .55; }
    .zovi-tc-wait { opacity: 1; }
  }
`;

function Spark({ size = 10, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true" className={className}>
      <path d="M7 0.5L8.6 5.4L13.5 7L8.6 8.6L7 13.5L5.4 8.6L0.5 7L5.4 5.4Z" fill="currentColor" />
    </svg>
  );
}

export default function TimingCard({
  items,
  dateTime,
  eventTitle,
  place,
  theme,
  font,
  accent,
  kicker,
  title,
}: TimingCardProps) {
  const rows = (Array.isArray(items) ? items : []).filter(
    (item) => trim(item?.title) || trim(item?.time),
  );

  const sectionRef = useRef<HTMLElement | null>(null);
  const timers = useRef<number[]>([]);
  const startedRef = useRef(false);
  const [armed, setArmed] = useState(false);
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const total = rows.length > 0 ? rows.length * 2 + 1 : 0;

  useEffect(() => {
    if (rows.length === 0) return;
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setStep(total);
      return;
    }
    setArmed(true);
  }, [rows.length, total]);

  useEffect(() => {
    if (!armed || total === 0 || startedRef.current) return;
    const node = sectionRef.current;
    if (!node) return;
    let disposed = false;

    const advance = (next: number) => {
      if (disposed) return;
      setStep(next);
      if (next >= total) return;
      const delay = next === 1 ? 420 : next % 2 === 0 ? 620 : 520;
      const id = window.setTimeout(() => advance(next + 1), delay);
      timers.current.push(id);
    };

    const run = () => {
      if (startedRef.current || disposed) return;
      startedRef.current = true;
      advance(1);
    };

    if (typeof IntersectionObserver !== 'function') {
      run();
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            run();
            observer.disconnect();
          }
        },
        { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
      );
      observer.observe(node);
      return () => {
        disposed = true;
        observer.disconnect();
        timers.current.forEach((id) => window.clearTimeout(id));
        timers.current = [];
      };
    }

    return () => {
      disposed = true;
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    };
  }, [armed, total]);

  useEffect(() => () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  if (rows.length === 0) return null;

  const heading = trim(title) || 'Как пройдёт мероприятие';
  const label = trim(kicker) || 'Программа дня';
  const ink = readableInk(accent);

  const times = rows.map((row) => minutesOf(row.time));
  const gaps: (number | null)[] = times.map((current, index) => {
    if (index === times.length - 1) return null;
    const next = times[index + 1];
    if (current === null || next === null) return null;
    const diff = next >= current ? next - current : next + 1440 - current;
    return diff > 0 ? diff : null;
  });

  const first = times.find((t) => t !== null) ?? null;
  const last = [...times].reverse().find((t) => t !== null) ?? null;
  const span = first !== null && last !== null ? (last >= first ? last - first : last + 1440 - first) : 0;
  const summary = [
    `${rows.length} ${plural(rows.length, 'пункт', 'пункта', 'пунктов')}`,
    humanDuration(span),
  ].filter(Boolean).join(' · ');

  const cls = (index: number, animation: string) =>
    armed ? (step > index ? animation : 'zovi-tc-wait') : '';

  const plainText = () => {
    const lines = rows.map((row) => {
      const time = trim(row.time);
      const note = trim(row.note);
      return `${time ? `${time} — ` : ''}${trim(row.title)}${note ? ` (${note})` : ''}`;
    });
    return [heading, ...lines, place ? `Место: ${place}` : ''].filter(Boolean).join('\n');
  };

  const write = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
  };

  const copyProgram = async () => {
    await write(plainText());
    setCopied(true);
    const id = window.setTimeout(() => setCopied(false), 2000);
    timers.current.push(id);
  };

  const downloadProgram = () => {
    const parts = zonedParts(dateTime);
    if (!parts) return;
    const pad = (n: number) => String(n).padStart(2, '0');
    const dayBase = Date.UTC(parts.year, parts.month - 1, parts.day);
    let dayShift = 0;
    let previous: number | null = null;

    const events: string[] = [];
    rows.forEach((row, index) => {
      const minute = times[index];
      if (minute === null) return;
      if (previous !== null && minute < previous) dayShift += 1;
      previous = minute;
      const startMs = dayBase + dayShift * 86400000 + (minute - 180) * 60000;
      const gap = gaps[index];
      const endMs = startMs + (gap !== null ? gap : 60) * 60000;
      const start = new Date(startMs);
      const end = new Date(endMs);
      events.push(
        [
          'BEGIN:VEVENT',
          `UID:zovi-${parts.year}${pad(parts.month)}${pad(parts.day)}-${index}@zovi`,
          `DTSTAMP:${icsStamp(new Date())}`,
          `DTSTART:${icsStamp(start)}`,
          `DTEND:${icsStamp(end)}`,
          `SUMMARY:${icsEscape(trim(row.title) || 'Пункт программы')}`,
          place ? `LOCATION:${icsEscape(place)}` : '',
          `DESCRIPTION:${icsEscape([eventTitle, trim(row.note)].filter(Boolean).join(' — '))}`,
          'END:VEVENT',
        ].filter(Boolean).join('\r\n'),
      );
    });

    if (events.length === 0) return;

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Zovi//Program//RU',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      ...events,
      'END:VCALENDAR',
    ].join('\r\n') + '\r\n';

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'zovi-program.ics';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSaved(true);
    const id = window.setTimeout(() => setSaved(false), 2200);
    timers.current.push(id);
  };

  return (
    <section id="timing" ref={sectionRef} className="w-full max-w-md mx-auto px-4 py-12 sm:py-16">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className={cls(0, 'zovi-tc-pop')}>
        <p className={`text-center text-[10px] font-semibold uppercase tracking-[0.32em] mb-4 ${theme.muted}`}>
          {label}
        </p>
        <h2 className="text-center text-4xl sm:text-5xl leading-tight" style={{ fontFamily: font }}>
          {heading}
        </h2>
        <div className="mt-4 flex justify-center">
          <span
            className={`rounded-full border px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] ${theme.border} ${theme.sheet}`}
            style={{ color: accent }}
          >
            {summary}
          </span>
        </div>
      </div>

      <ol className="relative mt-8">
        {rows.map((row, index) => {
          const time = trim(row.time);
          const note = trim(row.note);
          const left = index % 2 === 0;
          const isLast = index === rows.length - 1;
          const iconStep = 1 + index * 2;
          const pathStep = 2 + index * 2;
          const key = row.id || String(index);
          const expanded = open === key;
          const gap = gaps[index];

          const body = (
            <div className={`${left ? 'text-right' : 'text-left'} ${cls(iconStep, 'zovi-tc-text')}`}>
              {time ? (
                <p className="text-[13px] font-bold tabular-nums tracking-[0.08em]" style={{ color: accent }}>
                  {time}
                </p>
              ) : null}
              <p className="mt-1 text-[13px] font-bold uppercase tracking-[0.14em] leading-snug">
                {trim(row.title)}
              </p>
              {note ? (
                <>
                  <button
                    type="button"
                    onClick={() => setOpen(expanded ? null : key)}
                    aria-expanded={expanded}
                    className={`mt-1.5 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold transition active:scale-95 ${theme.border} ${theme.sheet}`}
                  >
                    {expanded ? 'Свернуть' : 'Подробнее'}
                    <span aria-hidden="true">{expanded ? '▴' : '▾'}</span>
                  </button>
                  {expanded ? (
                    <p className={`zovi-tc-note mt-2 text-[11px] leading-relaxed whitespace-pre-line ${theme.muted}`}>
                      {note}
                    </p>
                  ) : null}
                </>
              ) : null}
            </div>
          );

          return (
            <li key={key}>
              <div className="grid grid-cols-[1fr_3.5rem_1fr] items-center gap-2">
                <div>{left ? body : null}</div>

                <div className={`relative flex items-center justify-center ${cls(iconStep, 'zovi-tc-pop')}`}>
                  <span
                    className="zovi-tc-halo absolute h-14 w-14 rounded-full blur-md"
                    style={{ backgroundColor: accent, opacity: 0.3 }}
                    aria-hidden="true"
                  />
                  <span
                    className={`relative z-10 flex h-14 w-14 items-center justify-center rounded-full border shadow-lg transition hover:scale-105 ${theme.border} ${theme.card}`}
                    style={{ color: accent }}
                    aria-hidden="true"
                  >
                    <TimingIcon iconKey={trim(row.iconKey)} size={28} />
                  </span>
                  {index % 3 === 1 ? (
                    <Spark
                      size={9}
                      className={`zovi-tc-spark absolute -top-1 ${left ? '-left-1' : '-right-1'} ${theme.muted}`}
                    />
                  ) : null}
                </div>

                <div>{left ? null : body}</div>
              </div>

              {!isLast ? (
                <div className="relative flex flex-col items-center" aria-hidden="true">
                  <svg width="56" height="62" viewBox="0 0 56 62" fill="none">
                    <path
                      className={armed && step > pathStep ? 'zovi-tc-draw' : 'zovi-tc-wait'}
                      d={left ? 'M28 2C46 16 10 30 28 60' : 'M28 2C10 16 46 30 28 60'}
                      stroke={accent}
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                  {gap !== null ? (
                    <span
                      className={`absolute top-1/2 -translate-y-1/2 rounded-full border px-2 py-0.5 text-[9px] font-semibold ${theme.border} ${theme.sheet} ${theme.muted} ${
                        armed && step > pathStep ? '' : 'zovi-tc-wait'
                      }`}
                      style={{ [left ? 'right' : 'left']: 'calc(50% + 34px)' } as React.CSSProperties}
                    >
                      через {humanDuration(gap)}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      <div className={`mt-8 flex flex-col gap-2 ${cls(total, 'zovi-tc-pop')}`}>
        <button
          type="button"
          onClick={downloadProgram}
          className="rounded-full px-4 py-3 text-[12px] font-bold shadow-lg transition active:scale-95 hover:brightness-110"
          style={{ backgroundColor: accent, color: ink }}
        >
          {saved ? '✓ Программа скачана' : '📅 Скачать программу в календарь'}
        </button>
        <button
          type="button"
          onClick={copyProgram}
          className={`rounded-full border px-4 py-2.5 text-[11px] font-bold transition active:scale-95 ${theme.border} ${theme.sheet}`}
        >
          {copied ? '✓ Скопировано' : '⧉ Скопировать программу'}
        </button>
      </div>
    </section>
  );
}
