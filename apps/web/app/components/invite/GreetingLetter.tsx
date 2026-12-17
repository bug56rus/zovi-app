import type { ThemeTokens } from '../../lib/invite-ui';

/**
 * "Обращение" as a paper letter — the same sheet that slides out of the
 * envelope, now unfolded. Paper stays cream on every palette so ink contrast
 * is guaranteed; the chosen palette shows through the glow behind the sheet.
 *
 * Short greetings are centered (ceremonial), long ones set left (readable).
 * The signature is always handwritten Great Vibes, right aligned, with a rule.
 * Server component: motion is pure CSS and deterministic, no hydration drift.
 */
export interface GreetingLetterProps {
  text: string;
  signature: string;
  theme: ThemeTokens;
  font: string;
  kicker?: string;
  title?: string;
}

const SCRIPT_FONT = 'var(--font-great-vibes)';
const INK = '#2b2620';
const INK_SOFT = 'rgba(43,38,32,0.62)';
const FRAME_OUTER = 'rgba(120,102,84,0.30)';
const FRAME_INNER = 'rgba(120,102,84,0.16)';
const CENTER_LIMIT = 240;

function trim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

const CSS = `
  @keyframes zovi-gl-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
  .zovi-gl-rise { animation: zovi-gl-rise .7s cubic-bezier(.16,1,.3,1) both; }
  @keyframes zovi-gl-rule { from { transform: scaleX(0); opacity: 0; } to { transform: scaleX(1); opacity: 1; } }
  .zovi-gl-rule { transform-origin: right center; animation: zovi-gl-rule .8s cubic-bezier(.16,1,.3,1) .45s both; }
  @keyframes zovi-gl-twinkle { 0%,100% { opacity: .25; transform: scale(.85); } 50% { opacity: .8; transform: scale(1.1); } }
  .zovi-gl-spark { animation: zovi-gl-twinkle 3.6s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-gl-rise, .zovi-gl-spark { animation: none; }
    .zovi-gl-rule { animation: none; transform: none; opacity: 1; }
  }
`;

function Spark({ size = 11, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true" className={className}>
      <path d="M7 0.5L8.6 5.4L13.5 7L8.6 8.6L7 13.5L5.4 8.6L0.5 7L5.4 5.4Z" fill="currentColor" />
    </svg>
  );
}

export default function GreetingLetter({
  text,
  signature,
  theme,
  font,
  kicker,
  title,
}: GreetingLetterProps) {
  const body = trim(text);
  const sign = trim(signature);
  if (!body && !sign) return null;

  const heading = trim(title) || 'Дорогие гости!';
  const label = trim(kicker) || 'Приглашение';
  const paragraphs = body ? body.split(/\n{2,}/).length : 0;
  const centered = body.length <= CENTER_LIMIT && paragraphs <= 2;

  return (
    <section id="greeting" className="w-full max-w-md mx-auto px-4 py-12 sm:py-16">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className="relative">
        <div
          className={`pointer-events-none absolute -inset-3 rounded-[14px] blur-xl opacity-70 ${theme.accentSoft}`}
          aria-hidden="true"
        />

        <div
          className="relative rounded-[4px] px-7 py-9 sm:px-9 sm:py-11"
          style={{
            background: 'linear-gradient(178deg,#fdfbf7 0%,#f7f1e6 100%)',
            color: INK,
            boxShadow:
              '0 20px 44px rgba(0,0,0,0.30), 0 2px 0 rgba(255,255,255,0.65) inset, 0 -10px 24px rgba(120,102,84,0.10) inset',
          }}
        >
          <span
            className="pointer-events-none absolute rounded-[2px]"
            style={{ inset: '10px', border: `1px solid ${FRAME_OUTER}` }}
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute rounded-[2px]"
            style={{ inset: '14px', border: `1px solid ${FRAME_INNER}` }}
            aria-hidden="true"
          />

          <div className="relative">
            <div className="zovi-gl-rise" style={{ animationDelay: '0ms' }}>
              <p
                className="text-center text-[10px] font-semibold uppercase tracking-[0.32em]"
                style={{ color: INK_SOFT }}
              >
                {label}
              </p>
              <div
                className="mt-3 mb-5 flex items-center justify-center gap-2.5"
                style={{ color: INK_SOFT }}
                aria-hidden="true"
              >
                <span className="h-px w-8" style={{ background: FRAME_OUTER }} />
                <Spark className="zovi-gl-spark" size={10} />
                <span className="h-px w-8" style={{ background: FRAME_OUTER }} />
              </div>
            </div>

            <h2
              className="zovi-gl-rise text-center text-4xl sm:text-5xl leading-[1.1]"
              style={{ fontFamily: font, animationDelay: '90ms' }}
            >
              {heading}
            </h2>

            {body ? (
              <p
                className={`zovi-gl-rise mt-6 text-[15px] leading-[1.85] whitespace-pre-line ${
                  centered ? 'text-center' : 'text-left'
                }`}
                style={{ animationDelay: '180ms' }}
              >
                {body}
              </p>
            ) : null}

            {sign ? (
              <div className="zovi-gl-rise mt-8 flex flex-col items-end" style={{ animationDelay: '270ms' }}>
                <span
                  className="zovi-gl-rule mb-2 block h-px w-24"
                  style={{ background: FRAME_OUTER }}
                  aria-hidden="true"
                />
                <p
                  className="text-3xl sm:text-4xl leading-none"
                  style={{ fontFamily: SCRIPT_FONT }}
                >
                  {sign}
                </p>
              </div>
            ) : null}

            <div
              className="mt-8 flex items-center justify-center gap-2"
              style={{ color: INK_SOFT }}
              aria-hidden="true"
            >
              <Spark className="zovi-gl-spark" size={9} />
              <Spark className="zovi-gl-spark" size={12} />
              <Spark className="zovi-gl-spark" size={9} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
