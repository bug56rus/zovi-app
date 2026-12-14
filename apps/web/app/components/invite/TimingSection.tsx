import type { ThemeTokens } from '../../lib/invite-ui';

/**
 * "Программа дня" — alternating hand-drawn timeline.
 * Server component: no state, no client JS. Motion is pure CSS and deterministic.
 *
 * Mirrors TimingItem from @code/db, declared locally so the web app does not
 * need to transpile the db workspace package.
 * Array order is the organizer's order: we never re-sort by time.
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

function trim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/* ------------------------------------------------------------------ */
/* Hand-drawn line art                                                 */
/* ------------------------------------------------------------------ */

function Art({ kind }: { kind: string }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.15,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (kind) {
    case 'ceremony':
      return (
        <g {...common}>
          <path d="M6 20c4-5 9-6 12-3 2 2 1 5-2 6-4 1-8-1-10-3z" />
          <path d="M8 19c-2-3-1-6 2-7M13 17l3-4" />
          <path d="M42 20c-4-5-9-6-12-3-2 2-1 5 2 6 4 1 8-1 10-3z" />
          <path d="M40 19c2-3 1-6-2-7M35 17l-3-4" />
          <path d="M14 27c6 5 14 5 20 0" />
          <path d="M14 27c-1 3-1 6 1 8M34 27c1 3 1 6-1 8" />
          <circle cx="24" cy="12" r="1.2" fill="currentColor" stroke="none" />
        </g>
      );
    case 'banquet':
      return (
        <g {...common}>
          <path d="M13 24h22l-3 15H16z" />
          <path d="M11 24h26" />
          <path d="M19 24l-2-9 3-3 3 3-1 9M29 24l2-9-3-3-3 3 1 9" />
          <path d="M17 31h14" />
          <circle cx="24" cy="8" r="1.4" />
          <circle cx="30" cy="5" r="1" />
          <circle cx="18" cy="5" r="0.9" />
        </g>
      );
    case 'cake':
      return (
        <g {...common}>
          <path d="M10 39h28" />
          <path d="M13 39v-8h22v8" />
          <path d="M16 31v-7h16v7" />
          <path d="M13 33c3 2 5 2 8 0s5-2 8 0 5 2 6 0" />
          <path d="M24 24v-6" />
          <path d="M24 18c2-1 2-3 0-5-2 2-2 4 0 5z" />
          <circle cx="19" cy="27" r="0.9" fill="currentColor" stroke="none" />
          <circle cx="29" cy="27" r="0.9" fill="currentColor" stroke="none" />
        </g>
      );
    case 'dance':
      return (
        <g {...common}>
          <circle cx="17" cy="10" r="3" />
          <path d="M17 13v10l-5 14M17 23l5 14" />
          <path d="M11 18l6-3 6 4" />
          <circle cx="32" cy="12" r="3" />
          <path d="M32 15v9l-4 13M32 24l5 13" />
          <path d="M26 20l6-3 6 2" />
          <path d="M8 8c2-2 4-2 5 0M40 7c-2-2-4-2-5 0" />
        </g>
      );
    case 'photo':
      return (
        <g {...common}>
          <path d="M8 17h7l3-5h12l3 5h7v20H8z" />
          <circle cx="24" cy="27" r="7" />
          <circle cx="24" cy="27" r="3" />
          <path d="M35 21h3" />
          <path d="M40 9l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" />
        </g>
      );
    case 'music':
      return (
        <g {...common}>
          <path d="M19 34V13l16-4v21" />
          <path d="M19 17l16-4" />
          <ellipse cx="15" cy="34" rx="4.5" ry="3.5" />
          <ellipse cx="31" cy="30" rx="4.5" ry="3.5" />
          <path d="M40 14c2 1 3 3 2 5M8 20c-2 1-3 3-2 5" />
        </g>
      );
    case 'fireworks':
      return (
        <g {...common}>
          <path d="M24 24V8M24 24v16M24 24H8M24 24h16" />
          <path d="M24 24L13 13M24 24l11 11M24 24l11-11M24 24L13 35" />
          <circle cx="24" cy="6" r="1.3" fill="currentColor" stroke="none" />
          <circle cx="42" cy="24" r="1.3" fill="currentColor" stroke="none" />
          <circle cx="6" cy="24" r="1.3" fill="currentColor" stroke="none" />
          <circle cx="24" cy="42" r="1.3" fill="currentColor" stroke="none" />
          <circle cx="36" cy="12" r="1" fill="currentColor" stroke="none" />
          <circle cx="12" cy="36" r="1" fill="currentColor" stroke="none" />
        </g>
      );
    case 'gift':
      return (
        <g {...common}>
          <path d="M10 20h28v19H10z" />
          <path d="M8 15h32v5H8zM24 15v24" />
          <path d="M24 15c-4-1-8-2-8-5s5-3 8 5zM24 15c4-1 8-2 8-5s-5-3-8 5z" />
          <path d="M14 27h4M30 27h4" />
        </g>
      );
    case 'finish':
      return (
        <g {...common}>
          <path d="M30 8a14 14 0 100 28 11 11 0 010-28z" />
          <path d="M38 12l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" />
          <circle cx="14" cy="14" r="1" fill="currentColor" stroke="none" />
          <circle cx="11" cy="30" r="1" fill="currentColor" stroke="none" />
        </g>
      );
    default:
      return (
        <g {...common}>
          <path d="M11 15h26l-2 8H13z" />
          <path d="M13 23v14h22V23" />
          <path d="M11 15l4-5h18l4 5" />
          <circle cx="20" cy="19" r="4" />
          <circle cx="28" cy="19" r="4" />
          <path d="M18 30h12M18 34h8" />
        </g>
      );
  }
}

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
      <path
        d="M7 0.5L8.6 5.4L13.5 7L8.6 8.6L7 13.5L5.4 8.6L0.5 7L5.4 5.4Z"
        fill="currentColor"
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Section                                                             */
/* ------------------------------------------------------------------ */

const CSS = `
  @keyframes zovi-tl-in { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
  .zovi-tl-row { animation: zovi-tl-in .65s cubic-bezier(.22,1,.36,1) both; }
  @keyframes zovi-tl-draw { from { stroke-dashoffset: 130; } to { stroke-dashoffset: 0; } }
  .zovi-tl-path { stroke-dasharray: 130; animation: zovi-tl-draw 1s ease-out both; }
  @keyframes zovi-tl-twinkle { 0%,100% { opacity: .2; transform: scale(.8); } 50% { opacity: .85; transform: scale(1.15); } }
  .zovi-tl-spark { animation: zovi-tl-twinkle 3.4s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-tl-row, .zovi-tl-spark { animation: none; }
    .zovi-tl-path { animation: none; stroke-dashoffset: 0; }
  }
`;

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
  if (rows.length === 0) return null;

  const heading = trim(title) || 'Как пройдёт вечер';
  const label = trim(kicker) || 'Программа дня';

  return (
    <section id="timing" className="w-full max-w-md mx-auto px-4 py-12 sm:py-16">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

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

      <ol className="relative">
        {rows.map((item, index) => {
          const time = trim(item.time);
          const note = trim(item.note);
          const left = index % 2 === 0;
          const isLast = index === rows.length - 1;
          const delay = `${Math.min(index, 8) * 90}ms`;

          const body = (
            <div className={left ? 'text-right' : 'text-left'}>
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
            <li key={item.id || index} className="zovi-tl-row" style={{ animationDelay: delay }}>
              <div className="grid grid-cols-[1fr_3.5rem_1fr] items-center gap-2">
                <div>{left ? body : null}</div>

                <div className="relative flex items-center justify-center">
                  <span
                    className={`absolute w-14 h-14 rounded-full blur-md opacity-60 ${theme.accentSoft}`}
                    aria-hidden="true"
                  />
                  <span
                    className={`relative z-10 w-14 h-14 rounded-full flex items-center justify-center border ${theme.border} ${theme.card}`}
                    aria-hidden="true"
                  >
                    <svg width="34" height="34" viewBox="0 0 48 48" className="opacity-90">
                      <Art kind={trim(item.iconKey)} />
                    </svg>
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
                      className="zovi-tl-path"
                      style={{ animationDelay: delay }}
                      d={
                        left
                          ? 'M28 2C46 16 10 30 28 60'
                          : 'M28 2C10 16 46 30 28 60'
                      }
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

      <div className={`flex items-center justify-center gap-3 mt-8 ${theme.muted}`} aria-hidden="true">
        <span className="h-px w-8 bg-current opacity-25" />
        <Spark className="zovi-tl-spark opacity-50" size={10} />
        <Spark className="zovi-tl-spark opacity-70" size={13} />
        <Spark className="zovi-tl-spark opacity-50" size={10} />
        <span className="h-px w-8 bg-current opacity-25" />
      </div>
    </section>
  );
}