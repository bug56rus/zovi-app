'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';
import LaceFrame from './LaceFrame';

/**
 * Начальный экран — тиснёный конверт из плотной айвори-бумаги: четыре
 * фестончатые створки сходятся к центру, по ним барочный акантовый рельеф.
 * Рельеф собран тремя проходами (тень, тело, блик), поэтому читается объём.
 * По тапу полотно рассыпается в пыль, приглашение проявляется одновременно.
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

const RELIEF_SHADOW = '#a8927f';
const RELIEF_BODY = '#f6ece1';
const INK = '#9c7f6d';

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
  <path d="M58,100 C72,104 82,116 80,128"/>
  <path d="M34,-96 C46,-104 58,-100 60,-90 C50,-84 38,-86 34,-96 Z"/>
  <path d="M64,20 C78,14 90,20 90,30 C78,36 66,32 64,20 Z"/>
  <path d="M18,86 C30,80 42,86 42,96 C30,102 18,98 18,86 Z"/>
  <path d="M12,-8 C24,-14 34,-10 36,-2 C26,4 16,2 12,-8 Z"/>
  <path d="M96,-40 C106,-46 116,-42 118,-34 C108,-28 98,-30 96,-40 Z"/>
  <circle cx="100" cy="-30" r="2"/>
  <circle cx="70" cy="-70" r="1.6"/>
  <circle cx="14" cy="120" r="1.8"/>
  <circle cx="96" cy="60" r="1.6"/>
  <circle cx="40" cy="-110" r="1.4"/>
`;

const CENTER_ORNAMENT = `
  <path d="M0,-142 C10,-116 12,-88 4,-62 C1,-52 -1,-52 -4,-62 C-12,-88 -10,-116 0,-142 Z"/>
  <path d="M0,52 C8,74 8,100 0,124 C-8,100 -8,74 0,52 Z"/>
  <path d="M0,-34 C9,-26 9,-14 0,-6 C-9,-14 -9,-26 0,-34 Z"/>
  <circle cx="0" cy="18" r="9"/>
  <circle cx="0" cy="18" r="3.4"/>
  <path d="M-16,-4 C-8,4 8,4 16,-4"/>
  <path d="M-14,40 C-6,48 6,48 14,40"/>
`;

function relief(transform: string, opacity = 1): string {
  return `
    <g transform="${transform}" opacity="${opacity}">
      <use href="#orn" fill="none" stroke="${RELIEF_SHADOW}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.5" transform="translate(2.2 2.8)" filter="url(#soft)"/>
      <use href="#orn" fill="none" stroke="${RELIEF_BODY}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
      <use href="#orn" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.98" transform="translate(-1.5 -1.9)" filter="url(#crisp)"/>
    </g>`;
}

function coverSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="780" viewBox="0 0 400 780" preserveAspectRatio="none">
  <defs>
    <linearGradient id="paperBase" x1="0.1" y1="0" x2="0.8" y2="1">
      <stop offset="0%" stop-color="#f3e8dc"/><stop offset="48%" stop-color="#ecdfd1"/><stop offset="100%" stop-color="#e3d3c3"/>
    </linearGradient>
    <linearGradient id="flapA" x1="0.2" y1="0" x2="0.7" y2="1">
      <stop offset="0%" stop-color="#fdf7ef"/><stop offset="55%" stop-color="#f7ece0"/><stop offset="100%" stop-color="#efe1d2"/>
    </linearGradient>
    <linearGradient id="flapB" x1="0.8" y1="1" x2="0.3" y2="0">
      <stop offset="0%" stop-color="#fdf7ef"/><stop offset="55%" stop-color="#f6ebdf"/><stop offset="100%" stop-color="#eee0d1"/>
    </linearGradient>
    <linearGradient id="flapC" x1="0" y1="0.2" x2="1" y2="0.8">
      <stop offset="0%" stop-color="#fbf4ea"/><stop offset="60%" stop-color="#f4e8db"/><stop offset="100%" stop-color="#ecdccc"/>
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

  <g filter="url(#flapShadow)"><path d="${LEFT_FLAP}" fill="url(#flapC)"/></g>
  <g clip-path="url(#clipLeft)">
    ${relief('translate(70 252) scale(0.6)')}
    ${relief('translate(70 528) scale(0.6) rotate(180)')}
    ${relief('translate(30 390) scale(0.42)', 0.85)}
  </g>
  <path d="${LEFT_FLAP}" fill="none" stroke="#fffdf8" stroke-width="2.2" opacity="0.9"/>

  <g filter="url(#flapShadow)"><path d="${RIGHT_FLAP}" fill="url(#flapC)"/></g>
  <g clip-path="url(#clipRight)">
    ${relief('translate(330 252) scale(0.6)')}
    ${relief('translate(330 528) scale(0.6) rotate(180)')}
    ${relief('translate(370 390) scale(0.42)', 0.85)}
  </g>
  <path d="${RIGHT_FLAP}" fill="none" stroke="#fffdf8" stroke-width="2.2" opacity="0.9"/>

  <g filter="url(#flapShadow)"><path d="${TOP_FLAP}" fill="url(#flapA)"/></g>
  <g clip-path="url(#clipTop)">
    ${relief('translate(200 150) scale(1.02)')}
    ${relief('translate(58 62) scale(0.5)', 0.9)}
    ${relief('translate(342 62) scale(0.5)', 0.9)}
  </g>
  <path d="${TOP_FLAP}" fill="none" stroke="#fffdf8" stroke-width="2.4" opacity="0.95"/>

  <g filter="url(#flapShadow)"><path d="${BOTTOM_FLAP}" fill="url(#flapB)"/></g>
  <g clip-path="url(#clipBottom)">
    ${relief('translate(200 630) scale(1.02) rotate(180)')}
    ${relief('translate(58 718) scale(0.5) rotate(180)', 0.9)}
    ${relief('translate(342 718) scale(0.5) rotate(180)', 0.9)}
  </g>
  <path d="${BOTTOM_FLAP}" fill="none" stroke="#fffdf8" stroke-width="2.4" opacity="0.95"/>

  <rect width="400" height="780" filter="url(#grain)" opacity="0.13"/>
  <rect width="400" height="780" fill="url(#centerGlow)" opacity="0.35"/>
</svg>`;
}

const COVER_DATA = `data:image/svg+xml,${encodeURIComponent(coverSvg())}`;
const COVER_URL = `url("${COVER_DATA}")`;

interface Dust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  delay: number;
  seed: number;
  turb: number;
  r: number;
  g: number;
  b: number;
}

const CSS = `
  html { scrollbar-width: thin; scrollbar-color: #c9a9a0 rgba(40,22,18,.22); }
  html::-webkit-scrollbar { width: 11px; }
  html::-webkit-scrollbar-track { background: rgba(40,22,18,.22); }
  html::-webkit-scrollbar-thumb { background: #c9a9a0; border-radius: 999px; border: 3px solid transparent; background-clip: content-box; }
  html::-webkit-scrollbar-thumb:hover { background: #b08d84; background-clip: content-box; }
  @keyframes zovi-paper-drift { 0% { transform: translate3d(-3%,-2%,0) scale(1.05); } 50% { transform: translate3d(3%,2%,0) scale(1.12); } 100% { transform: translate3d(-3%,-2%,0) scale(1.05); } }
  .zovi-paper-drift { animation: zovi-paper-drift 22s ease-in-out infinite; }
  @keyframes zovi-du-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.035); } }
  .zovi-du-breathe { animation: zovi-du-breathe 4.6s ease-in-out infinite; }
  @keyframes zovi-du-hint { 0%,100% { opacity: .45; transform: translateY(0); } 50% { opacity: 1; transform: translateY(5px); } }
  .zovi-du-hint { animation: zovi-du-hint 2.6s ease-in-out infinite; }
  @keyframes zovi-du-sheen { 0% { transform: translateX(-130%) skewX(-15deg); opacity: 0; } 16% { opacity: .55; } 48% { opacity: 0; } 100% { transform: translateX(130%) skewX(-15deg); opacity: 0; } }
  .zovi-du-sheen { animation: zovi-du-sheen 9s ease-in-out infinite; }
  @keyframes zovi-du-twinkle { 0%,100% { opacity: .1; transform: scale(.7); } 50% { opacity: .8; transform: scale(1.2); } }
  .zovi-du-spark { animation: zovi-du-twinkle 4.8s ease-in-out infinite; }
  .zovi-du-hit:focus-visible { outline: 3px solid rgba(160,120,110,.9); outline-offset: -8px; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-paper-drift, .zovi-du-breathe, .zovi-du-hint, .zovi-du-sheen, .zovi-du-spark { animation: none; }
  }
`;

const SPARKS = [
  { left: '12%', top: '18%', size: 9, delay: 0 },
  { left: '84%', top: '24%', size: 12, delay: 900 },
  { left: '20%', top: '72%', size: 8, delay: 1800 },
  { left: '78%', top: '68%', size: 11, delay: 2700 },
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

export default function InviteExperience({
  envelopeEnabled, accent, dark, monogram, caption, theme, music, veilImage, children,
}: InviteExperienceProps) {
  const [phase, setPhase] = useState<'sealed' | 'cloud' | 'open'>(envelopeEnabled ? 'sealed' : 'open');
  const [muted, setMuted] = useState(false);
  const [synth, setSynth] = useState(false);

  const coverRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const raf = useRef<number | null>(null);
  const timers = useRef<number[]>([]);
  const startedRef = useRef(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const synthTimer = useRef<number | null>(null);

  useEffect(() => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { imageRef.current = img; };
    img.src = COVER_DATA;
    return () => { img.onload = null; };
  }, []);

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
    const node = coverRef.current;
    const rect = node?.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect?.width ?? window.innerWidth));
    const height = Math.max(1, Math.round(rect?.height ?? window.innerHeight));
    const left = rect?.left ?? 0;
    const top = rect?.top ?? 0;
    const img = imageRef.current;
    const canvas = canvasRef.current;

    if (reduce || !img || !canvas) { setPhase('open'); return; }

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

    octx.drawImage(img, 0, 0, sw, sh);

    const scale = sw / width;
    const family = scriptFamily();
    const cx = sw / 2;
    const cy = sh / 2;
    const sealW = 100 * scale;
    const sealH = 126 * scale;

    const wax = octx.createRadialGradient(cx - sealW * 0.18, cy - sealH * 0.24, sealW * 0.04, cx, cy, sealW * 0.74);
    wax.addColorStop(0, '#fffdf8');
    wax.addColorStop(0.6, '#f6ece1');
    wax.addColorStop(1, '#e6d5c5');
    octx.beginPath();
    octx.ellipse(cx, cy, sealW / 2, sealH / 2, 0, 0, Math.PI * 2);
    octx.fillStyle = wax;
    octx.fill();
    octx.lineWidth = Math.max(1, 2.2 * scale);
    octx.strokeStyle = 'rgba(255,255,255,0.95)';
    octx.stroke();
    octx.beginPath();
    octx.ellipse(cx, cy, sealW * 0.4, sealH * 0.4, 0, 0, Math.PI * 2);
    octx.lineWidth = Math.max(0.6, 1.1 * scale);
    octx.strokeStyle = 'rgba(168,146,127,0.7)';
    octx.stroke();
    octx.fillStyle = INK;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.font = `${Math.round(46 * scale)}px ${family}`;
    octx.fillText(monogram, cx, cy + 4 * scale);
    octx.font = `${Math.round(34 * scale)}px ${family}`;
    octx.fillText(caption, cx, sh - 44 * scale);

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
          x: px,
          y: py,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 28 - Math.random() * 48,
          size: step,
          delay: (dist / maxDist) * 230 + Math.random() * 60,
          seed: Math.random() * Math.PI * 2,
          turb: 5 + Math.random() * 18,
          r: pixels[idx],
          g: pixels[idx + 1],
          b: pixels[idx + 2],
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
          const k = lt / 1000;
          const drag = (1 - Math.exp(-1.7 * k)) / 1.7;
          px = p.x + p.vx * drag + Math.sin(k * 3.1 + p.seed) * p.turb;
          py = p.y + p.vy * drag - 32 * k + Math.cos(k * 2.3 + p.seed) * p.turb * 0.55;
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
              buf[idx] = r;
              buf[idx + 1] = g;
              buf[idx + 2] = b;
              buf[idx + 3] = a255;
            } else {
              const dstA = da / 255;
              const outA = alpha + dstA * inv;
              const w = outA > 0 ? alpha / outA : 0;
              const iw = 1 - w;
              buf[idx] = r * w + buf[idx] * iw;
              buf[idx + 1] = g * w + buf[idx + 1] * iw;
              buf[idx + 2] = b * w + buf[idx + 2] * iw;
              buf[idx + 3] = outA * 255;
            }
            idx += 4;
          }
        }
      }

      ctx2.putImageData(frame, 0, 0);

      if (t < 320) {
        const k = t / 320;
        const glow = ctx2.createRadialGradient(originX * dpr, originY * dpr, 0, originX * dpr, originY * dpr, (140 + k * 200) * dpr);
        glow.addColorStop(0, `rgba(255,246,226,${(0.5 * (1 - k)).toFixed(3)})`);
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
  }, [phase, unlock, crumble, monogram, caption, paintReveal]);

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
        <div ref={contentRef} className="relative z-10 min-h-[100dvh] px-6 sm:px-10"
          style={{ opacity: revealed ? 1 : 0, transform: revealed ? 'none' : 'translateY(12px)' }}>
          {children}
        </div>
      </div>

      {phase === 'sealed' ? (
        <div role="dialog" aria-modal="true" aria-label="Откройте приглашение"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
          style={{ background: 'linear-gradient(168deg,#f6ece1 0%,#ecdccd 55%,#e0cdbb 100%)' }}>
          {SPARKS.map((spark, index) => (
            <span key={index} className="zovi-du-spark pointer-events-none absolute text-white"
              style={{ left: spark.left, top: spark.top, animationDelay: `${spark.delay}ms` }} aria-hidden="true">
              <Spark size={spark.size} />
            </span>
          ))}

          <div ref={coverRef} className="relative h-[100dvh] w-full max-w-[520px] overflow-hidden">
            <div className="absolute inset-0" style={{ backgroundImage: COVER_URL, backgroundSize: '100% 100%' }} />
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <span className="zovi-du-sheen absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent" aria-hidden="true" />
            </div>

            <button type="button" autoFocus aria-label="Открыть конверт с приглашением"
              onClick={(event) => dissolve(event.clientX || window.innerWidth / 2, event.clientY || window.innerHeight / 2)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  dissolve(window.innerWidth / 2, window.innerHeight / 2);
                }
              }}
              className="zovi-du-hit absolute inset-0 h-full w-full cursor-pointer border-0 bg-transparent" />

            <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <div className="zovi-du-breathe relative">
                <span className="absolute -inset-4 rounded-full bg-white/55 blur-2xl" aria-hidden="true" />
                <svg viewBox="0 0 150 190" className="relative h-[126px] w-[100px] drop-shadow-[0_10px_18px_rgba(150,124,102,.35)]">
                  <defs>
                    <radialGradient id="zovi-wax" cx="32%" cy="24%" r="78%">
                      <stop offset="0%" stopColor="#fffdf8" /><stop offset="60%" stopColor="#f6ece1" /><stop offset="100%" stopColor="#e6d5c5" />
                    </radialGradient>
                  </defs>
                  <ellipse cx="75" cy="95" rx="60" ry="78" fill="url(#zovi-wax)" />
                  <ellipse cx="75" cy="95" rx="60" ry="78" fill="none" stroke="#ffffff" strokeWidth="2.4" opacity="0.95" />
                  <ellipse cx="75" cy="95" rx="50" ry="67" fill="none" stroke={RELIEF_SHADOW} strokeWidth="1.1" opacity="0.6" />
                  <ellipse cx="56" cy="64" rx="15" ry="7" fill="#ffffff" opacity="0.55" transform="rotate(-24 56 64)" />
                  <g stroke={RELIEF_SHADOW} strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.75">
                    <path d="M54 46 Q75 35 96 46" />
                    <path d="M60 42 l-3 -5 M70 38 l-2 -6 M80 38 l2 -6 M90 42 l3 -5" />
                    <path d="M54 144 Q75 155 96 144" />
                    <path d="M60 148 l-3 5 M70 152 l-2 6 M80 152 l2 6 M90 148 l3 5" />
                  </g>
                  <text x="75" y="108" textAnchor="middle" fill={INK} style={{ fontFamily: 'var(--font-great-vibes)', fontSize: 46 }}>{monogram}</text>
                </svg>
              </div>
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-9 flex flex-col items-center gap-1.5 px-6">
              <p className="text-center text-3xl leading-tight sm:text-4xl"
                style={{ fontFamily: 'var(--font-great-vibes)', color: INK, textShadow: '0 1px 0 rgba(255,255,255,.95)' }}>{caption}</p>
              <span className="zovi-du-hint text-base text-[#b39a86]" aria-hidden="true">☝</span>
            </div>
          </div>
        </div>
      ) : null}

      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed z-50"
        style={{ display: phase === 'cloud' ? 'block' : 'none', left: 0, top: 0 }} />
    </>
  );
}
