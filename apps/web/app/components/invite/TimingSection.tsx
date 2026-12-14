import type { ThemeTokens } from '../../lib/invite-ui';

/**
 * "Программа дня" — vertical timeline of the event day.
 * Server component: no state, no client JS.
 *
 * Mirrors TimingItem from @code/db. Declared locally on purpose so the web
 * app does not need to transpile the db workspace package.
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

const ICON_PATHS: Record<string, string> = {
  gathering:
    'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 7a4 4 0 100 8 4 4 0 000-8M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75',
  ceremony: 'M12 21s-7-4.6-7-10a4 4 0 017-2.6A4 4 0 0119 11c0 5.4-7 10-7 10z',
  banquet:
    'M4 3v7a3 3 0 006 0V3M7 10v11M17 3c-1.5 2-2 4-2 6s.5 3 2 3 2-1 2-3-.5-4-2-6zM17 12v9',
  cake: 'M4 21h16M4 21v-6a2 2 0 012-2h12a2 2 0 012 2v6M12 13V9M12 6a1.5 1.5 0 001.5-1.5C13.5 3 12 2 12 2s-1.5 1-1.5 2.5A1.5 1.5 0 0012 6z',
  dance: 'M9 18V5l12-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM21 16a3 3 0 11-6 0 3 3 0 016 0z',
  photo:
    'M3 9a2 2 0 012-2h1.5l1-2h5l1 2H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9zM12 17a4 4 0 100-8 4 4 0 000 8z',
  music: 'M9 18V5l12-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0z',
  fireworks: 'M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3',
  gift: 'M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z',
  finish: 'M4 22V4M4 4h12l-2 4 2 4H4',
};

function iconPath(key: string): string {
  return ICON_PATHS[key] ?? ICON_PATHS.gathering;
}

function trim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export default function TimingSection({
  items,
  theme,
  font,
  kicker,
  title,
}: TimingSectionProps) {
  const rows = (Array.isArray(items) ? items : []).filter(
    (item) => trim(item.title) || trim(item.time),
  );
  if (rows.length === 0) return null;

  const heading = trim(title) || 'Как пройдёт вечер';
  const label = trim(kicker) || 'Программа дня';

  return (
    <section id="timing" className="w-full max-w-md mx-auto px-4 py-12 sm:py-16">
      <p className={`text-center text-[10px] font-semibold uppercase tracking-[0.3em] mb-4 ${theme.muted}`}>
        {label}
      </p>
      <h2 className="text-center text-3xl sm:text-4xl leading-tight mb-7" style={{ fontFamily: font }}>
        {heading}
      </h2>

      <div className={`rounded-3xl p-5 sm:p-6 backdrop-blur-xl shadow-xl ${theme.card}`}>
        <ol className="relative">
          {rows.map((item, index) => {
            const time = trim(item.time);
            const note = trim(item.note);
            const isLast = index === rows.length - 1;

            return (
              <li key={item.id || index} className={`relative flex gap-4 ${isLast ? '' : 'pb-7'}`}>
                {!isLast ? (
                  <span
                    className={`absolute left-[19px] top-10 bottom-0 w-px ${theme.divider}`}
                    aria-hidden="true"
                  />
                ) : null}

                <span
                  className={`relative z-10 shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${theme.accentSoft}`}
                  aria-hidden="true"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={iconPath(trim(item.iconKey))} />
                  </svg>
                </span>

                <div className="flex-1 pt-0.5">
                  {time ? (
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${theme.accentSoft}`}>
                      {time}
                    </span>
                  ) : null}
                  <p className="mt-1.5 text-base font-semibold leading-snug">{trim(item.title)}</p>
                  {note ? (
                    <p className={`mt-1 text-sm leading-relaxed whitespace-pre-line ${theme.muted}`}>
                      {note}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}