'use client';

import { useEffect, useRef, useState } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';

/**
 * «Место» — площадка, адрес и переход в карты.
 * Сцена намеренно универсальная: фасад с арочным входом, тёплые окна,
 * ступени и дорога к двери. Подходит залу, ресторану, загородному дому
 * и обычной квартире — никакой привязки к природе.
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
  @keyframes zovi-venue-build { from { opacity: 0; transform: translateY(18px) scaleY(.92); } to { opacity: 1; transform: none; } }
  .zovi-venue-build { animation: zovi-venue-build .7s cubic-bezier(.16,1,.3,1) both; transform-origin: 50% 100%; transform-box: fill-box; }
  @keyframes zovi-venue-route { from { stroke-dashoffset: 240; opacity: 0; } 25% { opacity: .7; } to { stroke-dashoffset: 0; opacity: .7; } }
  .zovi-venue-route { stroke-dasharray: 7 7; animation: zovi-venue-route 1.1s cubic-bezier(.4,0,.2,1) both; }
  @keyframes zovi-venue-drop { 0% { opacity: 0; transform: translateY(-24px) scale(.7); } 60% { opacity: 1; transform: translateY(3px) scale(1.06); } 100% { opacity: 1; transform: none; } }
  .zovi-venue-drop { animation: zovi-venue-drop .7s cubic-bezier(.22,1.2,.36,1) both; transform-origin: 50% 100%; transform-box: fill-box; }
  @keyframes zovi-venue-pulse { 0% { transform: scale(.6); opacity: .5; } 100% { transform: scale(1.9); opacity: 0; } }
  .zovi-venue-pulse { animation: zovi-venue-pulse 2.6s ease-out infinite; transform-origin: center; transform-box: fill-box; }
  @keyframes zovi-venue-glow { 0%,100% { opacity: .38; } 50% { opacity: .82; } }
  .zovi-venue-glow { animation: zovi-venue-glow 3.6s ease-in-out infinite; }
  @keyframes zovi-venue-twinkle { 0%,100% { opacity: .2; transform: scale(.8); } 50% { opacity: .85; transform: scale(1.15); } }
  .zovi-venue-spark { animation: zovi-venue-twinkle 3s ease-in-out infinite; }
  .zovi-venue-wait { opacity: 0; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-venue-rise, .zovi-venue-build, .zovi-venue-drop, .zovi-venue-pulse, .zovi-venue-glow, .zovi-venue-spark { animation: none; }
    .zovi-venue-route { animation: none; stroke-dashoffset: 0; opacity: .7; }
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
      const delay = next === 1 ? 260 : next === 2 ? 640 : next === 3 ? 420 : 300;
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
          <svg viewBox="0 0 400 176" className="block w-full" role="img" aria-label="Условный фасад площадки">
            <defs>
              <linearGradient id="zovi-venue-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accent} stopOpacity="0.22" />
                <stop offset="100%" stopColor={accent} stopOpacity="0.04" />
              </linearGradient>
              <linearGradient id="zovi-venue-door" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accent} stopOpacity="0.95" />
                <stop offset="100%" stopColor={accent} stopOpacity="0.7" />
              </linearGradient>
            </defs>

            <rect width="400" height="176" fill="url(#zovi-venue-sky)" />

            <g className={cls(1, 'zovi-venue-build')}>
              <rect x="0" y="152" width="400" height="24" fill={accent} opacity="0.1" />
              <line x1="0" y1="152" x2="400" y2="152" stroke={accent} strokeWidth="1.4" opacity="0.35" />

              <rect x="104" y="112" width="36" height="40" rx="3" fill={accent} opacity="0.16" stroke={accent} strokeOpacity="0.4" strokeWidth="1.2" />
              <rect x="260" y="112" width="36" height="40" rx="3" fill={accent} opacity="0.16" stroke={accent} strokeOpacity="0.4" strokeWidth="1.2" />
              <rect x="114" y="122" width="16" height="16" rx="2" fill={accent} className="zovi-venue-glow" />
              <rect x="270" y="122" width="16" height="16" rx="2" fill={accent} className="zovi-venue-glow" />

              <rect x="140" y="76" width="120" height="76" rx="3" fill={accent} opacity="0.2" stroke={accent} strokeOpacity="0.5" strokeWidth="1.4" />
              <path d="M132 76 L200 48 L268 76 Z" fill={accent} opacity="0.26" stroke={accent} strokeOpacity="0.5" strokeWidth="1.4" strokeLinejoin="round" />
              <rect x="130" y="73" width="140" height="5" rx="2.5" fill={accent} opacity="0.55" />
              <path d="M200 58 L203 63 L200 68 L197 63 Z" fill={accent} opacity="0.8" />

              <rect x="152" y="96" width="26" height="26" rx="3" fill={accent} className="zovi-venue-glow" />
              <rect x="222" y="96" width="26" height="26" rx="3" fill={accent} className="zovi-venue-glow" />
              <g stroke={accent} strokeOpacity="0.55" strokeWidth="1.2">
                <line x1="165" y1="96" x2="165" y2="122" />
                <line x1="152" y1="109" x2="178" y2="109" />
                <line x1="235" y1="96" x2="235" y2="122" />
                <line x1="222" y1="109" x2="248" y2="109" />
              </g>

              <path d="M186 152 L186 118 A14 14 0 0 1 214 118 L214 152 Z" fill="url(#zovi-venue-door)" />
              <path d="M186 152 L186 118 A14 14 0 0 1 214 118 L214 152" fill="none" stroke={accent} strokeWidth="1.4" strokeOpacity="0.7" />
              <circle cx="208" cy="136" r="2.2" fill={ink} />

              <rect x="178" y="152" width="44" height="4" rx="2" fill={accent} opacity="0.45" />
              <rect x="170" y="156" width="60" height="4" rx="2" fill={accent} opacity="0.3" />
            </g>

            <path
              className={armed && step > 1 ? 'zovi-venue-route' : 'zovi-venue-wait'}
              d="M14 172 C70 168 118 162 176 158"
              fill="none"
              stroke={accent}
              strokeWidth="2.4"
              strokeLinecap="round"
            />

            <g className={armed && step > 2 ? 'zovi-venue-drop' : 'zovi-venue-wait'} transform="translate(200 4)">
              <circle cx="0" cy="17" r="16" fill={accent} opacity="0.3" className="zovi-venue-pulse" />
              <path d="M0 0 C9.4 0 17 7.6 17 17 C17 29 0 44 0 44 C0 44 -17 29 -17 17 C-17 7.6 -9.4 0 0 0 Z" fill={accent} />
              <circle cx="0" cy="16.5" r="5.6" fill={ink} />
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
