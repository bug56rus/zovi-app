'use client';

import { useState } from 'react';
import {
  TIMING_ICON_GROUPS,
  TimingIcon,
  groupForIcon,
  timingIconLabel,
} from '../invite/TimingIcons';

/**
 * Editor for the "Программа дня" block.
 * Icons are picked from thematic sets; the same shapes render for the guest.
 * IDs are generated in handlers only, never during render, and avoid
 * crypto.randomUUID because the app is tested over plain http on a LAN IP.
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

let sequence = 0;

function nextId(): string {
  sequence += 1;
  return `t-${Date.now().toString(36)}-${sequence}`;
}

export default function TimingEditor({ items, onChange }: TimingEditorProps) {
  const [openNote, setOpenNote] = useState<string | null>(null);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [groupId, setGroupId] = useState<string>('wedding');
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
    const row: TimingRow = { id: nextId(), time: '', title: '', note: '', iconKey: 'gathering' };
    onChange([...rows, row]);
    setPickerFor(row.id);
    setGroupId(groupForIcon(row.iconKey));
  };

  const openPicker = (row: TimingRow) => {
    if (pickerFor === row.id) {
      setPickerFor(null);
      return;
    }
    setPickerFor(row.id);
    setGroupId(groupForIcon(row.iconKey));
  };

  const group = TIMING_ICON_GROUPS.find((item) => item.id === groupId) ?? TIMING_ICON_GROUPS[0];

  return (
    <div className="w-full">
      <div className="flex items-end justify-between mb-4 gap-3">
        <div>
          <h3 className="text-base font-bold text-indigo-900">Программа дня</h3>
          <p className="text-xs text-indigo-700/70 mt-0.5">
            Порядок в списке — порядок у гостя. Иконку выбирайте кнопкой слева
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
          {rows.map((row, index) => {
            const picking = pickerFor === row.id;
            return (
              <li
                key={row.id}
                className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openPicker(row)}
                    aria-label={`Иконка: ${timingIconLabel(row.iconKey)}`}
                    aria-expanded={picking}
                    title={timingIconLabel(row.iconKey)}
                    className={`shrink-0 w-11 h-11 rounded-xl border flex items-center justify-center transition active:scale-95 ${
                      picking
                        ? 'border-indigo-500 bg-indigo-600 text-white shadow'
                        : 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                    }`}
                  >
                    <TimingIcon iconKey={row.iconKey} size={23} />
                  </button>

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

                {picking ? (
                  <div className="mt-3 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-3">
                    <div className="flex gap-1.5 overflow-x-auto pb-2 -mx-1 px-1">
                      {TIMING_ICON_GROUPS.map((item) => {
                        const active = item.id === group.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setGroupId(item.id)}
                            className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition active:scale-95 ${
                              active
                                ? 'bg-indigo-600 text-white shadow'
                                : 'bg-white border border-indigo-100 text-indigo-700 hover:bg-indigo-50'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>

                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-indigo-700/60">
                      {group.note}
                    </p>

                    <div className="grid grid-cols-5 gap-2">
                      {group.keys.map((key) => {
                        const active = row.iconKey === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              update(index, { iconKey: key });
                              setPickerFor(null);
                            }}
                            title={timingIconLabel(key)}
                            aria-pressed={active}
                            className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2 transition active:scale-95 ${
                              active
                                ? 'border-indigo-500 bg-white text-indigo-700 shadow'
                                : 'border-transparent bg-white/70 text-indigo-600 hover:border-indigo-200 hover:bg-white'
                            }`}
                          >
                            <TimingIcon iconKey={key} size={23} />
                            <span className="text-[9px] font-semibold leading-tight text-center">
                              {timingIconLabel(key)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <div className="mt-3 flex items-center gap-3">
                  <span className="text-[11px] font-semibold text-indigo-700/70">
                    {timingIconLabel(row.iconKey)}
                  </span>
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
            );
          })}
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
