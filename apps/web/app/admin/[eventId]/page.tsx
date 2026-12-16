'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import { playClick } from '../../utils/sound';
import { useTheme } from '../../context/ThemeContext';
import PreviewCard from '../../components/PreviewCard';
import CoverPicker from '../../components/CoverPicker';
import PalettePicker from '../../components/admin/PalettePicker';
import { formatEventDate, formatEventTime, zonedParts } from '../../lib/invite-ui';
import { resolvePalette } from '../../lib/palettes';

const SCRIPT_FONT = 'var(--font-great-vibes)';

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

/**
 * The datetime-local input must show EVENT time, not UTC and not browser time.
 * Moscow has been a fixed UTC+3 since 2014, so an explicit offset is exact.
 */
const EVENT_UTC_OFFSET = '+03:00';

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

export default function EventDashboard() {
  const { eventId } = useParams();
  const { theme } = useTheme();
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
    title: '', dateTime: '', location: '', description: '',
    coverImage: '/covers/party/Party-001.jpg',
    textColor: '#000000', fontFamily: 'Great Vibes', textX: 50, textY: 50,
    templateId: 'powder'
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
            location: json.event.location || '', description: json.event.description || '',
            coverImage: json.event.coverImage || '/covers/party/Party-001.jpg',
            textColor: json.event.textColor || '#000000', fontFamily: json.event.fontFamily || 'Great Vibes',
            textX: json.event.textX ?? 50, textY: json.event.textY ?? 50,
            templateId: json.event.templateId || 'powder'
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
        body: JSON.stringify({ ...editForm, dateTime: fromInputValue(editForm.dateTime) })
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
    if (!confirm('Удалить?')) return;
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
    const newName = prompt('Введите имя гостя:', currentName);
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

  const styles = {
    classic: { bg: "bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white", card: "bg-white/5 border-white/10", btnPrimary: "bg-white text-black", btnSecondary: "bg-white/10 hover:bg-white/20 border-white/10", textMuted: "text-gray-400", input: "bg-black/20 border-white/10 text-white" },
    light: { bg: "bg-gradient-to-br from-gray-50 to-gray-200 text-gray-900", card: "bg-white/80 border-white shadow-sm", btnPrimary: "bg-blue-600 text-white", btnSecondary: "bg-gray-200 hover:bg-gray-300 border-gray-300", textMuted: "text-gray-500", input: "bg-gray-100 border-gray-300 text-gray-900" },
    kids: { bg: "bg-gradient-to-br from-yellow-200 via-pink-200 to-indigo-200 text-indigo-900", card: "bg-white/60 border-2 border-white rounded-3xl shadow-sm", btnPrimary: "bg-indigo-500 text-white rounded-full", btnSecondary: "bg-white/50 hover:bg-white/80 border-white/50 rounded-full", textMuted: "text-indigo-700", input: "bg-white/50 border-indigo-200 text-indigo-900" }
  };
  const s = styles[theme as keyof typeof styles] || styles.kids;

  if (loading) return <div className={`min-h-screen flex items-center justify-center font-sans ${s.bg}`}>Загрузка...</div>;
  if (error) return <div className="min-h-screen bg-red-500 flex items-center justify-center text-white font-sans">{error}</div>;
  if (!data) return null;

  const { event, invites } = data;
  const goingCount = invites.filter((i: any) => i.status === 'going').length;
  const notGoingCount = invites.filter((i: any) => i.status === 'not_going').length;
  const maybeCount = invites.filter((i: any) => i.status === 'maybe').length;

  const currentFont = fontMap[event.fontFamily] || fontMap['Great Vibes'];
  const cardColor = event.textColor || '#000000';
  const palette = resolvePalette(isEditing ? editForm.templateId : event.templateId);

  return (
    <main className={`min-h-screen p-6 font-sans transition-colors duration-500 ${s.bg}`}>

      {isPreviewOpen && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4" onClick={() => { playClick(); setIsPreviewOpen(false); }}>
          <div className={`relative w-full max-w-md rounded-[28px] p-3 shadow-2xl ${palette.tokens.page}`} style={{ backgroundImage: palette.glowImage }} onClick={(e) => e.stopPropagation()}>
            <div style={{ containerType: 'inline-size' }} className="relative w-full aspect-[3/4] rounded-3xl overflow-hidden border border-black/10">
              {event.coverImage && <img src={event.coverImage} alt={event.title} className="absolute inset-0 w-full h-full object-cover" />}

              <div className="absolute flex flex-col w-[88%]" style={{ left: `${event.textX || 50}%`, top: `${event.textY || 50}%`, transform: 'translate(-50%, -50%)', fontFamily: SCRIPT_FONT, color: cardColor }}>
                <h1 className="text-[14cqw] drop-shadow-md text-center leading-[1.02]">{event.title}</h1>
                <div className="mt-[2cqw] text-center drop-shadow-sm">
                  <p className="text-[9.5cqw] leading-[1.15]">{dateLine(event.dateTime)}</p>
                  {event.location && <p className="mt-[1cqw] text-[8.5cqw] leading-[1.15]">📍 {event.location}</p>}
                </div>
              </div>
            </div>

            <button onClick={() => { playClick(); setIsPreviewOpen(false); }} className="absolute top-5 right-5 bg-black/50 text-white w-10 h-10 rounded-full flex items-center justify-center hover:bg-black/80 transition-all font-bold text-xl">✕</button>
          </div>
        </div>
      )}

      <div className="max-w-2xl mx-auto pt-10">
        <div className="mb-8 flex justify-between items-start">
          <div className="w-full mr-4 flex flex-col items-center">
            {isEditing ? (
              <div className="flex flex-col gap-3 w-full">
                <input type="text" value={editForm.title} onChange={e => setEditForm({...editForm, title: e.target.value})} className={`text-3xl font-bold w-full border rounded-xl px-3 py-2 focus:outline-none ${s.input}`} />
                <div className="w-full overflow-hidden">
                  <input type="datetime-local" value={editForm.dateTime} onChange={e => setEditForm({...editForm, dateTime: e.target.value})} className={`w-[100%] max-w-[100%] min-w-0 box-border appearance-none border rounded-xl px-3 py-2 focus:outline-none ${s.input}`} />
                  <p className={`mt-1 text-xs ${s.textMuted}`}>Время московское (UTC+3)</p>
                </div>
                <input type="text" value={editForm.location} onChange={e => setEditForm({...editForm, location: e.target.value})} className={`w-full border rounded-xl px-3 py-2 focus:outline-none ${s.input}`} placeholder="Место" />
                <textarea value={editForm.description} onChange={e => setEditForm({...editForm, description: e.target.value})} className={`w-full border rounded-xl px-3 py-2 focus:outline-none ${s.input}`} placeholder="Описание" rows={2} />

                <div className={`w-full rounded-3xl p-4 ${palette.tokens.page}`} style={{ backgroundImage: palette.glowImage }}>
                  <PreviewCard
                    title={editForm.title} dateTime={editForm.dateTime} location={editForm.location} description={editForm.description}
                    coverImage={editForm.coverImage} textColor={editForm.textColor} fontFamily={editForm.fontFamily}
                    textX={editForm.textX} textY={editForm.textY}
                    onPositionChange={(x: number, y: number) => setEditForm({ ...editForm, textX: x, textY: y })}
                  />
                  <p className="text-center text-[11px] font-semibold uppercase tracking-[0.2em] opacity-70">
                    фон гостя · {palette.label}
                  </p>
                </div>

                <div className={`w-full rounded-2xl border p-4 ${s.card}`}>
                  <PalettePicker
                    value={editForm.templateId}
                    onChange={(templateId) => { playClick(); setEditForm({ ...editForm, templateId }); }}
                  />
                </div>

                <CoverPicker value={editForm.coverImage} onChange={(url) => setEditForm({ ...editForm, coverImage: url })} />

                <div className="bg-black/5 p-4 rounded-xl border border-black/10">
                  <label className="text-sm opacity-70 mb-4 block">Настройки текста</label>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-col items-center gap-2 flex-1">
                      <input type="color" value={editForm.textColor} onChange={(e) => setEditForm({...editForm, textColor: e.target.value})} className="w-12 h-12 rounded-full cursor-pointer border-0 bg-transparent p-0 shadow-sm" title="Цвет текста" />
                      <span className="text-xs opacity-60">Цвет</span>
                    </div>
                    <div className="flex flex-col items-center gap-2 flex-1">
                      <select value={editForm.fontFamily} onChange={(e) => { playClick(); setEditForm({ ...editForm, fontFamily: e.target.value }); }}
                        className={`w-full max-w-[150px] p-3 rounded-xl border text-sm focus:outline-none truncate ${s.input}`}
                        style={{ fontFamily: FONT_OPTIONS.find(f => f.name === editForm.fontFamily)?.var }}>
                        {FONT_OPTIONS.map(font => (<option key={font.name} value={font.name} style={{ fontFamily: font.var }}>{font.name}</option>))}
                      </select>
                      <span className="text-xs opacity-60">Шрифт заголовков секций</span>
                    </div>
                  </div>
                  <p className="mt-3 text-xs opacity-60">Открытка, дата, место и монограмма пишутся Great Vibes</p>
                </div>

                <div className="flex gap-2 mt-2">
                  <button onClick={saveChanges} className={`px-6 py-2 font-semibold rounded-xl ${s.btnPrimary}`}>Сохранить</button>
                  <button onClick={() => { playClick(); setIsEditing(false); fetchEventData(true); }} className={`px-6 py-2 font-semibold rounded-xl border ${s.btnSecondary}`}>Отмена</button>
                </div>
              </div>
            ) : (
              <>
                <div className={`w-full max-w-[320px] rounded-3xl p-4 mb-4 ${palette.tokens.page}`} style={{ backgroundImage: palette.glowImage }}>
                  <div onClick={() => { playClick(); setIsPreviewOpen(true); }} style={{ containerType: 'inline-size' }}
                    className="relative w-full aspect-[3/4] rounded-2xl overflow-hidden cursor-pointer group shadow-xl border border-black/10 transition-transform hover:scale-[1.02]">
                    {event.coverImage && <img src={event.coverImage} alt={event.title} className="absolute inset-0 w-full h-full object-cover" />}

                    <div className="absolute flex flex-col w-[88%]" style={{ left: `${event.textX || 50}%`, top: `${event.textY || 50}%`, transform: 'translate(-50%, -50%)', fontFamily: SCRIPT_FONT, color: cardColor }}>
                      <h1 className="text-[14cqw] drop-shadow-md text-center leading-[1.02] line-clamp-3">{event.title}</h1>
                      <p className="text-[9.5cqw] text-center drop-shadow-sm mt-[2cqw] leading-[1.15]">
                        {dateLine(event.dateTime)}
                      </p>
                    </div>
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="text-white font-medium text-xs bg-black/50 px-3 py-1.5 rounded-full backdrop-blur-sm">🔍 Открыть</span>
                    </div>
                  </div>
                  <p className="mt-3 text-center text-[11px] font-semibold uppercase tracking-[0.2em] opacity-70">
                    {palette.label}
                  </p>
                </div>

                <div className="text-center w-full">
                  <p className={`text-sm font-medium ${s.textMuted}`}>📍 {event.location || 'Место не указано'}</p>
                  {event.description && <p className={`mt-1 text-sm opacity-80 ${s.textMuted} line-clamp-2 max-w-sm mx-auto`}>{event.description}</p>}
                  <button onClick={() => { playClick(); setIsEditing(true); }} className={`mt-4 px-6 py-2 text-sm font-semibold rounded-full border transition-all shadow-sm active:scale-95 ${s.btnSecondary}`}>✏️ Редактировать</button>
                </div>
              </>
            )}
          </div>
          {!isEditing && (
            <button onClick={() => { playClick(); fetchEventData(true); }} disabled={refreshing}
              className={`p-3 rounded-full border transition-all ${s.card} ${refreshing ? 'opacity-50' : 'hover:scale-105 active:scale-95'}`}>{refreshing ? '⏳' : '🔄'}</button>
          )}
        </div>

        {!isEditing && (
          <a
            href={`/admin/${eventId}/content`}
            onClick={() => playClick()}
            className={`flex items-center gap-3 w-full p-4 mb-8 rounded-2xl border transition-all hover:scale-[1.01] active:scale-[0.99] shadow-sm ${s.card}`}
          >
            <span className="text-2xl shrink-0">🧩</span>
            <span className="flex-1 min-w-0 text-left">
              <span className="block font-semibold">Наполнение приглашения</span>
              <span className={`block text-xs ${s.textMuted}`}>Секции, программа дня, дресс-код, место, музыка</span>
            </span>
            <span className={`shrink-0 text-lg ${s.textMuted}`}>→</span>
          </a>
        )}

        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className={`p-4 rounded-2xl text-center border ${s.card}`}>
            <div className="text-3xl font-bold text-green-500">{goingCount}</div>
            <div className={`text-xs uppercase tracking-wider ${s.textMuted}`}>Придут</div>
          </div>
          <div className={`p-4 rounded-2xl text-center border ${s.card}`}>
            <div className="text-3xl font-bold text-yellow-500">{maybeCount}</div>
            <div className={`text-xs uppercase tracking-wider ${s.textMuted}`}>Не уверены</div>
          </div>
          <div className={`p-4 rounded-2xl text-center border ${s.card}`}>
            <div className="text-3xl font-bold text-red-500">{notGoingCount}</div>
            <div className={`text-xs uppercase tracking-wider ${s.textMuted}`}>Не придут</div>
          </div>
        </div>

        <button onClick={generateInvite} disabled={generating} className={`w-full py-4 mb-8 font-semibold transition-transform hover:scale-[1.02] active:scale-[0.98] shadow-lg ${s.btnPrimary}`}>
          {generating ? 'Создаем...' : '+ Создать новую ссылку'}
        </button>

        <h3 className="text-xl font-semibold mb-4">Ваши приглашения ({invites.length}):</h3>
        <div className="flex flex-col gap-3">
          {invites.map((invite: any, index: number) => {
            const displayName = localNames[invite.id] || `Гость #${index + 1}`;
            return (
              <div key={invite.id} className={`flex items-center justify-between p-4 border transition-all ${s.card}`}>
                <div className="flex items-center gap-2">
                  <strong className="text-lg">{displayName}</strong>
                  <button onClick={() => renameGuest(invite.id)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 px-1" title="Переименовать">✏️</button>
                  <span className="ml-2">{invite.status === 'going' ? '✅' : invite.status === 'maybe' ? '🤔' : invite.status === 'not_going' ? '❌' : '⏳'}</span>
                </div>
                <div className="flex gap-2 text-sm">
                  <a href={`/i/${invite.inviteToken}`} target="_blank" rel="noopener noreferrer" onClick={() => playClick()} className={`px-3 py-2 font-medium transition-all active:scale-95 ${s.btnSecondary}`}>👁</a>
                  <button onClick={() => copyLink(invite.inviteToken)} className={`px-3 py-2 font-medium transition-all active:scale-95 ${s.btnSecondary}`}>📋</button>
                  <button onClick={() => shareInvite(invite.inviteToken)} className={`px-3 py-2 font-medium transition-all active:scale-95 ${s.btnSecondary}`}>↗</button>
                  <button onClick={() => deleteInvite(invite.id)} className="px-3 py-2 bg-red-500/20 text-red-500 rounded-xl hover:bg-red-500/40 transition-all active:scale-95 font-medium">✕</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}