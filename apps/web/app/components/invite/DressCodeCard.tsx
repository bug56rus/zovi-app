'use client';

import { useEffect, useRef, useState } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';

/**
 * «Дресс-код» — палитра и подсказки по образам.
 * Рейл с одеждой окрашивается в реальные HEX палитры организатора; светлые
 * наряды получают контур, чтобы не растворяться на светлой карточке.
 * Клик по кружку копирует HEX, кнопка внизу копирует всю палитру.
 */
export interface DressCodeValue {
  palette: string[];
  womenText: string;
  menText: string;
  womenLooks: string[];
  menLooks: string[];
}

export interface DressCodeCardProps {
  value: DressCodeValue;
  theme: ThemeTokens;
  font: string;
  accent: string;
  kicker?: string;
  title?: string;
}

const TOTAL = 6;
const HEX = /^#([0-9a-f]{6})$/i;

function trim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function list(value: unknown): string[] {
  return Array.isArray(value) ? value.map(trim).filter(Boolean) : [];
}

function luminance(hex: string): number {
  const m = HEX.exec(hex.trim());
  if (!m) return 0;
  const n = Number.parseInt(m[1], 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

function readableInk(hex: string): string {
  return luminance(hex) > 0.6 ? '#141414' : '#ffffff';
}

const CSS = `
  @keyframes zovi-dc-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
  .zovi-dc-rise { animation: zovi-dc-rise .55s cubic-bezier(.16,1,.3,1) both; }
  @keyframes zovi-dc-pop { from { opacity: 0; transform: scale(.55); } 70% { opacity: 1; transform: scale(1.08); } to { opacity: 1; transform: none; } }
  .zovi-dc-pop { animation: zovi-dc-pop .5s cubic-bezier(.22,1.2,.36,1) both; }
  @keyframes zovi-dc-sway { 0%,100% { transform: rotate(-2.2deg); } 50% { transform: rotate(2.2deg); } }
  .zovi-dc-sway { transform-box: fill-box; transform-origin: 50% 0%; animation: zovi-dc-sway 4.6s ease-in-out infinite; }
  @keyframes zovi-dc-rail { from { stroke-dashoffset: 380; opacity: 0; } 20% { opacity: 1; } to { stroke-dashoffset: 0; opacity: 1; } }
  .zovi-dc-rail { stroke-dasharray: 380; animation: zovi-dc-rail .9s cubic-bezier(.4,0,.2,1) both; }
  @keyframes zovi-dc-twinkle { 0%,100% { opacity: .2; transform: scale(.8); } 50% { opacity: .85; transform: scale(1.15); } }
  .zovi-dc-spark { animation: zovi-dc-twinkle 3.2s ease-in-out infinite; }
  .zovi-dc-wait { opacity: 0; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-dc-rise, .zovi-dc-pop, .zovi-dc-sway, .zovi-dc-spark { animation: none; }
    .zovi-dc-rail { animation: none; stroke-dashoffset: 0; opacity: 1; }
    .zovi-dc-wait { opacity: 1; }
  }
`;

function Spark({ size = 10, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true" className={className}>
      <path d="M7 0.5L8.6 5.4L13.5 7L8.6 8.6L7 13.5L5.4 8.6L0.5 7L5.4 5.4Z" fill="currentColor" />
    </svg>
  );
}

function Garment({ x, kind, color, delay }: { x: number; kind: 'dress' | 'suit'; color: string; delay: string }) {
  const outline = luminance(color) > 0.72;
  const stroke = outline ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.22)';
  return (
    <g transform={`translate(${x} 30)`}>
      <g className="zovi-dc-sway" style={{ animationDelay: delay }}>
        <path d="M0 -10 C0 -16 7 -16 7 -10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
        <path d="M-17 6 L0 -3 L17 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
        {kind === 'dress' ? (
          <path
            d="M-11 7 L11 7 L9 28 L21 70 L-21 70 L-9 28 Z"
            fill={color}
            stroke={stroke}
            strokeWidth="1"
            strokeLinejoin="round"
          />
        ) : (
          <>
            <path d="M-13 7 L13 7 L15 48 L-15 48 Z" fill={color} stroke={stroke} strokeWidth="1" strokeLinejoin="round" />
            <path d="M0 7 L-6 26 M0 7 L6 26" fill="none" stroke={stroke} strokeWidth="1.2" />
            <path d="M-12 48 L-3 48 L-4 80 L-13 80 Z" fill={color} stroke={stroke} strokeWidth="1" strokeLinejoin="round" />
            <path d="M3 48 L12 48 L13 80 L4 80 Z" fill={color} stroke={stroke} strokeWidth="1" strokeLinejoin="round" />
          </>
        )}
      </g>
    </g>
  );
}

export default function DressCodeCard({
  value,
  theme,
  font,
  accent,
  kicker,
  title,
}: DressCodeCardProps) {
  const palette = list(value?.palette).filter((c) => HEX.test(c));
  const womenText = trim(value?.womenText);
  const menText = trim(value?.menText);
  const womenLooks = list(value?.womenLooks);
  const menLooks = list(value?.menLooks);

  const sectionRef = useRef<HTMLElement | null>(null);
  const timers = useRef<number[]>([]);
  const startedRef = useRef(false);
  const [armed, setArmed] = useState(false);
  const [step, setStep] = useState(0);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const empty =
    palette.length === 0 && !womenText && !menText && womenLooks.length === 0 && menLooks.length === 0;

  useEffect(() => {
    if (empty) return;
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setStep(TOTAL);
      return;
    }
    setArmed(true);
  }, [empty]);

  useEffect(() => {
    if (!armed || startedRef.current) return;
    const node = sectionRef.current;
    if (!node) return;
    let disposed = false;

    const advance = (next: number) => {
      if (disposed) return;
      setStep(next);
      if (next >= TOTAL) return;
      const delay = next === 1 ? 240 : next === 2 ? 520 : next === 3 ? 460 : 320;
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
        { threshold: 0.15, rootMargin: '0px 0px -6% 0px' },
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

  if (empty) return null;

  const heading = trim(title) || 'Что надеть';
  const label = trim(kicker) || 'Дресс-код';
  const cls = (index: number, animation: string) =>
    armed ? (step > index ? animation : 'zovi-dc-wait') : '';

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

  const copyHex = async (hex: string) => {
    await write(hex.toUpperCase());
    setCopiedHex(hex);
    const id = window.setTimeout(() => setCopiedHex(null), 1500);
    timers.current.push(id);
  };

  const copyPalette = async () => {
    await write(palette.map((c) => c.toUpperCase()).join(', '));
    setCopiedAll(true);
    const id = window.setTimeout(() => setCopiedAll(false), 2000);
    timers.current.push(id);
  };

  const railColors = palette.length > 0 ? palette : [accent];
  const garments: { x: number; kind: 'dress' | 'suit' }[] = [
    { x: 62, kind: 'dress' },
    { x: 132, kind: 'suit' },
    { x: 202, kind: 'dress' },
    { x: 272, kind: 'suit' },
    { x: 342, kind: 'dress' },
  ];

  return (
    <section id="dressCode" ref={sectionRef} className="w-full max-w-md mx-auto px-4 py-12 sm:py-16">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className={cls(0, 'zovi-dc-rise')}>
        <p className={`text-center text-[10px] font-semibold uppercase tracking-[0.32em] mb-4 ${theme.muted}`}>
          {label}
        </p>
        <h2 className="text-center text-4xl sm:text-5xl leading-tight" style={{ fontFamily: font }}>
          {heading}
        </h2>
      </div>

      {palette.length > 0 ? (
        <div className={`mt-8 flex flex-wrap items-start justify-center gap-3 ${cls(1, '')}`}>
          {palette.map((hex, index) => (
            <button
              key={`${hex}-${index}`}
              type="button"
              onClick={() => copyHex(hex)}
              title={`Скопировать ${hex.toUpperCase()}`}
              className={`group flex w-16 flex-col items-center gap-1.5 transition active:scale-95 ${
                armed && step > 1 ? 'zovi-dc-pop' : 'zovi-dc-wait'
              }`}
              style={{ animationDelay: `${index * 70}ms` }}
            >
              <span
                className="relative flex h-14 w-14 items-center justify-center rounded-full border border-black/10 shadow-md transition group-hover:scale-105"
                style={{ backgroundColor: hex }}
              >
                {copiedHex === hex ? (
                  <span className="text-[13px] font-bold" style={{ color: readableInk(hex) }}>✓</span>
                ) : null}
              </span>
              <span className={`font-mono text-[9px] uppercase tracking-wide ${theme.muted}`}>
                {hex.replace('#', '')}
              </span>
            </button>
          ))}
        </div>
      ) : null}

      <div className={`mt-8 rounded-3xl border p-5 shadow-xl backdrop-blur-sm ${theme.card}`}>
        <div className="relative">
          <svg viewBox="0 0 400 130" className="block w-full" role="img" aria-label="Образы в цветах палитры">
            <path
              className={armed && step > 2 ? 'zovi-dc-rail' : 'zovi-dc-wait'}
              d="M22 22 H378"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.5"
            />
            <circle cx="22" cy="22" r="4" fill="currentColor" opacity="0.5" />
            <circle cx="378" cy="22" r="4" fill="currentColor" opacity="0.5" />
            <g className={armed && step > 2 ? '' : 'zovi-dc-wait'}>
              {garments.map((g, i) => (
                <Garment
                  key={g.x}
                  x={g.x}
                  kind={g.kind}
                  color={railColors[i % railColors.length]}
                  delay={`${i * 260}ms`}
                />
              ))}
            </g>
          </svg>
          <span className={`zovi-dc-spark absolute -top-1 left-2 ${theme.muted}`} aria-hidden="true">
            <Spark size={10} />
          </span>
          <span className={`zovi-dc-spark absolute top-6 right-1 ${theme.muted}`} aria-hidden="true">
            <Spark size={8} />
          </span>
        </div>

        {womenText || menText ? (
          <div className={`mt-4 grid gap-3 sm:grid-cols-2 ${cls(3, 'zovi-dc-rise')}`}>
            {womenText ? (
              <div className={`rounded-2xl border p-4 ${theme.border} ${theme.sheet}`}>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>
                  Для неё
                </p>
                <p className="mt-2 text-[12px] leading-relaxed whitespace-pre-line">{womenText}</p>
              </div>
            ) : null}
            {menText ? (
              <div className={`rounded-2xl border p-4 ${theme.border} ${theme.sheet}`}>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>
                  Для него
                </p>
                <p className="mt-2 text-[12px] leading-relaxed whitespace-pre-line">{menText}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        {womenLooks.length > 0 || menLooks.length > 0 ? (
          <div className={`mt-4 flex flex-col gap-3 ${cls(4, 'zovi-dc-rise')}`}>
            {womenLooks.length > 0 ? (
              <div>
                <p className={`mb-1.5 text-[10px] font-bold uppercase tracking-[0.2em] ${theme.muted}`}>
                  Образы для неё
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {womenLooks.map((look, i) => (
                    <span
                      key={`${look}-${i}`}
                      className={`rounded-full border px-3 py-1.5 text-[11px] font-medium ${theme.border} ${theme.sheet}`}
                    >
                      {look}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
            {menLooks.length > 0 ? (
              <div>
                <p className={`mb-1.5 text-[10px] font-bold uppercase tracking-[0.2em] ${theme.muted}`}>
                  Образы для него
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {menLooks.map((look, i) => (
                    <span
                      key={`${look}-${i}`}
                      className={`rounded-full border px-3 py-1.5 text-[11px] font-medium ${theme.border} ${theme.sheet}`}
                    >
                      {look}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {palette.length > 0 ? (
          <button
            type="button"
            onClick={copyPalette}
            className={`mt-5 w-full rounded-full px-4 py-2.5 text-[11px] font-bold shadow-lg transition active:scale-95 hover:brightness-110 ${cls(5, 'zovi-dc-rise')}`}
            style={{ backgroundColor: accent, color: readableInk(accent) }}
          >
            {copiedAll ? '✓ Палитра скопирована' : '⧉ Скопировать палитру'}
          </button>
        ) : null}
      </div>
    </section>
  );
}
