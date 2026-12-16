'use client';

import { PALETTES, resolvePalette } from '../../lib/palettes';

/**
 * Palette chooser for the event. Applies on click so the preview repaints
 * immediately. Subscription palettes are marked but selectable: billing is not
 * wired yet, and a locked swatch would be a dead control.
 */
export interface PalettePickerProps {
  value: string;
  onChange: (id: string) => void;
}

export default function PalettePicker({ value, onChange }: PalettePickerProps) {
  const current = resolvePalette(value);

  return (
    <div className="w-full">
      <div className="flex items-end justify-between gap-3 mb-3">
        <div className="min-w-0">
          <p className="text-sm font-bold text-indigo-900">Оформление приглашения</p>
          <p className="text-xs text-indigo-700/70 mt-0.5">
            Гость увидит этот фон, конверт и цвет печати
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-700">
          {current.label}
        </span>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
        {PALETTES.map((palette) => {
          const active = current.id === palette.id;
          const resolved = resolvePalette(palette.id);
          return (
            <button
              key={palette.id}
              type="button"
              onClick={() => onChange(palette.id)}
              aria-pressed={active}
              className={`group relative rounded-2xl border p-2 text-left transition active:scale-95 ${
                active
                  ? 'border-indigo-500 ring-2 ring-indigo-200 bg-white shadow'
                  : 'border-indigo-100 bg-white/70 hover:bg-white hover:border-indigo-200'
              }`}
            >
              <span
                className="block h-12 w-full rounded-xl border border-black/5 overflow-hidden relative"
                style={{ backgroundImage: resolved.glowImage, backgroundColor: resolved.scroll[0] }}
              >
                <span
                  className="absolute left-1.5 bottom-1.5 w-5 h-5 rounded-full border border-white/60 shadow"
                  style={{ backgroundImage: resolved.sealImage }}
                />
                <span
                  className="absolute right-1.5 bottom-1.5 h-3 w-8 rounded-full"
                  style={{ backgroundColor: resolved.scroll[2] }}
                />
              </span>

              <span className="mt-1.5 flex items-center gap-1">
                <span className="flex-1 min-w-0 truncate text-[11px] font-bold text-indigo-900">
                  {palette.label}
                </span>
                {active ? <span className="shrink-0 text-[10px] text-indigo-600">✓</span> : null}
              </span>

              <span
                className={`mt-0.5 inline-block rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                  palette.tier === 'free'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {palette.tier === 'free' ? 'бесплатно' : 'подписка'}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-indigo-700/60">
        6 пастелей и детская — бесплатно. Бордо, Изумрудная ночь, Сапфир, Графит и
        Золото — по подписке. Сейчас открыты все, тарифы подключим позже.
      </p>
    </div>
  );
}
