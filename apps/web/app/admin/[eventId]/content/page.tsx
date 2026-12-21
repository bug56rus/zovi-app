'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useParams } from 'next/navigation';
import TimingEditor, { type TimingRow } from '../../../components/admin/TimingEditor';
import BlocksEditor, { DEFAULT_ORDER, type BlockRow } from '../../../components/admin/BlocksEditor';
import MusicEditor, { type MusicSettings } from '../../../components/admin/MusicEditor';
import DressCodeEditor, { type DressCodeSettings } from '../../../components/admin/DressCodeEditor';
import SurveyEditor, { type SurveySettings } from '../../../components/admin/SurveyEditor';
import MainEditor from '../../../components/admin/MainEditor';
import { resolvePalette } from '../../../lib/palettes';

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
  survey: SurveySettings;
  [key: string]: unknown;
}

const API = process.env.NEXT_PUBLIC_API_URL || '';

type TabId = 'main' | 'blocks' | 'greeting' | 'timing' | 'dressCode' | 'venue' | 'rsvp' | 'outro' | 'music';

const TABS: readonly { id: TabId; label: string; icon: string }[] = [
  { id: 'main', label: 'Основное', icon: '⚙️' },
  { id: 'blocks', label: 'Секции', icon: '🧩' },
  { id: 'greeting', label: 'Обращение', icon: '✉️' },
  { id: 'timing', label: 'Программа', icon: '🕒' },
  { id: 'dressCode', label: 'Дресс-код', icon: '🎨' },
  { id: 'venue', label: 'Место', icon: '📍' },
  { id: 'rsvp', label: 'Анкета', icon: '✍️' },
  { id: 'outro', label: 'Финал', icon: '✨' },
  { id: 'music', label: 'Музыка', icon: '🎵' },
];

const CONTENT_KINDS: readonly TabId[] = ['greeting', 'timing', 'dressCode', 'venue', 'rsvp', 'outro'];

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

const DEFAULT_ENABLED: ReadonlySet<string> = new Set([
  'envelope', 'hero', 'greeting', 'calendar', 'venue', 'timing', 'rsvp', 'outro', 'countdown',
]);

/** Достраивает список до канонических 14, сохраняя настройки организатора. */
function completeBlocks(raw: unknown): BlockRow[] {
  const stored = Array.isArray(raw)
    ? raw.filter((b): b is Partial<BlockRow> => Boolean(b) && typeof (b as BlockRow).kind === 'string')
    : [];
  const byKind = new Map<string, Partial<BlockRow>>();
  for (const block of stored) byKind.set(String(block.kind), block);

  const out: BlockRow[] = [];
  DEFAULT_ORDER.forEach((kind, index) => {
    const saved = byKind.get(kind);
    byKind.delete(kind);
    const order = typeof saved?.order === 'number' && Number.isFinite(saved.order) ? saved.order : index;
    out.push({
      kind,
      enabled: saved ? saved.enabled === true : DEFAULT_ENABLED.has(kind),
      order,
      kicker: typeof saved?.kicker === 'string' ? saved.kicker : '',
      title: typeof saved?.title === 'string' ? saved.title : '',
    });
  });

  let tail = DEFAULT_ORDER.length;
  for (const block of byKind.values()) {
    out.push({
      kind: String(block.kind),
      enabled: block.enabled === true,
      order: typeof block.order === 'number' ? block.order : tail++,
      kicker: typeof block.kicker === 'string' ? block.kicker : '',
      title: typeof block.title === 'string' ? block.title : '',
    });
  }

  return out.sort((a, b) => a.order - b.order).map((block, index) => ({ ...block, order: index }));
}

function shape(source: Record<string, unknown>, legacy?: Record<string, unknown>): ContentShape {
  const venue = (source.venue ?? {}) as Record<string, unknown>;
  const music = (source.music ?? {}) as Record<string, unknown>;
  const dress = (source.dressCode ?? {}) as Record<string, unknown>;
  return {
    ...source,
    blocks: completeBlocks(source.blocks),
    greeting: readText(source.greeting) || readText(legacy?.description),
    greetingSignature: readText(source.greetingSignature),
    venue: {
      ...venue,
      name: readText(venue.name),
      address: readText(venue.address) || readText(legacy?.location),
    },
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
    survey: {
      enabled: (source.survey as Record<string, unknown> | undefined)?.enabled === true,
      questions: Array.isArray((source.survey as Record<string, unknown> | undefined)?.questions)
        ? ((source.survey as Record<string, unknown>).questions as SurveySettings['questions'])
        : [],
    },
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
    /* storage unavailable */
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
    /* private mode */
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
  .zovi-tabrail { scrollbar-width: none; -ms-overflow-style: none; }
  .zovi-tabrail::-webkit-scrollbar { height: 0; }
  @keyframes zovi-pane { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
  .zovi-pane { animation: zovi-pane .32s cubic-bezier(.22,1,.36,1) both; }
  @keyframes zovi-note-in { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: none; } }
  .zovi-note-in { animation: zovi-note-in .35s cubic-bezier(.22,1,.36,1) both; }
  .zovi-paper { background: #fdfcfa; color: #1c1917; }
  .zovi-paper textarea, .zovi-paper input[type="text"], .zovi-paper input[type="time"], .zovi-paper input[type="url"] { color: #1c1917; }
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
  const [templateId, setTemplateId] = useState('mint');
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
      const shaped = shape(data.event.content ?? {}, data.event);
      if (persist) persistAccess(eventId, candidate, data.event);
      stripTokenFromUrl();

      setToken(candidate);
      setTitle(readText(data.event.title));
      setTemplateId(readText(data.event.templateId) || 'mint');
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
      const shaped = shape(data.event.content ?? {}, data.event);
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

  const palette = resolvePalette(templateId);
  const dark = palette.dark;
  const tokens = palette.tokens;
  const surface = `${tokens.card} border`;
  const btnPrimary = `${tokens.accent} rounded-full`;
  const btnGhost = dark
    ? 'bg-white/10 hover:bg-white/20 border-white/15 rounded-full'
    : 'bg-white/70 hover:bg-white border-black/5 rounded-full';
  const field = dark
    ? 'bg-white/10 border-white/20 text-white placeholder:text-white/40'
    : 'bg-white/80 border-black/10 text-stone-900 placeholder:text-stone-400';
  const muted = tokens.muted;

  const shell = (child: ReactNode) => (
    <main className={`relative min-h-[100dvh] font-sans transition-colors duration-500 ${tokens.page}`}>
      <style dangerouslySetInnerHTML={{ __html: palette.css + CSS }} />
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{ backgroundImage: palette.glowImage }}
        aria-hidden="true"
      />
      <div className="relative z-10">{child}</div>
    </main>
  );

  const dirty = content !== null && JSON.stringify(content) !== baseline;

  const reset = () => {
    if (!baseline) return;
    setContent(JSON.parse(baseline) as ContentShape);
    setSaved(false);
    setJustEnabled([]);
    setError('');
  };

  if (status === 'loading') {
    return shell(
      <div className="min-h-[100dvh] flex items-center justify-center">
        <p className={`text-sm font-medium ${muted}`}>Загружаем наполнение…</p>
      </div>,
    );
  }

  if (status === 'needToken') {
    return shell(
      <div className="min-h-[100dvh] flex items-center justify-center p-6">
        <div className={`zovi-pane w-full max-w-md rounded-3xl p-7 shadow-xl ${surface}`}>
          <div className="flex items-center gap-3">
            <span className="text-2xl">🔑</span>
            <h1 className="text-xl font-bold">Нужен ключ организатора</h1>
          </div>
          <p className={`mt-3 text-sm leading-relaxed ${muted}`}>
            Ключ хранится только в том браузере, где создавалось событие. Вставьте ключ один
            раз, и он сохранится здесь.
          </p>

          <label htmlFor="admin-key" className="mt-5 block text-xs font-semibold">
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
            className={`mt-2 w-full rounded-2xl border px-3.5 py-3 font-mono text-[13px] focus:outline-none ${field}`}
          />

          {error ? (
            <p className="mt-3 rounded-2xl bg-rose-500/15 border border-rose-400/40 px-4 py-2.5 text-xs font-medium text-rose-500">
              {error}
            </p>
          ) : null}

          <button
            type="button"
            onClick={submitToken}
            disabled={checking || tokenInput.trim().length === 0}
            className={`mt-4 w-full py-3 text-sm font-bold shadow-lg disabled:opacity-35 active:scale-[0.99] transition ${btnPrimary}`}
          >
            {checking ? 'Проверяем…' : 'Открыть наполнение'}
          </button>

          <a href="/admin" className={`mt-5 block text-center text-sm font-semibold ${muted}`}>
            К списку событий
          </a>
        </div>
      </div>,
    );
  }

  if (status === 'error' || !content) {
    return shell(
      <div className="min-h-[100dvh] flex items-center justify-center p-6">
        <div className={`max-w-sm rounded-3xl p-7 text-center shadow-xl ${surface}`}>
          <h1 className="text-xl font-bold mb-2">Не удалось открыть</h1>
          <p className={`text-sm ${muted}`}>{error}</p>
          <a href="/admin" className={`mt-6 inline-block px-5 py-2.5 text-sm font-bold ${btnPrimary}`}>
            К списку событий
          </a>
        </div>
      </div>,
    );
  }

  const hidden = PAYLOAD_KINDS.filter(
    (kind) => hasPayload(content, kind) && !isEnabled(content, kind),
  );

  const dotFor = (id: TabId): string => {
    if (id === 'main') return 'bg-current opacity-50';
    if (id === 'blocks') return 'bg-current opacity-50';
    if (id === 'music') return content.music.enabled ? 'bg-emerald-400' : 'bg-current opacity-30';
    if (id === 'rsvp') return isEnabled(content, 'rsvp') ? 'bg-emerald-400' : 'bg-current opacity-30';
    if (!hasPayload(content, id)) return 'bg-current opacity-30';
    return isEnabled(content, id) ? 'bg-emerald-400' : 'bg-amber-400';
  };

  const stateBar = (kind: string) => {
    const on = isEnabled(content, kind);
    const fresh = justEnabled.includes(kind);
    return (
      <div className={`flex items-center justify-between gap-3 mb-4 pb-3 border-b ${dark ? 'border-white/15' : 'border-black/5'}`}>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
            on ? 'bg-emerald-500/20 text-emerald-500' : 'bg-amber-500/20 text-amber-600'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${on ? 'bg-emerald-500' : 'bg-amber-500'}`} />
          {on ? (fresh ? 'включена только что' : 'секция включена') : 'гость не увидит'}
        </span>
        <button
          type="button"
          onClick={() => setBlock(kind, !on)}
          className={`shrink-0 px-3.5 py-1.5 text-[11px] font-bold border transition active:scale-95 ${
            on ? btnGhost : btnPrimary
          }`}
        >
          {on ? 'Выключить' : 'Включить'}
        </button>
      </div>
    );
  };

  const contentFor = (kind: string): ReactNode => {
    switch (kind) {
      case 'greeting':
        return (
          <>
            <h3 className="text-base font-bold text-stone-900">Обращение</h3>
            <p className="text-xs text-stone-500 mt-0.5 mb-3">
              Текст под заголовком «Дорогие гости!»
            </p>
            <textarea
              value={content.greeting}
              rows={6}
              placeholder="Будем рады видеть вас на нашем празднике"
              onChange={(event) => patch({ greeting: event.target.value })}
              className="w-full rounded-2xl border border-stone-200 bg-white px-3.5 py-3 text-sm focus:outline-none focus:border-stone-400"
            />
            <input
              type="text"
              value={content.greetingSignature}
              placeholder="Подпись, например: Анна и Пётр"
              onChange={(event) => patch({ greetingSignature: event.target.value })}
              className="mt-3 w-full rounded-2xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-stone-400"
            />
          </>
        );

      case 'timing':
        return <TimingEditor items={content.timing} onChange={(items) => patch({ timing: items })} />;

      case 'dressCode':
        return (
          <DressCodeEditor value={content.dressCode} onChange={(dressCode) => patch({ dressCode })} />
        );

      case 'venue':
        return (
          <>
            <h3 className="text-base font-bold text-stone-900">Место</h3>
            <p className="text-xs text-stone-500 mt-0.5 mb-3">
              Название показывается заголовком, адрес уходит в кнопку карты и на открытку
            </p>
            <input
              type="text"
              value={content.venue.name}
              placeholder="Название площадки"
              onChange={(event) => patch({ venue: { ...content.venue, name: event.target.value } })}
              className="w-full rounded-2xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-stone-400"
            />
            <input
              type="text"
              value={content.venue.address}
              placeholder="Адрес для карты"
              onChange={(event) => patch({ venue: { ...content.venue, address: event.target.value } })}
              className="mt-3 w-full rounded-2xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-stone-400"
            />
          </>
        );

      case 'rsvp':
        return (
          <div>
            <label className="flex items-center justify-between gap-3 mb-4">
              <span className="text-[12px] font-bold text-stone-900">Показывать вопросы гостю</span>
              <input
                type="checkbox"
                checked={content.survey.enabled}
                onChange={(event) => patch({ survey: { ...content.survey, enabled: event.target.checked } })}
                className="h-4 w-4 accent-stone-900"
              />
            </label>
            <SurveyEditor value={content.survey} onChange={(survey) => patch({ survey })} />
            <p className="mt-3 text-[11px] leading-relaxed text-stone-500">
              Ответы появятся на панели события в блоке «Ответы на анкету».
            </p>
          </div>
        );

      case 'outro':
        return (
          <>
            <h3 className="text-base font-bold text-stone-900">Финал</h3>
            <p className="text-xs text-stone-500 mt-0.5 mb-3">
              Текст под заголовком «Ждём вас!»
            </p>
            <textarea
              value={content.outro}
              rows={4}
              placeholder="Обнимаем и очень ждём"
              onChange={(event) => patch({ outro: event.target.value })}
              className="w-full rounded-2xl border border-stone-200 bg-white px-3.5 py-3 text-sm focus:outline-none focus:border-stone-400"
            />
            <input
              type="text"
              value={content.outroSignature}
              placeholder="Подпись"
              onChange={(event) => patch({ outroSignature: event.target.value })}
              className="mt-3 w-full rounded-2xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-stone-400"
            />
          </>
        );

      default:
        return null;
    }
  };

  const pane = () => {
    if (tab === 'blocks') {
      return (
        <BlocksEditor
          blocks={content.blocks}
          cardHref={`/admin/${eventId}`}
          onChange={(blocks) => patch({ blocks })}
          renderContent={(kind) => (CONTENT_KINDS.includes(kind as TabId) ? contentFor(kind) : null)}
        />
      );
    }
    if (tab === 'main') {
      return <MainEditor eventId={eventId} onSaved={() => window.location.reload()} />;
    }
    if (tab === 'rsvp') {
      const on = isEnabled(content, 'rsvp');
      return (
        <>
          {stateBar('rsvp')}
          <h3 className="text-base font-bold text-stone-900">Анкета гостя</h3>
          <p className="text-xs text-stone-500 mt-0.5 mb-4">
            Гость отмечает присутствие. Ответ видит только организатор.
          </p>

          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
              Что увидит гость
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-[11px] font-bold text-emerald-700">✅ Приду</span>
              <span className="rounded-full bg-amber-100 px-3 py-1.5 text-[11px] font-bold text-amber-700">🤔 Не уверен</span>
              <span className="rounded-full bg-rose-100 px-3 py-1.5 text-[11px] font-bold text-rose-700">❌ Не приду</span>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-stone-500">
              Имена гостей не спрашиваются: ссылка персональная, ответ привязан к ней.
              Список других гостей показывается только если включён показ в настройках события.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setBlock('rsvp', !on)}
            className={
              'mt-4 w-full rounded-full px-4 py-3 text-sm font-bold transition active:scale-95 ' +
              (on
                ? 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                : 'bg-stone-900 text-white shadow-lg hover:brightness-110')
            }
          >
            {on ? 'Выключить анкету у гостя' : 'Включить анкету у гостя'}
          </button>

          {inviteToken ? (
            <a
              href={'/i/' + inviteToken + '#rsvp'}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 block rounded-full border border-stone-200 bg-white px-4 py-2.5 text-center text-[11px] font-bold text-stone-700 hover:bg-stone-50 active:scale-95 transition"
            >
              Открыть анкету в превью ↗
            </a>
          ) : null}

          <p className="mt-4 text-[11px] leading-relaxed text-stone-500">
            Ответы сразу попадают в счётчики «Придут / Не уверены / Не придут» на панели события.
          </p>
        </>
      );
    }
    if (tab === 'rsvp') {
      return (
        <>
          {stateBar('rsvp')}
          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <label className="flex items-center justify-between gap-3 mb-4">
              <span className="text-[12px] font-bold text-stone-900">Показывать вопросы гостю</span>
              <input
                type="checkbox"
                checked={content.survey.enabled}
                onChange={(event) => patch({ survey: { ...content.survey, enabled: event.target.checked } })}
                className="h-4 w-4 accent-stone-900"
              />
            </label>
            <SurveyEditor value={content.survey} onChange={(survey) => patch({ survey })} />
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-stone-500">
            Ответы появятся на панели события в блоке «Ответы на анкету».
          </p>
        </>
      );
    }
    if (tab === 'music') {
      return <MusicEditor value={content.music} onChange={(music) => patch({ music })} />;
    }
    return (
      <>
        {stateBar(tab)}
        {contentFor(tab)}
      </>
    );
  };

  return shell(
    <div className="pb-28">
      <div className={`sticky top-0 z-20 backdrop-blur-xl border-b ${dark ? 'bg-black/40 border-white/10' : 'bg-white/60 border-black/5'}`}>
        <div className="mx-auto max-w-2xl px-4 h-14 flex items-center gap-3">
          <a href={`/admin/${eventId}`} className={`shrink-0 px-3 py-1.5 text-xs font-bold border ${btnGhost}`}>
            ← Событие
          </a>
          <p className="flex-1 min-w-0 truncate text-sm font-bold">{title}</p>
          <span className={`shrink-0 hidden sm:inline rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border ${surface}`}>
            {palette.label}
          </span>
          {inviteToken ? (
            <a
              href={`/i/${inviteToken}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`shrink-0 px-3 py-1.5 text-xs font-bold border ${btnGhost}`}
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
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border transition active:scale-95 ${
                  active ? `${btnPrimary} border-transparent shadow-lg` : btnGhost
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
          <div className="zovi-note-in rounded-3xl border border-amber-400/45 bg-amber-400/15 p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="text-xl shrink-0">👁</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-amber-600">
                  Наполнение есть, но секции выключены
                </p>
                <p className={`mt-1 text-xs ${muted}`}>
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
                      className={`px-3 py-1.5 text-[11px] font-bold border active:scale-95 transition ${btnGhost}`}
                    >
                      Включить «{PAYLOAD_LABELS[kind]}»
                    </button>
                  ))}
                  {hidden.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => hidden.forEach((kind) => setBlock(kind, true))}
                      className={`px-3.5 py-1.5 text-[11px] font-bold shadow active:scale-95 transition ${btnPrimary}`}
                    >
                      Включить все
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        <section key={tab} className={`zovi-pane zovi-paper rounded-3xl p-5 shadow-xl border ${dark ? 'border-white/15' : 'border-black/5'}`}>
          {pane()}
        </section>

        {error ? (
          <p className="rounded-2xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-sm font-medium text-rose-500">
            {error}
          </p>
        ) : null}
      </div>

      <div className={`fixed inset-x-0 bottom-0 z-20 backdrop-blur-xl border-t ${dark ? 'bg-black/50 border-white/10' : 'bg-white/70 border-black/5'}`}>
        <div className="mx-auto max-w-2xl px-4 py-3 flex items-center gap-3">
          <p className={`flex-1 min-w-0 truncate text-xs font-medium ${muted}`}>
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
              className={`shrink-0 px-4 py-2 text-xs font-bold border active:scale-95 transition ${btnGhost}`}
            >
              Отменить
            </button>
          ) : null}
          <button
            type="button"
            onClick={save}
            disabled={!dirty || saving}
            className={`shrink-0 px-6 py-2.5 text-sm font-bold shadow-lg disabled:opacity-35 active:scale-95 transition ${btnPrimary}`}
          >
            Сохранить
          </button>
        </div>
      </div>
    </div>,
  );
}
