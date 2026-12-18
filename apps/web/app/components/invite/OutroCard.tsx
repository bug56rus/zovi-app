'use client';

import { useEffect, useRef, useState } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';

/**
 * «Финал» — закрывающий аккорд приглашения: печать с инициалами,
 * тёплый текст и подпись от руки. Одна рабочая кнопка — наверх.
 * Ссылку гостя намеренно не шарим: токен персональный.
 */
export interface OutroCardProps {
  text: string;
  signature: string;
  eventTitle: string;
  theme: ThemeTokens;
  font: string;
  accent: string;
  kicker?: string;
  title?: string;
}

const SCRIPT_FONT = 'var(--font-great-vibes)';
const STOP = new Set(['и', '&', 'and', 'the', 'на', 'в', 'для']);
const TOTAL = 4;

function trim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function initialsOf(title: string): string {
  const words = trim(title)
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter((w) => w.length > 0 && !STOP.has(w.toLowerCase()));
  if (words.length === 0) return '✦';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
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
  @keyframes zovi-out-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
  .zovi-out-rise { animation: zovi-out-rise .6s cubic-bezier(.16,1,.3,1) both; }
  @keyframes zovi-out-seal { 0% { opacity: 0; transform: scale(1.5) rotate(-10deg); } 60% { opacity: 1; transform: scale(.94) rotate(2deg); } 100% { opacity: 1; transform: none; } }
  .zovi-out-seal { animation: zovi-out-seal .7s cubic-bezier(.22,1.2,.36,1) both; }
  @keyframes zovi-out-halo { 0%,100% { opacity: .3; transform: scale(1); } 50% { opacity: .55; transform: scale(1.1); } }
  .zovi-out-halo { animation: zovi-out-halo 4.2s ease-in-out infinite; }
  @keyframes zovi-out-twinkle { 0%,100% { opacity: .2; transform: scale(.8); } 50% { opacity: .85; transform: scale(1.15); } }
  .zovi-out-spark { animation: zovi-out-twinkle 3.4s ease-in-out infinite; }
  @keyframes zovi-out-rule { from { transform: scaleX(0); opacity: 0; } to { transform: scaleX(1); opacity: 1; } }
  .zovi-out-rule { transform-origin: right center; animation: zovi-out-rule .8s cubic-bezier(.16,1,.3,1) both; }
  .zovi-out-wait { opacity: 0; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-out-rise, .zovi-out-seal, .zovi-out-halo, .zovi-out-spark { animation: none; }
    .zovi-out-rule { animation: none; transform: none; opacity: 1; }
    .zovi-out-wait { opacity: 1; }
  }
`;

function Spark({ size = 10, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true" className={className}>
      <path d="M7 0.5L8.6 5.4L13.5 7L8.6 8.6L7 13.5L5.4 8.6L0.5 7L5.4 5.4Z" fill="currentColor" />
    </svg>
  );
}

export default function OutroCard({
  text,
  signature,
  eventTitle,
  theme,
  font,
  accent,
  kicker,
  title,
}: OutroCardProps) {
  const body = trim(text);
  const sign = trim(signature);
  const sectionRef = useRef<HTMLElement | null>(null);
  const timers = useRef<number[]>([]);
  const startedRef = useRef(false);
  const [armed, setArmed] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!body && !sign) return;
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setStep(TOTAL);
      return;
    }
    setArmed(true);
  }, [body, sign]);

  useEffect(() => {
    if (!armed || startedRef.current) return;
    const node = sectionRef.current;
    if (!node) return;
    let disposed = false;

    const advance = (next: number) => {
      if (disposed) return;
      setStep(next);
      if (next >= TOTAL) return;
      const id = window.setTimeout(() => advance(next + 1), next === 1 ? 420 : 380);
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
  }, [armed]);

  useEffect(() => () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  if (!body && !sign) return null;

  const heading = trim(title) || 'Ждём вас!';
  const label = trim(kicker) || 'До встречи';
  const ink = readableInk(accent);
  const cls = (index: number, animation: string) =>
    armed ? (step > index ? animation : 'zovi-out-wait') : '';

  const toTop = () => {
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <section id="outro" ref={sectionRef} className="w-full max-w-md mx-auto px-4 py-14 sm:py-20">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className={`flex justify-center ${cls(0, 'zovi-out-seal')}`}>
        <span className="relative flex h-20 w-20 items-center justify-center">
          <span
            className="zovi-out-halo absolute inset-0 rounded-full blur-lg"
            style={{ backgroundColor: accent, opacity: 0.35 }}
            aria-hidden="true"
          />
          <span
            className="relative flex h-20 w-20 items-center justify-center rounded-full border border-white/25 shadow-xl"
            style={{ backgroundColor: accent, color: ink }}
          >
            <span className="absolute inset-[7px] rounded-full border border-current opacity-25" aria-hidden="true" />
            <span className="text-2xl leading-none" style={{ fontFamily: SCRIPT_FONT }}>
              {initialsOf(eventTitle)}
            </span>
          </span>
        </span>
      </div>

      <div className={`mt-7 ${cls(1, 'zovi-out-rise')}`}>
        <p className={`text-center text-[10px] font-semibold uppercase tracking-[0.32em] mb-4 ${theme.muted}`}>
          {label}
        </p>
        <h2 className="text-center text-4xl sm:text-5xl leading-tight" style={{ fontFamily: font }}>
          {heading}
        </h2>
      </div>

      {body ? (
        <p className={`mt-6 text-center text-[15px] leading-[1.85] whitespace-pre-line ${cls(2, 'zovi-out-rise')}`}>
          {body}
        </p>
      ) : null}

      {sign ? (
        <div className={`mt-8 flex flex-col items-center ${cls(3, 'zovi-out-rise')}`}>
          <span
            className="zovi-out-rule mb-3 block h-px w-24"
            style={{ backgroundColor: accent, opacity: 0.5 }}
            aria-hidden="true"
          />
          <p className="text-3xl sm:text-4xl leading-none" style={{ fontFamily: SCRIPT_FONT }}>
            {sign}
          </p>
        </div>
      ) : null}

      <div className={`mt-10 flex items-center justify-center gap-3 ${theme.muted}`} aria-hidden="true">
        <span className="h-px w-8 bg-current opacity-25" />
        <Spark className="zovi-out-spark" size={9} />
        <Spark className="zovi-out-spark" size={13} />
        <Spark className="zovi-out-spark" size={9} />
        <span className="h-px w-8 bg-current opacity-25" />
      </div>

      <div className={`mt-8 flex justify-center ${cls(3, 'zovi-out-rise')}`}>
        <button
          type="button"
          onClick={toTop}
          className={`rounded-full border px-5 py-2.5 text-[11px] font-bold transition active:scale-95 hover:scale-105 ${theme.border} ${theme.sheet}`}
        >
          ↑ В начало приглашения
        </button>
      </div>
    </section>
  );
}
