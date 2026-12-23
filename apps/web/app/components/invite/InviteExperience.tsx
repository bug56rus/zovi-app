'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';
import LaceFrame from './LaceFrame';

/**
 * Обложка рассыпается в пыль: полотно с печатью и подписью снимается
 * в offscreen-canvas, каждый пиксель становится частицей, облако разлетается
 * волной от точки нажатия. Приглашение проявляется одновременно с рассеиванием,
 * поэтому пустого кадра нет. Композиция считается в typed array и выводится
 * одним putImageData — десятки тысяч частиц без просадки кадров.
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

const SHADE = '#c9a9a0';
const INK = '#7d554e';

function scallop(x1: number, y1: number, x2: number, y2: number, count: number, depth: number): string {
  const dx = (x2 - x1) / count;
  const dy = (y2 - y1) / count;
  const nx = -(y2 - y1);
  const ny = x2 - x1;
  const len = Math.hypot(nx, ny) || 1;
  const ux = (nx / len) * depth;
  const uy = (ny / len) * depth;
  let d = '';
  for (let i = 0; i < count; i += 1) {
    const sx = x1 + dx * i;
    const sy = y1 + dy * i;
    const ex = x1 + dx * (i + 1);
    const ey = y1 + dy * (i + 1);
    d += `Q${((sx + ex) / 2 + ux).toFixed(1)},${((sy + ey) / 2 + uy).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
  }
  return d;
}

function petals(cx: number, cy: number, r: number, n: number): string {
  return Array.from({ length: n }, (_, i) =>
    `<ellipse cx="${cx}" cy="${(cy - r).toFixed(2)}" rx="${(r * 0.42).toFixed(2)}" ry="${(r * 0.82).toFixed(2)}" transform="rotate(${((360 / n) * i).toFixed(1)} ${cx} ${cy})"/>`,
  ).join('');
}

const PEARLS = [
  [44, 92, 4.4], [332, 70, 3.4], [96, 244, 3.8], [316, 296, 4.6],
  [158, 146, 3], [254, 204, 3.6], [60, 368, 4], [346, 340, 3.2],
  [116, 416, 3.6], [288, 300, 4.2], [212, 36, 3], [70, 180, 3.2],
];

function coverSvg(): string {
  const top = `M0,0 L400,0 ${scallop(400, 0, 200, 392, 16, 10)} ${scallop(200, 392, 0, 0, 16, 10)} Z`;
  const bottom = `M0,780 L400,780 ${scallop(400, 780, 200, 388, 16, -10)} ${scallop(200, 388, 0, 780, 16, -10)} Z`;

  const rays = Array.from({ length: 170 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 170;
    const x = 200 + Math.cos(a) * 620;
    const y = 390 + Math.sin(a) * 620;
    const light = i % 2 === 0;
    return `<line x1="200" y1="390" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${light ? '#ffffff' : '#e4cfc6'}" stroke-width="${light ? 2.1 : 1.6}" opacity="${light ? 0.95 : 0.55}"/>`;
  }).join('');

  const pearlsTop = PEARLS.map(([x, y, r]) =>
    `<circle cx="${x}" cy="${y + 1.5}" r="${r}" fill="${SHADE}" opacity="0.35"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#pearl)"/>`).join('');
  const pearlsBottom = PEARLS.map(([x, y, r]) =>
    `<circle cx="${x}" cy="${780 - y + 1.5}" r="${r}" fill="${SHADE}" opacity="0.35"/><circle cx="${x}" cy="${780 - y}" r="${r}" fill="url(#pearl)"/>`).join('');

  const motif = `
    <g transform="translate(52 52)">${petals(0, 0, 13, 8)}<circle cx="0" cy="0" r="5.4"/><circle cx="0" cy="0" r="2.1" fill="#ffffff"/></g>
    ${petals(6, 6, 6, 5)}${petals(98, 98, 6, 5)}${petals(98, 6, 5, 5)}${petals(6, 98, 5, 5)}
    <path d="M22 30 q14 -12 26 -5 q-12 14 -26 5 Z" fill="#ffffff" opacity="0.9"/>
    <path d="M82 74 q-14 12 -26 5 q12 -14 26 -5 Z" fill="#ffffff" opacity="0.9"/>
    <path d="M30 82 q12 14 5 26 q-14 -12 -5 -26 Z" fill="#ffffff" opacity="0.85"/>
    <path d="M74 22 q-12 -14 -5 -26 q14 12 5 26 Z" fill="#ffffff" opacity="0.85"/>
    <path d="M0 52 Q18 52 28 44" opacity="0.75"/><path d="M104 52 Q86 52 76 60" opacity="0.75"/>
    <path d="M52 0 Q52 18 44 28" opacity="0.75"/><path d="M52 104 Q52 86 60 76" opacity="0.75"/>
    <circle cx="26" cy="78" r="1.5" fill="#ffffff"/><circle cx="78" cy="26" r="1.5" fill="#ffffff"/>`;

  const shadeMotif = `
    <g transform="translate(52 52)">${petals(0, 0, 13, 8)}<circle cx="0" cy="0" r="5.4"/></g>
    <path d="M22 30 q14 -12 26 -5 q-12 14 -26 5 Z" fill="${SHADE}"/>
    <path d="M82 74 q-14 12 -26 5 q12 -14 26 -5 Z" fill="${SHADE}"/>
    <path d="M30 82 q12 14 5 26 q-14 -12 -5 -26 Z" fill="${SHADE}"/>
    <path d="M74 22 q-12 -14 -5 -26 q14 12 5 26 Z" fill="${SHADE}"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="780" viewBox="0 0 400 780" preserveAspectRatio="none">
  <defs>
    <linearGradient id="paper" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0%" stop-color="#fffdfa"/><stop offset="52%" stop-color="#f9efe9"/><stop offset="100%" stop-color="#f0dfd8"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="52%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.85"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="pearl" cx="34%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#ffffff"/><stop offset="55%" stop-color="#f7ede7"/><stop offset="100%" stop-color="#d9c3ba"/>
    </radialGradient>
    <pattern id="net" width="11" height="11" patternUnits="userSpaceOnUse">
      <path d="M0 5.5 L5.5 0 L11 5.5 L5.5 11 Z" fill="none" stroke="#ffffff" stroke-width="0.65" opacity="0.6"/>
    </pattern>
    <pattern id="lace" width="104" height="104" patternUnits="userSpaceOnUse">
      <g fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round">${motif}</g>
    </pattern>
    <pattern id="shade" width="104" height="104" patternUnits="userSpaceOnUse">
      <g fill="none" stroke="${SHADE}" stroke-width="2.2" stroke-linecap="round" opacity="0.55">${shadeMotif}</g>
    </pattern>
  </defs>
  <rect width="400" height="780" fill="#f4e5dd"/>
  <g>${rays}</g>
  <rect width="400" height="780" fill="url(#glow)"/>
  <g>
    <path d="${top}" fill="url(#paper)"/><path d="${top}" fill="url(#net)"/>
    <path d="${top}" fill="url(#shade)" transform="translate(1.7 2.1)"/><path d="${top}" fill="url(#lace)"/>
    <path d="${top}" fill="none" stroke="#ffffff" stroke-width="2.8" opacity="0.95"/>
    <path d="${top}" fill="none" stroke="${SHADE}" stroke-width="1" opacity="0.4" transform="translate(0 1.5)"/>
    ${pearlsTop}
  </g>
  <g>
    <path d="${bottom}" fill="url(#paper)"/><path d="${bottom}" fill="url(#net)"/>
    <path d="${bottom}" fill="url(#shade)" transform="translate(1.7 2.1)"/><path d="${bottom}" fill="url(#lace)"/>
    <path d="${bottom}" fill="none" stroke="#ffffff" stroke-width="2.8" opacity="0.95"/>
    <path d="${bottom}" fill="none" stroke="${SHADE}" stroke-width="1" opacity="0.4" transform="translate(0 1.5)"/>
    ${pearlsBottom}
  </g>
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
  @keyframes zovi-du-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.04); } }
  .zovi-du-breathe { animation: zovi-du-breathe 4.4s ease-in-out infinite; }
  @keyframes zovi-du-hint { 0%,100% { opacity: .5; transform: translateY(0); } 50% { opacity: 1; transform: translateY(5px); } }
  .zovi-du-hint { animation: zovi-du-hint 2.6s ease-in-out infinite; }
  @keyframes zovi-du-sheen { 0% { transform: translateX(-130%) skewX(-15deg); opacity: 0; } 16% { opacity: .7; } 48% { opacity: 0; } 100% { transform: translateX(130%) skewX(-15deg); opacity: 0; } }
  .zovi-du-sheen { animation: zovi-du-sheen 8.5s ease-in-out infinite; }
  @keyframes zovi-du-twinkle { 0%,100% { opacity: .12; transform: scale(.7); } 50% { opacity: .9; transform: scale(1.2); } }
  .zovi-du-spark { animation: zovi-du-twinkle 4.6s ease-in-out infinite; }
  .zovi-du-hit:focus-visible { outline: 3px solid rgba(160,120,110,.9); outline-offset: -8px; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-paper-drift, .zovi-du-breathe, .zovi-du-hint, .zovi-du-sheen, .zovi-du-spark { animation: none; }
  }
`;

const SPARKS = [
  { left: '10%', top: '16%', size: 10, delay: 0 },
  { left: '86%', top: '22%', size: 13, delay: 800 },
  { left: '18%', top: '74%', size: 9, delay: 1600 },
  { left: '80%', top: '70%', size: 12, delay: 2400 },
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

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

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
    const sealW = 104 * scale;
    const sealH = 132 * scale;

    const wax = octx.createRadialGradient(cx - sealW * 0.16, cy - sealH * 0.22, sealW * 0.05, cx, cy, sealW * 0.72);
    wax.addColorStop(0, '#fffdfa');
    wax.addColorStop(0.58, '#f7e9e1');
    wax.addColorStop(1, '#e2c8bd');
    octx.beginPath();
    octx.ellipse(cx, cy, sealW / 2, sealH / 2, 0, 0, Math.PI * 2);
    octx.fillStyle = wax;
    octx.fill();
    octx.lineWidth = Math.max(1, 2.4 * scale);
    octx.strokeStyle = 'rgba(255,255,255,0.95)';
    octx.stroke();
    octx.beginPath();
    octx.ellipse(cx, cy, sealW * 0.42, sealH * 0.42, 0, 0, Math.PI * 2);
    octx.lineWidth = Math.max(0.6, 1.2 * scale);
    octx.strokeStyle = SHADE;
    octx.stroke();
    octx.fillStyle = INK;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.font = `${Math.round(48 * scale)}px ${family}`;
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
    const REVEAL_START = 70;
    const REVEAL_SPAN = 760;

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

      paintReveal((t - REVEAL_START) / REVEAL_SPAN);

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
          className="fixed bottom-5 right-5 z-[60] flex h-12 w-12 items-center justify-center rounded-full border border-white/60 bg-white/85 text-lg shadow-xl backdrop-blur-md transition hover:scale-105 active:scale-95">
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
        <div
          ref={bgRef}
          className="pointer-events-none fixed inset-y-0 left-1/2 z-0 w-full max-w-[480px] -translate-x-1/2"
          style={{ opacity: revealed ? 1 : 0 }}
          aria-hidden="true"
        >
          <div className={`absolute inset-0 ${theme.page} shadow-[0_0_90px_rgba(25,12,8,.6)]`} />
          <LaceFrame accent={accent ?? '#c9a9a0'} dark={Boolean(dark)} />
        </div>
        <div
          ref={contentRef}
          className="relative z-10 min-h-[100dvh] px-6 sm:px-10"
          style={{ opacity: revealed ? 1 : 0, transform: revealed ? 'none' : 'translateY(12px)' }}
        >
          {children}
        </div>
      </div>

      {phase === 'sealed' ? (
        <div role="dialog" aria-modal="true" aria-label="Откройте приглашение"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
          style={{ background: 'linear-gradient(168deg,#fdf7f3 0%,#f6e8e1 54%,#ecd7cf 100%)' }}>
          {SPARKS.map((spark, index) => (
            <span key={index} className="zovi-du-spark pointer-events-none absolute text-white"
              style={{ left: spark.left, top: spark.top, animationDelay: `${spark.delay}ms` }} aria-hidden="true">
              <Spark size={spark.size} />
            </span>
          ))}

          <div ref={coverRef} className="relative h-[100dvh] w-full max-w-[520px] overflow-hidden">
            <div className="absolute inset-0" style={{ backgroundImage: COVER_URL, backgroundSize: '100% 100%' }} />
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <span className="zovi-du-sheen absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent" aria-hidden="true" />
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
                <span className="absolute -inset-5 rounded-full bg-white/70 blur-2xl" aria-hidden="true" />
                <svg viewBox="0 0 150 190" className="relative h-[132px] w-[104px] drop-shadow-[0_12px_20px_rgba(150,110,100,.4)]">
                  <defs>
                    <radialGradient id="zovi-wax" cx="34%" cy="26%" r="76%">
                      <stop offset="0%" stopColor="#fffdfa" /><stop offset="58%" stopColor="#f7e9e1" /><stop offset="100%" stopColor="#e2c8bd" />
                    </radialGradient>
                  </defs>
                  <ellipse cx="75" cy="95" rx="62" ry="80" fill="url(#zovi-wax)" />
                  <ellipse cx="75" cy="95" rx="62" ry="80" fill="none" stroke="#ffffff" strokeWidth="2.6" opacity="0.95" />
                  <ellipse cx="75" cy="95" rx="52" ry="70" fill="none" stroke={SHADE} strokeWidth="1.2" opacity="0.6" />
                  <ellipse cx="55" cy="62" rx="16" ry="8" fill="#ffffff" opacity="0.5" transform="rotate(-24 55 62)" />
                  <g stroke={SHADE} strokeWidth="1.7" fill="none" strokeLinecap="round" opacity="0.9">
                    <path d="M52 44 Q75 32 98 44" />
                    <path d="M58 40 l-4 -6 M68 36 l-2 -7 M82 36 l2 -7 M92 40 l4 -6" />
                    <path d="M52 146 Q75 158 98 146" />
                    <path d="M58 150 l-4 6 M68 154 l-2 7 M82 154 l2 7 M92 150 l4 6" />
                  </g>
                  <text x="75" y="110" textAnchor="middle" fill={INK} style={{ fontFamily: 'var(--font-great-vibes)', fontSize: 48 }}>{monogram}</text>
                </svg>
              </div>
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-9 flex flex-col items-center gap-1.5 px-6">
              <p className="text-center text-3xl leading-tight sm:text-4xl"
                style={{ fontFamily: 'var(--font-great-vibes)', color: INK, textShadow: '0 1px 0 rgba(255,255,255,.9)' }}>{caption}</p>
              <span className="zovi-du-hint text-base text-[#a9827a]" aria-hidden="true">☝</span>
            </div>
          </div>
        </div>
      ) : null}

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed z-50"
        style={{ display: phase === 'cloud' ? 'block' : 'none', left: 0, top: 0 }}
      />
    </>
  );
}
