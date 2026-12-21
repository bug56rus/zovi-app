'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import PalettePicker from './PalettePicker';
import CoverPicker from '../CoverPicker';
import { resolvePalette } from '../../lib/palettes';
import { formatEventDate, formatEventTime, zonedParts } from '../../lib/invite-ui';

/**
 * «Основное» — единственное место, где правится само событие:
 * название, дата, обложка и палитра. Превью справа показывает ровно то,
 * что увидит гость в шапке приглашения и в превью ссылки.
 * Шрифт не выбирается: он задан при создании и остаётся прежним.
 */
export interface MainEditorProps {
  eventId: string;
  onSaved?: () => void;
}

interface EventShape {
  title: string;
  dateTime: string;
  coverImage: string;
  templateId: string;
  fontFamily: string;
  location?: string | null;
  description?: string | null;
  content?: {
    greeting?: string;
    venue?: { name?: string; address?: string };
  } | null;
}

const FONT_VAR: Record<string, string> = {
  'Montserrat': 'var(--font-montserrat)',
  'Playfair Display': 'var(--font-playfair)',
  'Great Vibes': 'var(--font-great-vibes)',
  'Caveat': 'var(--font-caveat)',
  'Oswald': 'var(--font-oswald)',
  'Literata': 'var(--font-literata)',
  'Poiret One': 'var(--font-poiret)',
};

const OFFSET = '+03:00';

function toInput(iso: unknown): string {
  const parts = zonedParts(iso);
  if (!parts) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`;
}

function fromInput(value: string): string {
  return value ? `${value}:00${OFFSET}` : '';
}

function trim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function dateLine(iso: unknown): string {
  const date = formatEventDate(iso);
  const time = formatEventTime(iso);
  return time ? `${date} · ${time}` : date;
}

export default function MainEditor({ eventId, onSaved }: MainEditorProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [event, setEvent] = useState<EventShape | null>(null);
  const [form, setForm] = useState({ title: '', dateTime: '', coverImage: '', templateId: 'mint' });
  const timer = useRef<number | null>(null);

  const token = typeof window !== 'undefined' ? localStorage.getItem(`admin_token_${eventId}`) : null;

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (!token) { setError('Нет ключа доступа. Откройте наполнение по ссылке с ключом.'); setLoading(false); return; }
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/events/${eventId}`, {
          headers: { 'X-Admin-Token': token },
          cache: 'no-store',
        });
        if (!res.ok) throw new Error(String(res.status));
        const json = await res.json();
        if (!alive) return;
        const data = json.event as EventShape;
        setEvent(data);
        setForm({
          title: data.title ?? '',
          dateTime: toInput(data.dateTime),
          coverImage: data.coverImage ?? '',
          templateId: data.templateId ?? 'mint',
        });
      } catch {
        if (alive) setError('Не удалось загрузить событие. Проверьте связь.');
      } finally {
        if (alive) setLoading(false);
      }
    };
    load();
    return () => { alive = false; };
  }, [eventId, token]);

  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);

  const palette = resolvePalette(form.templateId);
  const dirty = useMemo(() => {
    if (!event) return false;
    return (
      form.title !== (event.title ?? '') ||
      form.dateTime !== toInput(event.dateTime) ||
      form.coverImage !== (event.coverImage ?? '') ||
      form.templateId !== (event.templateId ?? 'mint')
    );
  }, [form, event]);

  const place = trim(event?.content?.venue?.address) || trim(event?.content?.venue?.name) || trim(event?.location);
  const greeting = trim(event?.content?.greeting) || trim(event?.description);

  const save = async () => {
    if (!token || saving || !dirty) return;
    if (!form.title.trim()) { setError('Название не может быть пустым.'); return; }
    if (!form.dateTime) { setError('Укажите дату и время.'); return; }
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/events/${eventId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': token },
        body: JSON.stringify({
          title: form.title.trim(),
          dateTime: fromInput(form.dateTime),
          coverImage: form.coverImage,
          templateId: form.templateId,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setSaved(true);
      timer.current = window.setTimeout(() => {
        setSaved(false);
        onSaved?.();
      }, 900);
    } catch {
      setError('Не удалось сохранить. Проверьте связь и попробуйте ещё раз.');
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    if (!event) return;
    setForm({
      title: event.title ?? '',
      dateTime: toInput(event.dateTime),
      coverImage: event.coverImage ?? '',
      templateId: event.templateId ?? 'mint',
    });
    setError('');
  };

  if (loading) {
    return <div className="py-10 text-center text-sm text-stone-500">Загружаем основное…</div>;
  }

  if (!event) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
        {error || 'Событие не найдено'}
      </div>
    );
  }

  const previewDate = form.dateTime ? dateLine(fromInput(form.dateTime)) : 'Дата не выбрана';

  return (
    <div className="w-full">
      <div className="flex items-end justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-stone-900">Основное</h3>
          <p className="text-xs text-stone-500 mt-0.5">Название, дата, обложка и палитра — всё в одном месте</p>
        </div>
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${
            dirty ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
          }`}
        >
          {dirty ? 'есть изменения' : 'сохранено'}
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="flex flex-col gap-4 min-w-0">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Название события
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Виктория и Владимир"
              className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-lg font-bold text-stone-900 placeholder:text-stone-300 focus:outline-none focus:border-stone-400"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Дата и время
            </label>
            <input
              type="datetime-local"
              value={form.dateTime}
              onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
              className="w-full max-w-full min-w-0 box-border appearance-none rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-900 focus:outline-none focus:border-stone-400"
            />
            <p className="mt-1 text-[11px] text-stone-500">Время московское (UTC+3)</p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <PalettePicker value={form.templateId} onChange={(templateId) => setForm({ ...form, templateId })} />
          </div>

          <CoverPicker value={form.coverImage} onChange={(coverImage) => setForm({ ...form, coverImage })} />

          {error ? (
            <p className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-[12px] font-semibold text-rose-700">
              {error}
            </p>
          ) : null}

          <div className="sticky bottom-2 flex gap-2 rounded-2xl border border-stone-200 bg-white/95 p-2 backdrop-blur shadow-lg">
            <button
              type="button"
              onClick={save}
              disabled={!dirty || saving}
              className="flex-1 rounded-xl bg-stone-900 px-4 py-3 text-sm font-bold text-white shadow transition active:scale-95 disabled:opacity-40 hover:brightness-110"
            >
              {saving ? 'Сохраняем…' : saved ? '✓ Сохранено' : 'Сохранить'}
            </button>
            <button
              type="button"
              onClick={reset}
              disabled={!dirty || saving}
              className="rounded-xl border border-stone-200 px-4 py-3 text-sm font-bold text-stone-700 transition active:scale-95 disabled:opacity-40 hover:bg-stone-50"
            >
              Сбросить
            </button>
          </div>
        </div>

        <aside className="lg:sticky lg:top-4 h-max">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">Превью</p>
          <div className={`rounded-3xl border p-4 ${palette.tokens.card} ${palette.tokens.page}`}>
            <div className="overflow-hidden rounded-2xl border border-black/10 shadow-lg">
              {form.coverImage ? (
                <img src={form.coverImage} alt="" className="block w-full" />
              ) : (
                <div className="aspect-square bg-stone-200" />
              )}
            </div>
            <div className="mt-3 text-center">
              <p
                className="text-2xl leading-tight"
                style={{ fontFamily: FONT_VAR[event.fontFamily] ?? FONT_VAR['Great Vibes'] }}
              >
                {form.title || 'Название события'}
              </p>
              <p className={`mt-1 text-[12px] font-medium ${palette.tokens.muted}`}>{previewDate}</p>
              <p className={`text-[12px] font-medium ${palette.tokens.muted}`}>
                📍 {place || 'Место не указано'}
              </p>
              {greeting ? (
                <p className={`mt-2 text-[11px] leading-relaxed line-clamp-3 ${palette.tokens.muted}`}>{greeting}</p>
              ) : null}
            </div>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-stone-500">
            Так выглядит шапка панели и превью ссылки в мессенджере. Место и обращение правятся во вкладках «Место» и «Обращение».
          </p>
        </aside>
      </div>
    </div>
  );
}
