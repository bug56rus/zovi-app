'use client';

/**
 * Кружевная кайма открытого конверта — постоянный фон приглашения.
 * Тиснение собрано из тёплой тени и белого рельефа, поэтому читается
 * и на айвори, и на глубоких палитрах. По бумаге медленно идёт блик,
 * на узлах кружева мерцают жемчужины. Кайма не перехватывает события.
 */
export interface LaceFrameProps {
  accent: string;
  dark: boolean;
}

function vine(shadow: string, vertical: boolean): string {
  const leaves = [
    'M16 11 q8 -8 14 -3 q-6 8 -14 3 Z',
    'M34 15 q8 8 14 3 q-6 -8 -14 -3 Z',
    'M84 11 q8 -8 14 -3 q-6 8 -14 3 Z',
    'M102 15 q8 8 14 3 q-6 -8 -14 -3 Z',
    'M50 15 q6 7 11 3 q-5 -7 -11 -3 Z',
    'M118 11 q6 -7 11 -3 q-5 7 -11 3 Z',
  ];
  const petals = [0, 60, 120, 180, 240, 300]
    .map((a) => `<ellipse cx="65" cy="6.4" rx="2.6" ry="4.6" transform="rotate(${a} 65 13)"/>`)
    .join('');
  const dots = [6, 19, 32, 45, 58, 71, 84, 97, 110, 123]
    .map((x) => `<circle cx="${x}" cy="2.2" r="1.05"/><circle cx="${x}" cy="23.8" r="1.05"/>`)
    .join('');

  const body = `
    <g transform="translate(0.9 1.4)" opacity="0.55">
      <path d="M0 13 C22 4 43 22 65 13 C87 4 108 22 130 13" fill="none" stroke="${shadow}" stroke-width="2.8" stroke-linecap="round"/>
      <g fill="${shadow}">${leaves.join('')}</g>
      <g fill="none" stroke="${shadow}" stroke-width="1.5">${petals}</g>
      <g fill="${shadow}">${dots}</g>
    </g>
    <g>
      <path d="M0 13 C22 4 43 22 65 13 C87 4 108 22 130 13" fill="none" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round"/>
      <g fill="#ffffff" opacity="0.94">${leaves.join('')}</g>
      <g fill="none" stroke="#ffffff" stroke-width="1.35">${petals}</g>
      <circle cx="65" cy="13" r="1.9" fill="#ffffff"/>
      <g fill="#ffffff" opacity="0.9">${dots}</g>
    </g>`;

  const svg = vertical
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="130" viewBox="0 0 26 130"><g transform="translate(26 0) rotate(90)">${body}</g></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="130" height="26" viewBox="0 0 130 26">${body}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

function corner(shadow: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="88" height="88" viewBox="0 0 88 88">
    <g transform="translate(1 1.5)" opacity="0.5" fill="none" stroke="${shadow}" stroke-width="2.6" stroke-linecap="round">
      <path d="M6 82 C6 40 22 14 82 6"/>
      <path d="M14 78 C16 46 32 24 78 14"/>
      <path d="M22 62 q12 -10 22 -4 q-10 12 -22 4 Z" fill="${shadow}"/>
      <path d="M40 38 q12 -10 22 -4 q-10 12 -22 4 Z" fill="${shadow}"/>
      <path d="M12 50 q10 -8 18 -3 q-8 10 -18 3 Z" fill="${shadow}"/>
      <path d="M52 20 q10 -8 18 -3 q-8 10 -18 3 Z" fill="${shadow}"/>
    </g>
    <g fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round">
      <path d="M6 82 C6 40 22 14 82 6"/>
      <path d="M14 78 C16 46 32 24 78 14" opacity="0.8"/>
      <path d="M22 62 q12 -10 22 -4 q-10 12 -22 4 Z" fill="#ffffff" opacity="0.92"/>
      <path d="M40 38 q12 -10 22 -4 q-10 12 -22 4 Z" fill="#ffffff" opacity="0.92"/>
      <path d="M12 50 q10 -8 18 -3 q-8 10 -18 3 Z" fill="#ffffff" opacity="0.85"/>
      <path d="M52 20 q10 -8 18 -3 q-8 10 -18 3 Z" fill="#ffffff" opacity="0.85"/>
      <g transform="translate(30 30)">
        ${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-6" rx="2.6" ry="4.8" transform="rotate(${a})" stroke="#ffffff" stroke-width="1.2" fill="none"/>`).join('')}
        <circle cx="0" cy="0" r="1.8" fill="#ffffff"/>
      </g>
      <circle cx="6" cy="82" r="2" fill="#ffffff"/>
      <circle cx="82" cy="6" r="2" fill="#ffffff"/>
    </g>
  </svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='150' height='150'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='150' height='150' filter='url(%23g)' opacity='.5'/%3E%3C/svg%3E\")";

const PEARLS: { side: 'left' | 'right' | 'top' | 'bottom'; at: string; size: number; delay: number }[] = [
  { side: 'left', at: '18%', size: 6, delay: 0 },
  { side: 'left', at: '52%', size: 5, delay: 1400 },
  { side: 'left', at: '81%', size: 7, delay: 2600 },
  { side: 'right', at: '26%', size: 5, delay: 700 },
  { side: 'right', at: '63%', size: 7, delay: 2100 },
  { side: 'right', at: '89%', size: 5, delay: 3300 },
  { side: 'top', at: '34%', size: 5, delay: 1000 },
  { side: 'top', at: '70%', size: 6, delay: 2900 },
  { side: 'bottom', at: '28%', size: 6, delay: 1800 },
  { side: 'bottom', at: '66%', size: 5, delay: 3600 },
];

const CSS = `
  @keyframes zovi-lf-sheen {
    0% { transform: translate3d(-60%, -12%, 0) rotate(8deg); opacity: 0; }
    18% { opacity: .5; }
    52% { opacity: .22; }
    100% { transform: translate3d(160%, 12%, 0) rotate(8deg); opacity: 0; }
  }
  .zovi-lf-sheen { animation: zovi-lf-sheen 19s cubic-bezier(.4,0,.5,1) infinite; }
  @keyframes zovi-lf-pearl {
    0%, 100% { opacity: .45; transform: scale(.92); }
    50% { opacity: 1; transform: scale(1.08); }
  }
  .zovi-lf-pearl { animation: zovi-lf-pearl 5.4s ease-in-out infinite; }
  @keyframes zovi-lf-bloom {
    0%, 100% { opacity: .18; }
    50% { opacity: .34; }
  }
  .zovi-lf-bloom { animation: zovi-lf-bloom 11s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-lf-sheen, .zovi-lf-pearl, .zovi-lf-bloom { animation: none; }
    .zovi-lf-sheen { opacity: .16; }
  }
`;

export default function LaceFrame({ accent, dark }: LaceFrameProps) {
  const shadow = dark ? 'rgba(0,0,0,0.55)' : accent;
  const h = vine(shadow, false);
  const v = vine(shadow, true);
  const c = corner(shadow);
  const hair = dark ? 'rgba(255,255,255,0.28)' : `${accent}66`;
  const press = dark ? 'rgba(0,0,0,0.42)' : `${accent}3a`;
  const pearlCore = dark ? '#ffffff' : '#fffaf6';
  const pearlEdge = dark ? 'rgba(255,255,255,0.35)' : `${accent}88`;

  return (
    <div className="absolute inset-0 overflow-hidden">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className="absolute inset-0 opacity-[0.14] mix-blend-multiply" style={{ backgroundImage: GRAIN }} />

      <div
        className="zovi-lf-bloom absolute inset-x-0 top-0 h-[46%]"
        style={{ background: `radial-gradient(ellipse at 50% 0%, ${dark ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.85)'} 0%, rgba(255,255,255,0) 70%)` }}
      />
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at 50% 42%, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 58%)' }}
      />
      <div
        className="absolute inset-0"
        style={{ boxShadow: `inset 0 0 0 1px ${hair}, inset 0 3px 22px ${press}, inset 0 -3px 22px ${press}` }}
      />

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="zovi-lf-sheen absolute -inset-y-[20%] left-0 w-[45%]"
          style={{ background: 'linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(255,255,255,.55) 45%, rgba(255,255,255,0) 100%)', mixBlendMode: 'soft-light' }}
        />
      </div>

      <div className="absolute inset-x-0 top-0 h-[26px] opacity-95" style={{ backgroundImage: h, backgroundRepeat: 'repeat-x', backgroundSize: '130px 26px' }} />
      <div className="absolute inset-x-0 bottom-0 h-[26px] opacity-95" style={{ backgroundImage: h, backgroundRepeat: 'repeat-x', backgroundSize: '130px 26px', transform: 'scaleY(-1)' }} />
      <div className="absolute inset-y-0 left-0 w-[26px] opacity-95" style={{ backgroundImage: v, backgroundRepeat: 'repeat-y', backgroundSize: '26px 130px' }} />
      <div className="absolute inset-y-0 right-0 w-[26px] opacity-95" style={{ backgroundImage: v, backgroundRepeat: 'repeat-y', backgroundSize: '26px 130px', transform: 'scaleX(-1)' }} />

      <div className="absolute left-0 top-0 h-[88px] w-[88px]" style={{ backgroundImage: c, backgroundSize: '88px 88px' }} />
      <div className="absolute right-0 top-0 h-[88px] w-[88px]" style={{ backgroundImage: c, backgroundSize: '88px 88px', transform: 'scaleX(-1)' }} />
      <div className="absolute bottom-0 left-0 h-[88px] w-[88px]" style={{ backgroundImage: c, backgroundSize: '88px 88px', transform: 'scaleY(-1)' }} />
      <div className="absolute bottom-0 right-0 h-[88px] w-[88px]" style={{ backgroundImage: c, backgroundSize: '88px 88px', transform: 'scale(-1,-1)' }} />

      {PEARLS.map((pearl, index) => {
        const position =
          pearl.side === 'left' ? { left: 13, top: pearl.at }
            : pearl.side === 'right' ? { right: 13, top: pearl.at }
              : pearl.side === 'top' ? { top: 13, left: pearl.at }
                : { bottom: 13, left: pearl.at };
        return (
          <span
            key={index}
            className="zovi-lf-pearl absolute rounded-full"
            style={{
              ...position,
              width: pearl.size,
              height: pearl.size,
              marginLeft: -pearl.size / 2,
              marginTop: -pearl.size / 2,
              background: `radial-gradient(circle at 34% 30%, ${pearlCore} 0%, ${pearlCore} 42%, ${pearlEdge} 100%)`,
              boxShadow: `0 1px 3px ${press}`,
              animationDelay: `${pearl.delay}ms`,
            }}
          />
        );
      })}

      <div className="absolute inset-[30px] border" style={{ borderColor: hair }} />
      <div className="absolute inset-[34px] border opacity-60" style={{ borderColor: hair }} />
    </div>
  );
}
