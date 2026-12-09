'use client';

import { useEffect, useState } from 'react';
import { countdownParts, type ThemeTokens } from '../../lib/invite-ui';

/**
 * Live countdown to the event.
 *
 * HYDRATION SAFETY
 * ----------------
 * Server and first client render both show neutral placeholder tiles.
 * The interval starts only inside useEffect, i.e. after hydration finished,
 * so server and client markup always match.
 * Date validity is checked deterministically (nowMs = 0), so an invalid
 * date renders nothing on both sides.
 */

type Forms = [string, string, string];

const FORMS: Record<'days' | 'hours' | 'minutes' | 'seconds', Forms> = {
  days: ['день', 'дня', 'дней'],
  hours: ['час', 'часа', 'часов'],
  minutes: ['минута', 'минуты', 'минут'],
  seconds: ['секунда', 'секунды', 'секунд'],
};

function pluralRu(count: number, forms: Forms): string {
  const mod100 = count % 100;
  const mod10 = count % 10;
  if (mod100 >= 11 && mod100 <= 14) return forms[2];
  if (mod10 === 1) return forms[0];
  if (mod10 >= 2 && mod10 <= 4) return forms[1];
  return forms[2];
}

function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

export interface CountdownSectionProps {
  dateTime: string;
  theme: ThemeTokens;
  font: string;
}

interface Tile {
  value: string;
  label: string;
}

const PLACEHOLDER_TILES: Tile[] = [
  { value: '–', label: 'дней' },
  { value: '–', label: 'часов' },
  { value: '–', label: 'минут' },
  { value: '–', label: 'секунд' },
];

export default function CountdownSection({ dateTime, theme, font }: CountdownSectionProps) {
  const [mounted, setMounted] = useState(false);
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    setMounted(true);
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Deterministic on server and client: invalid date -> render nothing.
  if (countdownParts(dateTime, 0) === null) return null;

  const parts = mounted ? countdownParts(dateTime, nowMs) : null;
  const isPast = parts?.isPast === true;

  const tiles: Tile[] = parts && !isPast
    ? [
        { value: pad2(parts.days), label: pluralRu(parts.days, FORMS.days) },
        { value: pad2(parts.hours), label: pluralRu(parts.hours, FORMS.hours) },
        { value: pad2(parts.minutes), label: pluralRu(parts.minutes, FORMS.minutes) },
        { value: pad2(parts.seconds), label: pluralRu(parts.seconds, FORMS.seconds) },
      ]
    : PLACEHOLDER_TILES;

  return (
    <section
      id="countdown"
      role="timer"
      aria-label="Обратный отсчёт до начала мероприятия"
      className="w-full max-w-md mx-auto px-4 py-12 sm:py-16"
    >
      <p className={`text-center text-[10px] font-semibold uppercase tracking-[0.3em] mb-5 ${theme.muted}`}>
        {isPast ? 'Уже сегодня' : 'До праздника осталось'}
      </p>

      {isPast ? (
        <p className="text-center text-4xl sm:text-5xl leading-tight" style={{ fontFamily: font }}>
          Праздник начался! 🎉
        </p>
      ) : (
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {tiles.map((tile, index) => (
            <div
              key={index}
              className={`rounded-2xl px-1 py-4 sm:py-5 text-center backdrop-blur-xl shadow-lg ${theme.card}`}
            >
              <div className="text-2xl sm:text-3xl font-bold leading-none tabular-nums">
                {tile.value}
              </div>
              <div className={`mt-2 text-[10px] uppercase tracking-wider ${theme.muted}`}>
                {tile.label}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}