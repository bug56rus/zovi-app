import type { ThemeTokens } from '../../lib/invite-ui';

/**
 * Dress code: palette swatches, a hand-drawn rail of dresses tinted by that
 * palette, and separate notes for women and men.
 * Server component. Returns null when the organizer filled nothing.
 */
export interface DressCodeView {
  palette: string[];
  womenText: string;
  menText: string;
  womenLooks: string[];
  menLooks: string[];
}

export interface DressCodeSectionProps {
  value: DressCodeView;
  theme: ThemeTokens;
  font: string;
  kicker?: string;
  title?: string;
}

const CSS = `
  @keyframes zovi-dc-sway { 0%,100% { transform: rotate(-1.6deg); } 50% { transform: rotate(1.6deg); } }
  .zovi-dc-sway { transform-box: fill-box; transform-origin: top center; animation: zovi-dc-sway 5.5s ease-in-out infinite; }
  @keyframes zovi-dc-pop { from { opacity:0; transform: scale(.4) translateY(8px); } to { opacity:1; transform: none; } }
  .zovi-dc-pop { animation: zovi-dc-pop .55s cubic-bezier(.22,1,.36,1) both; }
  @keyframes zovi-dc-in { from { opacity:0; transform: translateY(14px); } to { opacity:1; transform: none; } }
  .zovi-dc-in { animation: zovi-dc-in .6s cubic-bezier(.22,1,.36,1) both; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-dc-sway, .zovi-dc-pop, .zovi-dc-in { animation: none; }
  }
`;

function trim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function safeHex(value: unknown): string | null {
  const raw = trim(value);
  if (/^#[0-9a-f]{6}$/i.test(raw)) return raw;
  if (/^#[0-9a-f]{3}$/i.test(raw)) {
    return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`;
  }
  return null;
}

function readableInk(hex: string): string {
  const packed = Number.parseInt(hex.slice(1), 16);
  const r = (packed >> 16) & 255;
  const g = (packed >> 8) & 255;
  const b = packed & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#2b2320' : '#fdfbf7';
}

function listOf(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(trim).filter(Boolean).slice(0, limit);
}

const SILHOUETTES = [
  'M-13 0 L13 0 L11 26 L21 74 L-21 74 L-11 26 Z',
  'M-12 0 L12 0 L10 34 L14 74 L-14 74 L-10 34 Z',
  'M-13 0 L13 0 L9 30 L24 62 L18 74 L-18 74 L-24 62 L-9 30 Z',
];

function Rail({ colors }: { colors: string[] }) {
  const slots = [40, 100, 160, 220, 280];
  return (
    <svg viewBox="0 0 320 122" className="w-full h-auto" fill="none" aria-hidden="true">
      <path d="M14 20H306" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.45" />
      <path d="M18 20V104M302 20V104" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.3" />
      <path d="M8 104H30M290 104H312" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.3" />
      {slots.map((x, index) => {
        const fill = colors[index % colors.length];
        return (
          <g key={x} className="zovi-dc-sway" style={{ animationDelay: `${index * 420}ms` }}>
            <path
              d={`M${x} 20c-4 0-6 3-6 6s3 5 6 5`}
              stroke="currentColor"
              strokeWidth="1.4"
              opacity="0.55"
            />
            <path
              d={`M${x - 14} 34 L${x} 26 L${x + 14} 34`}
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinejoin="round"
              opacity="0.55"
            />
            <g transform={`translate(${x} 34)`}>
              <path
                d={SILHOUETTES[index % SILHOUETTES.length]}
                fill={fill}
                stroke={readableInk(fill)}
                strokeOpacity="0.35"
                strokeWidth="1"
                strokeLinejoin="round"
              />
              <path d="M-9 12H9" stroke={readableInk(fill)} strokeOpacity="0.3" strokeWidth="1" />
            </g>
          </g>
        );
      })}
    </svg>
  );
}

function Looks({ items, theme }: { items: string[]; theme: ThemeTokens }) {
  if (items.length === 0) return null;
  return (
    <ul className="mt-4 flex flex-col gap-2">
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className="flex items-start gap-2.5">
          <svg width="10" height="10" viewBox="0 0 14 14" className={`mt-1.5 shrink-0 ${theme.muted}`} aria-hidden="true">
            <path d="M7 0.5L8.6 5.4L13.5 7L8.6 8.6L7 13.5L5.4 8.6L0.5 7L5.4 5.4Z" fill="currentColor" />
          </svg>
          <span className="text-[13px] leading-relaxed">{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function DressCodeSection({
  value,
  theme,
  font,
  kicker,
  title,
}: DressCodeSectionProps) {
  const palette = listOf(value?.palette, 10)
    .map(safeHex)
    .filter((hex): hex is string => hex !== null);
  const womenText = trim(value?.womenText);
  const menText = trim(value?.menText);
  const womenLooks = listOf(value?.womenLooks, 8);
  const menLooks = listOf(value?.menLooks, 8);

  const hasAnything =
    palette.length > 0 || womenText || menText || womenLooks.length > 0 || menLooks.length > 0;
  if (!hasAnything) return null;

  return (
    <section id="dressCode" className="w-full max-w-md mx-auto px-4 py-12 sm:py-16">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <p className={`text-center text-[10px] font-semibold uppercase tracking-[0.3em] mb-4 ${theme.muted}`}>
        {trim(kicker) || 'Дресс-код'}
      </p>
      <h2 className="text-center text-4xl sm:text-5xl leading-tight" style={{ fontFamily: font }}>
        {trim(title) || 'Что надеть'}
      </h2>

      {palette.length > 0 ? (
        <>
          <div className="mt-7 flex flex-wrap items-start justify-center gap-3">
            {palette.map((hex, index) => (
              <div
                key={`${hex}-${index}`}
                className="zovi-dc-pop flex flex-col items-center gap-1.5"
                style={{ animationDelay: `${index * 70}ms` }}
              >
                <span
                  className="w-12 h-12 rounded-full shadow-lg transition-transform duration-200 hover:scale-110"
                  style={{
                    background: hex,
                    border: '1px solid rgba(255,255,255,0.35)',
                    boxShadow: `0 6px 18px ${hex}55, inset 0 2px 5px rgba(255,255,255,0.35)`,
                  }}
                  title={hex}
                />
                <span className={`text-[9px] font-semibold uppercase tabular-nums ${theme.muted}`}>
                  {hex}
                </span>
              </div>
            ))}
          </div>

          <div className={`mt-8 rounded-3xl px-5 pt-5 pb-3 backdrop-blur-xl shadow-xl ${theme.card}`}>
            <Rail colors={palette} />
            <p className={`text-center text-[10px] uppercase tracking-[0.25em] pb-2 ${theme.muted}`}>
              оттенки нашего вечера
            </p>
          </div>
        </>
      ) : null}

      {womenText || womenLooks.length > 0 ? (
        <div
          className={`zovi-dc-in mt-6 rounded-3xl p-6 backdrop-blur-xl shadow-xl ${theme.sheet}`}
          style={{ animationDelay: '120ms' }}
        >
          <h3 className="text-2xl leading-tight" style={{ fontFamily: font }}>
            Для неё
          </h3>
          {womenText ? (
            <p className="mt-3 text-[14px] leading-[1.75] whitespace-pre-line">{womenText}</p>
          ) : null}
          <Looks items={womenLooks} theme={theme} />
        </div>
      ) : null}

      {menText || menLooks.length > 0 ? (
        <div
          className={`zovi-dc-in mt-4 rounded-3xl p-6 backdrop-blur-xl shadow-xl ${theme.sheet}`}
          style={{ animationDelay: '220ms' }}
        >
          <h3 className="text-2xl leading-tight" style={{ fontFamily: font }}>
            Для него
          </h3>
          {menText ? (
            <p className="mt-3 text-[14px] leading-[1.75] whitespace-pre-line">{menText}</p>
          ) : null}
          <Looks items={menLooks} theme={theme} />
        </div>
      ) : null}
    </section>
  );
}