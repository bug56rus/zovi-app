'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';
import { formatEventDate, formatEventTime, zonedParts } from '../../lib/invite-ui';

/**
 * «Календарь» — сетка месяца события с обведённой от руки датой.
 * Появляется по скроллу: недели одна за другой, затем кольцо вокруг даты.
 * Две рабочие кнопки: скачать .ics и скопировать дату.
 * Часовой пояс берётся из общих хелперов проекта, чтобы совпадать с открыткой.
 */
export interface CalendarCardProps {
  dateTime: string;
  eventTitle: string;
  place: string;
  theme: ThemeTokens;
  font: string;
  accent: string;
  kicker?: string;
  title?: string;
}

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const MONTHS = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];
const WEEKDAY_FULL = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];

function trim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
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
  @keyframes zovi-cal-week { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
  .zovi-cal-week { animation: zovi-cal-week .5s cubic-bezier(.16,1,.3,1) both; }
  @keyframes zovi-cal-ring { from { stroke-dashoffset: 132; opacity: 0; } 30% { opacity: 1; } to { stroke-dashoffset: 0; opacity: 1; } }
  .zovi-cal-ring { stroke-dasharray: 132; animation: zovi-cal-ring .9s cubic-bezier(.4,0,.2,1) both; }
  @keyframes zovi-cal-pulse { 0%,100% { transform: scale(1); opacity: .35; } 50% { transform: scale(1.12); opacity: .6; } }
  .zovi-cal-pulse { animation: zovi-cal-pulse 3.2s ease-in-out infinite; }
  @keyframes zovi-cal-twinkle { 0%,100% { opacity: .25; transform: scale(.8); } 50% { opacity: .9; transform: scale(1.15); } }
  .zovi-cal-spark { animation: zovi-cal-twinkle 3s ease-in-out infinite; }
  .zovi-cal-wait { opacity: 0; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-cal-week, .zovi-cal-pulse, .zovi-cal-spark { animation: none; }
    .zovi-cal-ring { animation: none; stroke-dashoffset: 0; opacity: 1; }
    .zovi-cal-wait { opacity: 1; }
  }
`;

function Spark({ size = 10, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true" className={className}>
      <path d="M7 0.5L8.6 5.4L13.5 7L8.6 8.6L7 13.5L5.4 8.6L0.5 7L5.4 5.4Z" fill="currentColor" />
    </svg>
  );
}

export default function CalendarCard({
  dateTime,
  eventTitle,
  place,
  theme,
  font,
  accent,
  kicker,
  title,
}: CalendarCardProps) {
  const parts = zonedParts(dateTime);
  const sectionRef = useRef<HTMLElement | null>(null);
  const timers = useRef<number[]>([]);
  const startedRef = useRef(false);
  const [armed, setArmed] = useState(false);
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const grid = useMemo(() => {
    if (!parts) return null;
    const { year, month, day } = parts;
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const lead = (firstDow + 6) % 7;
    const cells: (number | null)[] = [];
    for (let i = 0; i < lead; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    const weeks: (number | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    return { year, month, day, weeks };
  }, [parts]);

  const weekCount = grid?.weeks.length ?? 0;
  const totalSteps = weekCount + 2;

  useEffect(() => {
    if (!grid) return;
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setStep(totalSteps);
      return;
    }
    setArmed(true);
  }, [grid, totalSteps]);

  useEffect(() => {
    if (!armed || totalSteps === 0 || startedRef.current) return;
    const node = sectionRef.current;
    if (!node) return;
    let disposed = false;

    const advance = (next: number) => {
      if (disposed) return;
      setStep(next);
      if (next >= totalSteps) return;
      const id = window.setTimeout(() => advance(next + 1), next === 0 ? 220 : next <= weekCount ? 130 : 420);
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
        { threshold: 0.2, rootMargin: '0px 0px -8% 0px' },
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
  }, [armed, totalSteps, weekCount]);

  useEffect(() => () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  if (!grid || !parts) return null;

  const heading = trim(title) || `${MONTHS[grid.month - 1]} ${grid.year}`;
  const label = trim(kicker) || 'Сохраните дату';
  const dateText = formatEventDate(dateTime);
  const timeText = formatEventTime(dateTime);
  const weekday = WEEKDAY_FULL[new Date(Date.UTC(grid.year, grid.month - 1, grid.day)).getUTCDay()];
  const humanLine = `${weekday}, ${dateText}${timeText ? ` · ${timeText}` : ''}`;

  const ink = readableInk(accent);
  const shown = (index: number) => !armed || step > index;
  const weekClass = (index: number) =>
    armed ? (step > index ? 'zovi-cal-week' : 'zovi-cal-wait') : '';

  const downloadIcs = () => {
    const start = new Date(dateTime);
    if (Number.isNaN(start.getTime())) return;
    const end = new Date(start.getTime() + 5 * 60 * 60 * 1000);
    const uid = `${start.getTime()}-${Math.abs(
      [...eventTitle].reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7) | 0,
    )}@zovi`;
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Zovi//Invitation//RU',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${icsStamp(new Date())}`,
      `DTSTART:${icsStamp(start)}`,
      `DTEND:${icsStamp(end)}`,
      `SUMMARY:${icsEscape(eventTitle || 'Приглашение')}`,
      place ? `LOCATION:${icsEscape(place)}` : '',
      `DESCRIPTION:${icsEscape(humanLine)}`,
      'BEGIN:VALARM',
      'TRIGGER:-P1D',
      'ACTION:DISPLAY',
      'DESCRIPTION:Завтра событие',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].filter(Boolean);

    const blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'zovi-invitation.ics';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSaved(true);
    const id = window.setTimeout(() => setSaved(false), 2200);
    timers.current.push(id);
  };

  const copyDate = async () => {
    const text = `${eventTitle} — ${humanLine}${place ? ` · ${place}` : ''}`;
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
    setCopied(true);
    const id = window.setTimeout(() => setCopied(false), 2000);
    timers.current.push(id);
  };

  return (
    <section id="calendar" ref={sectionRef} className="w-full max-w-md mx-auto px-4 py-12 sm:py-16">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <p className={`text-center text-[10px] font-semibold uppercase tracking-[0.32em] mb-4 ${theme.muted}`}>
        {label}
      </p>
      <h2 className="text-center text-4xl sm:text-5xl leading-tight" style={{ fontFamily: font }}>
        {heading}
      </h2>

      <div className={`mt-8 rounded-3xl border p-5 shadow-xl backdrop-blur-sm ${theme.card}`}>
        <div className={`flex items-center justify-center gap-3 mb-4 ${theme.muted}`} aria-hidden="true">
          <span className="h-px w-8 bg-current opacity-30" />
          <Spark className="zovi-cal-spark" size={10} />
          <span className="text-[10px] font-bold uppercase tracking-[0.24em]">
            {MONTHS[grid.month - 1]} {grid.year}
          </span>
          <Spark className="zovi-cal-spark" size={10} />
          <span className="h-px w-8 bg-current opacity-30" />
        </div>

        <div className="grid grid-cols-7 gap-1 mb-1">
          {WEEKDAYS.map((d, i) => (
            <div
              key={d}
              className={`text-center text-[10px] font-bold uppercase tracking-wider py-1 ${
                i >= 5 ? '' : theme.muted
              }`}
              style={i >= 5 ? { color: accent } : undefined}
            >
              {d}
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-1">
          {grid.weeks.map((week, wi) => (
            <div key={wi} className={`grid grid-cols-7 gap-1 ${weekClass(wi)}`} style={{ animationDelay: `${wi * 60}ms` }}>
              {week.map((day, di) => {
                if (day === null) return <div key={di} className="aspect-square" />;
                const isEvent = day === grid.day;
                return (
                  <div
                    key={di}
                    className="relative aspect-square flex items-center justify-center"
                    aria-current={isEvent ? 'date' : undefined}
                  >
                    {isEvent ? (
                      <>
                        <span
                          className="zovi-cal-pulse absolute inset-1 rounded-full"
                          style={{ backgroundColor: accent, opacity: 0.35 }}
                          aria-hidden="true"
                        />
                        <svg
                          viewBox="0 0 44 44"
                          className={`absolute inset-0 h-full w-full ${armed && step > weekCount ? 'zovi-cal-ring' : 'zovi-cal-wait'}`}
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M22 3.5C34 4 41 12.5 40.5 22.5C40 33 32 40.5 21.5 40.5C11 40.5 3.5 33 3.5 22C3.5 11.5 11.5 3 22 3.5"
                            stroke={accent}
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                        </svg>
                        <Spark
                          size={9}
                          className="zovi-cal-spark absolute -top-0.5 -right-0.5"
                          // цвет берётся из акцента палитры
                        />
                      </>
                    ) : null}
                    <span
                      className={`relative text-[13px] tabular-nums ${
                        isEvent ? 'font-extrabold' : di >= 5 ? 'font-semibold' : 'font-medium opacity-75'
                      }`}
                    >
                      {day}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <div className={`mt-5 pt-4 border-t ${theme.border}`}>
          <p className="text-center text-[13px] font-semibold capitalize">{humanLine}</p>
          {place ? (
            <p className={`mt-1 text-center text-[11px] leading-relaxed ${theme.muted}`}>{place}</p>
          ) : null}
        </div>

        <div className={`mt-4 flex flex-col sm:flex-row gap-2 ${shown(totalSteps - 1) ? '' : 'zovi-cal-wait'}`}>
          <button
            type="button"
            onClick={downloadIcs}
            className="flex-1 rounded-full px-4 py-2.5 text-[12px] font-bold shadow-lg transition active:scale-95 hover:brightness-110"
            style={{ backgroundColor: accent, color: ink }}
          >
            {saved ? '✓ Файл скачан' : '📅 Добавить в календарь'}
          </button>
          <button
            type="button"
            onClick={copyDate}
            className={`flex-1 rounded-full border px-4 py-2.5 text-[12px] font-bold transition active:scale-95 ${theme.border} ${theme.sheet}`}
          >
            {copied ? '✓ Скопировано' : '⧉ Скопировать дату'}
          </button>
        </div>
      </div>
    </section>
  );
}
