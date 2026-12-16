'use client';

/**
 * Soundtrack settings for the invitation.
 *
 * The built-in score is synthesised in the browser, so an empty URL is a valid
 * complete state, not a missing asset. A custom https track overrides it and
 * falls back to the score if it fails to load.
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

const PRESETS: readonly { label: string; value: number }[] = [
  { label: 'Тихо', value: 25 },
  { label: 'Средне', value: 45 },
  { label: 'Громко', value: 70 },
];

const CSS = `
  @keyframes zovi-eq { 0%,100% { transform: scaleY(.35); } 50% { transform: scaleY(1); } }
  .zovi-eq-bar { transform-origin: bottom; animation: zovi-eq 1.1s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) { .zovi-eq-bar { animation: none; transform: scaleY(.8); } }
`;

function urlState(url: string): 'empty' | 'ok' | 'bad' {
  const trimmed = url.trim();
  if (!trimmed) return 'empty';
  try {
    return new URL(trimmed).protocol === 'https:' ? 'ok' : 'bad';
  } catch {
    return 'bad';
  }
}

export default function MusicEditor({ value, onChange }: MusicEditorProps) {
  const state = urlState(value.customUrl);
  const patch = (changes: Partial<MusicSettings>) => onChange({ ...value, ...changes });

  return (
    <div className="w-full">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-indigo-900">Музыка</h3>
          <p className="text-xs text-indigo-700/70 mt-0.5">
            Нежная мелодия колокольчиков. Файлы не нужны — звук рождается в браузере
          </p>
        </div>

        <div className="shrink-0 flex items-center gap-3">
          {value.enabled ? (
            <span className="flex items-end gap-[3px] h-4 text-indigo-500" aria-hidden="true">
              <span className="zovi-eq-bar w-[3px] h-2 bg-current rounded-full" style={{ animationDelay: '0ms' }} />
              <span className="zovi-eq-bar w-[3px] h-4 bg-current rounded-full" style={{ animationDelay: '160ms' }} />
              <span className="zovi-eq-bar w-[3px] h-2.5 bg-current rounded-full" style={{ animationDelay: '320ms' }} />
              <span className="zovi-eq-bar w-[3px] h-3.5 bg-current rounded-full" style={{ animationDelay: '480ms' }} />
            </span>
          ) : null}

          <button
            type="button"
            role="switch"
            aria-checked={value.enabled}
            aria-label="Музыка"
            onClick={() => patch({ enabled: !value.enabled })}
            className={`relative w-11 h-6 rounded-full transition active:scale-95 ${
              value.enabled ? 'bg-indigo-600' : 'bg-indigo-200/70'
            }`}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                value.enabled ? 'left-[22px]' : 'left-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      <div className={`mt-5 flex flex-col gap-5 transition-opacity ${value.enabled ? '' : 'opacity-45 pointer-events-none'}`}>
        <div>
          <div className="flex items-baseline justify-between mb-2">
            <label htmlFor="music-volume" className="text-xs font-semibold text-indigo-900">
              Громкость
            </label>
            <span className="text-xs font-bold text-indigo-700 tabular-nums">{value.volume}</span>
          </div>
          <input
            id="music-volume"
            type="range"
            min={0}
            max={100}
            step={1}
            value={value.volume}
            onChange={(event) => patch({ volume: Number(event.target.value) })}
            className="w-full accent-indigo-600"
          />
          <div className="mt-2 flex gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => patch({ volume: preset.value })}
                className={`rounded-full border px-3 py-1 text-[11px] font-bold transition active:scale-95 ${
                  value.volume === preset.value
                    ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
                    : 'border-indigo-100 text-indigo-600 hover:bg-indigo-50'
                }`}
              >
                {preset.label} · {preset.value}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={value.startAfterUnlock}
            onChange={(event) => patch({ startAfterUnlock: event.target.checked })}
            className="mt-0.5 w-4 h-4 accent-indigo-600"
          />
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-indigo-900">
              Включать после открытия конверта
            </span>
            <span className="block text-[11px] text-indigo-700/70 mt-0.5">
              iOS разрешает звук только по нажатию гостя. Тап по конверту и есть это нажатие
            </span>
          </span>
        </label>

        <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <label htmlFor="music-url" className="text-xs font-semibold text-indigo-900">
              Своя ссылка на mp3
            </label>
            {state === 'empty' ? (
              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-indigo-600">
                встроенная мелодия
              </span>
            ) : state === 'ok' ? (
              <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                свой трек
              </span>
            ) : (
              <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                нужна https-ссылка
              </span>
            )}
          </div>
          <input
            id="music-url"
            type="url"
            inputMode="url"
            value={value.customUrl}
            placeholder="https://example.com/music.mp3"
            onChange={(event) => patch({ customUrl: event.target.value })}
            className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm text-indigo-900 placeholder:text-indigo-300 focus:outline-none focus:border-indigo-400"
          />
          <p className="mt-2 text-[11px] text-indigo-700/70">
            Оставьте пустым — будет играть встроенная мелодия. Если своя ссылка не откроется,
            приглашение само вернётся к встроенной
          </p>
        </div>
      </div>

      {!value.enabled ? (
        <p className="mt-4 text-[11px] text-indigo-700/60">
          Музыка выключена — гость не увидит кнопку звука
        </p>
      ) : null}
    </div>
  );
}