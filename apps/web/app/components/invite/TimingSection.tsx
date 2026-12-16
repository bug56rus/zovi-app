'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';
import { TimingIcon } from './TimingIcons';

/**
 * "Программа дня" — alternating timeline revealed step by step when the guest
 * scrolls to it: heading, then icon, then its connector, then the next icon,
 * and finally the closing ornament.
 *
 * Pacing is deliberately slow and ceremonial. Each animation finishes before
 * the next step begins, so nothing overlaps.
 *
 * Reveal is armed on the client only, so server HTML and a no-JS visitor see
 * the whole timeline. Reduced motion shows everything at once. The sequence
 * runs once per mount and every timer is cleared on unmount.
 */
export interface TimingItemView {
  id: string;
  time: string;
  title: string;
  note: string;
  iconKey: string;
}

export interface TimingSectionProps {
  items: TimingItemView[];
  theme: ThemeTokens;
  font: string;
  kicker?: string;
  title?: string;
}

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const HEADING_MS = 750;
const ICON_MS = 900;
const PATH_MS = 1150;

function trim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

const CSS = `
  @keyframes zovi-tl-pop {
    from { opacity: 0; transform: translateY(18px) scale(.88); }
    60% { opacity: 1; }
    to { opacity: 1; transform: none; }
  }
  .zovi-tl-pop { animation: zovi-tl-pop .8s cubic-bezier(.16,1,.3,1) both; }
  @keyframes zovi-tl-text {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: none; }
  }
  .zovi-tl-text { animation: zovi-tl-text .7s cubic-bezier(.16,1,.3,1) both; }
  @keyframes zovi-tl-draw {
    from { stroke-dashoffset: 130; opacity: 0; }
    30% { opacity: .4; }
    to { stroke-dashoffset: 0; opacity: .4; }
  }
  .zovi-tl-draw { stroke-dasharray: 130; animation: zovi-tl-draw 1.05s cubic-bezier(.4,0,.2,1) both; }
  @keyframes zovi-tl-twinkle { 0%,100% { opacity: .2; transform: scale(.8); } 50% { opacity: .85; transform: scale(1.15); } }
  .zovi-tl-spark { animation: zovi-tl-twinkle 3.4s ease-in-out infinite; }
  .zovi-tl-wait { opacity: 0; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-tl-pop, .zovi-tl-text, .zovi-tl-spark { animation: none; }
    .zovi-tl-draw { animation: none; stroke-dashoffset: 0; opacity: .4; }
    .zovi-tl-wait { opacity: 1; }
  }
`;

function Spark({ className = '', size = 12 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path d="M7 0.5L8.6 5.4L13.5 7L8.6 8.6L7 13.5L5.4 8.6L0.5 7L5.4 5.4Z" fill="currentColor" />
    </svg>
  );
}

export default function TimingSection({
  items,
  theme,
  font,
  kicker,
  title,
}: TimingSectionProps) {
  const rows = (Array.isArray(items) ? items : []).filter(
    (item) => trim(item?.title) || trim(item?.time),
  );

  const ornamentIndex = rows.length * 2;
  const total = rows.length > 0 ? ornamentIndex + 1 : 0;

  const [armed, setArmed] = useState(false);
  const [step, setStep] = useState(0);
  const sectionRef = useRef<HTMLElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const startedRef = useRef(false);

  useIsoLayoutEffect(() => {
    if (rows.length === 0) return;
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setStep(total);
      return;
    }
    setArmed(true);
  }, [total, rows.length]);

  useEffect(() => {
    if (!armed || total === 0 || startedRef.current) return;
    const node = sectionRef.current;
    if (!node) return;

    let disposed = false;

    // Delay before element `index` appears: heading dwell, icon, or connector.
    const delayFor = (index: number) => {
      if (index === 1) return HEADING_MS;
      if (index === ornamentIndex) return ICON_MS;
      return index % 2 === 1 ? ICON_MS : PATH_MS;
    };

    const advance = (next: number) => {
      if (disposed) return;
      setStep(next);
      if (next >= total) return;
      timerRef.current = window.setTimeout(() => advance(next + 1), delayFor(next));
    };

    const run = () => {
      if (startedRef.current || disposed) return;
      startedRef.current = true;
      advance(1);
    };

    if (typeof IntersectionObserver !== 'function') {
      run();
      return () => {
        disposed = true;
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          run();
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' },
    );
    observer.observe(node);

    return () => {
      disposed = true;
      observer.disconnect();
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [armed, total, ornamentIndex]);

  if (rows.length === 0) return null;

  const heading = trim(title) || 'Как пройдёт мероприятие';
  const label = trim(kicker) || 'Программа дня';

  const anim = (index: number, cls: string) => (armed && step > index ? cls : '');
  const wait = (index: number) => (armed && step <= index ? 'zovi-tl-wait' : '');

  return (
    <section
      id="timing"
      ref={sectionRef}
      className="w-full max-w-md mx-auto px-4 py-12 sm:py-16"
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className={`${anim(0, 'zovi-tl-pop')} ${wait(0)}`}>
        <p className={`text-center text-[10px] font-semibold uppercase tracking-[0.3em] mb-4 ${theme.muted}`}>
          {label}
        </p>
        <h2 className="text-center text-4xl sm:text-5xl leading-tight" style={{ fontFamily: font }}>
          {heading}
        </h2>
        <div className={`flex items-center justify-center gap-3 mt-4 mb-9 ${theme.muted}`} aria-hidden="true">
          <span className="h-px w-10 bg-current opacity-30" />
          <Spark className="zovi-tl-spark opacity-60" size={11} />
          <span className="h-px w-10 bg-current opacity-30" />
        </div>
      </div>

      <ol className="relative">
        {rows.map((item, index) => {
          const time = trim(item.time);
          const note = trim(item.note);
          const left = index % 2 === 0;
          const isLast = index === rows.length - 1;
          const iconStep = 1 + index * 2;
          const pathStep = 2 + index * 2;

          const body = (
            <div className={`${left ? 'text-right' : 'text-left'} ${anim(iconStep, 'zovi-tl-text')} ${wait(iconStep)}`}>
              {time ? (
                <p className="text-[13px] font-semibold tabular-nums tracking-[0.08em] opacity-80">
                  {time}
                </p>
              ) : null}
              <p className="mt-1 text-[13px] font-bold uppercase tracking-[0.14em] leading-snug">
                {trim(item.title)}
              </p>
              {note ? (
                <p className={`mt-1.5 text-[11px] leading-relaxed whitespace-pre-line ${theme.muted}`}>
                  {note}
                </p>
              ) : null}
            </div>
          );

          return (
            <li key={item.id || index}>
              <div className="grid grid-cols-[1fr_3.5rem_1fr] items-center gap-2">
                <div>{left ? body : null}</div>

                <div className={`relative flex items-center justify-center ${anim(iconStep, 'zovi-tl-pop')} ${wait(iconStep)}`}>
                  <span
                    className={`absolute w-14 h-14 rounded-full blur-md opacity-60 ${theme.accentSoft}`}
                    aria-hidden="true"
                  />
                  <span
                    className={`relative z-10 w-14 h-14 rounded-full flex items-center justify-center border ${theme.border} ${theme.card}`}
                    aria-hidden="true"
                  >
                    <TimingIcon iconKey={trim(item.iconKey)} size={28} className="opacity-90" />
                  </span>
                  {index % 3 === 1 ? (
                    <Spark
                      className={`zovi-tl-spark absolute -top-1 ${left ? '-left-1' : '-right-1'} ${theme.muted}`}
                      size={9}
                    />
                  ) : null}
                </div>

                <div>{left ? null : body}</div>
              </div>

              {!isLast ? (
                <div className="flex justify-center" aria-hidden="true">
                  <svg width="56" height="62" viewBox="0 0 56 62" fill="none">
                    <path
                      className={armed && step > pathStep ? 'zovi-tl-draw' : 'zovi-tl-wait'}
                      d={left ? 'M28 2C46 16 10 30 28 60' : 'M28 2C10 16 46 30 28 60'}
                      stroke="currentColor"
                      strokeWidth="1.1"
                      strokeLinecap="round"
                      opacity="0.4"
                    />
                  </svg>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      <div
        className={`flex items-center justify-center gap-3 mt-8 ${theme.muted} ${anim(ornamentIndex, 'zovi-tl-pop')} ${wait(ornamentIndex)}`}
        aria-hidden="true"
      >
        <span className="h-px w-8 bg-current opacity-25" />
        <Spark className="zovi-tl-spark opacity-50" size={10} />
        <Spark className="zovi-tl-spark opacity-70" size={13} />
        <Spark className="zovi-tl-spark opacity-50" size={10} />
        <span className="h-px w-8 bg-current opacity-25" />
      </div>
    </section>
  );
}
