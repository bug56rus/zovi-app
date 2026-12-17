'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import { playClick } from '../../utils/sound';
import PreviewCard from '../../components/PreviewCard';
import CoverPicker from '../../components/CoverPicker';
import PalettePicker from '../../components/admin/PalettePicker';
import { formatEventDate, formatEventTime, zonedParts } from '../../lib/invite-ui';
import { resolvePalette } from '../../lib/palettes';

const SCRIPT_FONT = 'var(--font-great-vibes)';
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
  const pad = (value: number) => String(value).padStart(2, '0');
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
    title: '', dateTime: '',
    coverImage: '/covers/party/Party-001.jpg',
    textColor: '#000000', fontFamily: 'Great Vibes', textX: 50, textY: 50,
    templateId: 'mint'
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
            coverImage: json.event.coverImage || '/covers/party/Party-001.jpg',
            textColor: json.event.textColor || '#000000',
            fontFamily: json.event.fontFamily || 'Great Vibes',
            textX: json.event.textX ?? 50, textY: json.event.textY ?? 50,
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
          textColor: editForm.textColor,
          fontFamily: editForm.fontFamily,
          textX: Math.round(editForm.textX),
          textY: Math.round(editForm.textY),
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
    const currentName = localNames[inviteId] || '';
    const newName = prompt('Введите имя гостя (хранится только на этом устройстве):', currentName);
    if (newName !== null) {
      const updatedNames = { ...localNames, [inviteId]: newName.trim() };
      setLocalNames(updatedNames);
      localStorage.setItem(`guest_names_${eventId}`, JSON.stringify(updatedNames));
    }
  };

  const shareInvite = async (inviteToken: string) => {
    playClick();
    const url = `${window.location.origin}/i/${inviteToken}`;
    const text = `Приглашаю тебя на «${data.event.title}»! Подтверди участие:`;
    if (navigator.share) { try { await navigator.share({ title: data.event.title, text, url }); } catch (err) {} }
    else { navigator.clipboard.writeText(url); alert('Скопировано!'); }
  };

  const copyLink = (inviteToken: string) => {
    playClick(); navigator.clipboard.writeText(`${window.location.origin}/i/${inviteToken}`); alert('Скопировано!');
  };

  const activePalette = resolvePalette(isEditing ? editForm.templateId : data?.event?.templateId);
  const dark = activePalette.dark;
  const card = `${activePalette.tokens.card} border`;
  const btnPrimary = `${activePalette.tokens.accent} rounded-xl`;
  const btnSecondary = dark
    ? 'bg-white/10 hover:bg-white/20 border-white/15 rounded-xl'
    : 'bg-white/70 hover:bg-white border-black/5 rounded-xl';
  const muted = activePalette.tokens.muted;
  const input = dark
    ? 'bg-white/10 border-white/20 text-white placeholder:text-white/40'
    : 'bg-white/80 border-black/10 text-stone-900 placeholder:text-stone-400';
  const semantic = dark
    ? { go: 'text-emerald-300', maybe: 'text-amber-300', no: 'text-rose-300' }
    : { go: 'text-emerald-600', maybe: 'text-amber-600', no: 'text-rose-600' };

  const shell = (child: React.ReactNode) => (
    <main className={`relative min-h-screen p-6 font-sans transition-colors duration-500 ${activePalette.tokens.page}`}>
      <style dangerouslySetInnerHTML={{ __html: activePalette.css }} />
      <div className="pointer-events-none fixed inset-0 z-0" style={{ backgroundImage: activePalette.glowImage }} aria-hidden="true" />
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
  const venueName = trim(content.venue?.name);
  const venueAddress = trim(content.venue?.address);
  const placeLine = venueAddress || venueName || trim(event.location);
  const greetingExcerpt = trim(content.greeting) || trim(event.description);

  const goingCount = invites.filter((i: any) => i.status === 'going').length;
  const notGoingCount = invites.filter((i: any) => i.status === 'not_going').length;
  const maybeCount = invites.filter((i: any) => i.status === 'maybe').length;
  const currentFont = fontMap[event.fontFamily] || fontMap['Great Vibes'];
  const cardColor = event.textColor || '#000000';

  return shell(
    <>
      {isPreviewOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4" onClick={() => { playClick(); setIsPreviewOpen(false); }}>
          <div className={`relative w-full max-w-md rounded-[28px] p-3 shadow-2xl ${activePalette.tokens.page}`} style={{ backgroundImage: activePalette.glowImage }} onClick={(e) => e.stopPropagation()}>
            <div style={{ containerType: 'inline-size' }} className="relative w-full aspect-[3/4] rounded-3xl overflow-hidden border border-black/10">
              {event.coverImage && <img src={event.coverImage} alt={event.title} className="absolute inset-0 w-full h-full object-cover" />}
              <div className="absolute flex flex-col w-[88%]" style={{ left: `${event.textX || 50}%`, top: `${event.textY || 50}%`, transform: 'translate(-50%, -50%)', fontFamily: SCRIPT_FONT, color: cardColor }}>
                <h1 className="text-[14cqw] drop-shadow-md text-center leading-[1.02]">{event.title}</h1>
                <div className="mt-[2cqw] text-center drop-shadow-sm">
                  <p className="text-[9.5cqw] leading-[1.15]">{dateLine(event.dateTime)}</p>
                  {placeLine && <p className="mt-[1cqw] text-[8.5cqw] leading-[1.15]">📍 {placeLine}</p>}
                </div>
              </div>
            </div>
            <button onClick={() => { playClick(); setIsPreviewOpen(false); }} className="absolute top-5 right-5 bg-black/50 text-white w-10 h-10 rounded-full flex items-center justify-center hover:bg-black/80 transition-all font-bold text-xl">✕</button>
          </div>
        </div>
      )}

      <div className="max-w-2xl mx-auto pt-8">
        <div className="mb-6 flex items-center justify-between gap-3">
          <a href="/admin" className={`px-4 py-2 text-sm font-semibold border ${btnSecondary}`}>← События</a>
          <span className={`rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider border ${card}`}>
            {activePalette.label}
          </span>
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

              <div className="w-full rounded-3xl p-4 shadow-inner" style={{ backgroundImage: activePalette.glowImage, backgroundColor: activePalette.scroll[0] }}>
                <PreviewCard
                  title={editForm.title} dateTime={editForm.dateTime} location={placeLine} description={greetingExcerpt}
                  coverImage={editForm.coverImage} textColor={editForm.textColor} fontFamily={editForm.fontFamily}
                  textX={editForm.textX} textY={editForm.textY}
                  onPositionChange={(x: number, y: number) => setEditForm({ ...editForm, textX: x, textY: y })}
                />
                <p className={`text-center text-[11px] font-semibold uppercase tracking-[0.2em] ${muted}`}>
                  так увидит гость · {activePalette.label}
                </p>
              </div>

              <CoverPicker value={editForm.coverImage} onChange={(url) => setEditForm({ ...editForm, coverImage: url })} />

              <div className={`p-4 rounded-2xl border ${card}`}>
                <label className="text-sm opacity-70 mb-4 block">Настройки текста открытки</label>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex flex-col items-center gap-2 flex-1">
                    <input type="color" value={editForm.textColor} onChange={(e) => setEditForm({ ...editForm, textColor: e.target.value })}
                      className="w-12 h-12 rounded-full cursor-pointer border-0 bg-transparent p-0 shadow-sm" title="Цвет текста" />
                    <span className="text-xs opacity-60">Цвет</span>
                  </div>
                  <div className="flex flex-col items-center gap-2 flex-1">
                    <select value={editForm.fontFamily} onChange={(e) => { playClick(); setEditForm({ ...editForm, fontFamily: e.target.value }); }}
                      className={`w-full max-w-[160px] p-3 rounded-xl border text-sm focus:outline-none truncate ${input}`}
                      style={{ fontFamily: FONT_OPTIONS.find(f => f.name === editForm.fontFamily)?.var }}>
                      {FONT_OPTIONS.map(font => (<option key={font.name} value={font.name} style={{ fontFamily: font.var }}>{font.name}</option>))}
                    </select>
                    <span className="text-xs opacity-60">Шрифт заголовков секций</span>
                  </div>
                </div>
                <p className="mt-3 text-xs opacity-60">Обложка — картинка ссылки в мессенджере и миниатюра в панели. В скролл приглашения она не входит. Открытка, дата и место пишутся Great Vibes.</p>
              </div>

              <div className={`rounded-2xl border p-4 text-sm ${card}`}>
                <p className="font-semibold">Место, обращение, программа и дресс-код</p>
                <p className={`mt-1 text-xs ${muted}`}>Редактируются в «Наполнении приглашения» — здесь только открытка и оформление.</p>
              </div>

              <div className="flex gap-2">
                <button onClick={saveChanges} className={`px-6 py-2.5 font-semibold ${btnPrimary}`}>Сохранить</button>
                <button onClick={() => { playClick(); setIsEditing(false); fetchEventData(true); }} className={`px-6 py-2.5 font-semibold border ${btnSecondary}`}>Отмена</button>
              </div>
            </div>
          ) : (
            <>
              <div className="w-full max-w-[320px] rounded-3xl p-4 mb-4 shadow-xl" style={{ backgroundImage: activePalette.glowImage, backgroundColor: activePalette.scroll[0] }}>
                <div onClick={() => { playClick(); setIsPreviewOpen(true); }} style={{ containerType: 'inline-size' }}
                  className="relative w-full aspect-[3/4] rounded-2xl overflow-hidden cursor-pointer group shadow-lg border border-black/10 transition-transform hover:scale-[1.02]">
                  {event.coverImage && <img src={event.coverImage} alt={event.title} className="absolute inset-0 w-full h-full object-cover" />}
                  <div className="absolute flex flex-col w-[88%]" style={{ left: `${event.textX || 50}%`, top: `${event.textY || 50}%`, transform: 'translate(-50%, -50%)', fontFamily: SCRIPT_FONT, color: cardColor }}>
                    <h1 className="text-[14cqw] drop-shadow-md text-center leading-[1.02] line-clamp-3">{event.title}</h1>
                    <p className="text-[9.5cqw] text-center drop-shadow-sm mt-[2cqw] leading-[1.15]">{dateLine(event.dateTime)}</p>
                  </div>
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="text-white font-medium text-xs bg-black/50 px-3 py-1.5 rounded-full backdrop-blur-sm">🔍 Открыть</span>
                  </div>
                </div>
              </div>

              <div className="text-center w-full">
                <p className={`text-sm font-medium ${muted}`}>📍 {placeLine || 'Место не указано'}</p>
                {greetingExcerpt && <p className={`mt-1 text-sm opacity-80 line-clamp-2 max-w-sm mx-auto ${muted}`}>{greetingExcerpt}</p>}
                <button onClick={() => { playClick(); setIsEditing(true); }} className={`mt-4 px-6 py-2 text-sm font-semibold border transition-all shadow-sm active:scale-95 ${btnSecondary}`}>✏️ Редактировать открытку</button>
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
              <span className={`block text-xs ${muted}`}>Секции, программа дня, дресс-код, место, музыка</span>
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

        <h3 className="text-xl font-semibold mb-4">Ваши приглашения ({invites.length})</h3>
        <div className="flex flex-col gap-3">
          {invites.map((invite: any, index: number) => {
            const displayName = localNames[invite.id] || `Гость #${index + 1}`;
            return (
              <div key={invite.id} className={`flex items-center justify-between p-4 rounded-2xl ${card}`}>
                <div className="flex items-center gap-2 min-w-0">
                  <strong className="text-lg truncate">{displayName}</strong>
                  <button onClick={() => renameGuest(invite.id)} className="opacity-60 hover:opacity-100 px-1" title="Переименовать">✏️</button>
                  <span>{invite.status === 'going' ? '✅' : invite.status === 'maybe' ? '🤔' : invite.status === 'not_going' ? '❌' : '⏳'}</span>
                </div>
                <div className="flex gap-2 text-sm shrink-0">
                  <a href={`/i/${invite.inviteToken}`} target="_blank" rel="noopener noreferrer" onClick={() => playClick()} className={`px-3 py-2 font-medium border active:scale-95 ${btnSecondary}`}>👁</a>
                  <button onClick={() => copyLink(invite.inviteToken)} className={`px-3 py-2 font-medium border active:scale-95 ${btnSecondary}`}>📋</button>
                  <button onClick={() => shareInvite(invite.inviteToken)} className={`px-3 py-2 font-medium border active:scale-95 ${btnSecondary}`}>↗</button>
                  <button onClick={() => deleteInvite(invite.id)} className="px-3 py-2 bg-rose-500/20 text-rose-500 rounded-xl hover:bg-rose-500/40 active:scale-95 font-medium">✕</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
