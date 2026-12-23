'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';
import LaceFrame, { LACE_EDGE } from './LaceFrame';

/**
 * Обложка — фотография тиснёного конверта с настоящей сургучной печатью.
 * Цвет инициалов выбирается по замеренной яркости центра печати, кегль —
 * измерением реального шрифта. Печать и текст рисуются в снимок теми же
 * размерами и координатами, поэтому осколки совпадают с экраном.
 * Подгонка без правки кода: ?seal=210&sdx=0&sdy=-2&sf=1.
 */
export interface InviteMusic {
  enabled: boolean;
  url: string;
  volume: number;
  startAfterUnlock: boolean;
}

export interface InviteExperienceProps {
  envelopeEnabled: boolean;
  eventTitle: string;
  dateTime: string;
  videoSrc?: string | null;
  videoPoster?: string | null;
  accent?: string;
  dark?: boolean;
  venueName?: string;
  monogram: string;
  caption: string;
  theme: ThemeTokens;
  font: string;
  music: InviteMusic;
  sealImage?: string;
  veilImage?: string;
  children: ReactNode;
}

const PHOTO_SRC = '/images/envelope.jpg';
const STAMP_SRC = '/images/stamp.png';
const DEFAULT_ZOOM = 1;
const DEFAULT_SEAL_W = 312;
const RELIEF_SHADOW = '#a8927f';
const RELIEF_BODY = '#f7efe5';
const INK_DARK = '#8d6f5d';
const INK_LIGHT = '#f8e7c6';
const GOLD = '#c9a86f';

const SEAL_W = 168;
const SEAL_H = 214;
const MEDAL_CX = 84;
const MEDAL_CY = 126;
const MEDAL_RX = 72;
const MEDAL_RY = 82;
const CAPTION_SIZE = 32;
const CAPTION_BOTTOM = 52;

function arcs(points: number[][], sweep: number): string {
  let d = '';
  for (let i = 1; i < points.length; i += 1) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const r = Math.hypot(x1 - x0, y1 - y0) * 0.58;
    d += `A${r.toFixed(1)},${r.toFixed(1)} 0 0 ${sweep} ${x1},${y1}`;
  }
  return d;
}

const TOP_PTS = [[0, 148], [58, 214], [128, 254], [200, 330], [272, 254], [342, 214], [400, 148]];
const BOTTOM_PTS = [[0, 632], [58, 566], [128, 526], [200, 450], [272, 526], [342, 566], [400, 632]];
const LEFT_PTS = [[0, 118], [66, 182], [116, 262], [148, 390], [116, 518], [66, 598], [0, 662]];
const RIGHT_PTS = [[400, 118], [334, 182], [284, 262], [252, 390], [284, 518], [334, 598], [400, 662]];

const TOP_FLAP = `M0,0 L0,148 ${arcs(TOP_PTS, 1)} L400,0 Z`;
const BOTTOM_FLAP = `M0,780 L0,632 ${arcs(BOTTOM_PTS, 0)} L400,780 Z`;
const LEFT_FLAP = `M0,118 ${arcs(LEFT_PTS, 0)} L0,118 Z`;
const RIGHT_FLAP = `M400,118 ${arcs(RIGHT_PTS, 1)} L400,118 Z`;

const HALF_ORNAMENT = `
  <path d="M4,-120 C22,-104 30,-84 26,-62 C24,-50 14,-44 8,-50"/>
  <path d="M6,-52 C44,-58 76,-36 82,-2 C86,24 68,44 46,42 C28,40 20,26 26,14 C31,4 44,4 48,12"/>
  <path d="M8,44 C38,52 60,74 58,100 C56,122 38,134 22,128 C8,122 6,108 14,100 C20,94 30,96 32,102"/>
  <path d="M26,-62 C40,-70 54,-66 60,-54 C64,-46 60,-38 52,-38"/>
  <path d="M82,-2 C96,-8 108,-2 110,10 C112,20 104,28 96,26"/>
  <path d="M34,-96 C46,-104 58,-100 60,-90 C50,-84 38,-86 34,-96 Z"/>
  <path d="M64,20 C78,14 90,20 90,30 C78,36 66,32 64,20 Z"/>
  <circle cx="100" cy="-30" r="2"/><circle cx="70" cy="-70" r="1.6"/>
`;

const CENTER_ORNAMENT = `
  <path d="M0,-142 C10,-116 12,-88 4,-62 C1,-52 -1,-52 -4,-62 C-12,-88 -10,-116 0,-142 Z"/>
  <path d="M0,52 C8,74 8,100 0,124 C-8,100 -8,74 0,52 Z"/>
  <circle cx="0" cy="18" r="9"/>
`;

function relief(transform: string, opacity = 1): string {
  return `<g transform="${transform}" opacity="${opacity}">
    <use href="#orn" fill="none" stroke="${RELIEF_SHADOW}" stroke-width="4.6" stroke-linecap="round" opacity="0.5" transform="translate(2.2 2.8)" filter="url(#soft)"/>
    <use href="#orn" fill="none" stroke="${RELIEF_BODY}" stroke-width="3.4" stroke-linecap="round"/>
    <use href="#orn" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity="0.98" transform="translate(-1.5 -1.9)" filter="url(#crisp)"/>
  </g>`;
}

function fallbackSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="780" viewBox="0 0 400 780" preserveAspectRatio="none">
  <defs>
    <linearGradient id="paperBase" x1="0.1" y1="0" x2="0.8" y2="1">
      <stop offset="0%" stop-color="#f3e8dc"/><stop offset="48%" stop-color="#ecdfd1"/><stop offset="100%" stop-color="#e3d3c3"/>
    </linearGradient>
    <linearGradient id="flapA" x1="0.2" y1="0" x2="0.7" y2="1">
      <stop offset="0%" stop-color="#fdf7ef"/><stop offset="55%" stop-color="#f7ece0"/><stop offset="100%" stop-color="#efe1d2"/>
    </linearGradient>
    <radialGradient id="centerGlow" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stop-color="#fffaf2" stop-opacity="0.95"/><stop offset="100%" stop-color="#fffaf2" stop-opacity="0"/>
    </radialGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.3"/></filter>
    <filter id="crisp" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="0.45"/></filter>
    <filter id="flapShadow" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0" dy="7" stdDeviation="9" flood-color="#9a8271" flood-opacity="0.38"/>
    </filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="4" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <g id="half">${HALF_ORNAMENT}</g>
    <g id="orn"><use href="#half"/><use href="#half" transform="scale(-1 1)"/>${CENTER_ORNAMENT}</g>
    <clipPath id="clipTop"><path d="${TOP_FLAP}"/></clipPath>
    <clipPath id="clipBottom"><path d="${BOTTOM_FLAP}"/></clipPath>
    <clipPath id="clipLeft"><path d="${LEFT_FLAP}"/></clipPath>
    <clipPath id="clipRight"><path d="${RIGHT_FLAP}"/></clipPath>
  </defs>
  <rect width="400" height="780" fill="url(#paperBase)"/>
  <rect width="400" height="780" fill="url(#centerGlow)"/>
  <g filter="url(#flapShadow)"><path d="${LEFT_FLAP}" fill="url(#flapA)"/></g>
  <g clip-path="url(#clipLeft)">${relief('translate(70 252) scale(0.6)')}${relief('translate(70 528) scale(0.6) rotate(180)')}</g>
  <g filter="url(#flapShadow)"><path d="${RIGHT_FLAP}" fill="url(#flapA)"/></g>
  <g clip-path="url(#clipRight)">${relief('translate(330 252) scale(0.6)')}${relief('translate(330 528) scale(0.6) rotate(180)')}</g>
  <g filter="url(#flapShadow)"><path d="${TOP_FLAP}" fill="url(#flapA)"/></g>
  <g clip-path="url(#clipTop)">${relief('translate(200 150) scale(1.02)')}${relief('translate(58 62) scale(0.5)', 0.9)}${relief('translate(342 62) scale(0.5)', 0.9)}</g>
  <g filter="url(#flapShadow)"><path d="${BOTTOM_FLAP}" fill="url(#flapA)"/></g>
  <g clip-path="url(#clipBottom)">${relief('translate(200 630) scale(1.02) rotate(180)')}${relief('translate(58 718) scale(0.5) rotate(180)', 0.9)}${relief('translate(342 718) scale(0.5) rotate(180)', 0.9)}</g>
  <rect width="400" height="780" filter="url(#grain)" opacity="0.13"/>
</svg>`;
}

const FALLBACK_DATA = `data:image/svg+xml,${encodeURIComponent(fallbackSvg())}`;

function royalSealSvg(): string {
  const beads = Array.from({ length: 44 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 44 - Math.PI / 2;
    const x = MEDAL_CX + Math.cos(a) * (MEDAL_RX - 9);
    const y = MEDAL_CY + Math.sin(a) * (MEDAL_RY - 9);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.1"/>`;
  }).join('');

  const leaf = (x: number, y: number, rot: number) =>
    `<path d="M${x},${y} q7,-6 13,-2 q-6,7 -13,2 Z" transform="rotate(${rot} ${x} ${y})"/>`;

  const laurelHalf = `
    <path d="M${MEDAL_CX - 52},${MEDAL_CY + 44} C${MEDAL_CX - 66},${MEDAL_CY + 18} ${MEDAL_CX - 66},${MEDAL_CY - 18} ${MEDAL_CX - 50},${MEDAL_CY - 44}" fill="none"/>
    ${leaf(MEDAL_CX - 60, MEDAL_CY + 34, -35)}${leaf(MEDAL_CX - 65, MEDAL_CY + 16, -18)}
    ${leaf(MEDAL_CX - 66, MEDAL_CY - 4, 0)}${leaf(MEDAL_CX - 63, MEDAL_CY - 24, 18)}
    ${leaf(MEDAL_CX - 56, MEDAL_CY - 42, 36)}
  `;

  const crown = `
    <path d="M42,44 L50,20 L66,36 L84,8 L102,36 L118,20 L126,44 Z"/>
    <rect x="40" y="44" width="88" height="12" rx="5"/>
    <circle cx="50" cy="18" r="4"/><circle cx="84" cy="6" r="4.6"/><circle cx="118" cy="18" r="4"/>
    <path d="M62,50 l4,-5 l4,5 l-4,5 Z"/><path d="M80,50 l4,-5 l4,5 l-4,5 Z"/><path d="M98,50 l4,-5 l4,5 l-4,5 Z"/>
  `;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SEAL_W}" height="${SEAL_H}" viewBox="0 0 ${SEAL_W} ${SEAL_H}">
  <defs>
    <radialGradient id="wax" cx="32%" cy="24%" r="80%">
      <stop offset="0%" stop-color="#fffefa"/><stop offset="55%" stop-color="#f8f0e6"/><stop offset="100%" stop-color="#e6d4c3"/>
    </radialGradient>
    <linearGradient id="crownGold" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="#fdf6e8"/><stop offset="55%" stop-color="#f0e2cb"/><stop offset="100%" stop-color="#dcc7a4"/>
    </linearGradient>
    <filter id="sSoft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.5"/></filter>
    <filter id="sCrisp" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="0.5"/></filter>
    <filter id="sCast" x="-40%" y="-40%" width="180%" height="180%">
      <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#93796a" flood-opacity="0.42"/>
    </filter>
    <g id="laurel">${laurelHalf}</g><g id="crown">${crown}</g><g id="beads">${beads}</g>
  </defs>
  <g filter="url(#sCast)"><ellipse cx="${MEDAL_CX}" cy="${MEDAL_CY}" rx="${MEDAL_RX}" ry="${MEDAL_RY}" fill="url(#wax)"/></g>
  <ellipse cx="${MEDAL_CX}" cy="${MEDAL_CY}" rx="${MEDAL_RX}" ry="${MEDAL_RY}" fill="none" stroke="#ffffff" stroke-width="2.6" opacity="0.95"/>
  <ellipse cx="${MEDAL_CX}" cy="${MEDAL_CY}" rx="${MEDAL_RX - 17}" ry="${MEDAL_RY - 17}" fill="none" stroke="${RELIEF_SHADOW}" stroke-width="1" opacity="0.42"/>
  <use href="#beads" fill="${RELIEF_SHADOW}" opacity="0.45" transform="translate(1.4 1.8)" filter="url(#sSoft)"/>
  <use href="#beads" fill="#fffdf8"/>
  <g stroke-linecap="round">
    <use href="#laurel" fill="${RELIEF_SHADOW}" stroke="${RELIEF_SHADOW}" stroke-width="3" opacity="0.45" transform="translate(1.6 2)" filter="url(#sSoft)"/>
    <use href="#laurel" fill="${RELIEF_BODY}" stroke="${RELIEF_BODY}" stroke-width="2.2"/>
    <use href="#laurel" fill="#ffffff" stroke="#ffffff" stroke-width="1.3" opacity="0.95" transform="translate(-1.1 -1.4)" filter="url(#sCrisp)"/>
    <g transform="translate(${SEAL_W} 0) scale(-1 1)">
      <use href="#laurel" fill="${RELIEF_SHADOW}" stroke="${RELIEF_SHADOW}" stroke-width="3" opacity="0.45" transform="translate(1.6 2)" filter="url(#sSoft)"/>
      <use href="#laurel" fill="${RELIEF_BODY}" stroke="${RELIEF_BODY}" stroke-width="2.2"/>
      <use href="#laurel" fill="#ffffff" stroke="#ffffff" stroke-width="1.3" opacity="0.95" transform="translate(-1.1 -1.4)" filter="url(#sCrisp)"/>
    </g>
  </g>
  <g filter="url(#sCast)"><use href="#crown" fill="url(#crownGold)"/></g>
  <g stroke-linecap="round">
    <use href="#crown" fill="none" stroke="${RELIEF_SHADOW}" stroke-width="2.6" opacity="0.5" transform="translate(1.5 2)" filter="url(#sSoft)"/>
    <use href="#crown" fill="none" stroke="${GOLD}" stroke-width="1.2" opacity="0.55"/>
    <use href="#crown" fill="none" stroke="#ffffff" stroke-width="1.6" opacity="0.95" transform="translate(-1.2 -1.5)" filter="url(#sCrisp)"/>
  </g>
</svg>`;
}

const ROYAL_DATA = `data:image/svg+xml,${encodeURIComponent(royalSealSvg())}`;

interface Dust {
  x: number; y: number; vx: number; vy: number; size: number;
  delay: number; seed: number; turb: number; r: number; g: number; b: number;
}

const CSS = `
  html { scrollbar-width: thin; scrollbar-color: #c9a9a0 rgba(40,22,18,.22); }
  html::-webkit-scrollbar { width: 11px; }
  html::-webkit-scrollbar-track { background: rgba(40,22,18,.22); }
  html::-webkit-scrollbar-thumb { background: #c9a9a0; border-radius: 999px; border: 3px solid transparent; background-clip: content-box; }
  html::-webkit-scrollbar-thumb:hover { background: #b08d84; background-clip: content-box; }
  @keyframes zovi-paper-drift { 0% { transform: translate3d(-3%,-2%,0) scale(1.05); } 50% { transform: translate3d(3%,2%,0) scale(1.12); } 100% { transform: translate3d(-3%,-2%,0) scale(1.05); } }
  .zovi-paper-drift { animation: zovi-paper-drift 22s ease-in-out infinite; }
  @keyframes zovi-du-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.03); } }
  .zovi-du-breathe { animation: zovi-du-breathe 5.4s ease-in-out infinite; }
  @keyframes zovi-du-halo { 0%,100% { opacity: .28; transform: scale(1); } 50% { opacity: .55; transform: scale(1.09); } }
  .zovi-du-halo { animation: zovi-du-halo 5.4s ease-in-out infinite; }
  @keyframes zovi-du-hint { 0%,100% { opacity: .45; transform: translateY(0); } 50% { opacity: 1; transform: translateY(5px); } }
  .zovi-du-hint { animation: zovi-du-hint 2.6s ease-in-out infinite; }
  @keyframes zovi-du-sheen { 0% { transform: translateX(-140%) skewX(-14deg); opacity: 0; } 18% { opacity: .5; } 50% { opacity: 0; } 100% { transform: translateX(140%) skewX(-14deg); opacity: 0; } }
  .zovi-du-sheen { animation: zovi-du-sheen 11s ease-in-out infinite; }
  @keyframes zovi-du-twinkle { 0%,100% { opacity: .08; transform: scale(.7); } 50% { opacity: .7; transform: scale(1.2); } }
  .zovi-du-spark { animation: zovi-du-twinkle 5s ease-in-out infinite; }
  .zovi-du-hit:focus-visible { outline: 3px solid rgba(160,120,110,.9); outline-offset: -8px; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-paper-drift, .zovi-du-breathe, .zovi-du-halo, .zovi-du-hint, .zovi-du-sheen, .zovi-du-spark { animation: none; }
  }
`;

const SPARKS = [
  { left: '13%', top: '19%', size: 9, delay: 0 },
  { left: '83%', top: '25%', size: 11, delay: 1100 },
  { left: '21%', top: '71%', size: 8, delay: 2200 },
  { left: '77%', top: '67%', size: 10, delay: 3300 },
];

function Spark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 0.5L8.6 5.4L13.5 7L8.6 8.6L7 13.5L5.4 8.6L0.5 7L5.4 5.4Z" fill="currentColor" />
    </svg>
  );
}

function scriptFamily(): string {
  if (typeof window === 'undefined') return 'cursive';
  const root = getComputedStyle(document.documentElement).getPropertyValue('--font-great-vibes').trim();
  const body = getComputedStyle(document.body).getPropertyValue('--font-great-vibes').trim();
  return root || body || 'cursive';
}

function readNumber(params: URLSearchParams, key: string, storeKey: string, fallback: number, min: number, max: number): number {
  const fromUrl = Number(params.get(key));
  if (Number.isFinite(fromUrl) && fromUrl !== 0) {
    const clamped = Math.min(max, Math.max(min, fromUrl));
    window.localStorage.setItem(storeKey, String(clamped));
    return clamped;
  }
  const stored = Number(window.localStorage.getItem(storeKey));
  if (Number.isFinite(stored) && stored !== 0) return Math.min(max, Math.max(min, stored));
  return fallback;
}

export default function InviteExperience({
  envelopeEnabled, accent, dark, monogram, caption, theme, music, veilImage, children,
}: InviteExperienceProps) {
  const [phase, setPhase] = useState<'sealed' | 'cloud' | 'open'>(envelopeEnabled ? 'sealed' : 'open');
  const [muted, setMuted] = useState(false);
  const [synth, setSynth] = useState(false);
  const [photoState, setPhotoState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [stampState, setStampState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [stampRatio, setStampRatio] = useState(1);
  const [inkLight, setInkLight] = useState(false);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [sealWidth, setSealWidth] = useState(DEFAULT_SEAL_W);
  const [shiftX, setShiftX] = useState(0);
  const [shiftY, setShiftY] = useState(0);
  const [fontScale, setFontScale] = useState(1);
  const [sealFont, setSealFont] = useState(76);
  const [viewportW, setViewportW] = useState(1024);

  const coverRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const photoDomRef = useRef<HTMLImageElement | null>(null);
  const stampDomRef = useRef<HTMLImageElement | null>(null);
  const fallbackRef = useRef<HTMLImageElement | null>(null);
  const royalRef = useRef<HTMLImageElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const raf = useRef<number | null>(null);
  const timers = useRef<number[]>([]);
  const startedRef = useRef(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const synthTimer = useRef<number | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setZoom(readNumber(params, 'zoom', 'zovi_cover_zoom', DEFAULT_ZOOM, 1, 1.8));
    setSealWidth(readNumber(params, 'seal', 'zovi_seal_w2', DEFAULT_SEAL_W, 140, 460));
    setShiftX(readNumber(params, 'sdx', 'zovi_seal_dx', 0, -60, 60));
    setShiftY(readNumber(params, 'sdy', 'zovi_seal_dy', 0, -60, 60));
    setFontScale(readNumber(params, 'sf', 'zovi_seal_sf', 1, 0.5, 1.6));
  }, []);

  useEffect(() => {
    const fallback = new Image();
    fallback.onload = () => { fallbackRef.current = fallback; };
    fallback.src = FALLBACK_DATA;

    const royal = new Image();
    royal.onload = () => { royalRef.current = royal; };
    royal.src = ROYAL_DATA;

    return () => { fallback.onload = null; royal.onload = null; };
  }, []);

  const onPhotoLoad = useCallback(() => setPhotoState('ready'), []);
  const onPhotoError = useCallback(() => setPhotoState('error'), []);

  const onStampLoad = useCallback((node: HTMLImageElement) => {
    setStampRatio(node.naturalHeight / Math.max(1, node.naturalWidth));
    setStampState('ready');
    try {
      const probe = document.createElement('canvas');
      probe.width = 20;
      probe.height = 20;
      const pctx = probe.getContext('2d', { willReadFrequently: true });
      if (!pctx) return;
      const sw = node.naturalWidth;
      const sh = node.naturalHeight;
      pctx.drawImage(node, sw * 0.32, sh * 0.32, sw * 0.36, sh * 0.36, 0, 0, 20, 20);
      const data = pctx.getImageData(0, 0, 20, 20).data;
      let sum = 0;
      let count = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 40) continue;
        sum += (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
        count += 1;
      }
      setInkLight(count > 0 && sum / count < 0.55);
    } catch { setInkLight(true); }
  }, []);

  const onStampError = useCallback(() => setStampState('error'), []);

  const stampSyncedRef = useRef(false);

  useEffect(() => {
    const sync = () => {
      const photo = photoDomRef.current;
      if (photo && photo.complete) {
        if (photo.naturalWidth > 0) setPhotoState((prev) => (prev === 'ready' ? prev : 'ready'));
        else setPhotoState((prev) => (prev === 'error' ? prev : 'error'));
      }
      const stamp = stampDomRef.current;
      if (stamp && stamp.complete) {
        if (stamp.naturalWidth > 0) {
          if (!stampSyncedRef.current) {
            stampSyncedRef.current = true;
            onStampLoad(stamp);
          }
        } else {
          setStampState((prev) => (prev === 'error' ? prev : 'error'));
        }
      }
    };
    sync();
    const a = window.setTimeout(sync, 100);
    const b = window.setTimeout(sync, 450);
    const c = window.setTimeout(sync, 1400);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
      window.clearTimeout(c);
    };
  }, [onStampLoad]);

  useEffect(() => {
    const measureViewport = () => setViewportW(window.innerWidth);
    measureViewport();
    window.addEventListener('resize', measureViewport);
    window.addEventListener('orientationchange', measureViewport);
    return () => {
      window.removeEventListener('resize', measureViewport);
      window.removeEventListener('orientationchange', measureViewport);
    };
  }, []);

  const royalSeal = stampState === 'error';
  const sealW = Math.min(sealWidth, Math.round(viewportW * 0.86));
  const sealH = royalSeal ? Math.round(sealW * (SEAL_H / SEAL_W)) : Math.round(sealW * stampRatio);
  const textTop = royalSeal ? sealH * (MEDAL_CY / SEAL_H) : sealH / 2;
  const shadowBlur = Math.round(sealW * 0.058);
  const shadowDrop = Math.round(sealW * 0.032);

  useEffect(() => {
    let alive = true;
    const fit = () => {
      if (!alive) return;
      const measure = document.createElement('canvas').getContext('2d');
      if (!measure) return;
      const family = scriptFamily();
      const fieldW = sealW * (royalSeal ? 0.62 : 0.5);
      const fieldH = sealH * (royalSeal ? 0.34 : 0.4);
      let size = Math.min(fieldH, sealW * 0.46);
      measure.font = `${size}px ${family}`;
      while (size > 18 && measure.measureText(monogram).width > fieldW) {
        size -= 2;
        measure.font = `${size}px ${family}`;
      }
      setSealFont(Math.max(16, Math.round(size * fontScale)));
    };
    const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts;
    if (fonts?.ready) void fonts.ready.then(fit).catch(fit);
    else fit();
    return () => { alive = false; };
  }, [monogram, sealW, sealH, royalSeal, fontScale]);

  const context = useCallback((): AudioContext | null => {
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      const ctx = ctxRef.current ?? new Ctor();
      ctxRef.current = ctx;
      void ctx.resume().catch(() => undefined);
      return ctx;
    } catch { return null; }
  }, []);

  const crumble = useCallback(() => {
    if (muted || !music.enabled) return;
    const ctx = context();
    if (!ctx) return;
    try {
      const length = Math.floor(ctx.sampleRate * 0.9);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        const t = i / length;
        const grain = Math.sin(t * 210) > 0.32 ? 1 : 0.2;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 1.8) * grain;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 2800;
      band.Q.value = 0.6;
      const gain = ctx.createGain();
      gain.gain.value = Math.min(0.3, Math.max(0.03, (music.volume / 100) * 0.34));
      src.connect(band).connect(gain).connect(ctx.destination);
      src.start();
    } catch { /* тишина лучше ошибки */ }
  }, [muted, music.enabled, music.volume, context]);

  const stopSynth = useCallback(() => {
    if (synthTimer.current !== null) { window.clearInterval(synthTimer.current); synthTimer.current = null; }
    const ctx = ctxRef.current;
    if (ctx) { void ctx.close().catch(() => undefined); ctxRef.current = null; }
  }, []);

  const startSynth = useCallback(() => {
    const ctx = context();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const base = Math.min(0.2, Math.max(0.02, (music.volume / 100) * 0.22));
    const motif = () => {
      const live = ctxRef.current;
      if (!live) return;
      notes.forEach((freq, index) => {
        const osc = live.createOscillator();
        const gain = live.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const at = live.currentTime + index * 0.44;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(base, at + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.6);
        osc.connect(gain).connect(live.destination);
        osc.start(at);
        osc.stop(at + 1.7);
      });
    };
    motif();
    synthTimer.current = window.setInterval(motif, 6400);
    setSynth(true);
  }, [context, music.volume]);

  const playAudio = useCallback(() => {
    if (muted || !music.enabled) return;
    const audio = audioRef.current;
    if (!audio || !music.url) { startSynth(); return; }
    audio.volume = Math.min(1, Math.max(0, music.volume / 100));
    void audio.play().catch(() => startSynth());
  }, [muted, music.enabled, music.url, music.volume, startSynth]);

  const unlock = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    if (music.enabled && music.startAfterUnlock) playAudio();
  }, [music.enabled, music.startAfterUnlock, playAudio]);

  const paintReveal = useCallback((value: number) => {
    const eased = 1 - Math.pow(1 - Math.min(1, Math.max(0, value)), 3);
    if (bgRef.current) bgRef.current.style.opacity = String(eased);
    if (contentRef.current) {
      contentRef.current.style.opacity = String(eased);
      contentRef.current.style.transform = `translateY(${((1 - eased) * 12).toFixed(2)}px)`;
    }
  }, []);

  const dissolve = useCallback((clientX: number, clientY: number) => {
    if (phase !== 'sealed') return;
    unlock();

    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rect = coverRef.current?.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect?.width ?? window.innerWidth));
    const height = Math.max(1, Math.round(rect?.height ?? window.innerHeight));
    const left = rect?.left ?? 0;
    const top = rect?.top ?? 0;
    const dom = photoDomRef.current;
    const img = dom && dom.complete && dom.naturalWidth ? dom : fallbackRef.current;
    const canvas = canvasRef.current;

    if (reduce || !img || !img.naturalWidth || !canvas) { setPhase('open'); return; }

    const compact = width < 480;
    const target = compact ? 15000 : 30000;
    const step = Math.max(2, Math.round(Math.sqrt((width * height) / target)));
    const sw = Math.ceil(width / step);
    const sh = Math.ceil(height / step);

    const off = document.createElement('canvas');
    off.width = sw;
    off.height = sh;
    const octx = off.getContext('2d', { willReadFrequently: true });
    if (!octx) { setPhase('open'); return; }

    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scaleFit = Math.max(width / iw, height / ih) * zoom;
    const sx = (iw * scaleFit - width) / (2 * scaleFit);
    const sy = (ih * scaleFit - height) / (2 * scaleFit);

    octx.fillStyle = '#f2e5d8';
    octx.fillRect(0, 0, sw, sh);
    try {
      octx.drawImage(img, sx, sy, width / scaleFit, height / scaleFit, 0, 0, sw, sh);
    } catch { setPhase('open'); return; }

    const k = sw / width;
    const family = scriptFamily();
    const cx = sw / 2;
    const cy = sh / 2;
    const sW = sealW * k;
    const sH = sealH * k;
    const sX = cx - sW / 2;
    const sY = cy - sH / 2;

    const stampDom = stampDomRef.current;
    const stampImg = stampDom && stampDom.complete && stampDom.naturalWidth ? stampDom : royalRef.current;
    const royalImg = royalRef.current;
    octx.save();
    octx.shadowColor = 'rgba(120,92,72,0.42)';
    octx.shadowBlur = shadowBlur * k;
    octx.shadowOffsetY = shadowDrop * k;
    if (stampImg && stampImg.naturalWidth) {
      octx.drawImage(stampImg, sX, sY, sW, sH);
    } else if (royalImg && royalImg.naturalWidth) {
      octx.drawImage(royalImg, sX, sY, sW, sH);
    }
    octx.restore();

    const inkColor = royalSeal ? INK_DARK : inkLight ? INK_LIGHT : INK_DARK;
    const textY = sY + textTop * k + shiftY * k;
    const textX = cx + shiftX * k;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.font = `${Math.round(sealFont * k)}px ${family}`;
    octx.fillStyle = inkLight && !royalSeal ? 'rgba(40,10,8,0.55)' : 'rgba(255,255,255,0.85)';
    octx.fillText(monogram, textX, textY + 1.2 * k);
    octx.fillStyle = inkColor;
    octx.fillText(monogram, textX, textY);

    octx.fillStyle = INK_DARK;
    octx.font = `${Math.round(CAPTION_SIZE * k)}px ${family}`;
    octx.fillText(caption, cx, sh - CAPTION_BOTTOM * k);

    let pixels: Uint8ClampedArray;
    try {
      pixels = octx.getImageData(0, 0, sw, sh).data;
    } catch { setPhase('open'); return; }

    const originX = clientX - left;
    const originY = clientY - top;
    const maxDist = Math.hypot(width, height) || 1;
    const dust: Dust[] = [];

    for (let y = 0; y < sh; y += 1) {
      for (let x = 0; x < sw; x += 1) {
        const idx = (y * sw + x) * 4;
        if (pixels[idx + 3] < 20) continue;
        const px = x * step;
        const py = y * step;
        const dx = px - originX;
        const dy = py - originY;
        const dist = Math.hypot(dx, dy) || 1;
        const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.9;
        const speed = 52 + Math.random() * 165 + dist * 0.24;
        dust.push({
          x: px, y: py,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 28 - Math.random() * 48,
          size: step,
          delay: (dist / maxDist) * 230 + Math.random() * 60,
          seed: Math.random() * Math.PI * 2,
          turb: 5 + Math.random() * 18,
          r: pixels[idx], g: pixels[idx + 1], b: pixels[idx + 2],
        });
      }
    }

    if (dust.length === 0) { setPhase('open'); return; }

    const dpr = Math.min(compact ? 1.25 : 1.5, window.devicePixelRatio || 1);
    const W = Math.round(width * dpr);
    const H = Math.round(height * dpr);
    canvas.width = W;
    canvas.height = H;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    canvas.style.left = `${left}px`;
    canvas.style.top = `${top}px`;
    const ctx2 = canvas.getContext('2d');
    if (!ctx2) { setPhase('open'); return; }

    const frame = ctx2.createImageData(W, H);
    const buf = frame.data;

    setPhase('cloud');
    crumble();

    const start = performance.now();
    const HOLD = 170;
    const FADE = 880;

    const loop = (now: number) => {
      const t = now - start;
      buf.fill(0);
      let alive = 0;

      for (let i = 0; i < dust.length; i += 1) {
        const p = dust[i];
        const lt = t - p.delay;
        let alpha = 1;
        let px = p.x;
        let py = p.y;
        let size = p.size;

        if (lt > 0) {
          const life = 1 - Math.max(0, (lt - HOLD) / FADE);
          if (life <= 0) continue;
          alpha = life * life;
          const kk = lt / 1000;
          const drag = (1 - Math.exp(-1.7 * kk)) / 1.7;
          px = p.x + p.vx * drag + Math.sin(kk * 3.1 + p.seed) * p.turb;
          py = p.y + p.vy * drag - 32 * kk + Math.cos(kk * 2.3 + p.seed) * p.turb * 0.55;
          size = p.size * (0.5 + 0.5 * life);
        }
        alive += 1;

        const s = Math.max(1, Math.round(size * dpr));
        let x0 = Math.round(px * dpr);
        let y0 = Math.round(py * dpr);
        let x1 = x0 + s;
        let y1 = y0 + s;
        if (x1 <= 0 || y1 <= 0 || x0 >= W || y0 >= H) continue;
        if (x0 < 0) x0 = 0;
        if (y0 < 0) y0 = 0;
        if (x1 > W) x1 = W;
        if (y1 > H) y1 = H;

        const a255 = alpha * 255;
        const inv = 1 - alpha;
        const r = p.r;
        const g = p.g;
        const b = p.b;

        for (let yy = y0; yy < y1; yy += 1) {
          let idx = (yy * W + x0) * 4;
          for (let xx = x0; xx < x1; xx += 1) {
            const da = buf[idx + 3];
            if (da === 0) {
              buf[idx] = r; buf[idx + 1] = g; buf[idx + 2] = b; buf[idx + 3] = a255;
            } else {
              const dstA = da / 255;
              const outA = alpha + dstA * inv;
              const w = outA > 0 ? alpha / outA : 0;
              const iw2 = 1 - w;
              buf[idx] = r * w + buf[idx] * iw2;
              buf[idx + 1] = g * w + buf[idx + 1] * iw2;
              buf[idx + 2] = b * w + buf[idx + 2] * iw2;
              buf[idx + 3] = outA * 255;
            }
            idx += 4;
          }
        }
      }

      ctx2.putImageData(frame, 0, 0);

      if (t < 320) {
        const kk = t / 320;
        const glow = ctx2.createRadialGradient(originX * dpr, originY * dpr, 0, originX * dpr, originY * dpr, (140 + kk * 200) * dpr);
        glow.addColorStop(0, `rgba(255,246,226,${(0.5 * (1 - kk)).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(255,246,226,0)');
        ctx2.globalCompositeOperation = 'lighter';
        ctx2.fillStyle = glow;
        ctx2.fillRect(0, 0, W, H);
        ctx2.globalCompositeOperation = 'source-over';
      }

      paintReveal((t - 70) / 760);

      if (alive > 0 && t < 2400) {
        raf.current = window.requestAnimationFrame(loop);
      } else {
        raf.current = null;
        ctx2.clearRect(0, 0, W, H);
        paintReveal(1);
        setPhase('open');
      }
    };
    raf.current = window.requestAnimationFrame(loop);
  }, [phase, unlock, crumble, monogram, caption, paintReveal, zoom, sealFont, sealW, sealH, textTop, shiftX, shiftY, royalSeal, inkLight, shadowBlur, shadowDrop]);

  useEffect(() => {
    if (phase !== 'sealed') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        dissolve(window.innerWidth / 2, window.innerHeight / 2);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, dissolve]);

  useEffect(() => {
    if (phase !== 'sealed') return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [phase]);

  useEffect(() => {
    if (envelopeEnabled || !music.enabled) return;
    const onFirst = () => unlock();
    window.addEventListener('pointerdown', onFirst, { once: true });
    window.addEventListener('keydown', onFirst, { once: true });
    return () => {
      window.removeEventListener('pointerdown', onFirst);
      window.removeEventListener('keydown', onFirst);
    };
  }, [envelopeEnabled, music.enabled, unlock]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = Math.min(1, Math.max(0, music.volume / 100));
  }, [music.volume]);

  useEffect(() => () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    if (raf.current !== null) window.cancelAnimationFrame(raf.current);
    stopSynth();
  }, [stopSynth]);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    if (next) { audioRef.current?.pause(); stopSynth(); setSynth(false); }
    else if (startedRef.current) playAudio();
  };

  const revealed = phase === 'open';
  const inkColor = royalSeal ? INK_DARK : inkLight ? INK_LIGHT : INK_DARK;
  const embossShadow = !royalSeal && inkLight
    ? '0 1.5px 0 rgba(40,10,8,.55), 0 -1px 0 rgba(255,255,255,.12)'
    : '0 1.5px 0 rgba(255,255,255,.85), 0 -1px 0 rgba(120,92,72,.2)';

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      {music.enabled && music.url ? (
        <audio ref={audioRef} src={music.url} loop preload="auto"
          onError={() => { if (startedRef.current && !muted) startSynth(); }} />
      ) : null}

      {music.enabled ? (
        <button type="button" onClick={toggleSound} aria-pressed={!muted}
          aria-label={muted ? 'Включить звук' : 'Выключить звук'}
          className="fixed bottom-5 right-5 z-[60] flex h-12 w-12 items-center justify-center rounded-full border border-white/70 bg-white/85 text-lg shadow-xl backdrop-blur-md transition hover:scale-105 active:scale-95">
          <span aria-hidden="true">{muted ? '🔇' : '🔊'}</span>
          <span className="sr-only">{synth ? 'Мелодия' : 'Музыка'}</span>
        </button>
      ) : null}

      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
        <div className={`absolute inset-0 ${theme.page}`} />
        <div className="zovi-paper-drift absolute -inset-[12%] opacity-70" style={{ backgroundImage: veilImage || 'none' }} />
        <div className="absolute inset-0 bg-black/50" />
      </div>

      <div className="relative mx-auto w-full max-w-[480px]">
        <div ref={bgRef}
          className="pointer-events-none fixed inset-y-0 left-1/2 z-0 w-full max-w-[480px] -translate-x-1/2"
          style={{ opacity: revealed ? 1 : 0 }} aria-hidden="true">
          <div className={`absolute inset-0 ${theme.page} shadow-[0_0_90px_rgba(25,12,8,.6)]`} />
          <LaceFrame accent={accent ?? '#c9a9a0'} dark={Boolean(dark)} />
        </div>
        <div ref={contentRef} className="relative z-10 min-h-[100dvh]"
          style={{
            paddingLeft: 0,
            paddingRight: 0,
            paddingTop: LACE_EDGE,
            paddingBottom: LACE_EDGE,
            opacity: revealed ? 1 : 0,
            transform: revealed ? 'none' : 'translateY(12px)',
          }}>
          {children}
        </div>
      </div>

      {phase === 'sealed' ? (
        <div role="dialog" aria-modal="true" aria-label="Откройте приглашение"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
          style={{ background: 'linear-gradient(168deg,#f6ece1 0%,#ecdccd 55%,#e0cdbb 100%)' }}>
          <div ref={coverRef} className="relative h-[100dvh] w-full max-w-[520px] overflow-hidden">
            <img
              ref={photoDomRef}
              src={photoState === 'error' ? FALLBACK_DATA : PHOTO_SRC}
              onLoad={onPhotoLoad}
              onError={onPhotoError}
              alt=""
              aria-hidden="true"
              decoding="async"
              loading="eager"
              className="absolute inset-0 h-full w-full object-cover"
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: '50% 50%',
                opacity: photoState === 'loading' ? 0 : 1,
                transition: 'opacity .32s ease',
              }}
            />

            <div className="pointer-events-none absolute inset-0"
              style={{ background: 'radial-gradient(ellipse at 50% 42%, rgba(255,252,245,.2) 0%, rgba(255,252,245,0) 52%, rgba(120,96,78,.16) 100%)' }} aria-hidden="true" />

            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <span className="zovi-du-sheen absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/55 to-transparent" aria-hidden="true" />
            </div>

            {SPARKS.map((spark, index) => (
              <span key={index} className="zovi-du-spark pointer-events-none absolute text-white"
                style={{ left: spark.left, top: spark.top, animationDelay: `${spark.delay}ms` }} aria-hidden="true">
                <Spark size={spark.size} />
              </span>
            ))}

            <button type="button" aria-label="Открыть конверт с приглашением"
              onClick={(event) => dissolve(event.clientX || window.innerWidth / 2, event.clientY || window.innerHeight / 2)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  dissolve(window.innerWidth / 2, window.innerHeight / 2);
                }
              }}
              className="zovi-du-hit absolute inset-0 h-full w-full cursor-pointer border-0 bg-transparent" />

            <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{ width: sealW, height: sealH }}>
              <div
                className="zovi-du-breathe relative h-full w-full"
                style={{ opacity: stampState === 'loading' ? 0 : 1, transition: 'opacity .32s ease' }}
              >
                <span className="zovi-du-halo absolute rounded-full bg-white/55 blur-3xl" style={{ inset: Math.round(sealW * 0.06) }} aria-hidden="true" />
                <img
                  ref={stampDomRef}
                  src={royalSeal ? ROYAL_DATA : STAMP_SRC}
                  onLoad={(event) => onStampLoad(event.currentTarget)}
                  onError={onStampError}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  loading="eager"
                  className="absolute inset-0 h-full w-full"
                  style={{ filter: `drop-shadow(0 ${shadowDrop}px ${shadowBlur}px rgba(120,92,72,.45))` }}
                />
                <span
                  className="absolute left-0 right-0 text-center leading-none"
                  style={{
                    top: textTop + shiftY,
                    marginLeft: shiftX,
                    transform: 'translateY(-50%)',
                    fontFamily: 'var(--font-great-vibes)',
                    fontSize: sealFont,
                    color: inkColor,
                    textShadow: embossShadow,
                  }}
                >
                  {monogram}
                </span>
              </div>
            </div>

            <div className="pointer-events-none absolute inset-x-0 flex flex-col items-center gap-1.5 px-6"
              style={{
                bottom: CAPTION_BOTTOM - 20,
                opacity: photoState === 'loading' ? 0 : 1,
                transition: 'opacity .32s ease',
              }}>
              <p className="text-center leading-tight"
                style={{
                  fontFamily: 'var(--font-great-vibes)',
                  fontSize: CAPTION_SIZE,
                  color: INK_DARK,
                  textShadow: '0 1px 0 rgba(255,255,255,.95), 0 2px 14px rgba(255,255,255,.7)',
                }}>{caption}</p>
              <span className="zovi-du-hint text-sm text-[#b39a86]" aria-hidden="true">☝</span>
            </div>
          </div>
        </div>
      ) : null}

      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed z-50"
        style={{ display: phase === 'cloud' ? 'block' : 'none', left: 0, top: 0 }} />
    </>
  );
}
