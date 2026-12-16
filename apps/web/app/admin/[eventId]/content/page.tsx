'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import TimingEditor, { type TimingRow } from '../../../components/admin/TimingEditor';
import BlocksEditor, { type BlockRow } from '../../../components/admin/BlocksEditor';
import MusicEditor, { type MusicSettings } from '../../../components/admin/MusicEditor';
import DressCodeEditor, { type DressCodeSettings } from '../../../components/admin/DressCodeEditor';

interface ContentShape {
  blocks: BlockRow[];
  greeting: string;
  greetingSignature: string;
  venue: { name: string; address: string; [key: string]: unknown };
  timing: TimingRow[];
  dressCode: DressCodeSettings;
  outro: string;
  outroSignature: string;
  music: MusicSettings;
  [key: string]: unknown;
}

const API = process.env.NEXT_PUBLIC_API_URL || '';

function readText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function readVolume(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(100, Math.max(0, Math.round(value)))
    : 40;
}

function readList(value: unknown, limit: number): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string').slice(0, limit)
    : [];
}

function shape(source: Record<string, unknown>): ContentShape {
  const venue = (source.venue ?? {}) as Record<string, unknown>;
  const music = (source.music ?? {}) as Record<string, unknown>;
  const dress = (source.dressCode ?? {}) as Record<string, unknown>;
  return {
    ...source,
    blocks: Array.isArray(source.blocks) ? (source.blocks as BlockRow[]) : [],
    greeting: readText(source.greeting),
    greetingSignature: readText(source.greetingSignature),
    venue: { name: '', address: '', ...venue },
    timing: Array.isArray(source.timing) ? (source.timing as TimingRow[]) : [],
    dressCode: {
      palette: readList(dress.palette, 10),
      womenText: readText(dress.womenText),
      menText: readText(dress.menText),
      womenLooks: readList(dress.womenLooks, 8),
      menLooks: readList(dress.menLooks, 8),
    },
    outro: readText(source.outro),
    outroSignature: readText(source.outroSignature),
    music: {
      enabled: music.enabled === true,
      customUrl: readText(music.customUrl),
      volume: readVolume(music.volume),
      startAfterUnlock: music.startAfterUnlock !== false,
    },
  };
}

export default function ContentEditorPage() {
  const params = useParams();
  const raw = params?.eventId;
  const eventId = Array.isArray(raw) ? raw[0] : (raw ?? '');

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [token, setToken] = useState('');
  const [title, setTitle] = useState('');
  const [inviteToken, setInviteToken] = useState('');
  const [content, setContent] = useState<ContentShape | null>(null);
  const [baseline, setBaseline] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!eventId) return;

    if (!API) {
      setError('NEXT_PUBLIC_API_URL не задан. Проверь apps/web/.env.local и перезапусти web.');
      setStatus('error');
      return;
    }

    const stored = window.localStorage.getItem(`admin_token_${eventId}`) || '';
    if (!stored) {
      setError('Токен администратора не найден в этом браузере. Открой событие из списка на /admin.');
      setStatus('error');
      return;
    }
    setToken(stored);

    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch(`${API}/events/${eventId}`, {
          headers: { 'x-admin-token': stored },
          cache: 'no-store',
        });
        if (!res.ok) {
          throw new Error(res.status === 403 ? 'Доступ запрещён' : `Ошибка ${res.status}`);
        }
        const data = await res.json();
        if (cancelled) return;

        const shaped = shape(data.event.content ?? {});
        setTitle(readText(data.event.title));
        setInviteToken(readText(data.invites?.[0]?.inviteToken));
        setContent(shaped);
        setBaseline(JSON.stringify(shaped));
        setStatus('ready');
      } catch (loadError) {
        if (cancelled) return;
        setError(loadError instanceof Error ? loadError.message : 'Не удалось загрузить');
        setStatus('error');
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  const patch = useCallback((changes: Partial<ContentShape>) => {
    setContent((current) => (current ? { ...current, ...changes } : current));
    setSaved(false);
  }, []);

  const save = useCallback(async () => {
    if (!content || saving) return;
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`${API}/events/${eventId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) throw new Error(`Сохранение не удалось: ${res.status}`);
      const data = await res.json();
      const shaped = shape(data.event.content ?? {});
      setContent(shaped);
      setBaseline(JSON.stringify(shaped));
      setSaved(true);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  }, [content, saving, eventId, token]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void save();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save]);

  const dirty = content !== null && JSON.stringify(content) !== baseline;

  const reset = () => {
    if (!baseline) return;
    setContent(JSON.parse(baseline) as ContentShape);
    setSaved(false);
    setError('');
  };

  if (status === 'loading') {
    return (
      <main className="min-h-[100dvh] bg-gradient-to-br from-amber-50 to-pink-50 flex items-center justify-center">
        <p className="text-sm font-medium text-indigo-700">Загружаем наполнение…</p>
      </main>
    );
  }

  if (status === 'error' || !content) {
    return (
      <main className="min-h-[100dvh] bg-gradient-to-br from-amber-50 to-pink-50 flex items-center justify-center p-6">
        <div className="max-w-sm rounded-3xl bg-white/90 border border-white p-7 text-center shadow-xl">
          <h1 className="text-xl font-bold text-indigo-900 mb-2">Не удалось открыть</h1>
          <p className="text-sm text-indigo-700/80">{error}</p>
          <a
            href="/admin"
            className="mt-6 inline-block rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white"
          >
            К списку событий
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[100dvh] bg-gradient-to-br from-amber-50 to-pink-50 pb-28">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            html { scroll-behavior: smooth; }
            body { scrollbar-width: thin; scrollbar-color: #a5b4fc #fdf2f8; }
            body::-webkit-scrollbar { width: 10px; }
            body::-webkit-scrollbar-track { background: #fdf2f8; }
            body::-webkit-scrollbar-thumb { background: #a5b4fc; border-radius: 999px; border: 2px solid #fdf2f8; }
            body::-webkit-scrollbar-thumb:hover { background: #6366f1; }
          `,
        }}
      />

      <header className="sticky top-0 z-20 backdrop-blur-xl bg-white/80 border-b border-white">
        <div className="mx-auto max-w-2xl px-4 h-14 flex items-center gap-3">
          <a href={`/admin/${eventId}`} className="shrink-0 text-sm font-semibold text-indigo-600">
            ← Событие
          </a>
          <p className="flex-1 min-w-0 truncate text-sm font-bold text-indigo-900">{title}</p>
          {inviteToken ? (
            <a
              href={`/i/${inviteToken}`}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 rounded-full border border-indigo-200 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50 transition"
            >
              Превью
            </a>
          ) : null}
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-4 pt-6 flex flex-col gap-6">
        <section className="rounded-3xl bg-white/90 border border-white p-5 shadow-sm">
          <BlocksEditor blocks={content.blocks} onChange={(blocks) => patch({ blocks })} />
        </section>

        <section className="rounded-3xl bg-white/90 border border-white p-5 shadow-sm">
          <h3 className="text-lg font-bold text-indigo-900">Обращение</h3>
          <p className="text-xs text-indigo-700/70 mt-0.5 mb-3">
            Текст под заголовком «Дорогие гости!»
          </p>
          <textarea
            value={content.greeting}
            rows={5}
            placeholder="Будем рады видеть вас на нашем празднике"
            onChange={(event) => patch({ greeting: event.target.value })}
            className="w-full rounded-2xl border border-indigo-200 px-3.5 py-3 text-sm text-indigo-900 placeholder:text-indigo-300 focus:outline-none focus:border-indigo-400"
          />
          <input
            type="text"
            value={content.greetingSignature}
            placeholder="Подпись, например: Анна и Пётр"
            onChange={(event) => patch({ greetingSignature: event.target.value })}
            className="mt-3 w-full rounded-2xl border border-indigo-200 px-3.5 py-2.5 text-sm text-indigo-900 placeholder:text-indigo-300 focus:outline-none focus:border-indigo-400"
          />
        </section>

        <section className="rounded-3xl bg-white/90 border border-white p-5 shadow-sm">
          <TimingEditor items={content.timing} onChange={(items) => patch({ timing: items })} />
        </section>

        <section className="rounded-3xl bg-white/90 border border-white p-5 shadow-sm">
          <DressCodeEditor
            value={content.dressCode}
            onChange={(dressCode) => patch({ dressCode })}
          />
        </section>

        <section className="rounded-3xl bg-white/90 border border-white p-5 shadow-sm">
          <h3 className="text-lg font-bold text-indigo-900">Место</h3>
          <p className="text-xs text-indigo-700/70 mt-0.5 mb-3">
            Название показывается заголовком, адрес уходит в кнопку карты
          </p>
          <input
            type="text"
            value={content.venue.name}
            placeholder="Название площадки"
            onChange={(event) => patch({ venue: { ...content.venue, name: event.target.value } })}
            className="w-full rounded-2xl border border-indigo-200 px-3.5 py-2.5 text-sm text-indigo-900 placeholder:text-indigo-300 focus:outline-none focus:border-indigo-400"
          />
          <input
            type="text"
            value={content.venue.address}
            placeholder="Адрес для карты"
            onChange={(event) => patch({ venue: { ...content.venue, address: event.target.value } })}
            className="mt-3 w-full rounded-2xl border border-indigo-200 px-3.5 py-2.5 text-sm text-indigo-900 placeholder:text-indigo-300 focus:outline-none focus:border-indigo-400"
          />
        </section>

        <section className="rounded-3xl bg-white/90 border border-white p-5 shadow-sm">
          <h3 className="text-lg font-bold text-indigo-900">Финал</h3>
          <p className="text-xs text-indigo-700/70 mt-0.5 mb-3">
            Текст под заголовком «Ждём вас!»
          </p>
          <textarea
            value={content.outro}
            rows={3}
            placeholder="Обнимаем и очень ждём"
            onChange={(event) => patch({ outro: event.target.value })}
            className="w-full rounded-2xl border border-indigo-200 px-3.5 py-3 text-sm text-indigo-900 placeholder:text-indigo-300 focus:outline-none focus:border-indigo-400"
          />
          <input
            type="text"
            value={content.outroSignature}
            placeholder="Подпись"
            onChange={(event) => patch({ outroSignature: event.target.value })}
            className="mt-3 w-full rounded-2xl border border-indigo-200 px-3.5 py-2.5 text-sm text-indigo-900 placeholder:text-indigo-300 focus:outline-none focus:border-indigo-400"
          />
        </section>

        <section className="rounded-3xl bg-white/90 border border-white p-5 shadow-sm">
          <MusicEditor value={content.music} onChange={(music) => patch({ music })} />
        </section>

        {error ? (
          <p className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </p>
        ) : null}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 backdrop-blur-xl bg-white/85 border-t border-white">
        <div className="mx-auto max-w-2xl px-4 py-3 flex items-center gap-3">
          <p className="flex-1 min-w-0 truncate text-xs font-medium text-indigo-700/70">
            {saving
              ? 'Сохраняем…'
              : dirty
                ? 'Есть несохранённые изменения'
                : saved
                  ? 'Сохранено'
                  : 'Всё сохранено'}
          </p>
          {dirty ? (
            <button
              type="button"
              onClick={reset}
              className="shrink-0 rounded-full border border-indigo-200 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50 active:scale-95 transition"
            >
              Отменить
            </button>
          ) : null}
          <button
            type="button"
            onClick={save}
            disabled={!dirty || saving}
            className="shrink-0 rounded-full bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg disabled:opacity-35 active:scale-95 transition"
          >
            Сохранить
          </button>
        </div>
      </div>
    </main>
  );
}