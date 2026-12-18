'use client';

import { useEffect, useRef, useState } from 'react';
import { DEFAULT_TRACK_LABEL, DEFAULT_TRACK_URL } from '../../lib/audio';

/**
 * Редактор звука. Пустая ссылка означает трек по умолчанию из public/audio.
 * Кнопка «Прослушать» проверяет, что файл реально отдаётся сервером.
 */
export interface MusicSettings {
  enabled: boolean;
  customUrl: string;
  volume: number;
  startAfterUnlock: boolean;
}

export interface MusicEditorProps {
  value: MusicSettings;
  onChange: (value: MusicSettings) => void;
}

export default function MusicEditor({ value, onChange }: MusicEditorProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [problem, setProblem] = useState('');

  const custom = value.customUrl.trim();
  const effective = custom || DEFAULT_TRACK_URL;
  const usingDefault = custom.length === 0;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    setPlaying(false);
    setProblem('');
  }, [effective]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = Math.min(1, Math.max(0, value.volume / 100));
  }, [value.volume]);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    setProblem('');
    audio.volume = Math.min(1, Math.max(0, value.volume / 100));
    try {
      await audio.play();
      setPlaying(true);
    } catch {
      setProblem('Браузер не запустил звук. Нажми ещё раз.');
    }
  };

  return (
    <div className="w-full">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-stone-900">Музыка приглашения</h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Запускается, когда гость открывает конверт
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={value.enabled}
          aria-label="Музыка"
          onClick={() => onChange({ ...value, enabled: !value.enabled })}
          className={`shrink-0 relative w-12 h-7 rounded-full transition active:scale-95 ${
            value.enabled ? 'bg-stone-900' : 'bg-stone-300'
          }`}
        >
          <span
            className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${
              value.enabled ? 'left-[22px]' : 'left-0.5'
            }`}
          />
        </button>
      </div>

      <audio
        ref={audioRef}
        src={effective}
        loop
        preload="none"
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setProblem(
            usingDefault
              ? 'Файл не найден. Положи mp3 в apps/web/public/audio/default.mp3'
              : 'Ссылка не отдаёт звук. Проверь адрес и формат mp3',
          );
        }}
      />

      <div className={`flex flex-col gap-4 ${value.enabled ? '' : 'opacity-45 pointer-events-none'}`}>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onChange({ ...value, customUrl: '' })}
            aria-pressed={usingDefault}
            className={`rounded-full px-3.5 py-2 text-[11px] font-bold border transition active:scale-95 ${
              usingDefault
                ? 'bg-stone-900 text-white border-stone-900 shadow'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            🎵 {DEFAULT_TRACK_LABEL} · по умолчанию
          </button>
          <button
            type="button"
            onClick={toggle}
            className="rounded-full px-3.5 py-2 text-[11px] font-bold border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 active:scale-95 transition"
          >
            {playing ? '⏸ Стоп' : '▶ Прослушать'}
          </button>
        </div>

        {problem ? (
          <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-medium text-amber-800">
            {problem}
          </p>
        ) : null}

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-semibold text-stone-900">Громкость</label>
            <span className="text-[11px] font-bold text-stone-500 tabular-nums">{value.volume}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={value.volume}
            onChange={(event) => onChange({ ...value, volume: Number(event.target.value) })}
            className="w-full accent-stone-900"
          />
        </div>

        <label className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-3 py-2.5">
          <span className="text-[11px] font-semibold text-stone-900">
            Включать сразу после открытия конверта
          </span>
          <input
            type="checkbox"
            checked={value.startAfterUnlock}
            onChange={(event) => onChange({ ...value, startAfterUnlock: event.target.checked })}
            className="h-4 w-4 accent-stone-900"
          />
        </label>

        <div>
          <label className="block text-[11px] font-semibold text-stone-900 mb-1">
            Своя ссылка на mp3
          </label>
          <input
            type="url"
            value={value.customUrl}
            placeholder="Пусто — играет наш трек"
            onChange={(event) => onChange({ ...value, customUrl: event.target.value })}
            className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-400"
          />
          <p className="mt-1 text-[10px] text-stone-500">
            Сейчас играет: <span className="font-mono">{effective}</span>
          </p>
        </div>
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-stone-500">
        Гость может выключить звук кнопкой в правом верхнем углу. Если файл недоступен,
        приглашение тихо перейдёт на встроенную мелодию.
      </p>
    </div>
  );
}
