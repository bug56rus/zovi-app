'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';

/**
 * Envelope unlock + music, the two things that must share one user gesture.
 * iOS Safari rejects audio.play() outside a gesture, so play() is called
 * synchronously inside the tap handler — never inside a timeout.
 */

const SCRIPT_FONT = 'var(--font-great-vibes)';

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

const CSS = `
  @keyframes zovi-env-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
  .zovi-env-float { animation: zovi-env-float 4.5s ease-in-out infinite; }
  @keyframes zovi-env-twinkle { 0%,100% { opacity: .15; transform: scale(.7); } 50% { opacity: .9; transform: scale(1.2); } }
  .zovi-env-spark { animation: zovi-env-twinkle 3s ease-in-out infinite; }
  @keyframes zovi-env-pulse { 0%,100% { transform: scale(1); opacity: .55; } 50% { transform: scale(1.35); opacity: 0; } }
  .zovi-env-pulse { animation: zovi-env-pulse 2.4s ease-out infinite; }
  .zovi-env-flap { transform-origin: top center; transition: transform .75s cubic-bezier(.6,.05,.28,1); backface-visibility: hidden; }
  .zovi-env-letter { transition: transform .8s cubic-bezier(.22,1,.36,1) .28s, opacity .5s ease .28s; }
  .zovi-env-veil { transition: opacity .5s ease, transform .6s cubic-bezier(.22,1,.36,1); }
  @keyframes zovi-note-wave { 0%,100% { opacity: .35; } 50% { opacity: 1; } }
  .zovi-note-wave { animation: zovi-note-wave 1.4s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) {
    .zovi-env-float, .zovi-env-spark, .zovi-env-pulse, .zovi-note-wave { animation: none; }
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
  const [broken, setBroken] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const musicAvailable = music.enabled && music.url.length > 0;
  const showMusic = musicAvailable && phase === 'open';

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

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = Math.min(1, Math.max(0, music.volume / 100));
  }, [music.volume, showMusic]);

  const startAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !musicAvailable) return;
    audio.volume = Math.min(1, Math.max(0, music.volume / 100));
    const attempt = audio.play();
    if (attempt && typeof attempt.catch === 'function') {
      attempt.catch(() => setBroken(true));
    }
  }, [musicAvailable, music.volume]);

  const openEnvelope = () => {
    if (phase !== 'closed') return;
    if (music.startAfterUnlock) startAudio();
    setPhase('opening');
  };

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      setBroken(false);
      startAudio();
    } else {
      audio.pause();
    }
  };

  const opening = phase === 'opening';
  const veilGone = phase === 'open';

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {children}

      {musicAvailable ? (
        <audio
          ref={audioRef}
          src={music.url}
          loop
          preload="none"
          onPlay={() => { setPlaying(true); setBroken(false); }}
          onPause={() => setPlaying(false)}
          onError={() => { setBroken(true); setPlaying(false); }}
        />
      ) : null}

      {showMusic ? (
        <button
          type="button"
          onClick={toggleMusic}
          aria-pressed={playing}
          aria-label={playing ? 'Выключить музыку' : 'Включить музыку'}
          title={broken ? 'Не удалось загрузить трек' : playing ? 'Музыка играет' : 'Музыка выключена'}
          className={`fixed bottom-5 right-4 z-40 w-12 h-12 rounded-full flex items-center justify-center backdrop-blur-xl shadow-xl border transition-transform active:scale-90 hover:scale-105 ${theme.sheet}`}
        >
          {playing ? (
            <span className={`absolute inset-0 rounded-full ${theme.accentSoft} zovi-env-pulse`} aria-hidden="true" />
          ) : null}
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="relative z-10" aria-hidden="true">
            <path d="M9 18V5l11-2v13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            <ellipse cx="6.5" cy="18" rx="2.6" ry="2.2" stroke="currentColor" strokeWidth="1.7" />
            <ellipse cx="17.5" cy="16" rx="2.6" ry="2.2" stroke="currentColor" strokeWidth="1.7" />
            {playing ? (
              <g className="zovi-note-wave" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <path d="M21.5 7.5c1.2 1 1.2 3 0 4" />
              </g>
            ) : (
              <path d="M3 3l18 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            )}
          </svg>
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
                <div className="h-full flex flex-col items-center justify-center gap-1 px-4">
                  <span className="text-[10px] uppercase tracking-[0.35em] text-neutral-400">
                    приглашение
                  </span>
                  <span
                    className="text-4xl leading-none text-neutral-800"
                    style={{ fontFamily: SCRIPT_FONT }}
                  >
                    {monogram}
                  </span>
                </div>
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
                style={{
                  transform: opening ? 'rotateX(-178deg)' : 'rotateX(0deg)',
                  background: 'linear-gradient(180deg, rgba(255,255,255,0.22), rgba(0,0,0,0.16))',
                  clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                }}
                aria-hidden="true"
              >
                <div className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2">
                  <span
                    className="flex items-center justify-center w-16 h-16 rounded-full shadow-lg"
                    style={{
                      background: 'radial-gradient(circle at 35% 30%, rgba(255,255,255,0.45), rgba(0,0,0,0.35))',
                      border: '1px solid rgba(255,255,255,0.35)',
                    }}
                  >
                    <span
                      className="text-2xl leading-none"
                      style={{ fontFamily: SCRIPT_FONT }}
                    >
                      {monogram}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </button>

          <p className={`relative mt-9 text-[11px] uppercase tracking-[0.32em] text-center ${theme.muted}`}>
            {caption}
          </p>
          <span className={`relative mt-3 ${theme.muted}`} aria-hidden="true">
            <Spark size={13} className="zovi-env-spark" />
          </span>
        </div>
      ) : null}
    </>
  );
}