'use client';

import { PALETTES, resolvePalette, type Palette } from '../../lib/palettes';

/**
 * Palette chooser for the event. Applies on click so the whole editor and the
 * preview repaint immediately. All copy takes its colour from the active
 * palette, so it stays readable on dark themes too.
 *
 * Subscription palettes are marked but selectable: billing is not wired yet,
 * and a locked swatch would be a dead control.
 */
export interface PalettePickerProps {
  value: string;
  onChange: (id: string) => void;
}

const FREE = PALETTES.filter((item) => item.tier === 'free');
const PAID = PALETTES.filter((item) => item.tier === 'subscription');

function names(list: readonly Palette[]): string {
  return list.map((item) => item.label).join(', ');
}

export default function PalettePicker({ value, onChange }: PalettePickerProps) {
  const current = resolvePalette(value);
  const dark = current.dark;

  const ink = dark ? 'text-white' : 'text-stone-900';
  const muted = dark ? 'text-white/75' : 'text-stone-600';
  const soft = dark ? 'text-white/60' : 'text-stone-500';
  const tile = dark
    ? 'bg-white/10 border-white/15 hover:bg-white/15 hover:border-white/30'
    : 'bg-white/80 border-black/5 hover:bg-white hover:border-black/10';
  const tileActive = dark
    ? 'bg-white/20 border-white/70 ring-2 ring-white/40'
    : 'bg-white border-stone-900/30 ring-2 ring-stone-900/15';
  const chip = dark ? 'bg-white/15 text-white' : 'bg-stone-900/5 text-stone-800';
  const freeBadge = dark ? 'bg-emerald-400/25 text-emerald-200' : 'bg-emerald-100 text-emerald-700';
  const paidBadge = dark ? 'bg-amber-400/25 text-amber-200' : 'bg-amber-100 text-amber-800';
  const rule = dark ? 'bg-white/15' : 'bg-black/5';

  const group = (title: string, list: readonly Palette[], badge: string) => (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <span className={`text-[10px] font-bold uppercase tracking-[0.18em] ${soft}`}>{title}</span>
        <span className={`h-px flex-1 ${rule}`} />
        <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${badge}`}>
          {list.length}
        </span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
        {list.map((palette) => {
          const active = current.id === palette.id;
          const resolved = resolvePalette(palette.id);
          return (
            <button
              key={palette.id}
              type="button"
              onClick={() => onChange(palette.id)}
              aria-pressed={active}
              className={`relative rounded-2xl border p-2 text-left transition active:scale-95 ${
                active ? tileActive : tile
              }`}
            >
              <span
                className="block h-12 w-full rounded-xl border border-black/10 overflow-hidden relative"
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
                <span className={`flex-1 min-w-0 truncate text-[11px] font-bold ${ink}`}>
                  {palette.label}
                </span>
                {active ? <span className={`shrink-0 text-[10px] ${ink}`}>✓</span> : null}
              </span>

              <span
                className={`mt-0.5 inline-block rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                  palette.tier === 'free' ? freeBadge : paidBadge
                }`}
              >
                {palette.tier === 'free' ? 'бесплатно' : 'подписка'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="w-full">
      <div className="flex items-end justify-between gap-3 mb-4">
        <div className="min-w-0">
          <p className={`text-sm font-bold ${ink}`}>Оформление приглашения</p>
          <p className={`text-xs mt-0.5 ${muted}`}>
            Гость увидит этот фон, конверт и цвет печати
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${chip}`}>
          {current.label}
        </span>
      </div>

      <div className="flex flex-col gap-4">
        {group('Бесплатно', FREE, freeBadge)}
        {group('По подписке', PAID, paidBadge)}
      </div>

      <p className={`mt-4 text-[11px] leading-relaxed ${muted}`}>
        Бесплатно: {names(FREE)}. По подписке: {names(PAID)}. Сейчас открыты все —
        тарифы подключим позже.
      </p>
    </div>
  );
}
