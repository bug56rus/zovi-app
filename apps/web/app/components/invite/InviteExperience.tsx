'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';
import { formatEventDate, formatEventTime } from '../../lib/invite-ui';
import VideoEnvelope from './VideoEnvelope';
import LaceFrame from './LaceFrame';

/**
 * Приветствие гостя. Если сервер нашёл ролик в public/video — показывается
 * видео-конверт: первый кадр как заставка, тап запускает его до конца.
 * Иначе работает кружевной конверт: створки расходятся, открывается картуш.
 * Звук — один переключатель, всё глушится одним действием.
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

const SCRIPT = 'var(--font-great-vibes)';
const TINT = '#c9a9a0';

const PEARLS = [
  { x: 46, y: 96, r: 4.2 }, { x: 330, y: 74, r: 3.4 }, { x: 92, y: 250, r: 3.8 },
  { x: 318, y: 300, r: 4.6 }, { x: 160, y: 150, r: 3 }, { x: 252, y: 208, r: 3.6 },
  { x: 62, y: 372, r: 4 }, { x: 344, y: 402, r: 3.2 }, { x: 196, y: 330, r: 3.4 },
  { x: 118, y: 420, r: 3.6 }, { x: 286, y: 452, r: 4.2 }, { x: 210, y: 40, r: 3 },
];

const SPARKS = [
  { left: '12%', top: '18%', size: 10, delay: 0 },
  { left: '84%', top: '24%', size: 13, delay: 800 },
  { left: '20%', top: '72%', size: 9, delay: 1600 },
  { left: '78%', top: '68%', size: 12, delay: 2400 },
];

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

const TOP_PATH = `M0,0 L400,0 ${scallop(400, 0, 200, 424, 15, 9)} ${scallop(200, 424, 0, 0, 15, 9)} Z`;
const BOTTOM_PATH = `M0,440 L400,440 ${scallop(400, 440, 200, 16, 15, -9)} ${scallop(200, 16, 0, 440, 15, -9)} Z`;
const FRAME_OUT = 'M22,132 Q22,22 200,22 Q378,22 378,132 L378,588 Q378,698 200,698 Q22,698 22,588 Z';
const FRAME_IN = 'M50,146 Q50,50 200,50 Q350,50 350,146 L350,574 Q350,670 200,670 Q50,670 50,574 Z';

const CSS = `
  html { scrollbar-width: thin; scrollbar-color: #c9a9a0 rgba(40,22,18,.22); }
  html::-webkit-scrollbar { width: 11px; }
  html::-webkit-scrollbar-track { background: rgba(40,22,18,.22); }
  html::-webkit-scrollbar-thumb { background: #c9a9a0; border-radius: 999px; border: 3px solid transparent; background-clip: content-box; }
  html::-webkit-scrollbar-thumb:hover { background: #b08d84; background-clip: content-box; }
  @keyframes zovi-paper-drift { 0% { transform: translate3d(-3%,-2%,0) scale(1.05); } 50% { transform: translate3d(3%,2%,0) scale(1.12); } 100% { transform: translate3d(-3%,-2%,0) scale(1.05); } }
  .zovi-paper-drift { animation: zovi-paper-drift 22s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) { .zovi-paper-drift { animation: none; } }
  @keyframes zovi-lc-sheen { 0% { transform: translateX(-120%) skewX(-14deg); opacity: 0; } 14% { opacity: .7; } 46% { opacity: 0; } 100% { transform: translateX(120%) skewX(-14deg); opacity: 0; } }
  .zovi-lc-sheen { animation: zovi-lc-sheen 8s ease-in-out infinite; }
  @keyframes zovi-lc-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.035); } }
  .zovi-lc-breathe { animation: zovi-lc-breathe 4.2s ease-in-out infinite; }
  @keyframes zovi-lc-hint { 0%,100% { opacity: .5; transform: translateY(0); } 50% { opacity: 1; transform: translateY(4px); } }
  .zovi-lc-hint { animation: zovi-lc-hint 2.6s ease-in-out infinite; }
  @keyframes zovi-lc-twinkle { 0%,100% { opacity: .12; transform: scale(.7); } 50% { opacity: .85; transform: scale(1.2); } }
  .zovi-lc-spark { animation: zovi-lc-twinkle 4.6s ease-in-out infinite; }
  @keyframes zovi-lc-line { from { opacity: 0; transform: translateY(16px); filter: blur(5px); } to { opacity: 1; transform: none; filter: blur(0); } }
  .zovi-lc-line { animation: zovi-lc-line .95s cubic-bezier(.16,1,.3,1) both; }
  @keyframes zovi-lc-rule { from { transform: scaleX(0); opacity: 0; } to { transform: scaleX(1); opacity: 1; } }
  .zovi-lc-rule { animation: zovi-lc-rule 1s cubic-bezier(.16,1,.3,1) both; }
  .zovi-lc-panel { transition: transform 1.05s cubic-bezier(.62,.02,.24,1); will-change: transform; }
  .zovi-lc-seal { transition: transform .9s cubic-bezier(.62,.02,.24,1), opacity .6s ease; }
  .zovi-lc-fade { transition: opacity .7s ease; }
  .zovi-lc-btn:focus-visible { outline: 3px solid rgba(255,255,255,.9); outline-offset: -6px; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-lc-sheen, .zovi-lc-breathe, .zovi-lc-hint, .zovi-lc-spark, .zovi-lc-line, .zovi-lc-rule { animation: none; }
    .zovi-lc-panel, .zovi-lc-seal, .zovi-lc-fade { transition: none; }
  }
`;

function LaceDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0%" stopColor="#fffaf6" />
        <stop offset="55%" stopColor="#f8ece6" />
        <stop offset="100%" stopColor="#f0dfd7" />
      </linearGradient>
      <pattern id={`${id}-net`} width="14" height="14" patternUnits="userSpaceOnUse">
        <path d="M0 7 L7 0 L14 7 L7 14 Z" fill="none" stroke="#ffffff" strokeWidth="0.7" opacity="0.55" />
      </pattern>
      <pattern id={`${id}-lace`} width="88" height="88" patternUnits="userSpaceOnUse">
        <g fill="none" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round">
          <g transform="translate(44 44)">
            {[0, 72, 144, 216, 288].map((angle) => (
              <ellipse key={angle} cx="0" cy="-11" rx="5.2" ry="9" transform={`rotate(${angle})`} />
            ))}
            <circle cx="0" cy="0" r="3.4" />
          </g>
          <path d="M8 8 Q20 18 12 30 Q4 20 8 8 Z" />
          <path d="M80 80 Q68 70 76 58 Q84 68 80 80 Z" />
          <path d="M0 44 Q14 44 22 36" opacity="0.8" />
          <path d="M88 44 Q74 44 66 52" opacity="0.8" />
          <circle cx="0" cy="0" r="2.2" /><circle cx="88" cy="0" r="2.2" />
          <circle cx="0" cy="88" r="2.2" /><circle cx="88" cy="88" r="2.2" />
          <circle cx="44" cy="4" r="1.6" /><circle cx="44" cy="84" r="1.6" />
        </g>
      </pattern>
      <pattern id={`${id}-shade`} width="88" height="88" patternUnits="userSpaceOnUse">
        <g fill="none" stroke={TINT} strokeWidth="2.1" strokeLinecap="round" opacity="0.5">
          <g transform="translate(44 44)">
            {[0, 72, 144, 216, 288].map((angle) => (
              <ellipse key={angle} cx="0" cy="-11" rx="5.2" ry="9" transform={`rotate(${angle})`} />
            ))}
            <circle cx="0" cy="0" r="3.4" />
          </g>
          <path d="M8 8 Q20 18 12 30 Q4 20 8 8 Z" />
          <path d="M80 80 Q68 70 76 58 Q84 68 80 80 Z" />
        </g>
      </pattern>
      <radialGradient id={`${id}-pearl`} cx="34%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="55%" stopColor="#f6ece6" />
        <stop offset="100%" stopColor="#d9c3ba" />
      </radialGradient>
    </defs>
  );
}

function LacePanel({ id, path }: { id: string; path: string }) {
  return (
    <svg viewBox="0 0 400 440" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
      <LaceDefs id={id} />
      <path d={path} fill={`url(#${id}-paper)`} />
      <path d={path} fill={`url(#${id}-net)`} />
      <path d={path} fill={`url(#${id}-shade)`} transform="translate(1.8 2.2)" />
      <path d={path} fill={`url(#${id}-lace)`} />
      <path d={path} fill="none" stroke="#ffffff" strokeWidth="2.6" opacity="0.95" />
      <path d={path} fill="none" stroke={TINT} strokeWidth="0.9" opacity="0.35" transform="translate(0 1.4)" />
      {PEARLS.map((pearl, index) => (
        <g key={index}>
          <circle cx={pearl.x} cy={pearl.y + 1.4} r={pearl.r} fill={TINT} opacity="0.3" />
          <circle cx={pearl.x} cy={pearl.y} r={pearl.r} fill={`url(#${id}-pearl)`} />
        </g>
      ))}
    </svg>
  );
}

function Spark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 0.5L8.6 5.4L13.5 7L8.6 8.6L7 13.5L5.4 8.6L0.5 7L5.4 5.4Z" fill="currentColor" />
    </svg>
  );
}

export default function InviteExperience({
  envelopeEnabled, eventTitle, dateTime, videoSrc, videoPoster, accent, dark, venueName,
  monogram, caption, theme, font, music, veilImage, children,
}: InviteExperienceProps) {
  const [phase, setPhase] = useState<'sealed' | 'parting' | 'card' | 'open'>(envelopeEnabled ? 'sealed' : 'open');
  const [muted, setMuted] = useState(false);
  const [synth, setSynth] = useState(false);
  const [videoBroken, setVideoBroken] = useState(false);
  const [videoIssue, setVideoIssue] = useState<string | null>(null);
  const [forceLace, setForceLace] = useState(false);
  const [probedSrc, setProbedSrc] = useState<string | null>(null);
  const [probeNote, setProbeNote] = useState<string | null>(null);
  const [probeTick, setProbeTick] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timers = useRef<number[]>([]);
  const startedRef = useRef(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const synthTimer = useRef<number | null>(null);

  const resolvedSrc = videoSrc || probedSrc;
  const useVideo = Boolean(resolvedSrc) && !videoBroken && !forceLace;

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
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

  const rustle = useCallback(() => {
    if (muted || !music.enabled) return;
    const ctx = context();
    if (!ctx) return;
    try {
      const length = Math.floor(ctx.sampleRate * 0.5);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        const t = i / length;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.4) * (0.4 + 0.6 * Math.sin(t * 30));
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 2400;
      const gain = ctx.createGain();
      gain.gain.value = Math.min(0.26, Math.max(0.03, (music.volume / 100) * 0.3));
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

  const finish = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setPhase('open');
  }, []);

  const videoFailed = useCallback((reason: string) => {
    setVideoBroken(true);
    setVideoIssue(reason);
    setPhase('sealed');
  }, []);

  const videoDone = useCallback(() => {
    later(() => setPhase('open'), 200);
  }, [later]);

  const open = useCallback(() => {
    if (phase !== 'sealed') return;
    unlock();
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setPhase('open'); return; }
    if (useVideo) { setPhase('parting'); return; }
    setPhase('parting');
    rustle();
    later(() => setPhase('card'), 1050);
    later(() => setPhase('open'), 5200);
  }, [phase, unlock, useVideo, rustle, later]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setForceLace(new URLSearchParams(window.location.search).get('video') === '0');
  }, []);

  useEffect(() => {
    if (videoSrc || !envelopeEnabled) return;
    let alive = true;
    const candidates = ['/video/envelope.mp4', '/video/envelope.webm', '/video/envelope.m4v', '/video/envelope.mov'];
    (async () => {
      for (const url of candidates) {
        try {
          const res = await fetch(url, { method: 'HEAD', cache: 'no-store' });
          if (res.ok) { if (alive) { setProbedSrc(url); setProbeNote(null); } return; }
        } catch { /* следующий */ }
      }
      if (alive) setProbeNote('Ролик не найден. Положи файл: apps/web/public/video/envelope.mp4');
    })();
    return () => { alive = false; };
  }, [videoSrc, envelopeEnabled, probeTick]);

  useEffect(() => {
    if (phase === 'open') return;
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
    stopSynth();
  }, [stopSynth]);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    if (next) { audioRef.current?.pause(); stopSynth(); setSynth(false); }
    else if (startedRef.current) playAudio();
  };

  const parted = phase !== 'sealed';
  const showEnvelope = phase === 'sealed' || phase === 'parting';
  const dateText = formatEventDate(dateTime);
  const timeText = formatEventTime(dateTime);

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
          className="fixed bottom-5 right-5 z-[60] flex h-12 w-12 items-center justify-center rounded-full border border-white/50 bg-white/80 text-lg shadow-xl backdrop-blur-md transition hover:scale-105 active:scale-95">
          <span aria-hidden="true">{muted ? '🔇' : '🔊'}</span>
          <span className="sr-only">{synth ? 'Мелодия' : 'Музыка'}</span>
        </button>
      ) : null}

      {phase === 'parting' || phase === 'card' ? (
        <button type="button" onClick={finish}
          className="fixed left-4 top-4 z-[60] rounded-full border border-white/50 bg-white/80 px-3.5 py-2 text-[11px] font-bold text-stone-700 shadow-lg backdrop-blur-md transition active:scale-95">
          Пропустить →
        </button>
      ) : null}

      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
        <div className={`absolute inset-0 ${theme.page}`} />
        <div className="zovi-paper-drift absolute -inset-[12%] opacity-70" style={{ backgroundImage: veilImage || 'none' }} />
        <div className="absolute inset-0 bg-black/45" />
      </div>

      <div className="relative mx-auto w-full max-w-[480px]">
        <div className="pointer-events-none fixed inset-y-0 left-1/2 z-0 w-full max-w-[480px] -translate-x-1/2" aria-hidden="true">
          <div className={`absolute inset-0 ${theme.page} shadow-[0_0_90px_rgba(25,12,8,.6)]`} />
          <LaceFrame accent={accent ?? '#c9a9a0'} dark={Boolean(dark)} />
        </div>
        <div className="relative z-10 min-h-[100dvh] px-6 sm:px-10">
          {children}
        </div>
      </div>

      {phase === 'sealed' && videoIssue && videoSrc ? (
        <div className="fixed bottom-5 left-4 z-[60] max-w-[250px] rounded-2xl border border-amber-300 bg-amber-50/95 px-3 py-2 shadow-lg backdrop-blur">
          <p className="text-[11px] font-bold leading-snug text-amber-800">{videoIssue}</p>
          <p className="mt-0.5 text-[10px] text-amber-700">Показан кружевной конверт.</p>
          <a href={videoSrc} target="_blank" rel="noopener noreferrer"
            className="mt-1 inline-block rounded-full bg-amber-600 px-2.5 py-1 text-[10px] font-bold text-white">
            Открыть файл ↗
          </a>
        </div>
      ) : null}

      {phase === 'sealed' && !useVideo && (probeNote || videoIssue) ? (
        <div className="fixed bottom-5 left-4 z-[60] max-w-[260px] rounded-2xl border border-amber-300 bg-amber-50/95 px-3 py-2 shadow-lg backdrop-blur">
          <p className="text-[11px] font-bold leading-snug text-amber-800">{videoIssue || probeNote}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <button type="button" onClick={() => { setVideoBroken(false); setVideoIssue(null); setProbeTick((v) => v + 1); }}
              className="rounded-full bg-amber-600 px-2.5 py-1 text-[10px] font-bold text-white transition active:scale-95">
              Проверить снова
            </button>
            {resolvedSrc ? (
              <a href={resolvedSrc} target="_blank" rel="noopener noreferrer"
                className="rounded-full border border-amber-400 px-2.5 py-1 text-[10px] font-bold text-amber-800">
                Открыть файл ↗
              </a>
            ) : null}
          </div>
        </div>
      ) : null}

      {showEnvelope && useVideo ? (
        <VideoEnvelope
          src={resolvedSrc as string}
          poster={videoPoster}
          caption={caption}
          playing={phase === 'parting'}
          muted={muted || music.enabled}
          onTap={open}
          onEnded={videoDone}
          onError={videoFailed}
        />
      ) : null}

      {showEnvelope && !useVideo ? (
        <div role="dialog" aria-modal="true" aria-label="Откройте приглашение"
          className="zovi-lc-fade fixed inset-0 z-50 overflow-hidden"
          style={{ background: 'linear-gradient(170deg,#fdf6f2 0%,#f6e7e0 55%,#eed9d1 100%)' }}>
          <div className="relative mx-auto h-full w-full max-w-[520px]">
            <div className="absolute inset-0"
              style={{ background: 'repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,.95) 0deg 1.6deg, rgba(226,205,196,.55) 1.6deg 3.4deg)' }} />
            <div className="absolute inset-0"
              style={{ background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,.7) 0%, rgba(255,255,255,0) 42%, rgba(150,110,100,.18) 100%)' }} />

            <div className="zovi-lc-panel absolute inset-x-0 top-0 h-[52%]" style={{ transform: parted ? 'translateY(-104%)' : 'none' }}>
              <LacePanel id="zovi-top" path={TOP_PATH} />
            </div>
            <div className="zovi-lc-panel absolute inset-x-0 bottom-0 h-[52%]" style={{ transform: parted ? 'translateY(104%)' : 'none' }}>
              <LacePanel id="zovi-bottom" path={BOTTOM_PATH} />
            </div>

            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <span className="zovi-lc-sheen absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent" aria-hidden="true" />
            </div>

            {SPARKS.map((spark, index) => (
              <span key={index} className="zovi-lc-spark pointer-events-none absolute text-white"
                style={{ left: spark.left, top: spark.top, animationDelay: `${spark.delay}ms` }} aria-hidden="true">
                <Spark size={spark.size} />
              </span>
            ))}

            <button type="button" onClick={open} autoFocus aria-label="Открыть конверт с приглашением"
              className="zovi-lc-btn absolute inset-0 h-full w-full cursor-pointer border-0 bg-transparent" />

            <div className="zovi-lc-seal pointer-events-none absolute left-1/2 top-1/2"
              style={{ transform: parted ? 'translate(-50%,-320%) scale(.86)' : 'translate(-50%,-50%)', opacity: parted ? 0 : 1 }}>
              <div className="zovi-lc-breathe relative">
                <span className="absolute -inset-4 rounded-full bg-white/60 blur-xl" aria-hidden="true" />
                <svg viewBox="0 0 150 190" className="relative h-[128px] w-[100px] drop-shadow-[0_10px_18px_rgba(150,110,100,.35)]">
                  <defs>
                    <radialGradient id="zovi-seal-wax" cx="34%" cy="26%" r="76%">
                      <stop offset="0%" stopColor="#fffdfa" />
                      <stop offset="58%" stopColor="#f6e8e0" />
                      <stop offset="100%" stopColor="#e2c8bd" />
                    </radialGradient>
                  </defs>
                  <ellipse cx="75" cy="95" rx="62" ry="80" fill="url(#zovi-seal-wax)" />
                  <ellipse cx="75" cy="95" rx="62" ry="80" fill="none" stroke="#ffffff" strokeWidth="2.5" opacity="0.9" />
                  <ellipse cx="75" cy="95" rx="52" ry="70" fill="none" stroke={TINT} strokeWidth="1.2" opacity="0.55" />
                  <g stroke={TINT} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.85">
                    <path d="M52 44 Q75 32 98 44" />
                    <path d="M58 40 l-4 -6 M68 36 l-2 -7 M82 36 l2 -7 M92 40 l4 -6" />
                    <path d="M52 146 Q75 158 98 146" />
                    <path d="M58 150 l-4 6 M68 154 l-2 7 M82 154 l2 7 M92 150 l4 6" />
                  </g>
                  <text x="75" y="108" textAnchor="middle" fill={TINT} style={{ fontFamily: SCRIPT, fontSize: 46 }}>{monogram}</text>
                </svg>
              </div>
            </div>

            <div className="zovi-lc-fade pointer-events-none absolute inset-x-0 bottom-10 flex flex-col items-center gap-1"
              style={{ opacity: parted ? 0 : 1 }}>
              <p className="text-3xl leading-none text-[#a9827a]" style={{ fontFamily: SCRIPT }}>{caption}</p>
              <span className="zovi-lc-hint text-base text-[#c2a49b]" aria-hidden="true">☝</span>
            </div>
          </div>
        </div>
      ) : null}

      {phase === 'card' ? (
        <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-label="Приглашение">
          <div className="absolute inset-0" style={{ background: 'linear-gradient(170deg,#fdf7f4 0%,#f8ece6 60%,#f2ded6 100%)' }} />
          <div className="absolute inset-0 opacity-40" style={{ backgroundImage: veilImage || 'none' }} aria-hidden="true" />
          <div className="relative mx-auto flex h-full w-full max-w-[520px] items-center justify-center px-4">
            <svg viewBox="0 0 400 720" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
              <LaceDefs id="zovi-frame" />
              <path d={`${FRAME_OUT} ${FRAME_IN}`} fillRule="evenodd" fill="url(#zovi-frame-net)" />
              <path d={`${FRAME_OUT} ${FRAME_IN}`} fillRule="evenodd" fill="url(#zovi-frame-shade)" transform="translate(1.6 2)" />
              <path d={`${FRAME_OUT} ${FRAME_IN}`} fillRule="evenodd" fill="url(#zovi-frame-lace)" />
              <path d={FRAME_OUT} fill="none" stroke="#ffffff" strokeWidth="2.4" opacity="0.95" />
              <path d={FRAME_IN} fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.9" />
              {PEARLS.slice(0, 8).map((pearl, index) => (
                <circle key={index} cx={pearl.x} cy={pearl.y + 120} r={pearl.r * 0.8} fill="url(#zovi-frame-pearl)" />
              ))}
            </svg>

            <div className="relative z-10 flex w-full max-w-[300px] flex-col items-center text-center text-[#6d4f4a]">
              <p className="zovi-lc-line text-[12px] leading-relaxed" style={{ fontFamily: font, animationDelay: '150ms' }}>
                Вместе с семьями
              </p>
              <h1 className="zovi-lc-line mt-5 text-5xl leading-[1.12]" style={{ fontFamily: SCRIPT, animationDelay: '500ms' }}>
                {eventTitle}
              </h1>
              <span className="zovi-lc-rule mt-6 block h-px w-20 bg-[#c9a9a0]" style={{ animationDelay: '900ms' }} aria-hidden="true" />
              <p className="zovi-lc-line mt-6 text-[15px] tracking-[0.18em]" style={{ fontFamily: font, animationDelay: '1100ms' }}>
                {dateText}
              </p>
              {timeText ? (
                <p className="zovi-lc-line mt-1 text-[13px] tracking-[0.2em] opacity-70" style={{ fontFamily: font, animationDelay: '1300ms' }}>
                  {timeText}
                </p>
              ) : null}
              {venueName ? (
                <>
                  <span className="zovi-lc-rule mt-7 block h-px w-12 bg-[#c9a9a0]" style={{ animationDelay: '1600ms' }} aria-hidden="true" />
                  <p className="zovi-lc-line mt-5 text-[14px]" style={{ fontFamily: font, animationDelay: '1800ms' }}>{venueName}</p>
                </>
              ) : null}
              <p className="zovi-lc-line mt-8 text-[10px] uppercase tracking-[0.34em] opacity-55" style={{ animationDelay: '2200ms' }}>
                Приглашение открывается
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
