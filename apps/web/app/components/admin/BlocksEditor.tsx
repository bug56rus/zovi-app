'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';

export interface BlockRow {
  kind: string;
  enabled: boolean;
  order: number;
  kicker: string;
  title: string;
}

export interface BlocksEditorProps {
  blocks: BlockRow[];
  onChange: (blocks: BlockRow[]) => void;
  /** Inline content editor for a block, rendered inside its expanded panel. */
  renderContent?: (kind: string) => ReactNode;
  /** Link to the cover editor: the cover is a share image, not a scroll section. */
  cardHref?: string;
}

/** Canonical default order, mirrors DEFAULT_BLOCK_SEEDS in @code/db. */
export const DEFAULT_ORDER: readonly string[] = [
  'envelope',
  'hero',
  'greeting',
  'calendar',
  'venue',
  'timing',
  'dressCode',
  'rsvp',
  'format',
  'gifts',
  'photoGroup',
  'transfer',
  'outro',
  'countdown',
];

interface Meta {
  label: string;
  hint: string;
  essential: boolean;
  ready: boolean;
  headings: boolean;
  content: boolean;
  kickerExample: string;
  titleExample: string;
  kickerFallback: string;
  titleFallback: string;
}

const META: Record<string, Meta> = {
  envelope: {
    label: 'Конверт', hint: 'Экран-разблокировка, он же включает музыку',
    essential: false, ready: true, headings: true, content: false,
    kickerExample: 'Нажмите на конверт', titleExample: 'О & М',
    kickerFallback: 'Нажмите на конверт', titleFallback: 'инициалы из названия события',
  },
  hero: {
    label: 'Обложка ссылки', hint: 'Картинка в мессенджере и миниатюра в панели',
    essential: true, ready: true, headings: false, content: false,
    kickerExample: 'Приглашение на свадьбу', titleExample: 'Анна и Пётр',
    kickerFallback: 'без надзаголовка', titleFallback: 'без надписи над открыткой',
  },
  greeting: {
    label: 'Обращение', hint: '«Дорогие гости!» и текст приглашения',
    essential: false, ready: true, headings: true, content: true,
    kickerExample: 'Приглашение', titleExample: 'Дорогие родные и близкие!',
    kickerFallback: 'Приглашение', titleFallback: 'Дорогие гости!',
  },
  calendar: {
    label: 'Календарь', hint: 'Сетка месяца с выделенной датой',
    essential: false, ready: true, headings: true, content: false,
    kickerExample: 'Сохраните дату', titleExample: '24 декабря',
    kickerFallback: 'Сохраните дату', titleFallback: 'месяц и год события',
  },
  venue: {
    label: 'Место', hint: 'Площадка, адрес и кнопка карты',
    essential: false, ready: true, headings: true, content: true,
    kickerExample: 'Место проведения', titleExample: 'Усадьба Комарово',
    kickerFallback: 'Место проведения', titleFallback: 'название площадки',
  },
  timing: {
    label: 'Программа дня', hint: 'Тайминг рисованной лентой',
    essential: false, ready: true, headings: true, content: true,
    kickerExample: 'Программа дня', titleExample: 'Как пройдёт мероприятие',
    kickerFallback: 'Программа дня', titleFallback: 'Как пройдёт мероприятие',
  },
  dressCode: {
    label: 'Дресс-код', hint: 'Палитра, платья на рейле, образы',
    essential: false, ready: true, headings: true, content: true,
    kickerExample: 'Дресс-код', titleExample: 'Что надеть',
    kickerFallback: 'Дресс-код', titleFallback: 'Что надеть',
  },
  rsvp: {
    label: 'Анкета гостя', hint: 'Присутствие и вопросы, без ввода ФИО',
    essential: false, ready: true, headings: false, content: false,
    kickerExample: '', titleExample: '', kickerFallback: '', titleFallback: '',
  },
  format: {
    label: 'Формат', hint: 'Например 18+ или «без детей»',
    essential: false, ready: false, headings: false, content: false,
    kickerExample: '', titleExample: '', kickerFallback: '', titleFallback: '',
  },
  gifts: {
    label: 'Подарки и цветы', hint: 'Пожелания по подаркам',
    essential: false, ready: false, headings: false, content: false,
    kickerExample: '', titleExample: '', kickerFallback: '', titleFallback: '',
  },
  photoGroup: {
    label: 'Фото-группа', hint: 'Ссылка на чат для фото и видео',
    essential: false, ready: false, headings: false, content: false,
    kickerExample: '', titleExample: '', kickerFallback: '', titleFallback: '',
  },
  transfer: {
    label: 'Трансфер', hint: 'Точка сбора и время',
    essential: false, ready: false, headings: false, content: false,
    kickerExample: '', titleExample: '', kickerFallback: '', titleFallback: '',
  },
  outro: {
    label: 'Финал', hint: '«Ждём вас!» и подпись',
    essential: false, ready: true, headings: true, content: true,
    kickerExample: 'До встречи', titleExample: 'Ждём вас!',
    kickerFallback: 'без надзаголовка', titleFallback: 'Ждём вас!',
  },
  countdown: {
    label: 'Таймер', hint: 'Обратный отсчёт до начала',
    essential: false, ready: true, headings: false, content: false,
    kickerExample: '', titleExample: '', kickerFallback: '', titleFallback: '',
  },
};

function metaOf(kind: string): Meta {
  return META[kind] ?? {
    label: kind, hint: '', essential: false, ready: false, headings: false, content: false,
    kickerExample: '', titleExample: '', kickerFallback: '', titleFallback: '',
  };
}

function normalize(blocks: BlockRow[]): BlockRow[] {
  const known = (Array.isArray(blocks) ? blocks : []).filter(
    (block) => typeof block?.kind === 'string' && META[block.kind],
  );
  const sorted = [...known].sort((a, b) => a.order - b.order);
  return sorted.map((block, index) => ({
    kind: block.kind,
    enabled: metaOf(block.kind).essential ? true : block.enabled === true,
    order: index,
    kicker: typeof block.kicker === 'string' ? block.kicker : '',
    title: typeof block.title === 'string' ? block.title : '',
  }));
}

export default function BlocksEditor({ blocks, onChange, renderContent, cardHref }: BlocksEditorProps) {
  const [open, setOpen] = useState<string | null>(null);
  const rows = normalize(blocks);
  const activeCount = rows.filter((row) => row.kind !== 'hero' && row.enabled && metaOf(row.kind).ready).length;
  const isDefaultOrder = rows.every((row, index) => row.kind === DEFAULT_ORDER[index]);

  const commit = (next: BlockRow[]) => {
    onChange(next.map((row, index) => ({ ...row, order: index })));
  };

  const toggle = (index: number) => {
    const meta = metaOf(rows[index].kind);
    if (meta.essential || !meta.ready) return;
    commit(rows.map((row, i) => (i === index ? { ...row, enabled: !row.enabled } : row)));
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    const swap = next[target];
    next[target] = next[index];
    next[index] = swap;
    commit(next);
  };

  const override = (index: number, patch: Partial<BlockRow>) => {
    commit(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const resetOrder = () => {
    const byKind = new Map(rows.map((row) => [row.kind, row]));
    const next: BlockRow[] = [];
    for (const kind of DEFAULT_ORDER) {
      const row = byKind.get(kind);
      if (row) next.push(row);
    }
    for (const row of rows) {
      if (!DEFAULT_ORDER.includes(row.kind)) next.push(row);
    }
    commit(next);
  };

  return (
    <div className="w-full">
      <div className="flex items-end justify-between gap-3 mb-3">
        <div>
          <h3 className="text-lg font-bold text-indigo-900">Секции приглашения</h3>
          <p className="text-xs text-indigo-700/70 mt-0.5">
            Раскройте секцию, чтобы наполнить её и поменять заголовки
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 tabular-nums">
          {activeCount} секций включено
        </span>
      </div>

      <div className="mb-4 flex items-center gap-2">
        <button
          type="button"
          onClick={resetOrder}
          disabled={isDefaultOrder}
          className="rounded-full border border-indigo-200 bg-white px-3.5 py-1.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 active:scale-95 disabled:opacity-40 transition"
        >
          ↺ Порядок по умолчанию
        </button>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-700/50">
          {isDefaultOrder ? 'порядок по умолчанию' : 'порядок изменён'}
        </span>
      </div>

      <ol className="flex flex-col gap-2">
        {rows.map((row, index) => {
          const meta = metaOf(row.kind);
          const locked = meta.essential;
          const soon = !meta.ready;
          const on = row.enabled && !soon;
          const expanded = open === row.kind;
          const isEnvelope = row.kind === 'envelope';
          const customized = row.kicker.length > 0 || row.title.length > 0;
          const canOpen = meta.ready && (meta.headings || meta.content);
          const inline = expanded && meta.content && renderContent ? renderContent(row.kind) : null;

          return (
            <li
              key={row.kind}
              className={`rounded-2xl border bg-white p-3.5 shadow-sm transition ${
                expanded ? 'border-indigo-300 ring-1 ring-indigo-100' : on ? 'border-indigo-200' : 'border-indigo-100/70'
              }`}
            >
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => toggle(index)}
                  disabled={locked || soon}
                  role="switch"
                  aria-checked={on}
                  aria-label={meta.label}
                  className={`shrink-0 relative w-11 h-6 rounded-full transition ${
                    on ? 'bg-indigo-600' : 'bg-indigo-200/70'
                  } ${locked || soon ? 'opacity-45 cursor-not-allowed' : 'active:scale-95'}`}
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                      on ? 'left-[22px]' : 'left-0.5'
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => canOpen && setOpen(expanded ? null : row.kind)}
                  disabled={!canOpen}
                  className="flex-1 min-w-0 text-left disabled:cursor-default"
                >
                  <p className="flex items-center gap-2 text-sm font-bold text-indigo-900">
                    <span className="shrink-0 text-[10px] font-bold text-indigo-400 tabular-nums">
                      {index + 1}
                    </span>
                    <span className="truncate">{meta.label}</span>
                    {locked ? (
                      <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                        обязателен
                      </span>
                    ) : null}
                    {soon ? (
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                        скоро
                      </span>
                    ) : null}
                    {customized ? (
                      <span className="shrink-0 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                        свой заголовок
                      </span>
                    ) : null}
                  </p>
                  <p className="text-[11px] text-indigo-700/60 truncate">{meta.hint}</p>
                </button>

                <div className="shrink-0 flex items-center gap-1">
                  {row.kind === 'hero' && cardHref ? (
                    <a
                      href={cardHref}
                      aria-label="Настроить обложку"
                      title="Настроить обложку"
                      className="w-8 h-8 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 flex items-center justify-center text-xs font-bold hover:bg-indigo-100 active:scale-95 transition"
                    >
                      ↗
                    </a>
                  ) : null}
                  {canOpen ? (
                    <button
                      type="button"
                      onClick={() => setOpen(expanded ? null : row.kind)}
                      aria-label={meta.content ? 'Наполнить секцию' : 'Заголовки'}
                      aria-expanded={expanded}
                      className={`w-8 h-8 rounded-lg border text-xs font-bold transition ${
                        expanded
                          ? 'border-indigo-400 bg-indigo-600 text-white'
                          : customized
                            ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                            : 'border-indigo-100 text-indigo-500 hover:bg-indigo-50'
                      }`}
                    >
                      {meta.content ? '✎' : 'Т'}
                    </button>
                  ) : null}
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
                </div>
              </div>

              {expanded && canOpen ? (
                <div className="mt-3 pt-3 border-t border-indigo-100 flex flex-col gap-4">
                  {inline ? (
                    <div className="rounded-2xl bg-indigo-50/40 border border-indigo-100 p-4">
                      {inline}
                    </div>
                  ) : null}

                  {meta.headings ? (
                    <div className="flex flex-col gap-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700/70">
                        Заголовки секции
                      </p>
                      <div>
                        <label className="block text-[11px] font-semibold text-indigo-900 mb-1">
                          {isEnvelope ? 'Подпись под конвертом' : 'Надзаголовок'}
                        </label>
                        <input
                          type="text"
                          value={row.kicker}
                          placeholder={meta.kickerExample}
                          onChange={(event) => override(index, { kicker: event.target.value })}
                          className="w-full rounded-xl border border-indigo-200 px-3 py-2 text-xs text-indigo-900 placeholder:text-indigo-300 focus:outline-none focus:border-indigo-400"
                        />
                        <p className="mt-1 text-[10px] text-indigo-700/60">
                          Если пусто: {meta.kickerFallback}
                        </p>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-indigo-900 mb-1">
                          {isEnvelope ? 'Монограмма на печати' : 'Заголовок секции'}
                        </label>
                        <input
                          type="text"
                          value={row.title}
                          placeholder={meta.titleExample}
                          onChange={(event) => override(index, { title: event.target.value })}
                          className="w-full rounded-xl border border-indigo-200 px-3 py-2 text-sm text-indigo-900 placeholder:text-indigo-300 focus:outline-none focus:border-indigo-400"
                        />
                        <p className="mt-1 text-[10px] text-indigo-700/60">
                          Если пусто: {meta.titleFallback}
                        </p>
                      </div>

                      {customized ? (
                        <button
                          type="button"
                          onClick={() => override(index, { kicker: '', title: '' })}
                          className="self-start rounded-full border border-indigo-200 px-3 py-1.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 active:scale-95 transition"
                        >
                          Вернуть заголовки по умолчанию
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      <p className="mt-3 text-[11px] text-indigo-700/60">
        Выключенные секции исчезают у гостя вместе с вкладкой в шапке
      </p>
    </div>
  );
}
