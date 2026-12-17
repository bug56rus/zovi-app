'use client';

import { useState } from 'react';
import { COVER_CATEGORIES, coverCategoryOf } from '../lib/covers';

/**
 * Галерея готовых открыток. Надпись уже внутри картинки, поэтому поверх
 * ничего не рисуется и позиционировать текст не нужно. Выбранная открытка
 * уходит и в превью ссылки в мессенджере, и в миниатюру панели.
 */
export interface CoverPickerProps {
  value: string;
  onChange: (url: string) => void;
}

export default function CoverPicker({ value, onChange }: CoverPickerProps) {
  const current = coverCategoryOf(value);
  const [tab, setTab] = useState<string>(current?.id ?? COVER_CATEGORIES[0].id);
  const category = COVER_CATEGORIES.find((c) => c.id === tab) ?? COVER_CATEGORIES[0];

  return (
    <div className="w-full rounded-2xl border border-black/5 bg-white/85 p-4 text-stone-900">
      <div className="flex items-end justify-between gap-3 mb-3">
        <div className="min-w-0">
          <p className="text-sm font-bold">Готовая открытка</p>
          <p className="text-xs text-stone-500 mt-0.5">
            Надпись уже в картинке. Она же — превью ссылки в мессенджере
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold text-stone-700">
          {category.covers.length}
        </span>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-2 -mx-1 px-1" style={{ scrollbarWidth: 'thin' }}>
        {COVER_CATEGORIES.map((c) => {
          const active = c.id === category.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setTab(c.id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition active:scale-95 ${
                active
                  ? 'bg-stone-900 text-white shadow'
                  : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-50'
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
        {category.caption}
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {category.covers.map((url) => {
          const active = url === value;
          return (
            <button
              key={url}
              type="button"
              onClick={() => onChange(url)}
              aria-pressed={active}
              className={`group relative aspect-square overflow-hidden rounded-xl border transition active:scale-95 ${
                active
                  ? 'border-stone-900 ring-2 ring-stone-900/25 shadow-lg'
                  : 'border-stone-200 hover:border-stone-400 hover:shadow'
              }`}
            >
              <img src={url} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
              {active ? (
                <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-stone-900 text-[11px] font-bold text-white shadow">
                  ✓
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
