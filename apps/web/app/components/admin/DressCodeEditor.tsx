'use client';

/** Dress code editor: palette, notes and looks. Mirrors DressCodeContent. */
export interface DressCodeSettings {
  palette: string[];
  womenText: string;
  menText: string;
  womenLooks: string[];
  menLooks: string[];
}

export interface DressCodeEditorProps {
  value: DressCodeSettings;
  onChange: (value: DressCodeSettings) => void;
}

const MAX_COLORS = 10;
const MAX_LOOKS = 8;

const PRESETS: readonly { label: string; palette: string[] }[] = [
  { label: 'Пудра', palette: ['#f3d9dd', '#e8b4bd', '#c98d97', '#8c5f68'] },
  { label: 'Изумруд', palette: ['#d9e8dd', '#8fbfa4', '#3f7d5c', '#1f4634'] },
  { label: 'Бордо', palette: ['#f0dfe2', '#b4525f', '#7a1f2b', '#3d0f16'] },
  { label: 'Шампань', palette: ['#faf3e6', '#e6d3b3', '#c2a878', '#7d6a4a'] },
];

let sequence = 0;
function nextKey(): string {
  sequence += 1;
  return `dc-${Date.now().toString(36)}-${sequence}`;
}

function LookList({
  label,
  items,
  onChange,
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  return (
    <div className="mt-4">
      <p className="text-xs font-semibold text-indigo-900 mb-2">{label}</p>
      <div className="flex flex-col gap-2">
        {items.map((item, index) => (
          <div key={`${index}-${item.length}`} className="flex items-center gap-2">
            <input
              type="text"
              value={item}
              placeholder="Например: платье в пол"
              onChange={(event) =>
                onChange(items.map((row, i) => (i === index ? event.target.value : row)))
              }
              className="flex-1 min-w-0 rounded-xl border border-indigo-200 px-3 py-2 text-sm text-indigo-900 placeholder:text-indigo-300 focus:outline-none focus:border-indigo-400"
            />
            <button
              type="button"
              aria-label="Удалить"
              onClick={() => onChange(items.filter((_, i) => i !== index))}
              className="shrink-0 w-8 h-8 rounded-lg border border-rose-100 text-rose-600 hover:bg-rose-50 active:scale-95 transition"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        disabled={items.length >= MAX_LOOKS}
        onClick={() => onChange([...items, ''])}
        className="mt-2 text-xs font-bold text-indigo-600 hover:text-indigo-800 disabled:opacity-40 transition"
      >
        + добавить образ
      </button>
    </div>
  );
}

export default function DressCodeEditor({ value, onChange }: DressCodeEditorProps) {
  const patch = (changes: Partial<DressCodeSettings>) => onChange({ ...value, ...changes });
  const palette = value.palette;

  return (
    <div className="w-full">
      <div className="flex items-end justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-indigo-900">Дресс-код</h3>
          <p className="text-xs text-indigo-700/70 mt-0.5">
            Палитра раскрасит платья на рейле у гостя
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 tabular-nums">
          {palette.length} / {MAX_COLORS}
        </span>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => patch({ palette: [...preset.palette] })}
            className="flex items-center gap-2 rounded-full border border-indigo-100 bg-white px-3 py-1.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 active:scale-95 transition"
          >
            <span className="flex -space-x-1">
              {preset.palette.map((hex) => (
                <span
                  key={hex}
                  className="w-3.5 h-3.5 rounded-full border border-white"
                  style={{ background: hex }}
                />
              ))}
            </span>
            {preset.label}
          </button>
        ))}
      </div>

      {palette.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-indigo-200 bg-white/60 px-5 py-6 text-center">
          <p className="text-sm text-indigo-900/70">Палитра пуста</p>
          <p className="text-xs text-indigo-700/60 mt-1">Выберите пресет или добавьте свой оттенок</p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {palette.map((hex, index) => (
            <div
              key={`${index}-${hex}`}
              className="flex items-center gap-2 rounded-2xl border border-indigo-100 bg-white p-2 shadow-sm"
            >
              <input
                type="color"
                value={hex}
                aria-label={`Оттенок ${index + 1}`}
                onChange={(event) =>
                  patch({ palette: palette.map((row, i) => (i === index ? event.target.value : row)) })
                }
                className="w-9 h-9 rounded-full cursor-pointer border-0 bg-transparent p-0"
              />
              <span className="text-[10px] font-bold uppercase tabular-nums text-indigo-700">{hex}</span>
              <button
                type="button"
                aria-label="Удалить оттенок"
                onClick={() => patch({ palette: palette.filter((_, i) => i !== index) })}
                className="w-6 h-6 rounded-md text-rose-500 hover:bg-rose-50 active:scale-95 transition"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        disabled={palette.length >= MAX_COLORS}
        onClick={() => patch({ palette: [...palette, '#c9a227'] })}
        className="mt-3 w-full rounded-2xl border-2 border-dashed border-indigo-300 py-2.5 text-sm font-bold text-indigo-700 hover:bg-indigo-50 active:scale-[0.99] disabled:opacity-40 transition"
      >
        + Добавить оттенок
      </button>

      <div className="mt-6 grid gap-5">
        <div>
          <label className="text-xs font-semibold text-indigo-900">Для неё</label>
          <textarea
            value={value.womenText}
            rows={3}
            placeholder="Будем рады видеть вас в оттенках нашей палитры"
            onChange={(event) => patch({ womenText: event.target.value })}
            className="mt-2 w-full rounded-2xl border border-indigo-200 px-3.5 py-3 text-sm text-indigo-900 placeholder:text-indigo-300 focus:outline-none focus:border-indigo-400"
          />
          <LookList
            label="Образы"
            items={value.womenLooks}
            onChange={(womenLooks) => patch({ womenLooks })}
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-indigo-900">Для него</label>
          <textarea
            value={value.menText}
            rows={3}
            placeholder="Костюм тёмных оттенков, галстук по желанию"
            onChange={(event) => patch({ menText: event.target.value })}
            className="mt-2 w-full rounded-2xl border border-indigo-200 px-3.5 py-3 text-sm text-indigo-900 placeholder:text-indigo-300 focus:outline-none focus:border-indigo-400"
          />
          <LookList
            label="Образы"
            items={value.menLooks}
            onChange={(menLooks) => patch({ menLooks })}
          />
        </div>
      </div>

      <p className="mt-4 text-[11px] text-indigo-700/60">
        Пустая секция скрыта у гостя вместе с вкладкой в шапке
      </p>
      <span className="hidden" key={nextKey()} />
    </div>
  );
}