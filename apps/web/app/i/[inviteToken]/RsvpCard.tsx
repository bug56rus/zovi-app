'use client';

import { useEffect, useRef, useState } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';

/**
 * Анкета гостя: три статуса и вопросы организатора.
 * Контракт задан явно: пробуем известные маршруты по очереди, первый успешный
 * запоминается. Если тело с answers не принято — повторяем только со статусом
 * и честно предупреждаем. Ошибку видно, выбор откатывается.
 */
export interface SurveyQuestionView {
  id: string;
  label: string;
  type: string;
  required?: boolean;
  options?: string[];
}

export interface RsvpGuestView {
  id?: string | null;
  name?: string | null;
  status?: string | null;
}

export interface RsvpCardProps {
  inviteToken: string;
  currentStatus?: string;
  survey?: { enabled?: boolean; questions?: SurveyQuestionView[] };
  showGuests: boolean;
  guests: RsvpGuestView[];
  theme: ThemeTokens;
  font: string;
  accent: string;
  kicker?: string;
  title?: string;
}

const STATUSES = [
  { id: 'going', label: 'Приду', icon: '✅' },
  { id: 'maybe', label: 'Не уверен', icon: '🤔' },
  { id: 'not_going', label: 'Не приду', icon: '❌' },
];

const API = process.env.NEXT_PUBLIC_API_URL || '';

function routes(token: string): { url: string; method: string }[] {
  return [
    { url: `${API}/i/${token}/rsvp`, method: 'POST' },
    { url: `${API}/i/${token}/status`, method: 'POST' },
    { url: `${API}/i/${token}`, method: 'PATCH' },
    { url: `${API}/i/${token}/rsvp`, method: 'PATCH' },
  ];
}

function trim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function readableInk(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return '#ffffff';
  const n = Number.parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#141414' : '#ffffff';
}

export default function RsvpCard({
  inviteToken,
  currentStatus,
  survey,
  showGuests,
  guests,
  theme,
  font,
  accent,
  kicker,
  title,
}: RsvpCardProps) {
  const questions = (survey?.enabled && Array.isArray(survey?.questions) ? survey.questions : []).filter(
    (question) => trim(question?.label),
  );

  const [status, setStatus] = useState(currentStatus ?? '');
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [warn, setWarn] = useState('');
  const goodRoute = useRef<number | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    setStatus(currentStatus ?? '');
  }, [currentStatus]);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  const ink = readableInk(accent);
  const heading = trim(title) || 'Подтвердите участие';
  const label = trim(kicker) || 'Анкета гостя';

  const missing = questions.filter((question) => {
    if (!question.required) return false;
    const value = answers[question.id];
    return Array.isArray(value) ? value.length === 0 : !trim(value);
  });

  const attempt = async (index: number, body: Record<string, unknown>): Promise<boolean> => {
    const list = routes(inviteToken);
    if (index >= list.length) return false;
    const route = list[index];
    try {
      const res = await fetch(route.url, {
        method: route.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        goodRoute.current = index;
        return true;
      }
      if ((res.status === 400 || res.status === 422) && 'answers' in body) {
        const retry = await fetch(route.url, {
          method: route.method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: body.status }),
        });
        if (retry.ok) {
          goodRoute.current = index;
          setWarn('Отметка сохранена. Ответы на вопросы сервер не принял — сообщите организатору.');
          return true;
        }
      }
    } catch {
      /* следующий маршрут */
    }
    return attempt(index + 1, body);
  };

  const submit = async (nextStatus: string) => {
    if (busy) return;
    setBusy(true);
    setError('');
    setWarn('');
    const previous = status;
    setStatus(nextStatus);

    const body: Record<string, unknown> = questions.length > 0 ? { status: nextStatus, answers } : { status: nextStatus };
    const start = goodRoute.current ?? 0;
    const ok = await attempt(start, body);

    if (ok && questions.length > 0) {
      try {
        const res = await fetch(`${API}/i/${inviteToken}/answers`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answers }),
        });
        if (!res.ok) setWarn('Отметка сохранена, но ответы не записались. Сообщите организатору.');
      } catch {
        setWarn('Отметка сохранена, но ответы не записались. Проверьте связь.');
      }
    }

    if (ok) {
      setDone(true);
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setDone(false), 2600);
    } else {
      setStatus(previous);
      setError('Не удалось отправить ответ. Проверьте связь и попробуйте ещё раз.');
    }
    setBusy(false);
  };

  const setAnswer = (id: string, value: string | string[]) =>
    setAnswers((current) => ({ ...current, [id]: value }));

  const toggleMulti = (id: string, option: string) => {
    const current = Array.isArray(answers[id]) ? (answers[id] as string[]) : [];
    setAnswer(id, current.includes(option) ? current.filter((item) => item !== option) : [...current, option]);
  };

  const going = (Array.isArray(guests) ? guests : []).filter((guest) => guest?.status === 'going');

  return (
    <section id="rsvp" className="w-full max-w-md mx-auto px-4 py-12 sm:py-16">
      <p className={`text-center text-[10px] font-semibold uppercase tracking-[0.32em] mb-4 ${theme.muted}`}>
        {label}
      </p>
      <h2 className="text-center text-4xl sm:text-5xl leading-tight" style={{ fontFamily: font }}>
        {heading}
      </h2>

      <div className={`mt-8 rounded-3xl border p-5 shadow-xl backdrop-blur-sm ${theme.card}`}>
        <div className="grid grid-cols-3 gap-2">
          {STATUSES.map((item) => {
            const active = status === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => submit(item.id)}
                disabled={busy}
                aria-pressed={active}
                className={`rounded-2xl border px-2 py-3 text-center transition active:scale-95 disabled:opacity-60 ${
                  active ? 'shadow-lg' : `${theme.border} ${theme.sheet} hover:scale-[1.03]`
                }`}
                style={active ? { backgroundColor: accent, color: ink, borderColor: accent } : undefined}
              >
                <span className="block text-xl" aria-hidden="true">{item.icon}</span>
                <span className="mt-1 block text-[11px] font-bold">{item.label}</span>
              </button>
            );
          })}
        </div>

        {questions.length > 0 ? (
          <div className={`mt-5 pt-4 border-t flex flex-col gap-4 ${theme.border}`}>
            {questions.map((question) => {
              const value = answers[question.id];
              const options = Array.isArray(question.options) ? question.options.filter(trim) : [];
              return (
                <div key={question.id}>
                  <p className="text-[12px] font-bold">
                    {trim(question.label)}
                    {question.required ? <span style={{ color: accent }}> *</span> : null}
                  </p>

                  {question.type === 'textarea' ? (
                    <textarea
                      rows={3}
                      value={typeof value === 'string' ? value : ''}
                      onChange={(event) => setAnswer(question.id, event.target.value)}
                      className={`mt-2 w-full rounded-xl border px-3 py-2 text-[13px] bg-transparent focus:outline-none ${theme.border}`}
                    />
                  ) : question.type === 'choice' || question.type === 'multi' ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {options.map((option) => {
                        const on =
                          question.type === 'multi'
                            ? Array.isArray(value) && value.includes(option)
                            : value === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() =>
                              question.type === 'multi' ? toggleMulti(question.id, option) : setAnswer(question.id, option)
                            }
                            className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition active:scale-95 ${
                              on ? '' : `${theme.border} ${theme.sheet}`
                            }`}
                            style={on ? { backgroundColor: accent, color: ink, borderColor: accent } : undefined}
                          >
                            {on && question.type === 'multi' ? '✓ ' : ''}{option}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={typeof value === 'string' ? value : ''}
                      onChange={(event) => setAnswer(question.id, event.target.value)}
                      className={`mt-2 w-full rounded-xl border px-3 py-2 text-[13px] bg-transparent focus:outline-none ${theme.border}`}
                    />
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => submit(status || 'going')}
              disabled={busy || missing.length > 0}
              className="rounded-full px-4 py-3 text-[12px] font-bold shadow-lg transition active:scale-95 disabled:opacity-40"
              style={{ backgroundColor: accent, color: ink }}
            >
              {busy ? 'Отправляем…' : missing.length > 0 ? `Заполните обязательные (${missing.length})` : 'Отправить ответы'}
            </button>
          </div>
        ) : null}

        {done ? (
          <p className="mt-4 rounded-xl px-3 py-2 text-center text-[12px] font-bold" style={{ backgroundColor: accent, color: ink }}>
            ✓ Ответ сохранён
          </p>
        ) : null}
        {warn ? <p className={`mt-3 text-center text-[11px] ${theme.muted}`}>{warn}</p> : null}
        {error ? (
          <p className="mt-3 rounded-xl bg-rose-500/15 px-3 py-2 text-center text-[11px] font-bold text-rose-500">{error}</p>
        ) : null}

        {showGuests && going.length > 0 ? (
          <div className={`mt-5 pt-4 border-t ${theme.border}`}>
            <p className={`text-[10px] font-bold uppercase tracking-wider mb-2 ${theme.muted}`}>
              Уже придут · {going.length}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {going.map((guest, index) => (
                <span key={guest.id ?? index} className={`rounded-full border px-3 py-1 text-[11px] ${theme.border} ${theme.sheet}`}>
                  {trim(guest.name) || `Гость ${index + 1}`}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        <p className={`mt-4 text-center text-[10px] leading-relaxed ${theme.muted}`}>
          Ответ видит только организатор. Имя не спрашивается — ссылка персональная.
        </p>
      </div>
    </section>
  );
}
