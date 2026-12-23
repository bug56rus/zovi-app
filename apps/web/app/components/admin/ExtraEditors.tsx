'use client';

import { useState } from 'react';
import {
  FORMAT_PRESETS, GIFT_PRESETS, VEHICLES,
  type FormatSettings, type GiftsSettings, type PhotoGroupSettings, type TransferSettings,
} from '../invite/ExtraCards';

/**
 * Редакторы четырёх завершающих блоков. Каждый работает сразу:
 * чипы переключаются, поля пишутся, списки растут и удаляются,
 * пустое состояние подсказывает следующий шаг.
 */
function norm<T>(value: unknown, fallback: T): T {
  if (!value || typeof value !== 'object') return fallback;
  return { ...fallback, ...(value as Partial<T>) };
}

function Label({ children }: { children: React.ReactNode }) {
  return <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-stone-500">{children}</label>;
}

function Field({ label, value, onChange, placeholder, multiline, hint }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean; hint?: string;
}) {
  return (
    <div>
      <Label>{label}</Label>
      {multiline ? (
        <textarea rows={3} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-[14px] leading-relaxed text-stone-900 placeholder:text-stone-300 focus:border-stone-400 focus:outline-none" />
      ) : (
        <input type="text" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-[14px] text-stone-900 placeholder:text-stone-300 focus:border-stone-400 focus:outline-none" />
      )}
      {hint ? <p className="mt-1 text-[11px] text-stone-500">{hint}</p> : null}
    </div>
  );
}

function ChipPicker({ presets, selected, onToggle }: {
  presets: { id: string; label: string; icon: string }[];
  selected: string[];
  onToggle: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {presets.map((preset) => {
        const on = selected.includes(preset.id);
        return (
          <button key={preset.id} type="button" onClick={() => onToggle(preset.id)} aria-pressed={on}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition active:scale-95 ${
              on ? 'border-stone-900 bg-stone-900 text-white shadow' : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
            }`}>
            <span aria-hidden="true">{preset.icon}</span>
            {preset.label}
            {on ? <span aria-hidden="true">✓</span> : null}
          </button>
        );
      })}
    </div>
  );
}

function ListEditor({ label, items, onChange, placeholder }: {
  label: string; items: string[]; onChange: (next: string[]) => void; placeholder: string;
}) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3">
      <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-stone-400">{label}</p>
      <div className="flex flex-col gap-2">
        {items.map((item, index) => (
          <div key={index} className="flex items-center gap-2">
            <input type="text" value={item} placeholder={placeholder}
              onChange={(e) => onChange(items.map((v, i) => (i === index ? e.target.value : v)))}
              className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[12px] text-stone-900 focus:border-stone-400 focus:outline-none" />
            <button type="button" aria-label="Удалить" onClick={() => onChange(items.filter((_, i) => i !== index))}
              className="h-7 w-7 shrink-0 rounded-lg border border-stone-200 bg-white text-stone-500 transition hover:bg-rose-50 hover:text-rose-600 active:scale-95">✕</button>
          </div>
        ))}
        {items.length === 0 ? <p className="text-[11px] text-stone-400">Пока пусто</p> : null}
      </div>
      <button type="button" onClick={() => onChange([...items, ''])}
        className="mt-2 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-700 transition hover:bg-stone-50 active:scale-95">
        + Добавить
      </button>
    </div>
  );
}

function toggle(list_: string[], id: string): string[] {
  return list_.includes(id) ? list_.filter((item) => item !== id) : [...list_, id];
}

export function FormatEditor({ value, onChange }: { value: unknown; onChange: (v: FormatSettings) => void }) {
  const state = norm<FormatSettings>(value, { chips: [], note: '' });
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Label>Метки формата</Label>
        <ChipPicker presets={FORMAT_PRESETS} selected={state.chips} onToggle={(id) => onChange({ ...state, chips: toggle(state.chips, id) })} />
        <p className="mt-1.5 text-[11px] text-stone-500">Выбрано: {state.chips.length}. Гость увидит их пилюлями в цвете палитры.</p>
      </div>
      <Field label="Пояснение для гостей" value={state.note} multiline
        placeholder="Вечер камерный, только близкие. Программа без конкурсов, много музыки и разговоров."
        onChange={(note) => onChange({ ...state, note })} />
    </div>
  );
}

export function GiftsEditor({ value, onChange }: { value: unknown; onChange: (v: GiftsSettings) => void }) {
  const state = norm<GiftsSettings>(value, { chips: [], note: '', avoid: [] });
  return (
    <div className="flex flex-col gap-4">
      <Field label="Пожелание" value={state.note} multiline
        placeholder="Ваше присутствие — лучший подарок. Если хочется большего, будем рады конверту на путешествие."
        onChange={(note) => onChange({ ...state, note })} />
      <div>
        <Label>Что уместно</Label>
        <ChipPicker presets={GIFT_PRESETS} selected={state.chips} onToggle={(id) => onChange({ ...state, chips: toggle(state.chips, id) })} />
      </div>
      <ListEditor label="Лучше без этого" items={state.avoid} placeholder="Большие букеты — некуда ставить"
        onChange={(avoid) => onChange({ ...state, avoid })} />
    </div>
  );
}

export function PhotoGroupEditor({ value, onChange }: { value: unknown; onChange: (v: PhotoGroupSettings) => void }) {
  const state = norm<PhotoGroupSettings>(value, { albumUrl: '', hashtag: '', note: '' });
  const [copied, setCopied] = useState(false);
  const tag = state.hashtag.trim();
  const full = tag ? (tag.startsWith('#') ? tag : `#${tag}`) : '';
  return (
    <div className="flex flex-col gap-4">
      <Field label="Ссылка на общий альбом или чат" value={state.albumUrl}
        placeholder="https://t.me/+abcdef" hint="Откроется в новой вкладке. Можно Telegram, Google Photos, Яндекс Диск."
        onChange={(albumUrl) => onChange({ ...state, albumUrl })} />
      <Field label="Хештег свадьбы" value={state.hashtag} placeholder="ВикторияИВладимир2027"
        hint="Гость скопирует его одной кнопкой и отметит снимки."
        onChange={(hashtag) => onChange({ ...state, hashtag })} />
      <Field label="Пояснение" value={state.note} multiline
        placeholder="Скидывайте сюда все снимки и видео — соберём общий фильм после свадьбы."
        onChange={(note) => onChange({ ...state, note })} />
      {full ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50 px-3 py-2">
          <span className="truncate text-[13px] font-bold text-stone-800">{full}</span>
          <button type="button"
            onClick={async () => {
              try { await navigator.clipboard.writeText(full); } catch { /* буфер недоступен */ }
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1800);
            }}
            className="shrink-0 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-700 transition active:scale-95">
            {copied ? '✓ Скопирован' : '⧉ Копировать'}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function TransferEditor({ value, onChange }: { value: unknown; onChange: (v: TransferSettings) => void }) {
  const state = norm<TransferSettings>(value, { meetPoint: '', departTime: '', returnTime: '', vehicle: '', note: '' });
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Label>Транспорт</Label>
        <div className="flex flex-wrap gap-2">
          {VEHICLES.map((item) => {
            const on = state.vehicle === item;
            return (
              <button key={item} type="button" onClick={() => onChange({ ...state, vehicle: on ? '' : item })} aria-pressed={on}
                className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition active:scale-95 ${
                  on ? 'border-stone-900 bg-stone-900 text-white shadow' : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                }`}>
                {item}
              </button>
            );
          })}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label>Отправление туда</Label>
          <input type="time" value={state.departTime} onChange={(e) => onChange({ ...state, departTime: e.target.value })}
            className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-bold text-stone-900 focus:border-stone-400 focus:outline-none" />
        </div>
        <div>
          <Label>Обратный рейс</Label>
          <input type="time" value={state.returnTime} onChange={(e) => onChange({ ...state, returnTime: e.target.value })}
            className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-bold text-stone-900 focus:border-stone-400 focus:outline-none" />
        </div>
      </div>
      <Field label="Точка сбора" value={state.meetPoint}
        placeholder="Самара, площадь Куйбышева, у фонтана"
        hint="По ней откроется Яндекс Карты и скопируется адрес."
        onChange={(meetPoint) => onChange({ ...state, meetPoint })} />
      <Field label="Пояснение" value={state.note} multiline
        placeholder="Автобус ждёт 10 минут, опоздавшим — такси за наш счёт. Обратно два рейса: в 23:00 и в 02:00."
        onChange={(note) => onChange({ ...state, note })} />
    </div>
  );
}
