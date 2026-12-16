import type { ThemeTokens } from '../../lib/invite-ui';
import { TimingIcon } from './TimingIcons';

/**
 * "Программа дня" — alternating timeline with icons from the shared set.
 * Server component: motion is pure CSS and deterministic.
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
                      className="zovi-tl-path"
                      style={{ animationDelay: delay }}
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
