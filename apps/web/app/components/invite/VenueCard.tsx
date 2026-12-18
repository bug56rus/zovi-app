'use client';

import { useEffect, useRef, useState } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';

/**
 * «Место» — площадка, адрес и переход в карты.
 * Схема сверху условная, декоративная: навигацию дают кнопки, а не рисунок.
 * Появление по скроллу: схема → тропинка → метка → адрес → кнопки.
 */
export interface VenueCardProps {
  name: string;
  address: string;
  theme: ThemeTokens;
  font: string;
  accent: string;
  kicker?: string;
  title?: string;
}

const TOTAL = 5;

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

const CSS = `
  @keyframes zovi-venue-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
  .zovi-venue-rise { animation: zovi-venue-rise .55s cubic-bezier(.16,1,.3,1) both; }
  @keyframes zovi-venue-route { from { stroke-dashoffset: 240; opacity: 0; } 25% { opacity: .75; } to { stroke-dashoffset: 0; opacity: .75; } }
  .zovi-venue-route { stroke-dasharray: 7 7; animation: zovi-venue-route 1.1s cubic-bezier(.4,0,.2,1) both; }
  @keyframes zovi-venue-drop { 0% { opacity: 0; transform: translateY(-26px) scale(.7); } 60% { opacity: 1; transform: translateY(3px) scale(1.06); } 100% { opacity: 1; transform: none; } }
  .zovi-venue-drop { animation: zovi-venue-drop .7s cubic-bezier(.22,1.2,.36,1) both; transform-origin: 50% 100%; }
  @keyframes zovi-venue-pulse { 0% { transform: scale(.6); opacity: .55; } 100% { transform: scale(1.9); opacity: 0; } }
  .zovi-venue-pulse { animation: zovi-venue-pulse 2.6s ease-out infinite; transform-origin: center; }
  @keyframes zovi-venue-shimmer { 0%,100% { opacity: .25; } 50% { opacity: .7; } }
  .zovi-venue-shimmer { animation: zovi-venue-shimmer 3.4s ease-in-out infinite; }
  @keyframes zovi-venue-twinkle { 0%,100% { opacity: .2; transform: scale(.8); } 50% { opacity: .85; transform: scale(1.15); } }
  .zovi-venue-spark { animation: zovi-venue-twinkle 3s ease-in-out infinite; }
  .zovi-venue-wait { opacity: 0; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-venue-rise, .zovi-venue-drop, .zovi-venue-pulse, .zovi-venue-shimmer, .zovi-venue-spark { animation: none; }
    .zovi-venue-route { animation: none; stroke-dashoffset: 0; opacity: .75; }
    .zovi-venue-wait { opacity: 1; }
  }
`;

function Spark({ size = 10, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true" className={className}>
      <path d="M7 0.5L8.6 5.4L13.5 7L8.6 8.6L7 13.5L5.4 8.6L0.5 7L5.4 5.4Z" fill="currentColor" />
    </svg>
  );
}

function Pine({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      <path d="M0 0 L9 20 L-9 20 Z" opacity="0.85" />
      <path d="M0 9 L12 32 L-12 32 Z" />
      <rect x="-1.6" y="31" width="3.2" height="7" rx="1.2" />
    </g>
  );
}

export default function VenueCard({
  name,
  address,
  theme,
  font,
  accent,
  kicker,
  title,
}: VenueCardProps) {
  const venueName = trim(name);
  const venueAddress = trim(address);
  const sectionRef = useRef<HTMLElement | null>(null);
  const timers = useRef<number[]>([]);
  const startedRef = useRef(false);
  const [armed, setArmed] = useState(false);
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!venueName && !venueAddress) return;
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setStep(TOTAL);
      return;
    }
    setArmed(true);
  }, [venueName, venueAddress]);

  useEffect(() => {
    if (!armed || startedRef.current) return;
    const node = sectionRef.current;
    if (!node) return;
    let disposed = false;

    const advance = (next: number) => {
      if (disposed) return;
      setStep(next);
      if (next >= TOTAL) return;
      const delay = next === 1 ? 260 : next === 2 ? 620 : next === 3 ? 420 : 300;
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

  if (!venueName && !venueAddress) return null;

  const query = venueAddress || venueName;
  const encoded = encodeURIComponent(query);
  const heading = trim(title) || venueName || 'Как добраться';
  const label = trim(kicker) || 'Место проведения';
  const ink = readableInk(accent);

  const cls = (index: number, animation: string) =>
    armed ? (step > index ? animation : 'zovi-venue-wait') : '';

  const copyAddress = async () => {
    const text = [venueName, venueAddress].filter(Boolean).join(' · ');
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
    <section id="venue" ref={sectionRef} className="w-full max-w-md mx-auto px-4 py-12 sm:py-16">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className={cls(0, 'zovi-venue-rise')}>
        <p className={`text-center text-[10px] font-semibold uppercase tracking-[0.32em] mb-4 ${theme.muted}`}>
          {label}
        </p>
        <h2 className="text-center text-4xl sm:text-5xl leading-tight" style={{ fontFamily: font }}>
          {heading}
        </h2>
      </div>

      <div className={`mt-8 rounded-3xl border overflow-hidden shadow-xl backdrop-blur-sm ${theme.card}`}>
        <div className="relative">
          <svg viewBox="0 0 400 176" className="block w-full" role="img" aria-label="Условная схема площадки">
            <defs>
              <linearGradient id="zovi-venue-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accent} stopOpacity="0.22" />
                <stop offset="100%" stopColor={accent} stopOpacity="0.04" />
              </linearGradient>
            </defs>

            <rect width="400" height="176" fill="url(#zovi-venue-sky)" />

            <g className={cls(1, 'zovi-venue-rise')}>
              <path d="M0 120 C70 100 130 116 200 104 C270 92 330 108 400 96 L400 176 L0 176 Z" fill={accent} opacity="0.12" />
              <ellipse cx="108" cy="150" rx="86" ry="22" fill={accent} opacity="0.24" />
              <g stroke={accent} strokeWidth="1.6" strokeLinecap="round" className="zovi-venue-shimmer">
                <path d="M62 146 H104" />
                <path d="M78 153 H132" />
                <path d="M96 140 H126" />
              </g>
              <Pine x={44} y={78} s={1.15} fill={accent} />
              <Pine x={82} y={92} s={0.85} fill={accent} />
              <Pine x={352} y={84} s={1.05} fill={accent} />
              <Pine x={318} y={98} s={0.75} fill={accent} />
              <Pine x={168} y={96} s={0.6} fill={accent} />
            </g>

            <path
              className={armed && step > 1 ? 'zovi-venue-route' : 'zovi-venue-wait'}
              d="M20 172 C90 160 120 138 180 132 C240 126 268 108 292 92"
              fill="none"
              stroke={accent}
              strokeWidth="2.4"
              strokeLinecap="round"
            />

            <g className={armed && step > 2 ? 'zovi-venue-drop' : 'zovi-venue-wait'}>
              <circle cx="292" cy="86" r="16" fill={accent} opacity="0.3" className="zovi-venue-pulse" />
              <path
                d="M292 62 C301.4 62 309 69.6 309 79 C309 91 292 106 292 106 C292 106 275 91 275 79 C275 69.6 282.6 62 292 62 Z"
                fill={accent}
              />
              <circle cx="292" cy="78.5" r="5.6" fill={ink} />
            </g>

            <g fill={accent}>
              <Spark />
            </g>
          </svg>

          <span className={`zovi-venue-spark absolute top-4 left-6 ${theme.muted}`} aria-hidden="true">
            <Spark size={11} />
          </span>
          <span className={`zovi-venue-spark absolute top-10 right-10 ${theme.muted}`} aria-hidden="true">
            <Spark size={8} />
          </span>
        </div>

        <div className="p-5 pt-4">
          <div className={cls(3, 'zovi-venue-rise')}>
            {venueName ? (
              <p className="text-center text-[13px] font-bold uppercase tracking-[0.14em]">{venueName}</p>
            ) : null}
            {venueAddress ? (
              <p className={`mt-2 text-center text-[13px] leading-relaxed ${theme.muted}`}>
                📍 {venueAddress}
              </p>
            ) : null}
          </div>

          <div className={`mt-5 flex flex-col gap-2 ${cls(4, 'zovi-venue-rise')}`}>
            <a
              href={`https://yandex.ru/maps/?text=${encoded}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full px-4 py-3 text-center text-[12px] font-bold shadow-lg transition active:scale-95 hover:brightness-110"
              style={{ backgroundColor: accent, color: ink }}
            >
              🧭 Открыть в Яндекс Картах
            </a>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encoded}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`rounded-full border px-3 py-2.5 text-center text-[11px] font-bold transition active:scale-95 ${theme.border} ${theme.sheet}`}
              >
                Google Maps
              </a>
              <a
                href={`https://2gis.ru/search/${encoded}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`rounded-full border px-3 py-2.5 text-center text-[11px] font-bold transition active:scale-95 ${theme.border} ${theme.sheet}`}
              >
                2ГИС
              </a>
            </div>
            <button
              type="button"
              onClick={copyAddress}
              className={`rounded-full border px-4 py-2.5 text-[11px] font-bold transition active:scale-95 ${theme.border} ${theme.sheet}`}
            >
              {copied ? '✓ Адрес скопирован' : '⧉ Скопировать адрес'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
