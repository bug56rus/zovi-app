'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Видео-конверт на весь экран телефона. Ролик часто снят как макет телефона
 * с чёрными полями — они уводятся за кадр масштабом. Никакой рамки-безеля:
 * кружево занимает весь экран, подпись тёмная по светлому.
 * Точная подгонка кадра: ?tune=1 показывает ползунок, значение запоминается.
 */
export interface VideoEnvelopeProps {
  src: string;
  poster?: string | null;
  caption: string;
  playing: boolean;
  muted: boolean;
  onTap: () => void;
  onEnded: () => void;
  onError: (reason: string) => void;
}

const SCRIPT = 'var(--font-great-vibes)';
const ZOOM_KEY = 'zovi_video_zoom';
const DEFAULT_ZOOM = 1.5;

const CSS = `
  @keyframes zovi-ve-hint { 0%,100% { opacity: .5; transform: translateY(0); } 50% { opacity: 1; transform: translateY(5px); } }
  .zovi-ve-hint { animation: zovi-ve-hint 2.6s ease-in-out infinite; }
  @keyframes zovi-ve-ring { 0% { transform: scale(.85); opacity: .65; } 100% { transform: scale(1.75); opacity: 0; } }
  .zovi-ve-ring { animation: zovi-ve-ring 2.4s ease-out infinite; }
  .zovi-ve-fade { transition: opacity .5s ease, transform .6s cubic-bezier(.16,1,.3,1); }
  .zovi-ve-video { transition: transform .45s cubic-bezier(.16,1,.3,1); transform-origin: 50% 50%; }
  .zovi-ve-hit:hover .zovi-ve-video { transform: scale(var(--zovi-zoom-hover)); }
  .zovi-ve-hit:focus-visible { outline: 3px solid rgba(160,120,110,.9); outline-offset: -8px; }
  .zovi-ve-tune { scrollbar-width: thin; scrollbar-color: #c9a9a0 rgba(90,60,55,.2); }
  @media (prefers-reduced-motion: reduce) {
    .zovi-ve-hint, .zovi-ve-ring { animation: none; }
    .zovi-ve-fade, .zovi-ve-video { transition: none; }
  }
`;

export default function VideoEnvelope({ src, poster, caption, playing, muted, onTap, onEnded, onError }: VideoEnvelopeProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [finished, setFinished] = useState(false);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [tuning, setTuning] = useState(false);
  const endTimer = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const fromUrl = Number(params.get('zoom'));
    const stored = Number(window.localStorage.getItem(ZOOM_KEY));
    if (Number.isFinite(fromUrl) && fromUrl >= 1) setZoom(Math.min(2.4, fromUrl));
    else if (Number.isFinite(stored) && stored >= 1) setZoom(Math.min(2.4, stored));
    setTuning(params.get('tune') === '1');
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (video) video.muted = muted;
  }, [muted]);

  useEffect(() => {
    if (!playing) return;
    const video = videoRef.current;
    if (!video) return;
    video.muted = muted;
    const promise = video.play();
    if (promise && typeof promise.catch === 'function') promise.catch(() => onError('Браузер не дал запустить ролик'));
  }, [playing, muted, onError]);

  useEffect(() => () => { if (endTimer.current !== null) window.clearTimeout(endTimer.current); }, []);

  const handleEnd = () => {
    setFinished(true);
    endTimer.current = window.setTimeout(onEnded, 400);
  };

  const applyZoom = (value: number) => {
    setZoom(value);
    if (typeof window !== 'undefined') window.localStorage.setItem(ZOOM_KEY, String(value));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Откройте приглашение"
      className="zovi-ve-fade fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#f4e6df] sm:px-6"
      style={{ opacity: finished ? 0 : 1, transform: finished ? 'scale(1.04)' : 'none' }}
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className="absolute inset-0 hidden sm:block" style={{ background: 'linear-gradient(168deg,#f7ece6 0%,#e6d1c8 55%,#d5b9b0 100%)' }} aria-hidden="true" />
      <div className="absolute inset-0 hidden bg-black/25 sm:block" aria-hidden="true" />

      <div className="relative h-[100dvh] w-full sm:h-[min(94vh,940px)] sm:w-auto sm:max-w-[440px] sm:aspect-[9/16]">
        <div
          className="relative h-full w-full overflow-hidden bg-[#f6ece6] shadow-[0_30px_80px_rgba(70,45,38,.45)] sm:rounded-[22px]"
          style={{ ['--zovi-zoom-hover' as string]: `${(zoom * 1.02).toFixed(3)}` } as React.CSSProperties}
        >
          <video
            ref={videoRef}
            src={`${src}#t=0.1`}
            poster={poster ?? undefined}
            playsInline
            muted={muted}
            preload="auto"
            onEnded={handleEnd}
            onError={() => onError('Файл не декодируется браузером')}
            className="zovi-ve-video absolute inset-0 h-full w-full object-cover"
            style={{ transform: `scale(${zoom})` }}
          />

          {!playing ? (
            <>
              <div className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(255,250,246,.92) 0%, rgba(255,250,246,.55) 16%, rgba(255,250,246,0) 34%)' }} aria-hidden="true" />
              <button
                type="button"
                onClick={onTap}
                autoFocus
                aria-label="Открыть конверт с приглашением"
                className="zovi-ve-hit absolute inset-0 h-full w-full cursor-pointer border-0 bg-transparent"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-8 flex flex-col items-center gap-2.5 px-6">
                <span className="relative flex h-12 w-12 items-center justify-center">
                  <span className="zovi-ve-ring absolute inset-0 rounded-full border border-[#c9a9a0]" aria-hidden="true" />
                  <span className="relative flex h-12 w-12 items-center justify-center rounded-full border border-[#d8bdb4] bg-white/80 text-base text-[#8a625a] shadow-md backdrop-blur-sm" aria-hidden="true">▶</span>
                </span>
                <p
                  className="text-center text-3xl leading-tight text-[#7d554e] sm:text-4xl"
                  style={{ fontFamily: SCRIPT, textShadow: '0 1px 0 rgba(255,255,255,.9), 0 2px 12px rgba(255,255,255,.8)' }}
                >
                  {caption}
                </p>
                <span className="zovi-ve-hint text-sm text-[#a9827a]" aria-hidden="true">☝</span>
              </div>
            </>
          ) : null}
        </div>
      </div>

      {tuning && !playing ? (
        <div className="zovi-ve-tune fixed bottom-4 left-1/2 z-[70] w-[min(92vw,340px)] -translate-x-1/2 rounded-2xl border border-[#e0c8bf] bg-white/95 px-4 py-3 shadow-xl backdrop-blur">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#7d554e]">
            <span>Кадрирование ролика</span>
            <span className="tabular-nums">{zoom.toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min={1}
            max={2.4}
            step={0.02}
            value={zoom}
            onChange={(event) => applyZoom(Number(event.target.value))}
            className="mt-2 w-full accent-[#a9827a]"
            aria-label="Масштаб кадра"
          />
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => applyZoom(DEFAULT_ZOOM)}
              className="flex-1 rounded-full border border-[#e0c8bf] px-3 py-1.5 text-[11px] font-bold text-[#7d554e] transition active:scale-95">
              Сбросить
            </button>
            <button type="button" onClick={() => setTuning(false)}
              className="flex-1 rounded-full bg-[#8a625a] px-3 py-1.5 text-[11px] font-bold text-white transition active:scale-95">
              Готово
            </button>
          </div>
          <p className="mt-1.5 text-[10px] leading-snug text-[#a9827a]">Значение запоминается на этом устройстве.</p>
        </div>
      ) : null}
    </div>
  );
}
