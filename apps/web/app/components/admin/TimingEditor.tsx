'use client';

import { useState } from 'react';

/**
 * Editor for the "Программа дня" block.
 * Mirrors TimingItem from @code/db, declared locally so the web app does not
 * need to transpile the db workspace package.
 *
 * ID generation happens only inside event handlers, never during render:
 * the content model must stay deterministic for SSR.
 * We avoid crypto.randomUUID() because it is unavailable in insecure contexts,
 * and the app is tested over http on a LAN IP.
 */
export interface TimingRow {
  id: string;
  time: string;
  title: string;
  note: string;
  iconKey: string;
}

export interface TimingEditorProps {
  items: TimingRow[];
  onChange: (items: TimingRow[]) => void;
}

const MAX_ROWS = 24;

const ICON_OPTIONS: readonly { key: string; label: string }[] = [
  { key: 'gathering', label: 'Сбор гостей' },
  { key: 'ceremony', label: 'Церемония' },
  { key: 'banquet', label: 'Банкет' },
  { key: 'cake', label: 'Торт' },
  { key: 'dance', label: 'Танцы' },
  { key: 'photo', label: 'Фото' },
  { key: 'music', label: 'Музыка' },
  { key: 'fireworks', label: 'Салют' },
  { key: 'gift', label: 'Подарки' },
  { key: 'finish', label: 'Финал' },
];

let sequence = 0;

function nextId(): string {
  sequence += 1;
  return `t-${Date.now().toString(36)}-${sequence}`;
}

export default function TimingEditor({ items, onChange }: TimingEditorProps) {
  const [openNote, setOpenNote] = useState<string | null>(null);
  const rows = Array.isArray(items) ? items : [];

  const update = (index: number, patch: Partial<TimingRow>) => {
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const remove = (index: number) => {
    onChange(rows.filter((_, i) => i !== index));
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    const swap = next[target];
    next[target] = next[index];
    next[index] = swap;
    onChange(next);
  };

  const add = () => {
    if (rows.length >= MAX_ROWS) return;
    onChange([
      ...rows,
      { id: nextId(), time: '', title: '', note: '', iconKey: 'gathering' },
    ]);
  };

  return (
    <div className="w-full">
      <div className="flex items-end justify-between mb-4 gap-3">
        <div>
          <h3 className="text-lg font-bold text-indigo-900">Программа дня</h3>
          <p className="text-xs text-indigo-700/70 mt-0.5">
            Тайминг показывается гостю вертикальной лентой. Порядок — как в списке.
          </p>
        </div>
        <span className="shrink-0 text-xs font-semibold text-indigo-700/60 tabular-nums">
          {rows.length} / {MAX_ROWS}
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-indigo-200 bg-white/60 px-5 py-8 text-center">
          <p className="text-sm text-indigo-900/70">Пока пусто</p>
          <p className="text-xs text-indigo-700/60 mt-1">
            Добавьте первый пункт — например «18:00 Сбор гостей»
          </p>
        </div>
      ) : (
        <ol className="flex flex-col gap-3">
          {rows.map((row, index) => (
            <li
              key={row.id}
              className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <span className="shrink-0 w-6 h-6 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center justify-center tabular-nums">
                  {index + 1}
                </span>

                <input
                  type="time"
                  value={row.time}
                  onChange={(event) => update(index, { time: event.target.value })}
                  className="w-28 shrink-0 rounded-xl border border-indigo-200 px-2.5 py-2 text-sm font-semibold text-indigo-900 tabular-nums focus:outline-none focus:border-indigo-400"
                />

                <input
                  type="text"
                  value={row.title}
                  placeholder="Название пункта"
                  onChange={(event) => update(index, { title: event.target.value })}
                  className="flex-1 min-w-0 rounded-xl border border-indigo-200 px-3 py-2 text-sm text-indigo-900 placeholder:text-indigo-300 focus:outline-none focus:border-indigo-400"
                />

                <div className="shrink-0 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label="Выше"
                    className="w-8 h-8 rounded-lg border border-indigo-100 text-indigo-700 disabled:opacity-25 hover:bg-indigo-50 active:scale-95 transition"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === rows.length - 1}
                    aria-label="Ниже"
                    className="w-8 h-8 rounded-lg border border-indigo-100 text-indigo-700 disabled:opacity-25 hover:bg-indigo-50 active:scale-95 transition"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    aria-label="Удалить"
                    className="w-8 h-8 rounded-lg border border-rose-100 text-rose-600 hover:bg-rose-50 active:scale-95 transition"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <select
                  value={row.iconKey}
                  onChange={(event) => update(index, { iconKey: event.target.value })}
                  className="rounded-xl border border-indigo-200 px-2.5 py-1.5 text-xs font-medium text-indigo-900 focus:outline-none focus:border-indigo-400"
                >
                  {ICON_OPTIONS.map((option) => (
                    <option key={option.key} value={option.key}>
                      {option.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setOpenNote(openNote === row.id ? null : row.id)}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition"
                >
                  {openNote === row.id ? 'Скрыть заметку' : row.note ? 'Изменить заметку' : '+ заметка'}
                </button>
              </div>

              {openNote === row.id ? (
                <textarea
                  value={row.note}
                  rows={2}
                  placeholder="Например: аперитив и знакомство"
                  onChange={(event) => update(index, { note: event.target.value })}
                  className="mt-2 w-full rounded-xl border border-indigo-200 px-3 py-2 text-sm text-indigo-900 placeholder:text-indigo-300 focus:outline-none focus:border-indigo-400"
                />
              ) : null}
            </li>
          ))}
        </ol>
      )}

      <button
        type="button"
        onClick={add}
        disabled={rows.length >= MAX_ROWS}
        className="mt-4 w-full rounded-2xl border-2 border-dashed border-indigo-300 py-3 text-sm font-bold text-indigo-700 hover:bg-indigo-50 active:scale-[0.99] disabled:opacity-40 transition"
      >
        + Добавить пункт
      </button>
    </div>
  );
}