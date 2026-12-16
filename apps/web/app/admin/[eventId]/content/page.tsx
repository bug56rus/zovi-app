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

type TabId = 'blocks' | 'greeting' | 'timing' | 'dressCode' | 'venue' | 'outro' | 'music';

const TABS: readonly { id: TabId; label: string; icon: string }[] = [
  { id: 'blocks', label: 'Секции', icon: '🧩' },
  { id: 'greeting', label: 'Обращение', icon: '✉️' },
  { id: 'timing', label: 'Программа', icon: '🕒' },
  { id: 'dressCode', label: 'Дресс-код', icon: '🎨' },
  { id: 'venue', label: 'Место', icon: '📍' },
  { id: 'outro', label: 'Финал', icon: '✨' },
  { id: 'music', label: 'Музыка', icon: '🎵' },
];

const PAYLOAD_LABELS: Record<string, string> = {
  greeting: 'Обращение',
  timing: 'Программа дня',
  dressCode: 'Дресс-код',
  venue: 'Место',
  outro: 'Финал',
};

const PAYLOAD_KINDS = Object.keys(PAYLOAD_LABELS);

const TAB_FOR_KIND: Record<string, TabId> = {
  greeting: 'greeting',
  timing: 'timing',
  dressCode: 'dressCode',
  venue: 'venue',
  outro: 'outro',
};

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

function filled(value: string): boolean {
  return value.trim().length > 0;
}

function filledList(items: string[]): boolean {
  return items.some((item) => item.trim().length > 0);
}

function hasPayload(content: ContentShape, kind: string): boolean {
  switch (kind) {
    case 'greeting':
      return filled(content.greeting) || filled(content.greetingSignature);
    case 'timing':
      return content.timing.some((row) => filled(row.title) || filled(row.time));
    case 'dressCode':
      return (
        content.dressCode.palette.length > 0 ||
        filled(content.dressCode.womenText) ||
        filled(content.dressCode.menText) ||
        filledList(content.dressCode.womenLooks) ||
        filledList(content.dressCode.menLooks)
      );
    case 'venue':
      return filled(content.venue.name) || filled(content.venue.address);
    case 'outro':
      return filled(content.outro) || filled(content.outroSignature);
    default:
      return false;
  }
}

function isEnabled(content: ContentShape, kind: string): boolean {
  return content.blocks.find((block) => block.kind === kind)?.enabled === true;
}

function withEnabled(content: ContentShape, kinds: string[]): ContentShape {
  if (kinds.length === 0) return content;
  return {
    ...content,
    blocks: content.blocks.map((block) =>
      kinds.includes(block.kind) ? { ...block, enabled: true } : block,
    ),
  };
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

function readStoredToken(eventId: string): string {
  try {
    const direct = window.localStorage.getItem(`admin_token_${eventId}`);
    if (direct) return direct;
    const raw = window.localStorage.getItem('saved_events');
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    const found = list.find(
      (item) => item && item.id === eventId && typeof item.adminToken === 'string',
    );
    if (found) return found.adminToken as string;
  } catch {
    /* storage unavailable or corrupted */
  }
  return '';
}

function persistAccess(
  eventId: string,
  token: string,
  event: { title?: unknown; dateTime?: unknown },
) {
  try {
    window.localStorage.setItem(`admin_token_${eventId}`, token);
    const raw = window.localStorage.getItem('saved_events');
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    const entry = {
      id: eventId,
      title: readText(event.title),
      dateTime: readText(event.dateTime),
      adminToken: token,
    };
    const index = list.findIndex((item) => item && item.id === eventId);
    if (index >= 0) list[index] = { ...list[index], ...entry };
    else list.push(entry);
    window.localStorage.setItem('saved_events', JSON.stringify(list));
  } catch {
    /* private mode: access still works for this session */
  }
}

function stripTokenFromUrl() {
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('token')) return;
    url.searchParams.delete('token');
    window.history.replaceState({}, '', url.toString());
  } catch {
    /* noop */
  }
}

const CSS = `
  html { scroll-behavior: smooth; }
  body { scrollbar-width: thin; scrollbar-color: #a5b4fc #fdf2f8; }
  body::-webkit-scrollbar { width: 10px; }
  body::-webkit-scrollbar-track { background: #fdf2f8; }
  body::-webkit-scrollbar-thumb { background: #a5b4fc; border-radius: 999px; border: 2px solid #fdf2f8; }
  body::-webkit-scrollbar-thumb:hover { background: #6366f1; }
  .zovi-tabrail { scrollbar-width: none; -ms-overflow-style: none; }
  .zovi-tabrail::-webkit-scrollbar { height: 0; }
  @keyframes zovi-pane { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
  .zovi-pane { animation: zovi-pane .32s cubic-bezier(.22,1,.36,1) both; }
  @keyframes zovi-note-in { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: none; } }
  .zovi-note-in { animation: zovi-note-in .35s cubic-bezier(.22,1,.36,1) both; }
  @media (prefers-reduced-motion: reduce) { .zovi-pane, .zovi-note-in { animation: none; } }
`;

export default function ContentEditorPage() {
  const params = useParams();
  const raw = params?.eventId;
  const eventId = Array.isArray(raw) ? raw[0] : (raw ?? '');

  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'needToken'>('loading');
  const [error, setError] = useState('');
  const [token, setToken] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [title, setTitle] = useState('');
  const [inviteToken, setInviteToken] = useState('');
  const [content, setContent] = useState<ContentShape | null>(null);
  const [baseline, setBaseline] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [justEnabled, setJustEnabled] = useState<string[]>([]);
  const [tab, setTab] = useState<TabId>('blocks');

  const loadWith = useCallback(
    async (candidate: string, persist: boolean) => {
      const res = await fetch(`${API}/events/${eventId}`, {
        headers: { 'x-admin-token': candidate },
        cache: 'no-store',
      });
      if (res.status === 403) throw new Error('Ключ не подходит к этому событию');
      if (!res.ok) throw new Error(`Ошибка ${res.status}`);

      const data = await res.json();
      const shaped = shape(data.event.content ?? {});
      if (persist) persistAccess(eventId, candidate, data.event);
      stripTokenFromUrl();

      setToken(candidate);
      setTitle(readText(data.event.title));
      setInviteToken(readText(data.invites?.[0]?.inviteToken));
      setContent(shaped);
      setBaseline(JSON.stringify(shaped));
      setError('');
      setStatus('ready');
    },
    [eventId],
  );

  useEffect(() => {
    if (!eventId) return;

    if (!API) {
      setError('NEXT_PUBLIC_API_URL не задан. Проверь apps/web/.env.local и перезапусти web.');
      setStatus('error');
      return;
    }

    let cancelled = false;

    const boot = async () => {
      let fromUrl = '';
      try {
        fromUrl = new URLSearchParams(window.location.search).get('token')?.trim() || '';
      } catch {
        fromUrl = '';
      }

      const candidate = fromUrl || readStoredToken(eventId);
      if (!candidate) {
        setStatus('needToken');
        return;
      }

      try {
        await loadWith(candidate, true);
      } catch (bootError) {
        if (cancelled) return;
        setError(bootError instanceof Error ? bootError.message : 'Не удалось загрузить');
        setStatus('needToken');
      }
    };

    boot();
    return () => {
      cancelled = true;
    };
  }, [eventId, loadWith]);

  const submitToken = async () => {
    const candidate = tokenInput.trim();
    if (!candidate || checking) return;
    setChecking(true);
    setError('');
    try {
      await loadWith(candidate, true);
      setTokenInput('');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Не удалось открыть');
      setStatus('needToken');
    } finally {
      setChecking(false);
    }
  };

  const patch = useCallback((changes: Partial<ContentShape>) => {
    setContent((current) => {
      if (!current) return current;
      const next = { ...current, ...changes };
      const gained = PAYLOAD_KINDS.filter(
        (kind) => !hasPayload(current, kind) && hasPayload(next, kind) && !isEnabled(next, kind),
      );
      if (gained.length > 0) setJustEnabled(gained);
      return withEnabled(next, gained);
    });
    setSaved(false);
  }, []);

  const setBlock = useCallback((kind: string, enabled: boolean) => {
    setContent((current) => {
      if (!current) return current;
      return {
        ...current,
        blocks: current.blocks.map((block) =>
          block.kind === kind ? { ...block, enabled } : block,
        ),
      };
    });
    setJustEnabled((list) => list.filter((item) => item !== kind));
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
      setJustEnabled([]);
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
    setJustEnabled([]);
    setError('');
  };

  if (status === 'loading') {
    return (
      <main className="min-h-[100dvh] bg-gradient-to-br from-amber-50 to-pink-50 flex items-center justify-center">
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
        <p className="text-sm font-medium text-indigo-700">Загружаем наполнение…</p>
      </main>
    );
  }

  if (status === 'needToken') {
    return (
      <main className="min-h-[100dvh] bg-gradient-to-br from-amber-50 to-pink-50 flex items-center justify-center p-6">
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
        <div className="zovi-pane w-full max-w-md rounded-3xl bg-white/90 border border-white p-7 shadow-xl">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🔑</span>
            <h1 className="text-xl font-bold text-indigo-900">Нужен ключ организатора</h1>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-indigo-700/80">
            Ключ хранится только в том браузере, где создавалось событие. Если вы открыли
            другой браузер или очистили данные сайта — вставьте ключ один раз, и он
            сохранится здесь.
          </p>

          <label htmlFor="admin-key" className="mt-5 block text-xs font-semibold text-indigo-900">
            Ключ события
          </label>
          <input
            id="admin-key"
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={tokenInput}
            onChange={(event) => setTokenInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void submitToken();
            }}
            placeholder="например: 9f1c2a7e-0000-4000-8000-abcdef123456"
            className="mt-2 w-full rounded-2xl border border-indigo-200 px-3.5 py-3 font-mono text-[13px] text-indigo-900 placeholder:text-indigo-300 focus:outline-none focus:border-indigo-400"
          />

          {error ? (
            <p className="mt-3 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </p>
          ) : null}

          <button
            type="button"
            onClick={submitToken}
            disabled={checking || tokenInput.trim().length === 0}
            className="mt-4 w-full rounded-full bg-indigo-600 py-3 text-sm font-bold text-white shadow-lg disabled:opacity-35 active:scale-[0.99] transition"
          >
            {checking ? 'Проверяем…' : 'Открыть наполнение'}
          </button>

          <div className="mt-5 rounded-2xl bg-indigo-50/70 border border-indigo-100 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
              Где взять ключ
            </p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-indigo-700/80">
              В браузере, где создавали событие: DevTools → Application → Local Storage →
              <span className="font-mono"> admin_token_…</span>
              <br />
              Или в своей базе: колонка <span className="font-mono">admin_token</span> таблицы
              <span className="font-mono"> events</span>.
            </p>
          </div>

          <a
            href="/admin"
            className="mt-5 block text-center text-sm font-semibold text-indigo-600 hover:text-indigo-800"
          >
            К списку событий
          </a>
        </div>
      </main>
    );
  }

  if (status === 'error' || !content) {
    return (
      <main className="min-h-[100dvh] bg-gradient-to-br from-amber-50 to-pink-50 flex items-center justify-center p-6">
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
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

  const hidden = PAYLOAD_KINDS.filter(
    (kind) => hasPayload(content, kind) && !isEnabled(content, kind),
  );

  const dotFor = (id: TabId): string => {
    if (id === 'blocks') return 'bg-indigo-400';
    if (id === 'music') return content.music.enabled ? 'bg-emerald-500' : 'bg-slate-300';
    if (!hasPayload(content, id)) return 'bg-slate-300';
    return isEnabled(content, id) ? 'bg-emerald-500' : 'bg-amber-500';
  };

  const stateBar = (kind: string) => {
    const on = isEnabled(content, kind);
    const fresh = justEnabled.includes(kind);
    return (
      <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-indigo-100">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
            on ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${on ? 'bg-emerald-500' : 'bg-amber-500'}`} />
          {on ? (fresh ? 'включена только что' : 'секция включена') : 'гость не увидит'}
        </span>
        <button
          type="button"
          onClick={() => setBlock(kind, !on)}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition active:scale-95 ${
            on
              ? 'border border-indigo-200 text-indigo-700 hover:bg-indigo-50'
              : 'bg-indigo-600 text-white shadow hover:bg-indigo-700'
          }`}
        >
          {on ? 'Выключить' : 'Включить'}
        </button>
      </div>
    );
  };

  const pane = () => {
    switch (tab) {
      case 'blocks':
        return <BlocksEditor blocks={content.blocks} onChange={(blocks) => patch({ blocks })} />;

      case 'greeting':
        return (
          <>
            {stateBar('greeting')}
            <h3 className="text-lg font-bold text-indigo-900">Обращение</h3>
            <p className="text-xs text-indigo-700/70 mt-0.5 mb-3">
              Текст под заголовком «Дорогие гости!»
            </p>
            <textarea
              value={content.greeting}
              rows={6}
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
          </>
        );

      case 'timing':
        return (
          <>
            {stateBar('timing')}
            <TimingEditor items={content.timing} onChange={(items) => patch({ timing: items })} />
          </>
        );

      case 'dressCode':
        return (
          <>
            {stateBar('dressCode')}
            <DressCodeEditor
              value={content.dressCode}
              onChange={(dressCode) => patch({ dressCode })}
            />
          </>
        );

      case 'venue':
        return (
          <>
            {stateBar('venue')}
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
          </>
        );

      case 'outro':
        return (
          <>
            {stateBar('outro')}
            <h3 className="text-lg font-bold text-indigo-900">Финал</h3>
            <p className="text-xs text-indigo-700/70 mt-0.5 mb-3">
              Текст под заголовком «Ждём вас!»
            </p>
            <textarea
              value={content.outro}
              rows={4}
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
          </>
        );

      case 'music':
        return <MusicEditor value={content.music} onChange={(music) => patch({ music })} />;

      default:
        return null;
    }
  };

  return (
    <main className="min-h-[100dvh] bg-gradient-to-br from-amber-50 to-pink-50 pb-28">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className="sticky top-0 z-20 backdrop-blur-xl bg-white/85 border-b border-white">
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

        <div className="zovi-tabrail mx-auto max-w-2xl px-4 pb-3 flex gap-2 overflow-x-auto">
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition active:scale-95 ${
                  active
                    ? 'bg-indigo-600 text-white shadow-lg'
                    : 'bg-white border border-indigo-100 text-indigo-700 hover:bg-indigo-50'
                }`}
              >
                <span aria-hidden="true">{item.icon}</span>
                {item.label}
                <span className={`w-1.5 h-1.5 rounded-full ${dotFor(item.id)}`} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 pt-6 flex flex-col gap-5">
        {hidden.length > 0 ? (
          <div className="zovi-note-in rounded-3xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="text-xl shrink-0">👁</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-amber-900">
                  Наполнение есть, но секции выключены
                </p>
                <p className="text-xs text-amber-800/80 mt-1">
                  {hidden.map((kind) => PAYLOAD_LABELS[kind]).join(', ')} — гость их не увидит
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {hidden.map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => {
                        setBlock(kind, true);
                        setTab(TAB_FOR_KIND[kind] ?? 'blocks');
                      }}
                      className="rounded-full border border-amber-300 bg-white px-3 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-100 active:scale-95 transition"
                    >
                      Включить «{PAYLOAD_LABELS[kind]}»
                    </button>
                  ))}
                  {hidden.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => hidden.forEach((kind) => setBlock(kind, true))}
                      className="rounded-full bg-amber-600 px-3.5 py-1.5 text-[11px] font-bold text-white shadow hover:bg-amber-700 active:scale-95 transition"
                    >
                      Включить все
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        <section key={tab} className="zovi-pane rounded-3xl bg-white/90 border border-white p-5 shadow-sm">
          {pane()}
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
