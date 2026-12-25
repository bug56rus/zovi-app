'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';
import { formatEventDate, formatEventTime } from '../../lib/invite-ui';
import LaceFrame, { LACE_EDGE } from './LaceFrame';
import { CLIP_SRC, CLIP_POSTER } from './clip-source';

/**
 * Раскрытие делает только ролик владельца. Он играет на весь экран,
 * замирает на последнем кадре и остаётся постоянным фоном приглашения.
 * Поверх открытой открытки без подложки построчно проявляются имена,
 * дата и площадка, дальше на том же фоне листается всё приглашение.
 * Своей анимации раскрытия нет: без ролика обложка просто статична.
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
  children: React.ReactNode;
}

const PHOTO_SRC = '/images/envelope.jpg';
const STAMP_SRC = '/images/stamp.png';
const DEFAULT_CLIP = '/video/opening.mp4';
const DEFAULT_SEAL_W = 312;
const INK_DARK = '#8d6f5d';
const INK_LIGHT = '#f8e7c6';
const GOLD = '#c9a86f';
const SCRIPT = 'var(--font-great-vibes)';
const CAPTION_SIZE = 32;
const CAPTION_BOTTOM = 52;

const SPARKS = [
  { left: '14%', top: '20%', size: 9, delay: 0 },
  { left: '82%', top: '26%', size: 11, delay: 1100 },
  { left: '22%', top: '70%', size: 8, delay: 2200 },
  { left: '76%', top: '66%', size: 10, delay: 3300 },
];

const CSS = `
  html { scrollbar-width: thin; scrollbar-color: #c9a9a0 rgba(40,22,18,.22); }
  html::-webkit-scrollbar { width: 11px; }
  html::-webkit-scrollbar-track { background: rgba(40,22,18,.22); }
  html::-webkit-scrollbar-thumb { background: #c9a9a0; border-radius: 999px; border: 3px solid transparent; background-clip: content-box; }
  html::-webkit-scrollbar-thumb:hover { background: #b08d84; background-clip: content-box; }
  @keyframes zovi-paper-drift { 0% { transform: translate3d(-3%,-2%,0) scale(1.05); } 50% { transform: translate3d(3%,2%,0) scale(1.12); } 100% { transform: translate3d(-3%,-2%,0) scale(1.05); } }
  .zovi-paper-drift { animation: zovi-paper-drift 22s ease-in-out infinite; }
  .zovi-reveal { transition: opacity .85s ease, transform .85s cubic-bezier(.16,1,.3,1); }
  .zovi-soft-fade { transition: opacity .45s ease; }
  @keyframes zovi-seal-lift { 0% { transform: scale(1); opacity: 1; } 30% { transform: scale(1.08); opacity: 1; } 100% { transform: translateY(-46px) scale(.66); opacity: 0; } }
  .zovi-seal-lift { animation: zovi-seal-lift .7s cubic-bezier(.4,0,.5,1) both; }
  @keyframes zovi-line { from { opacity: 0; transform: translateY(18px); filter: blur(6px); } to { opacity: 1; transform: none; filter: blur(0); } }
  .zovi-line { animation: zovi-line 1.05s cubic-bezier(.16,1,.3,1) both; }
  @keyframes zovi-rule { from { transform: scaleX(0); opacity: 0; } to { transform: scaleX(1); opacity: 1; } }
  .zovi-rule { animation: zovi-rule 1.1s cubic-bezier(.16,1,.3,1) both; }
  .zovi-title { transition: opacity .65s ease, transform .65s cubic-bezier(.16,1,.3,1); }
  @keyframes zovi-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.03); } }
  .zovi-breathe { animation: zovi-breathe 5.4s ease-in-out infinite; }
  @keyframes zovi-halo { 0%,100% { opacity: .26; transform: scale(1); } 50% { opacity: .52; transform: scale(1.08); } }
  .zovi-halo { animation: zovi-halo 5.4s ease-in-out infinite; }
  @keyframes zovi-hint { 0%,100% { opacity: .45; transform: translateY(0); } 50% { opacity: 1; transform: translateY(5px); } }
  .zovi-hint { animation: zovi-hint 2.6s ease-in-out infinite; }
  @keyframes zovi-twinkle { 0%,100% { opacity: .08; transform: scale(.7); } 50% { opacity: .65; transform: scale(1.2); } }
  .zovi-spark { animation: zovi-twinkle 5s ease-in-out infinite; }
  .zovi-hit:focus-visible { outline: 3px solid rgba(160,120,110,.9); outline-offset: -8px; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-paper-drift, .zovi-breathe, .zovi-halo, .zovi-hint, .zovi-spark,
    .zovi-seal-lift, .zovi-line, .zovi-rule { animation: none; }
    .zovi-reveal, .zovi-soft-fade, .zovi-title { transition: none; }
  }
`;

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

type Phase = 'sealed' | 'playing' | 'title' | 'leaving' | 'open';

export default function InviteExperience({
  envelopeEnabled, eventTitle, dateTime, videoSrc, videoPoster, accent, dark, venueName,
  monogram, caption, theme, font, music, veilImage, children,
}: InviteExperienceProps) {
  const [phase, setPhase] = useState<Phase>(envelopeEnabled ? 'sealed' : 'open');
  const [muted, setMuted] = useState(false);
  const [synth, setSynth] = useState(false);
  const [clipReady, setClipReady] = useState(false);
  const [clipFailed, setClipFailed] = useState(false);
  const [photoReady, setPhotoReady] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [stampReady, setStampReady] = useState(false);
  const [stampFailed, setStampFailed] = useState(false);
  const [stampRatio, setStampRatio] = useState(1);
  const [inkLight, setInkLight] = useState(false);
  const [sealWidth, setSealWidth] = useState(DEFAULT_SEAL_W);
  const [shiftX, setShiftX] = useState(0);
  const [shiftY, setShiftY] = useState(0);
  const [fontScale, setFontScale] = useState(1);
  const [sealFont, setSealFont] = useState(76);
  const [viewportW, setViewportW] = useState(1024);

  const clipRef = useRef<HTMLVideoElement | null>(null);
  const photoRef = useRef<HTMLImageElement | null>(null);
  const stampRef = useRef<HTMLImageElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timers = useRef<number[]>([]);
  const startedRef = useRef(false);
  const stampMeasuredRef = useRef(false);
  const settledRef = useRef(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const synthTimer = useRef<number | null>(null);

  const clipSrc = (videoSrc && videoSrc.trim()) || CLIP_SRC || DEFAULT_CLIP;
  const clipPoster = (videoPoster && videoPoster.trim()) || CLIP_POSTER;
  const clipUsable = clipReady && !clipFailed;

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setSealWidth(readNumber(params, 'seal', 'zovi_seal_w2', DEFAULT_SEAL_W, 140, 460));
    setShiftX(readNumber(params, 'sdx', 'zovi_seal_dx', 0, -60, 60));
    setShiftY(readNumber(params, 'sdy', 'zovi_seal_dy', 0, -60, 60));
    setFontScale(readNumber(params, 'sf', 'zovi_seal_sf', 1, 0.5, 1.6));
  }, []);

  useEffect(() => {
    const measure = () => setViewportW(window.innerWidth);
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  }, []);

  const measureStamp = useCallback((node: HTMLImageElement) => {
    if (stampMeasuredRef.current) return;
    stampMeasuredRef.current = true;
    setStampRatio(node.naturalHeight / Math.max(1, node.naturalWidth));
    setStampReady(true);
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

  useEffect(() => {
    const sync = () => {
      const clip = clipRef.current;
      if (clip && !clipFailed && clip.readyState >= 2 && clip.videoWidth > 0) setClipReady(true);
      const photo = photoRef.current;
      if (photo && photo.complete && photo.naturalWidth > 0) setPhotoReady(true);
      const stamp = stampRef.current;
      if (stamp && stamp.complete) {
        if (stamp.naturalWidth > 0) measureStamp(stamp);
        else setStampFailed(true);
      }
    };
    sync();
    const a = window.setTimeout(sync, 120);
    const b = window.setTimeout(sync, 500);
    const c = window.setTimeout(sync, 1500);
    return () => { window.clearTimeout(a); window.clearTimeout(b); window.clearTimeout(c); };
  }, [measureStamp, clipFailed]);

  const sealW = Math.min(sealWidth, Math.round(viewportW * 0.86));
  const sealH = Math.round(sealW * stampRatio);
  const shadowBlur = Math.round(sealW * 0.058);
  const shadowDrop = Math.round(sealW * 0.032);

  useEffect(() => {
    let alive = true;
    const fit = () => {
      if (!alive) return;
      const measure = document.createElement('canvas').getContext('2d');
      if (!measure) return;
      const family = scriptFamily();
      const fieldW = sealW * 0.5;
      const fieldH = sealH * 0.4;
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
  }, [monogram, sealW, sealH, fontScale]);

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

  const freezeClip = useCallback(() => {
    const clip = clipRef.current;
    if (!clip) return;
    try {
      clip.pause();
      if (Number.isFinite(clip.duration) && clip.duration > 0) {
        clip.currentTime = Math.max(0, clip.duration - 0.06);
      }
    } catch { /* остаётся текущий кадр */ }
  }, []);

  const finish = useCallback(() => {
    clearTimers();
    settledRef.current = true;
    freezeClip();
    setPhase('open');
  }, [clearTimers, freezeClip]);

  const reachTitle = useCallback(() => {
    if (settledRef.current) return;
    settledRef.current = true;
    clearTimers();
    freezeClip();
    setPhase('title');
    later(() => setPhase('leaving'), 3600);
    later(() => setPhase('open'), 4300);
  }, [clearTimers, freezeClip, later]);

  const openCard = useCallback(() => {
    if (phase !== 'sealed') return;
    unlock();
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !clipUsable) { finish(); return; }
    settledRef.current = false;
    setPhase('playing');
    const clip = clipRef.current;
    if (clip) {
      try { clip.currentTime = 0; } catch { /* с начала */ }
      void clip.play().catch(() => reachTitle());
    }
    later(() => reachTitle(), 15000);
  }, [phase, unlock, clipUsable, finish, later, reachTitle]);

  useEffect(() => {
    if (phase !== 'sealed') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openCard();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, openCard]);

  const revealed = phase === 'leaving' || phase === 'open';

  useEffect(() => {
    if (revealed) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [revealed]);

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
    clipRef.current?.pause();
    stopSynth();
  }, [stopSynth]);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    if (next) { audioRef.current?.pause(); stopSynth(); setSynth(false); }
    else if (startedRef.current) playAudio();
  };

  const parted = phase !== 'sealed';
  const overlayVisible = phase === 'sealed' || phase === 'playing';
  const titleVisible = phase === 'title' || phase === 'leaving';
  const inkColor = inkLight ? INK_LIGHT : INK_DARK;
  const embossShadow = inkLight
    ? '0 1.5px 0 rgba(40,10,8,.55), 0 -1px 0 rgba(255,255,255,.12)'
    : '0 1.5px 0 rgba(255,255,255,.85), 0 -1px 0 rgba(120,92,72,.2)';
  const titleInk = dark ? '#fbf3ea' : '#6f5344';
  const titleGlow = dark
    ? '0 2px 18px rgba(0,0,0,.8), 0 1px 2px rgba(0,0,0,.65)'
    : '0 1px 0 rgba(255,255,255,.95), 0 2px 22px rgba(255,252,245,.92)';
  const wash = dark ? 'rgba(12,9,8,0.46)' : 'rgba(255,251,244,0.08)';
  const dateText = formatEventDate(dateTime);
  const timeText = formatEventTime(dateTime);
  const tint = accent ?? '#c9a9a0';
  const chipBorder = dark ? 'rgba(255,240,225,.42)' : 'rgba(141,111,93,.42)';
  const fieldFill = dark ? 'rgba(18,13,10,.34)' : 'rgba(255,253,248,.40)';
  const fieldInk = dark ? 'rgba(255,244,232,.92)' : 'rgba(88,66,54,.95)';
  const placeholderInk = dark ? 'rgba(255,240,225,.5)' : 'rgba(120,96,80,.55)';
  const flatGlow = dark
    ? '0 2px 14px rgba(0,0,0,.82), 0 1px 2px rgba(0,0,0,.62)'
    : '0 1px 0 rgba(255,255,255,.94), 0 2px 18px rgba(255,252,245,.88)';
  const flatCss = `
    .zovi-flat *:not(button):not(a):not(input):not(textarea):not(select):not(svg):not(img):not(video):not(canvas):not(path):not(circle):not(rect):not(line):not(polyline):not(polygon):not(ellipse):not(use):not(g):not(defs):not(text):not(tspan):not(clipPath):not(filter):not(stop),
    .zovi-flat *::before,
    .zovi-flat *::after,
    .zovi-flat::before,
    .zovi-flat::after {
      background-color: transparent !important;
      background-image: none !important;
      box-shadow: none !important;
      border-color: transparent !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }
    .zovi-flat span[class*="rounded-full"] {
      background-color: transparent !important;
      background-image: none !important;
      color: inherit !important;
      border: 1px solid ${chipBorder} !important;
      box-shadow: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }
    .zovi-flat input,
    .zovi-flat textarea,
    .zovi-flat select {
      background-color: ${fieldFill} !important;
      border-color: ${chipBorder} !important;
      color: ${fieldInk} !important;
      box-shadow: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }
    .zovi-flat input::placeholder,
    .zovi-flat textarea::placeholder { color: ${placeholderInk} !important; }
    .zovi-flat h1, .zovi-flat h2, .zovi-flat h3, .zovi-flat h4,
    .zovi-flat p, .zovi-flat li, .zovi-flat label, .zovi-flat span,
    .zovi-flat strong, .zovi-flat em, .zovi-flat time, .zovi-flat td, .zovi-flat th,
    .zovi-flat blockquote, .zovi-flat figcaption {
      text-shadow: ${flatGlow};
    }
    .zovi-flat button span, .zovi-flat a span { text-shadow: none; }
    .zovi-flat hr { border-color: ${chipBorder} !important; opacity: .5; }
    .zovi-flat #greeting img[aria-hidden="true"],
    .zovi-flat #greeting svg[aria-hidden="true"][class*="absolute"],
    .zovi-flat #greeting [class*="paper"],
    .zovi-flat #greeting [class*="sheet"] {
      opacity: 0 !important;
      visibility: hidden !important;
    }
    .zovi-flat #greeting,
    .zovi-flat #greeting * {
      background: transparent !important;
      background-image: none !important;
      box-shadow: none !important;
      border-color: transparent !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }
    .zovi-flat #greeting [class*="max-w"] { padding-left: 0 !important; padding-right: 0 !important; }
  `;
  const showStill = clipFailed && !photoFailed;

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <style dangerouslySetInnerHTML={{ __html: flatCss }} />

      {music.enabled && music.url ? (
        <audio ref={audioRef} src={music.url} loop preload="auto"
          onError={() => { if (startedRef.current && !muted) startSynth(); }} />
      ) : null}

      {music.enabled ? (
        <button type="button" onClick={toggleSound} aria-pressed={!muted}
          aria-label={muted ? 'Включить звук' : 'Выключить звук'}
          className="fixed bottom-5 right-5 z-[70] flex h-12 w-12 items-center justify-center rounded-full border border-white/70 bg-white/85 text-lg shadow-xl backdrop-blur-md transition hover:scale-105 active:scale-95">
          <span aria-hidden="true">{muted ? '🔇' : '🔊'}</span>
          <span className="sr-only">{synth ? 'Мелодия' : 'Музыка'}</span>
        </button>
      ) : null}

      {phase === 'playing' || phase === 'title' ? (
        <button type="button" onClick={finish}
          className="fixed left-4 top-4 z-[70] rounded-full border border-white/60 bg-white/85 px-3.5 py-2 text-[11px] font-bold text-[#7d554e] shadow-lg backdrop-blur-md transition active:scale-95">
          Пропустить →
        </button>
      ) : null}

      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
        <div className={`absolute inset-0 ${theme.page}`} />
        <div className="zovi-paper-drift absolute -inset-[12%] opacity-70" style={{ backgroundImage: veilImage || 'none' }} />
        <div className="absolute inset-0 bg-black/55" />
      </div>

      <div className="pointer-events-none fixed inset-y-0 left-1/2 z-0 w-full max-w-[480px] -translate-x-1/2 overflow-hidden" aria-hidden="true">
        <div className={`absolute inset-0 ${theme.page} shadow-[0_0_90px_rgba(25,12,8,.6)]`} />
        {clipFailed ? <LaceFrame accent={tint} dark={Boolean(dark)} /> : null}

        {showStill ? (
          <img
            ref={photoRef}
            src={PHOTO_SRC}
            alt=""
            decoding="async"
            loading="eager"
            onLoad={() => setPhotoReady(true)}
            onError={() => setPhotoFailed(true)}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ opacity: photoReady ? 1 : 0, transition: 'opacity .35s ease' }}
          />
        ) : null}

        {!clipFailed ? (
          <video
            ref={clipRef}
            src={clipSrc}
            poster={clipPoster || undefined}
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            className="absolute inset-0 h-full w-full object-cover"
            style={{ opacity: clipUsable ? 1 : 0, transition: 'opacity .4s ease' }}
            onLoadedData={() => { if ((clipRef.current?.videoWidth ?? 0) > 0) setClipReady(true); }}
            onCanPlay={() => { if ((clipRef.current?.videoWidth ?? 0) > 0) setClipReady(true); }}
            onEnded={reachTitle}
            onError={() => { setClipFailed(true); setClipReady(false); }}
          />
        ) : null}

        <div className="zovi-reveal absolute inset-0" style={{ background: wash, opacity: revealed ? 1 : 0 }} />
      </div>

      <div className="relative mx-auto w-full max-w-[480px]">
        <div
          className="zovi-flat zovi-reveal relative z-10 min-h-[100dvh]"
          style={{
            paddingTop: LACE_EDGE,
            paddingBottom: LACE_EDGE + 24,
            opacity: revealed ? 1 : 0,
            transform: revealed ? 'none' : 'translateY(14px)',
          }}
        >
          {children}
        </div>
      </div>

      {titleVisible ? (
        <div className="zovi-title pointer-events-none fixed inset-0 z-40 flex items-center justify-center px-8"
          style={{ opacity: phase === 'leaving' ? 0 : 1, transform: phase === 'leaving' ? 'translateY(-14px)' : 'none' }}
          role="dialog" aria-modal="true" aria-label="Приглашение">
          <div className="flex w-full max-w-[400px] flex-col items-center text-center" style={{ color: titleInk }}>
            <p className="zovi-line text-[12px] leading-relaxed tracking-[0.2em]"
              style={{ fontFamily: font, textShadow: titleGlow, animationDelay: '120ms' }}>
              Вместе с семьями
            </p>
            <h1 className="zovi-line mt-6 text-[46px] leading-[1.12] sm:text-[58px]"
              style={{ fontFamily: SCRIPT, textShadow: titleGlow, animationDelay: '520ms' }}>
              {eventTitle}
            </h1>
            <span className="zovi-rule mt-7 block h-px w-28"
              style={{
                background: `linear-gradient(100deg, rgba(214,178,110,0) 0%, ${GOLD} 42%, rgba(255,246,220,1) 54%, rgba(214,178,110,0) 100%)`,
                animationDelay: '1000ms',
              }} />
            <p className="zovi-line mt-7 text-[16px] tracking-[0.2em]"
              style={{ fontFamily: font, textShadow: titleGlow, animationDelay: '1220ms' }}>
              {dateText}
            </p>
            {timeText ? (
              <p className="zovi-line mt-2 text-[13px] tracking-[0.22em] opacity-80"
                style={{ fontFamily: font, textShadow: titleGlow, animationDelay: '1420ms' }}>
                {timeText}
              </p>
            ) : null}
            {venueName ? (
              <p className="zovi-line mt-8 text-[14px] leading-relaxed"
                style={{ fontFamily: font, textShadow: titleGlow, animationDelay: '1780ms' }}>
                {venueName}
              </p>
            ) : null}
            <p className="zovi-line mt-10 text-[10px] uppercase tracking-[0.36em] opacity-60"
              style={{ textShadow: titleGlow, animationDelay: '2200ms' }}>
              Листайте приглашение
            </p>
          </div>
        </div>
      ) : null}

      {overlayVisible ? (
        <div className={`fixed inset-0 z-50 flex items-center justify-center ${parted ? 'pointer-events-none' : ''}`}
          role="dialog" aria-modal="true" aria-label="Откройте приглашение">
          <div className="relative h-[100dvh] w-full max-w-[480px]">
            {SPARKS.map((spark, index) => (
              <span key={index} className="zovi-spark pointer-events-none absolute text-white"
                style={{ left: spark.left, top: spark.top, animationDelay: `${spark.delay}ms`, opacity: parted ? 0 : undefined }} aria-hidden="true">
                <Spark size={spark.size} />
              </span>
            ))}

            {phase === 'sealed' ? (
              <button type="button" aria-label="Открыть конверт с приглашением"
                onClick={openCard}
                className="zovi-hit absolute inset-0 h-full w-full cursor-pointer border-0 bg-transparent" />
            ) : null}

            {!stampFailed ? (
              <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ width: sealW, height: sealH }}>
                <div className={`relative h-full w-full ${parted ? 'zovi-seal-lift' : 'zovi-breathe'}`}
                  style={{ opacity: stampReady ? 1 : 0, transition: 'opacity .32s ease' }}>
                  <span className="zovi-halo absolute rounded-full bg-white/55 blur-3xl" style={{ inset: Math.round(sealW * 0.06) }} aria-hidden="true" />
                  <img
                    ref={stampRef}
                    src={STAMP_SRC}
                    onLoad={(event) => measureStamp(event.currentTarget)}
                    onError={() => setStampFailed(true)}
                    alt=""
                    decoding="async"
                    loading="eager"
                    className="absolute inset-0 h-full w-full"
                    style={{ filter: `drop-shadow(0 ${shadowDrop}px ${shadowBlur}px rgba(120,92,72,.45))` }}
                  />
                  <span className="absolute left-0 right-0 text-center leading-none"
                    style={{
                      top: sealH / 2 + shiftY,
                      marginLeft: shiftX,
                      transform: 'translateY(-50%)',
                      fontFamily: SCRIPT,
                      fontSize: sealFont,
                      color: inkColor,
                      textShadow: embossShadow,
                    }}>
                    {monogram}
                  </span>
                </div>
              </div>
            ) : null}

            <div className="zovi-soft-fade pointer-events-none absolute inset-x-0 flex flex-col items-center gap-1.5 px-6"
              style={{ bottom: CAPTION_BOTTOM - 20, opacity: parted ? 0 : 1 }}>
              <p className="text-center leading-tight"
                style={{
                  fontFamily: SCRIPT,
                  fontSize: CAPTION_SIZE,
                  color: INK_DARK,
                  textShadow: '0 1px 0 rgba(255,255,255,.95), 0 2px 14px rgba(255,255,255,.7)',
                }}>{caption}</p>
              <span className="zovi-hint text-sm text-[#b39a86]" aria-hidden="true">☝</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
