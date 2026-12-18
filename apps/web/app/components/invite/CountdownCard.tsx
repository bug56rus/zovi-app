'use client';

import { useEffect, useRef, useState } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';
import { formatEventDate, formatEventTime } from '../../lib/invite-ui';

/**
 * «Таймер» — живой отсчёт до начала события.
 * Значения считаются только на клиенте после монтирования, поэтому
 * серверная разметка и гидратация не расходятся. Интервал один и снимается.
 */
export interface CountdownCardProps {
  dateTime: string;
  theme: ThemeTokens;
  font: string;
  accent: string;
  kicker?: string;
  title?: string;
}

function trim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function plural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 10;
  const b = Math.abs(n) % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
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

const CSS = `
  @keyframes zovi-cd-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
  .zovi-cd-rise { animation: zovi-cd-rise .55s cubic-bezier(.16,1,.3,1) both; }
  @keyframes zovi-cd-tick { from { opacity: .45; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
  .zovi-cd-tick { animation: zovi-cd-tick .35s ease-out both; }
  @keyframes zovi-cd-beat { 0%,100% { opacity: .35; transform: scale(1); } 50% { opacity: .7; transform: scale(1.18); } }
  .zovi-cd-beat { animation: zovi-cd-beat 1s ease-in-out infinite; }
  @keyframes zovi-cd-twinkle { 0%,100% { opacity: .2; transform: scale(.8); } 50% { opacity: .85; transform: scale(1.15); } }
  .zovi-cd-spark { animation: zovi-cd-twinkle 3.2s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-cd-rise, .zovi-cd-tick, .zovi-cd-beat, .zovi-cd-spark { animation: none; }
  }
`;

function Spark({ size = 10, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true" className={className}>
      <path d="M7 0.5L8.6 5.4L13.5 7L8.6 8.6L7 13.5L5.4 8.6L0.5 7L5.4 5.4Z" fill="currentColor" />
    </svg>
  );
}

export default function CountdownCard({
  dateTime,
  theme,
  font,
  accent,
  kicker,
  title,
}: CountdownCardProps) {
  const [now, setNow] = useState<number | null>(null);
  const intervalRef = useRef<number | null>(null);

  const target = new Date(dateTime).getTime();
  const valid = Number.isFinite(target);

  useEffect(() => {
    if (!valid) return;
    setNow(Date.now());
    intervalRef.current = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [valid, target]);

  if (!valid) return null;

  const heading = trim(title) || 'До праздника осталось';
  const label = trim(kicker) || 'Обратный отсчёт';
  const dateText = formatEventDate(dateTime);
  const timeText = formatEventTime(dateTime);
  const ink = readableInk(accent);

  const diff = now === null ? null : target - now;
  const past = diff !== null && diff <= 0;
  const abs = diff === null ? 0 : Math.abs(diff);

  const units = [
    { value: Math.floor(abs / 86400000), label: 'дней', forms: ['день', 'дня', 'дней'] as const },
    { value: Math.floor(abs / 3600000) % 24, label: 'часов', forms: ['час', 'часа', 'часов'] as const },
    { value: Math.floor(abs / 60000) % 60, label: 'минут', forms: ['минута', 'минуты', 'минут'] as const },
    { value: Math.floor(abs / 1000) % 60, label: 'секунд', forms: ['секунда', 'секунды', 'секунд'] as const },
  ];

  return (
    <section id="countdown" className="w-full max-w-md mx-auto px-4 py-12 sm:py-16">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className="zovi-cd-rise">
        <p className={`text-center text-[10px] font-semibold uppercase tracking-[0.32em] mb-4 ${theme.muted}`}>
          {label}
        </p>
        <h2 className="text-center text-4xl sm:text-5xl leading-tight" style={{ fontFamily: font }}>
          {past ? 'Праздник начался' : heading}
        </h2>
      </div>

      <div className={`mt-8 rounded-3xl border p-5 shadow-xl backdrop-blur-sm ${theme.card}`}>
        <div className="grid grid-cols-4 gap-2">
          {units.map((unit, index) => (
            <div
              key={unit.label}
              className={`relative rounded-2xl border px-1 py-3 text-center ${theme.border} ${theme.sheet}`}
            >
              {index === 3 && !past ? (
                <span
                  className="zovi-cd-beat absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: accent }}
                  aria-hidden="true"
                />
              ) : null}
              <p
                key={now === null ? 'init' : unit.value}
                className="zovi-cd-tick text-2xl font-extrabold tabular-nums leading-none"
                style={{ color: accent }}
              >
                {now === null ? '—' : String(unit.value).padStart(2, '0')}
              </p>
              <p className={`mt-1.5 text-[9px] font-semibold uppercase tracking-wider ${theme.muted}`}>
                {now === null ? unit.label : plural(unit.value, unit.forms[0], unit.forms[1], unit.forms[2])}
              </p>
            </div>
          ))}
        </div>

        <div className={`mt-5 pt-4 border-t text-center ${theme.border}`}>
          <p className="text-[13px] font-semibold">
            {dateText}{timeText ? ` · ${timeText}` : ''}
          </p>
          <p className={`mt-1 text-[11px] ${theme.muted}`}>
            {now === null
              ? 'Считаем…'
              : past
                ? 'Спасибо, что вы с нами'
                : 'Время московское'}
          </p>
        </div>

        <div
          className="mt-4 rounded-full px-4 py-2.5 text-center text-[11px] font-bold shadow-lg"
          style={{ backgroundColor: accent, color: ink }}
        >
          {now === null
            ? 'Готовим отсчёт'
            : past
              ? '🎉 Событие уже идёт'
              : `Осталось ${units[0].value} ${plural(units[0].value, 'день', 'дня', 'дней')}`}
        </div>
      </div>

      <div className={`mt-6 flex items-center justify-center gap-3 ${theme.muted}`} aria-hidden="true">
        <span className="h-px w-8 bg-current opacity-25" />
        <Spark className="zovi-cd-spark" size={9} />
        <Spark className="zovi-cd-spark" size={12} />
        <Spark className="zovi-cd-spark" size={9} />
        <span className="h-px w-8 bg-current opacity-25" />
      </div>
    </section>
  );
}
