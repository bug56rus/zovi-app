'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';

/**
 * Envelope unlock + soundtrack.
 *
 * The built-in score is synthesised with Web Audio (bell arpeggio over a slow
 * pad, convolution reverb). No mp3 files, no licensing, no network: it works
 * offline and never 404s. An organizer-supplied customUrl takes precedence and
 * falls back to the score if it fails to load.
 *
 * iOS Safari only allows audio inside a user gesture, so the AudioContext is
 * created and resumed synchronously in the tap handler.
 */

const SCRIPT_FONT = 'var(--font-great-vibes)';
const SEAL_SIZE = 'clamp(78px, 27vw, 108px)';
const SEAL_TEXT = 'clamp(34px, 12vw, 54px)';
const SEAL_TOP = '82%';

export interface MusicConfig {
  enabled: boolean;
  url: string;
  volume: number;
  startAfterUnlock: boolean;
}

export interface InviteExperienceProps {
  children: ReactNode;
  envelopeEnabled: boolean;
  monogram: string;
  caption: string;
  theme: ThemeTokens;
  font: string;
  music: MusicConfig;
}

type Phase = 'closed' | 'opening' | 'open';

/* ------------------------------------------------------------------ */
/* Generative score                                                    */
/* ------------------------------------------------------------------ */

const BELLS = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99];
const PADS: readonly number[][] = [
  [146.83, 220.0, 369.99],
  [123.47, 185.0, 293.66],
  [98.0, 146.83, 246.94],
  [110.0, 164.81, 277.18],
];
const PATTERN = [0, 2, 4, 5, 3, 5, 7, 4, 2, 4, 6, 5, 1, 3, 5, 2];
const STEP_SECONDS = 0.62;

interface Engine {
  ctx: AudioContext;
  master: GainNode;
  bus: GainNode;
  timer: number | null;
  nextNote: number;
  step: number;
  target: number;
}

function makeImpulse(ctx: AudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 2.4);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i += 1) {
      const decay = 1 - i / length;
      data[i] = (Math.random() * 2 - 1) * Math.pow(decay, 2.6);
    }
  }
  return buffer;
}

function createEngine(volume: number): Engine | null {
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  const ctx = new Ctor();
  const target = Math.min(1, Math.max(0, volume / 100)) * 0.55;

  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const bus = ctx.createGain();
  bus.gain.value = 1;

  const dry = ctx.createGain();
  dry.gain.value = 0.78;
  bus.connect(dry);
  dry.connect(master);

  const convolver = ctx.createConvolver();
  convolver.buffer = makeImpulse(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.42;
  bus.connect(convolver);
  convolver.connect(wet);
  wet.connect(master);

  return { ctx, master, bus, timer: null, nextNote: 0, step: 0, target };
}

function bell(engine: Engine, freq: number, at: number, pan: number) {
  const { ctx, bus } = engine;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.24, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 2.7);

  const core = ctx.createOscillator();
  core.type = 'sine';
  core.frequency.value = freq;

  const shimmer = ctx.createOscillator();
  shimmer.type = 'triangle';
  shimmer.frequency.value = freq * 2.008;
  const shimmerGain = ctx.createGain();
  shimmerGain.gain.value = 0.16;
  shimmer.connect(shimmerGain);
  shimmerGain.connect(gain);
  core.connect(gain);

  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    gain.connect(panner);
    panner.connect(bus);
  } else {
    gain.connect(bus);
  }

  core.start(at);
  shimmer.start(at);
  core.stop(at + 2.8);
  shimmer.stop(at + 2.8);
}

function pad(engine: Engine, chord: readonly number[], at: number) {
  const { ctx, bus } = engine;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(0.055, at + 1.4);
  gain.gain.linearRampToValueAtTime(0.0001, at + 6.2);
  gain.connect(bus);

  chord.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.detune.value = index * 4 - 4;
    osc.connect(gain);
    osc.start(at);
    osc.stop(at + 6.4);
  });
}

function schedule(engine: Engine) {
  const horizon = engine.ctx.currentTime + 0.8;
  while (engine.nextNote < horizon) {
    const index = engine.step % PATTERN.length;
    bell(engine, BELLS[PATTERN[index]], engine.nextNote, ((engine.step % 5) - 2) / 3);
    if (engine.step % 8 === 0) {
      pad(engine, PADS[(engine.step / 8) % PADS.length], engine.nextNote);
    }
    engine.nextNote += STEP_SECONDS;
    engine.step += 1;
  }
}

/* ------------------------------------------------------------------ */
/* Motion                                                              */
/* ------------------------------------------------------------------ */

const CSS = `
  @keyframes zovi-env-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
  .zovi-env-float { animation: zovi-env-float 4.5s ease-in-out infinite; }
  @keyframes zovi-env-twinkle { 0%,100% { opacity: .15; transform: scale(.7); } 50% { opacity: .9; transform: scale(1.2); } }
  .zovi-env-spark { animation: zovi-env-twinkle 3s ease-in-out infinite; }
  @keyframes zovi-env-pulse { 0%,100% { transform: scale(1); opacity: .5; } 50% { transform: scale(1.4); opacity: 0; } }
  .zovi-env-pulse { animation: zovi-env-pulse 2.4s ease-out infinite; }
  @keyframes zovi-seal-glow { 0%,100% { opacity: .35; transform: scale(1); } 50% { opacity: .7; transform: scale(1.08); } }
  .zovi-seal-glow { animation: zovi-seal-glow 3.6s ease-in-out infinite; }
  .zovi-env-flap { transform-origin: top center; transition: transform .75s cubic-bezier(.6,.05,.28,1); backface-visibility: hidden; }
  .zovi-env-letter { transition: transform .8s cubic-bezier(.22,1,.36,1) .28s, opacity .5s ease .28s; }
  .zovi-env-veil { transition: opacity .5s ease, transform .6s cubic-bezier(.22,1,.36,1); }
  @keyframes zovi-note-wave { 0%,100% { opacity: .3; } 50% { opacity: 1; } }
  .zovi-note-wave { animation: zovi-note-wave 1.3s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-env-float, .zovi-env-spark, .zovi-env-pulse, .zovi-note-wave, .zovi-seal-glow { animation: none; }
    .zovi-env-flap, .zovi-env-letter, .zovi-env-veil { transition-duration: .01ms; }
  }
`;

function Spark({
  size = 12,
  className = '',
  style,
}: {
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className={className}
      style={style}
    >
      <path d="M7 0.5L8.6 5.4L13.5 7L8.6 8.6L7 13.5L5.4 8.6L0.5 7L5.4 5.4Z" fill="currentColor" />
    </svg>
  );
}

const SPARKS = [
  { top: '12%', left: '14%', size: 10, delay: '0ms' },
  { top: '22%', left: '82%', size: 14, delay: '600ms' },
  { top: '68%', left: '10%', size: 12, delay: '1200ms' },
  { top: '78%', left: '86%', size: 9, delay: '300ms' },
  { top: '38%', left: '92%', size: 8, delay: '900ms' },
  { top: '86%', left: '40%', size: 11, delay: '1500ms' },
];

export default function InviteExperience({
  children,
  envelopeEnabled,
  monogram,
  caption,
  theme,
  music,
}: InviteExperienceProps) {
  const [phase, setPhase] = useState<Phase>(envelopeEnabled ? 'closed' : 'open');
  const [playing, setPlaying] = useState(false);
  const [synthMode, setSynthMode] = useState(music.url.length === 0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const engineRef = useRef<Engine | null>(null);
  const synthRef = useRef(music.url.length === 0);
  const unlockedRef = useRef(false);

  const showControl = music.enabled && phase === 'open';

  useEffect(() => {
    if (phase !== 'opening') return;
    const id = window.setTimeout(() => setPhase('open'), 1150);
    return () => window.clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    const locked = envelopeEnabled && phase !== 'open';
    const previous = document.body.style.overflow;
    document.body.style.overflow = locked ? 'hidden' : previous || '';
    return () => {
      document.body.style.overflow = previous || '';
    };
  }, [envelopeEnabled, phase]);

  const stopSynth = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.timer !== null) {
      window.clearInterval(engine.timer);
      engine.timer = null;
    }
    const now = engine.ctx.currentTime;
    engine.master.gain.cancelScheduledValues(now);
    engine.master.gain.setValueAtTime(engine.master.gain.value, now);
    engine.master.gain.linearRampToValueAtTime(0.0001, now + 0.3);
  }, []);

  const startSynth = useCallback(() => {
    if (!engineRef.current) engineRef.current = createEngine(music.volume);
    const engine = engineRef.current;
    if (!engine) return;

    void engine.ctx.resume();
    const now = engine.ctx.currentTime;
    engine.master.gain.cancelScheduledValues(now);
    engine.master.gain.setValueAtTime(Math.max(0.0001, engine.master.gain.value), now);
    engine.master.gain.linearRampToValueAtTime(engine.target, now + 1.2);

    if (engine.timer === null) {
      engine.nextNote = now + 0.12;
      schedule(engine);
      engine.timer = window.setInterval(() => schedule(engine), 220);
    }
    setPlaying(true);
  }, [music.volume]);

  const startSound = useCallback(() => {
    unlockedRef.current = true;
    if (synthRef.current) {
      startSynth();
      return;
    }
    const audio = audioRef.current;
    if (!audio) {
      synthRef.current = true;
      setSynthMode(true);
      startSynth();
      return;
    }
    audio.volume = Math.min(1, Math.max(0, music.volume / 100));
    const attempt = audio.play();
    if (attempt && typeof attempt.catch === 'function') {
      attempt.catch(() => {
        synthRef.current = true;
        setSynthMode(true);
        startSynth();
      });
    }
  }, [music.volume, startSynth]);

  const stopSound = useCallback(() => {
    if (synthRef.current) {
      stopSynth();
    } else {
      audioRef.current?.pause();
    }
    setPlaying(false);
  }, [stopSynth]);

  useEffect(() => {
    return () => {
      const engine = engineRef.current;
      if (!engine) return;
      if (engine.timer !== null) window.clearInterval(engine.timer);
      engine.timer = null;
      void engine.ctx.close();
      engineRef.current = null;
    };
  }, []);

  const openEnvelope = () => {
    if (phase !== 'closed') return;
    unlockedRef.current = true;
    if (music.enabled && music.startAfterUnlock) {
      if (!synthRef.current && !engineRef.current) {
        engineRef.current = createEngine(music.volume);
      }
      void engineRef.current?.ctx.resume();
      startSound();
    }
    setPhase('opening');
  };

  const toggleSound = () => {
    if (playing) stopSound();
    else startSound();
  };

  const onTrackError = () => {
    if (synthRef.current) return;
    synthRef.current = true;
    setSynthMode(true);
    if (unlockedRef.current) startSynth();
  };

  const opening = phase === 'opening';
  const veilGone = phase === 'open';

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {children}

      {music.enabled && !synthMode && music.url ? (
        <audio
          ref={audioRef}
          src={music.url}
          loop
          preload="auto"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={onTrackError}
        />
      ) : null}

      {showControl ? (
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={playing}
          aria-label={playing ? 'Выключить музыку' : 'Включить музыку'}
          className={`fixed top-[4.25rem] right-3 z-40 flex items-center gap-2 rounded-full pl-3 pr-3.5 h-11 backdrop-blur-xl shadow-xl border transition-transform active:scale-95 hover:scale-105 ${theme.sheet}`}
        >
          {playing ? (
            <span className={`absolute inset-0 rounded-full ${theme.accentSoft} zovi-env-pulse`} aria-hidden="true" />
          ) : null}
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" className="relative z-10 shrink-0" aria-hidden="true">
            <path d="M9 18V5l11-2v13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            <ellipse cx="6.5" cy="18" rx="2.6" ry="2.2" stroke="currentColor" strokeWidth="1.7" />
            <ellipse cx="17.5" cy="16" rx="2.6" ry="2.2" stroke="currentColor" strokeWidth="1.7" />
            {!playing ? (
              <path d="M3 3l18 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            ) : null}
          </svg>
          <span className="relative z-10 text-[10px] font-semibold uppercase tracking-[0.18em]">
            {playing ? 'Музыка' : 'Тихо'}
          </span>
          {playing ? (
            <span className="relative z-10 flex items-end gap-[2px] h-3" aria-hidden="true">
              <span className="zovi-note-wave w-[2px] h-2 bg-current rounded-full" style={{ animationDelay: '0ms' }} />
              <span className="zovi-note-wave w-[2px] h-3 bg-current rounded-full" style={{ animationDelay: '180ms' }} />
              <span className="zovi-note-wave w-[2px] h-1.5 bg-current rounded-full" style={{ animationDelay: '360ms' }} />
            </span>
          ) : null}
        </button>
      ) : null}

      {envelopeEnabled && !veilGone ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Открыть приглашение"
          className={`fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 ${theme.page} zovi-env-veil`}
          style={{
            opacity: opening ? 0 : 1,
            transform: opening ? 'scale(1.06)' : 'none',
            pointerEvents: opening ? 'none' : 'auto',
          }}
        >
          <div
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
            style={{
              backgroundImage:
                'radial-gradient(60% 45% at 50% 30%, rgba(255,255,255,0.10), transparent 70%), radial-gradient(70% 50% at 50% 100%, rgba(0,0,0,0.28), transparent 70%)',
            }}
          />

          {SPARKS.map((spark, index) => (
            <Spark
              key={index}
              size={spark.size}
              className={`zovi-env-spark absolute ${theme.muted}`}
              style={{ top: spark.top, left: spark.left, animationDelay: spark.delay }}
            />
          ))}

          <button
            type="button"
            onClick={openEnvelope}
            className="relative zovi-env-float focus:outline-none"
            style={{ perspective: '900px' }}
            aria-label="Открыть конверт"
          >
            <div
              className="relative w-[min(84vw,330px)] aspect-[1.5/1] rounded-xl shadow-2xl overflow-hidden"
              style={{
                background: 'linear-gradient(150deg, rgba(255,255,255,0.16), rgba(0,0,0,0.22))',
                border: '1px solid rgba(255,255,255,0.22)',
              }}
            >
              <div
                className="zovi-env-letter absolute left-[7%] right-[7%] top-[10%] bottom-[14%] rounded-md"
                style={{
                  background: 'linear-gradient(180deg,#fdfbf7,#f2ece2)',
                  transform: opening ? 'translateY(-42%)' : 'none',
                  opacity: opening ? 1 : 0.96,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                }}
              >
                <span
                  className="absolute inset-[7px] rounded-sm"
                  style={{ border: '1px solid rgba(120,102,84,0.22)' }}
                  aria-hidden="true"
                />
                <span
                  className="absolute inset-[11px] rounded-sm"
                  style={{ border: '1px solid rgba(120,102,84,0.12)' }}
                  aria-hidden="true"
                />
              </div>

              <div
                className="absolute inset-x-0 bottom-0 h-[62%]"
                style={{
                  background: 'linear-gradient(180deg, rgba(255,255,255,0.10), rgba(0,0,0,0.30))',
                  clipPath: 'polygon(0 22%, 50% 0, 100% 22%, 100% 100%, 0 100%)',
                }}
                aria-hidden="true"
              />

              <div
                className="zovi-env-flap absolute inset-x-0 top-0 h-[64%]"
                style={{ transform: opening ? 'rotateX(-178deg)' : 'rotateX(0deg)' }}
                aria-hidden="true"
              >
                <svg
                  className="absolute inset-0 w-full h-full"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  fill="none"
                >
                  <defs>
                    <linearGradient id="zoviFlap" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgba(255,255,255,0.26)" />
                      <stop offset="100%" stopColor="rgba(0,0,0,0.20)" />
                    </linearGradient>
                  </defs>
                  <polygon points="0,0 100,0 50,100" fill="url(#zoviFlap)" />
                  <polyline
                    points="0,0 50,100 100,0"
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth="0.8"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>

                <div
                  className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2"
                  style={{ top: SEAL_TOP }}
                >
                  <span
                    className="zovi-seal-glow absolute -inset-2 rounded-full"
                    style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.30), transparent 70%)' }}
                    aria-hidden="true"
                  />
                  <span
                    className="relative flex items-center justify-center rounded-full"
                    style={{
                      width: SEAL_SIZE,
                      height: SEAL_SIZE,
                      background:
                        'radial-gradient(circle at 32% 26%, #5b4750 0%, #2c2027 58%, #171015 100%)',
                      border: '1px solid rgba(255,255,255,0.30)',
                      boxShadow:
                        '0 10px 24px rgba(0,0,0,0.45), inset 0 2px 6px rgba(255,255,255,0.18), inset 0 -6px 12px rgba(0,0,0,0.45)',
                    }}
                  >
                    <span
                      className="absolute rounded-full"
                      style={{ inset: '9%', border: '1px solid rgba(255,255,255,0.16)' }}
                      aria-hidden="true"
                    />
                    <span
                      className="absolute rounded-full"
                      style={{
                        top: '14%',
                        left: '20%',
                        width: '26%',
                        height: '18%',
                        background: 'linear-gradient(180deg, rgba(255,255,255,0.34), transparent)',
                        filter: 'blur(2px)',
                      }}
                      aria-hidden="true"
                    />
                    <span
                      className="relative text-white leading-none"
                      style={{
                        fontFamily: SCRIPT_FONT,
                        fontSize: SEAL_TEXT,
                        textShadow: '0 2px 4px rgba(0,0,0,0.55)',
                      }}
                    >
                      {monogram}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </button>

          <p
            className={`relative mt-8 text-3xl leading-none text-center ${theme.muted}`}
            style={{ fontFamily: SCRIPT_FONT }}
          >
            {caption}
          </p>
          <span className={`relative mt-4 ${theme.muted}`} aria-hidden="true">
            <Spark size={13} className="zovi-env-spark" />
          </span>
        </div>
      ) : null}
    </>
  );
}