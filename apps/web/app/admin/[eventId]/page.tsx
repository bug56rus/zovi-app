'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import { playClick } from '../../utils/sound';
import CoverPicker from '../../components/CoverPicker';
import PalettePicker from '../../components/admin/PalettePicker';
import { formatEventDate, formatEventTime, zonedParts } from '../../lib/invite-ui';
import { resolvePalette } from '../../lib/palettes';
import { coverCaption, DEFAULT_COVER } from '../../lib/covers';

const EVENT_UTC_OFFSET = '+03:00';

const FONT_OPTIONS = [
  { name: 'Montserrat', var: 'var(--font-montserrat)' },
  { name: 'Playfair Display', var: 'var(--font-playfair)' },
  { name: 'Great Vibes', var: 'var(--font-great-vibes)' },
  { name: 'Caveat', var: 'var(--font-caveat)' },
  { name: 'Oswald', var: 'var(--font-oswald)' },
  { name: 'Literata', var: 'var(--font-literata)' },
  { name: 'Poiret One', var: 'var(--font-poiret)' }
];

const fontMap: Record<string, string> = {
  'Montserrat': 'var(--font-montserrat)', 'Playfair Display': 'var(--font-playfair)',
  'Great Vibes': 'var(--font-great-vibes)', 'Caveat': 'var(--font-caveat)',
  'Oswald': 'var(--font-oswald)', 'Literata': 'var(--font-literata)', 'Poiret One': 'var(--font-poiret)',
};

function toInputValue(iso: unknown): string {
  const parts = zonedParts(iso);
  if (!parts) return '';
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`;
}

function fromInputValue(value: string): string {
  return value ? `${value}:00${EVENT_UTC_OFFSET}` : '';
}

function dateLine(iso: unknown): string {
  const time = formatEventTime(iso);
  const date = formatEventDate(iso);
  return time ? `${date} · ${time}` : date;
}

function trim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export default function EventDashboard() {
  const { eventId } = useParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const isEditingRef = useRef(isEditing);

  useEffect(() => { isEditingRef.current = isEditing; }, [isEditing]);

  const [editForm, setEditForm] = useState({
    title: '', dateTime: '', coverImage: DEFAULT_COVER,
    fontFamily: 'Great Vibes', templateId: 'mint'
  });

  const [localNames, setLocalNames] = useState<Record<string, string>>({});

  useEffect(() => {
    const saved = localStorage.getItem(`guest_names_${eventId}`);
    if (saved) { try { setLocalNames(JSON.parse(saved)); } catch (e) {} }
  }, [eventId]);

  const fetchEventData = async (isBackground = false) => {
    const adminToken = localStorage.getItem(`admin_token_${eventId}`);
    if (!adminToken) { setError('Нет доступа'); setLoading(false); return; }
    if (isBackground) setRefreshing(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/events/${eventId}`, { headers: { 'X-Admin-Token': adminToken }, cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setData(json);
        if (!isEditingRef.current) {
          setEditForm({
            title: json.event.title,
            dateTime: toInputValue(json.event.dateTime),
            coverImage: json.event.coverImage || DEFAULT_COVER,
            fontFamily: json.event.fontFamily || 'Great Vibes',
            templateId: json.event.templateId || 'mint'
          });
        }
      } else setError('Ошибка данных');
    } catch (e) { if (!isBackground) setError('Ошибка сети'); }
    if (isBackground) setRefreshing(false); else setLoading(false);
  };

  useEffect(() => {
    fetchEventData();
    const interval = setInterval(() => fetchEventData(true), 5000);
    return () => clearInterval(interval);
  }, [eventId]);

  const saveChanges = async () => {
    playClick();
    const adminToken = localStorage.getItem(`admin_token_${eventId}`);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/events/${eventId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': adminToken as string },
        body: JSON.stringify({
          title: editForm.title,
          dateTime: fromInputValue(editForm.dateTime),
          coverImage: editForm.coverImage,
          fontFamily: editForm.fontFamily,
          templateId: editForm.templateId,
        })
      });
      if (res.ok) { setIsEditing(false); await fetchEventData(true); } else alert('Ошибка при сохранении');
    } catch (e) { alert('Ошибка сети'); }
  };

  const generateInvite = async () => {
    playClick(); setGenerating(true);
    const adminToken = localStorage.getItem(`admin_token_${eventId}`);
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL}/events/${eventId}/invites`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin-Token': adminToken as string }, body: JSON.stringify({ count: 1 }) });
      await fetchEventData(true);
    } catch (e) { alert('Ошибка при создании ссылки'); }
    setGenerating(false);
  };

  const deleteInvite = async (inviteId: string) => {
    if (!confirm('Удалить ссылку? Гость потеряет доступ.')) return;
    playClick();
    const adminToken = localStorage.getItem(`admin_token_${eventId}`);
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL}/events/${eventId}/invites/${inviteId}`, { method: 'DELETE', headers: { 'X-Admin-Token': adminToken as string } });
      await fetchEventData(true);
    } catch (e) { alert('Ошибка при удалении'); }
  };

  const renameGuest = (inviteId: string) => {
    playClick();
    const newName = prompt('Имя гостя (хранится только на этом устройстве):', localNames[inviteId] || '');
    if (newName !== null) {
      const updated = { ...localNames, [inviteId]: newName.trim() };
      setLocalNames(updated);
      localStorage.setItem(`guest_names_${eventId}`, JSON.stringify(updated));
    }
  };

  const shareInvite = async (inviteToken: string) => {
    playClick();
    const url = `${window.location.origin}/i/${inviteToken}`;
    if (navigator.share) { try { await navigator.share({ title: coverCaption(data.event.coverImage), text: `${data.event.title} — ${dateLine(data.event.dateTime)}`, url }); } catch (err) {} }
    else { navigator.clipboard.writeText(url); alert('Скопировано!'); }
  };

  const copyLink = (inviteToken: string) => {
    playClick(); navigator.clipboard.writeText(`${window.location.origin}/i/${inviteToken}`); alert('Скопировано!');
  };

  const palette = resolvePalette(isEditing ? editForm.templateId : data?.event?.templateId);
  const dark = palette.dark;
  const card = `${palette.tokens.card} border`;
  const btnPrimary = `${palette.tokens.accent} rounded-xl`;
  const btnSecondary = dark ? 'bg-white/10 hover:bg-white/20 border-white/15 rounded-xl' : 'bg-white/70 hover:bg-white border-black/5 rounded-xl';
  const muted = palette.tokens.muted;
  const input = dark ? 'bg-white/10 border-white/20 text-white placeholder:text-white/40' : 'bg-white/80 border-black/10 text-stone-900 placeholder:text-stone-400';
  const semantic = dark ? { go: 'text-emerald-300', maybe: 'text-amber-300', no: 'text-rose-300' } : { go: 'text-emerald-600', maybe: 'text-amber-600', no: 'text-rose-600' };

  const shell = (child: React.ReactNode) => (
    <main className={`relative min-h-screen p-6 font-sans transition-colors duration-500 ${palette.tokens.page}`}>
      <style dangerouslySetInnerHTML={{ __html: palette.css }} />
      <div className="pointer-events-none fixed inset-0 z-0" style={{ backgroundImage: palette.glowImage }} aria-hidden="true" />
      <div className="relative z-10">{child}</div>
    </main>
  );

  if (loading) return shell(<div className="min-h-[70vh] flex items-center justify-center">Загрузка…</div>);
  if (error) return shell(
    <div className="min-h-[70vh] flex items-center justify-center">
      <div className={`rounded-3xl p-7 text-center ${card}`}>
        <p className="text-lg font-bold">{error}</p>
        <a href="/admin" className={`mt-5 inline-block px-5 py-2.5 text-sm font-bold ${btnPrimary}`}>К списку событий</a>
      </div>
    </div>
  );
  if (!data) return null;

  const { event, invites } = data;
  const content = event.content ?? {};
  const placeLine = trim(content.venue?.address) || trim(content.venue?.name) || trim(event.location);
  const greetingExcerpt = trim(content.greeting) || trim(event.description);
  const caption = coverCaption(isEditing ? editForm.coverImage : event.coverImage);
  const goingCount = invites.filter((i: any) => i.status === 'going').length;
  const notGoingCount = invites.filter((i: any) => i.status === 'not_going').length;
  const maybeCount = invites.filter((i: any) => i.status === 'maybe').length;

  const exportPdf = () => {
    playClick();
    if (!invites.length) { alert('Список гостей пуст — выгружать нечего.'); return; }

    const questions = Array.isArray(content?.survey?.questions) ? content.survey.questions : [];
    const labelOf = (id: string) => {
      const found = questions.find((question: any) => question?.id === id);
      const label = typeof found?.label === 'string' ? found.label.trim() : '';
      return label || 'Вопрос';
    };
    const statusText = (value: string) =>
      value === 'going' ? 'Придёт' : value === 'maybe' ? 'Не уверен' : value === 'not_going' ? 'Не придёт' : 'Нет ответа';
    const esc = (value: unknown) =>
      String(value ?? '').replace(/[&<>"]/g, (ch) =>
        ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : '&quot;',
      );

    const rows = invites
      .map((invite: any, index: number) => {
        const entries = Object.entries(invite.answers ?? {}).filter(([, value]) =>
          Array.isArray(value) ? value.length > 0 : String(value ?? '').trim().length > 0,
        );
        const answers = entries.length
          ? entries
              .map(([id, value]) =>
                `<div class="answer"><b>${esc(labelOf(id))}:</b> ${esc(Array.isArray(value) ? value.join(', ') : value)}</div>`,
              )
              .join('')
          : '<span class="muted">—</span>';
        return `<tr>
          <td class="num">${index + 1}</td>
          <td class="name">${esc(localNames[invite.id] || `Гость #${index + 1}`)}</td>
          <td class="status s-${esc(invite.status || 'none')}">${esc(statusText(invite.status))}</td>
          <td>${answers}</td>
        </tr>`;
      })
      .join('');

    const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8" />
<title>${esc(event.title)} — список гостей</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; color: #1c1917; }
  .toolbar { position: sticky; top: 0; z-index: 5; display: flex; gap: 10px; align-items: center; padding: 12px 16px; background: #1c1917; color: #fff; user-select: none; -webkit-user-select: none; box-shadow: 0 6px 18px rgba(0,0,0,.28); }
  .toolbar button { border: 0; border-radius: 999px; padding: 9px 18px; font-weight: 700; font-size: 13px; cursor: pointer; transition: transform .12s ease, filter .12s ease, background .12s ease; }
  .toolbar button:active { transform: scale(.96); }
  .toolbar button:focus-visible { outline: 2px solid #fbbf24; outline-offset: 2px; }
  .toolbar .primary { background: #fff; color: #1c1917; }
  .toolbar .primary:hover { filter: brightness(.94); }
  .toolbar .ghost { margin-left: auto; background: transparent; color: #fff; border: 1px solid rgba(255,255,255,.45); }
  .toolbar .ghost:hover { background: #be123c; border-color: #be123c; }
  .toolbar .hint { font-size: 12px; opacity: .82; }
  .sheet { padding: 22px 26px 34px; }
  h1 { font-size: 24px; margin: 0 0 4px; }
  .sub { font-size: 13px; color: #57534e; margin: 0 0 2px; }
  .counts { display: flex; gap: 8px; margin: 14px 0 18px; flex-wrap: wrap; }
  .chip { border: 1px solid #e7e5e4; border-radius: 999px; padding: 5px 12px; font-size: 12px; font-weight: 700; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border: 1px solid #e7e5e4; padding: 8px 9px; vertical-align: top; text-align: left; }
  th { background: #fafaf9; font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: #57534e; }
  tr { break-inside: avoid; }
  .num { width: 34px; color: #a8a29e; }
  .name { width: 150px; font-weight: 700; }
  .status { width: 92px; font-weight: 700; }
  .s-going { color: #047857; } .s-maybe { color: #b45309; } .s-not_going { color: #be123c; } .s-none { color: #78716c; }
  .answer { margin: 0 0 3px; }
  .answer b { color: #57534e; font-weight: 600; }
  .muted { color: #a8a29e; }
  footer { margin-top: 18px; font-size: 11px; color: #78716c; display: flex; justify-content: space-between; }
  @media print { .toolbar { display: none; } .sheet { padding: 0; } }
</style></head>
<body>
  <div class="toolbar">
    <button class="primary" onclick="window.print()">🖨 Сохранить в PDF</button>
    <span class="hint" id="hint">В диалоге печати выберите «Сохранить как PDF»</span>
    <button class="ghost" onclick="closeReport()" title="Закрыть вкладку — Esc или ⌘W">✕ Закрыть</button>
  </div>
  <div class="sheet">
    <h1>${esc(event.title)}</h1>
    <p class="sub">${esc(dateLine(event.dateTime))}</p>
    <p class="sub">${esc(placeLine || 'Место не указано')}</p>
    <div class="counts">
      <span class="chip">Всего: ${invites.length}</span>
      <span class="chip">Придут: ${goingCount}</span>
      <span class="chip">Не уверены: ${maybeCount}</span>
      <span class="chip">Не придут: ${notGoingCount}</span>
    </div>
    <table>
      <thead><tr><th>№</th><th>Гость</th><th>Статус</th><th>Ответы анкеты</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <footer><span>Зови · список гостей</span><span>Сформировано ${esc(new Date().toLocaleString('ru-RU'))}</span></footer>
  </div>
<script>
  function closeReport() {
    try { window.close(); } catch (e) {}
    setTimeout(function () {
      var hint = document.getElementById('hint');
      if (hint) hint.textContent = 'Браузер не дал закрыть вкладку — закройте её вручную: ⌘W';
    }, 150);
  }
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeReport();
  });
  window.addEventListener('afterprint', function () {
    var hint = document.getElementById('hint');
    if (hint) hint.textContent = 'Готово. Закройте вкладку кнопкой «Закрыть» или клавишей Esc.';
  });
</script>
</body></html>`;

    const win = window.open('', '_blank', 'width=980,height=760');
    if (!win) { alert('Браузер заблокировал окно. Разрешите всплывающие окна для этого сайта и повторите.'); return; }
    win.document.open();
    win.document.write(html);
    win.document.close();
    window.setTimeout(() => { try { win.focus(); win.print(); } catch { /* пользователь нажмёт сам */ } }, 450);
  };


  return shell(
    <>
      {isPreviewOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4" onClick={() => { playClick(); setIsPreviewOpen(false); }}>
          <div className="relative w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
            <img src={event.coverImage} alt={caption} className="w-full rounded-3xl shadow-2xl border border-white/20" />
            <p className="mt-3 text-center text-sm font-semibold text-white/80">{caption}</p>
            <button onClick={() => { playClick(); setIsPreviewOpen(false); }} className="absolute -top-3 -right-3 bg-white text-black w-10 h-10 rounded-full flex items-center justify-center hover:scale-105 transition font-bold text-xl shadow-lg">✕</button>
          </div>
        </div>
      )}

      <div className="max-w-2xl mx-auto pt-8">
        <div className="mb-6 flex items-center justify-between gap-3">
          <a href="/admin" className={`px-4 py-2 text-sm font-semibold border ${btnSecondary}`}>← События</a>
          <span className={`rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider border ${card}`}>{palette.label}</span>
          {!isEditing && (
            <button onClick={() => { playClick(); fetchEventData(true); }} disabled={refreshing}
              className={`p-3 border transition-all ${btnSecondary} ${refreshing ? 'opacity-50' : 'hover:scale-105 active:scale-95'}`}>{refreshing ? '⏳' : '🔄'}</button>
          )}
        </div>

        <div className="mb-8 flex flex-col items-center">
          {isEditing ? (
            <div className="flex flex-col gap-4 w-full">
              <input type="text" value={editForm.title} onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                className={`text-3xl font-bold w-full border rounded-xl px-3 py-2 focus:outline-none ${input}`} />

              <div className="w-full overflow-hidden">
                <input type="datetime-local" value={editForm.dateTime} onChange={e => setEditForm({ ...editForm, dateTime: e.target.value })}
                  className={`w-full max-w-full min-w-0 box-border appearance-none border rounded-xl px-3 py-2 focus:outline-none ${input}`} />
                <p className={`mt-1 text-xs ${muted}`}>Время московское (UTC+3)</p>
              </div>

              <div className={`w-full rounded-3xl border p-4 ${card}`}>
                <PalettePicker value={editForm.templateId} onChange={(templateId) => { playClick(); setEditForm({ ...editForm, templateId }); }} />
              </div>

              <CoverPicker value={editForm.coverImage} onChange={(url) => { playClick(); setEditForm({ ...editForm, coverImage: url }); }} />

              <div className={`p-4 rounded-2xl border ${card}`}>
                <label className="text-sm opacity-70 mb-3 block">Шрифт заголовков секций</label>
                <select value={editForm.fontFamily} onChange={(e) => { playClick(); setEditForm({ ...editForm, fontFamily: e.target.value }); }}
                  className={`w-full p-3 rounded-xl border text-sm focus:outline-none ${input}`}
                  style={{ fontFamily: FONT_OPTIONS.find(f => f.name === editForm.fontFamily)?.var }}>
                  {FONT_OPTIONS.map(font => (<option key={font.name} value={font.name} style={{ fontFamily: font.var }}>{font.name}</option>))}
                </select>
                <p className="mt-3 text-xs opacity-60">
                  Открытка готовая: надпись уже в картинке, двигать текст не нужно. Эта же картинка — превью ссылки в мессенджере.
                </p>
              </div>

              <div className={`rounded-2xl border p-4 text-sm ${card}`}>
                <p className="font-semibold">Место, обращение, программа и дресс-код</p>
                <p className={`mt-1 text-xs ${muted}`}>Редактируются в «Наполнении приглашения».</p>
              </div>

              <div className="flex gap-2">
                <button onClick={saveChanges} className={`px-6 py-2.5 font-semibold ${btnPrimary}`}>Сохранить</button>
                <button onClick={() => { playClick(); setIsEditing(false); fetchEventData(true); }} className={`px-6 py-2.5 font-semibold border ${btnSecondary}`}>Отмена</button>
              </div>
            </div>
          ) : (
            <>
              <div className="w-full max-w-[340px] mb-4">
                <button onClick={() => { playClick(); setIsPreviewOpen(true); }} className="group relative block w-full overflow-hidden rounded-3xl border border-black/10 shadow-xl transition-transform hover:scale-[1.02] active:scale-100">
                  <img src={event.coverImage} alt={caption} className="w-full" />
                  <span className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="text-white text-xs font-medium bg-black/50 px-3 py-1.5 rounded-full backdrop-blur-sm">🔍 Открыть</span>
                  </span>
                </button>
                <p className={`mt-2 text-center text-[11px] font-semibold uppercase tracking-[0.18em] ${muted}`}>{caption}</p>
              </div>

              <div className="text-center w-full">
                <h1 className="text-2xl font-bold" style={{ fontFamily: fontMap[event.fontFamily] || fontMap['Great Vibes'] }}>{event.title}</h1>
                <p className={`mt-1 text-sm font-medium ${muted}`}>{dateLine(event.dateTime)}</p>
                <p className={`text-sm font-medium ${muted}`}>📍 {placeLine || 'Место не указано'}</p>
                {greetingExcerpt && <p className={`mt-1 text-sm opacity-80 line-clamp-2 max-w-sm mx-auto ${muted}`}>{greetingExcerpt}</p>}
                <button onClick={() => { playClick(); setIsEditing(true); }} className={`mt-4 px-6 py-2 text-sm font-semibold border transition-all shadow-sm active:scale-95 ${btnSecondary}`}>✏️ Редактировать</button>
              </div>
            </>
          )}
        </div>

        {!isEditing && (
          <a href={`/admin/${eventId}/content`} onClick={() => playClick()}
            className={`flex items-center gap-3 w-full p-4 mb-8 border transition-all hover:scale-[1.01] active:scale-[0.99] shadow-sm rounded-2xl ${card}`}>
            <span className="text-2xl shrink-0">🧩</span>
            <span className="flex-1 min-w-0 text-left">
              <span className="block font-semibold">Наполнение приглашения</span>
              <span className={`block text-xs ${muted}`}>Программа дня, дресс-код, место, музыка</span>
            </span>
            <span className={`shrink-0 text-lg ${muted}`}>→</span>
          </a>
        )}

        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className={`p-4 rounded-2xl text-center ${card}`}>
            <div className={`text-3xl font-bold ${semantic.go}`}>{goingCount}</div>
            <div className={`text-xs uppercase tracking-wider ${muted}`}>Придут</div>
          </div>
          <div className={`p-4 rounded-2xl text-center ${card}`}>
            <div className={`text-3xl font-bold ${semantic.maybe}`}>{maybeCount}</div>
            <div className={`text-xs uppercase tracking-wider ${muted}`}>Не уверены</div>
          </div>
          <div className={`p-4 rounded-2xl text-center ${card}`}>
            <div className={`text-3xl font-bold ${semantic.no}`}>{notGoingCount}</div>
            <div className={`text-xs uppercase tracking-wider ${muted}`}>Не придут</div>
          </div>
        </div>

        <button onClick={generateInvite} disabled={generating} className={`w-full py-4 mb-8 font-semibold transition-transform hover:scale-[1.02] active:scale-[0.98] shadow-lg ${btnPrimary}`}>
          {generating ? 'Создаем…' : '+ Создать новую ссылку'}
        </button>

        <div className="flex items-center justify-between gap-3 mb-4">
          <h3 className="text-xl font-semibold">Ваши приглашения ({invites.length})</h3>
          <button
            onClick={exportPdf}
            className={`shrink-0 px-4 py-2 text-xs font-bold border active:scale-95 transition hover:scale-105 ${btnSecondary}`}
            title="Выгрузить список гостей в PDF"
          >
            🖨 PDF
          </button>
        </div>
        <div className="flex flex-col gap-3">
          {invites.map((invite: any, index: number) => {
            const surveyQuestions = Array.isArray(content?.survey?.questions) ? content.survey.questions : [];
            const answerEntries = Object.entries(invite.answers ?? {}).filter(([, value]) =>
              Array.isArray(value) ? value.length > 0 : String(value ?? '').trim().length > 0,
            );
            const labelOf = (id: string) => {
              const found = surveyQuestions.find((question: any) => question?.id === id);
              const label = typeof found?.label === 'string' ? found.label.trim() : '';
              return label || 'Вопрос';
            };
            const statusIcon =
              invite.status === 'going' ? '✅' : invite.status === 'maybe' ? '🤔' : invite.status === 'not_going' ? '❌' : '⏳';

            return (
              <div key={invite.id} className={`rounded-2xl overflow-hidden ${card}`}>
                <div className="flex items-center justify-between gap-2 p-4">
                  <div className="flex items-center gap-2 min-w-0">
                    <strong className="text-lg truncate">{localNames[invite.id] || `Гость #${index + 1}`}</strong>
                    <button onClick={() => renameGuest(invite.id)} className="opacity-60 hover:opacity-100 px-1" title="Переименовать">✏️</button>
                    <span>{statusIcon}</span>
                    {answerEntries.length > 0 ? (
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold border ${btnSecondary}`}>
                        💬 {answerEntries.length}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex gap-2 text-sm shrink-0">
                    <a href={`/i/${invite.inviteToken}`} target="_blank" rel="noopener noreferrer" onClick={() => playClick()} className={`px-3 py-2 font-medium border active:scale-95 ${btnSecondary}`}>👁</a>
                    <button onClick={() => copyLink(invite.inviteToken)} className={`px-3 py-2 font-medium border active:scale-95 ${btnSecondary}`}>📋</button>
                    <button onClick={() => shareInvite(invite.inviteToken)} className={`px-3 py-2 font-medium border active:scale-95 ${btnSecondary}`}>↗</button>
                    <button onClick={() => deleteInvite(invite.id)} className="px-3 py-2 bg-rose-500/20 text-rose-500 rounded-xl hover:bg-rose-500/40 active:scale-95 font-medium">✕</button>
                  </div>
                </div>

                {answerEntries.length > 0 ? (
                  <dl className={`px-4 pb-4 pt-3 border-t flex flex-col gap-2 ${dark ? 'border-white/10' : 'border-black/5'}`}>
                    {answerEntries.map(([questionId, value]) => (
                      <div key={questionId} className="text-[12px] leading-relaxed">
                        <dt className={`font-semibold ${muted}`}>{labelOf(questionId)}</dt>
                        <dd className="font-medium break-words">
                          {Array.isArray(value) ? value.join(', ') : String(value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
