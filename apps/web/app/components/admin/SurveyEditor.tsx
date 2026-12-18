'use client';

/**
 * Редактор вопросов анкеты. Хранится в content.survey и уезжает тем же PATCH,
 * что и остальное наполнение. Все действия применяются сразу.
 */
export type QuestionType = 'text' | 'textarea' | 'choice' | 'multi';

export interface SurveyQuestion {
  id: string;
  label: string;
  type: QuestionType;
  required: boolean;
  options: string[];
}

export interface SurveySettings {
  enabled: boolean;
  questions: SurveyQuestion[];
}

export interface SurveyEditorProps {
  value: SurveySettings;
  onChange: (value: SurveySettings) => void;
}

const MAX = 12;

const TYPES: { id: QuestionType; label: string; hint: string }[] = [
  { id: 'text', label: 'Короткий ответ', hint: 'одна строка' },
  { id: 'textarea', label: 'Развёрнутый', hint: 'несколько строк' },
  { id: 'choice', label: 'Один из списка', hint: 'радиокнопки' },
  { id: 'multi', label: 'Несколько из списка', hint: 'чекбоксы' },
];

const PRESETS: { label: string; type: QuestionType; options: string[] }[] = [
  { label: 'Аллергии и пищевые ограничения', type: 'textarea', options: [] },
  { label: 'Нужен ли трансфер', type: 'choice', options: ['Да, туда и обратно', 'Только туда', 'Не нужен'] },
  { label: 'Придёте с парой?', type: 'choice', options: ['Один / одна', 'С парой', 'С детьми'] },
  { label: 'Какой алкоголь предпочитаете', type: 'multi', options: ['Шампанское', 'Вино красное', 'Вино белое', 'Крепкое', 'Без алкоголя'] },
];

function uid(): string {
  return `q-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

function normalize(value: SurveySettings): SurveySettings {
  const questions = Array.isArray(value?.questions) ? value.questions : [];
  return {
    enabled: value?.enabled === true,
    questions: questions.slice(0, MAX).map((q) => ({
      id: typeof q?.id === 'string' && q.id ? q.id : uid(),
      label: typeof q?.label === 'string' ? q.label : '',
      type: (TYPES.some((t) => t.id === q?.type) ? q.type : 'text') as QuestionType,
      required: q?.required === true,
      options: Array.isArray(q?.options) ? q.options.filter((o) => typeof o === 'string').slice(0, 10) : [],
    })),
  };
}

export default function SurveyEditor({ value, onChange }: SurveyEditorProps) {
  const survey = normalize(value);
  const questions = survey.questions;

  const commit = (next: SurveyQuestion[]) =>
    onChange({ ...survey, questions: next.slice(0, MAX) });

  const patch = (index: number, changes: Partial<SurveyQuestion>) =>
    commit(questions.map((q, i) => (i === index ? { ...q, ...changes } : q)));

  const add = (preset?: { label: string; type: QuestionType; options: string[] }) =>
    commit([
      ...questions,
      {
        id: uid(),
        label: preset?.label ?? '',
        type: preset?.type ?? 'text',
        required: false,
        options: preset?.options ?? [],
      },
    ]);

  const remove = (index: number) => commit(questions.filter((_, i) => i !== index));

  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= questions.length) return;
    const next = [...questions];
    const swap = next[target];
    next[target] = next[index];
    next[index] = swap;
    commit(next);
  };

  const needsOptions = (type: QuestionType) => type === 'choice' || type === 'multi';

  return (
    <div className="w-full">
      <div className="flex items-end justify-between gap-3 mb-3">
        <div className="min-w-0">
          <p className="text-sm font-bold text-stone-900">Вопросы гостю</p>
          <p className="text-xs text-stone-500 mt-0.5">Показываются под кнопками ответа</p>
        </div>
        <span className="shrink-0 rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold text-stone-700 tabular-nums">
          {questions.length} / {MAX}
        </span>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-5 text-center">
          <p className="text-sm font-semibold text-stone-700">Пока только три кнопки ответа</p>
          <p className="mt-1 text-xs text-stone-500">Добавьте вопрос или возьмите готовый</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => add(preset)}
                className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-700 hover:bg-stone-50 active:scale-95 transition"
              >
                + {preset.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <ol className="flex flex-col gap-3 mt-3">
        {questions.map((question, index) => (
          <li key={question.id} className="rounded-2xl border border-stone-200 bg-white p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="shrink-0 text-[10px] font-bold text-stone-400 tabular-nums">{index + 1}</span>
              <input
                type="text"
                value={question.label}
                placeholder="Текст вопроса"
                onChange={(event) => patch(index, { label: event.target.value })}
                className="flex-1 min-w-0 rounded-xl border border-stone-200 px-3 py-2 text-sm font-semibold text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-400"
              />
              <button
                type="button"
                onClick={() => move(index, -1)}
                disabled={index === 0}
                aria-label="Выше"
                className="shrink-0 h-8 w-8 rounded-lg border border-stone-200 text-stone-600 disabled:opacity-25 hover:bg-stone-50 active:scale-95 transition"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === questions.length - 1}
                aria-label="Ниже"
                className="shrink-0 h-8 w-8 rounded-lg border border-stone-200 text-stone-600 disabled:opacity-25 hover:bg-stone-50 active:scale-95 transition"
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() => remove(index)}
                aria-label="Удалить вопрос"
                className="shrink-0 h-8 w-8 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 active:scale-95 transition font-bold"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={question.type}
                onChange={(event) => {
                  const type = event.target.value as QuestionType;
                  patch(index, {
                    type,
                    options: needsOptions(type) && question.options.length === 0 ? ['Вариант 1', 'Вариант 2'] : question.options,
                  });
                }}
                className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-[11px] font-bold text-stone-700 focus:outline-none"
              >
                {TYPES.map((type) => (
                  <option key={type.id} value={type.id}>{type.label} · {type.hint}</option>
                ))}
              </select>

              <label className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-[11px] font-bold text-stone-700">
                <input
                  type="checkbox"
                  checked={question.required}
                  onChange={(event) => patch(index, { required: event.target.checked })}
                  className="h-4 w-4 accent-stone-900"
                />
                Обязательный
              </label>
            </div>

            {needsOptions(question.type) ? (
              <div className="mt-3 rounded-xl bg-stone-50 border border-stone-200 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-2">Варианты</p>
                <div className="flex flex-col gap-2">
                  {question.options.map((option, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={option}
                        onChange={(event) =>
                          patch(index, {
                            options: question.options.map((o, i) => (i === oi ? event.target.value : o)),
                          })
                        }
                        className="flex-1 min-w-0 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[12px] text-stone-900 focus:outline-none focus:border-stone-400"
                      />
                      <button
                        type="button"
                        onClick={() => patch(index, { options: question.options.filter((_, i) => i !== oi) })}
                        aria-label="Удалить вариант"
                        className="shrink-0 h-7 w-7 rounded-lg bg-white border border-stone-200 text-stone-500 hover:bg-rose-50 hover:text-rose-600 active:scale-95 transition"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => patch(index, { options: [...question.options, `Вариант ${question.options.length + 1}`] })}
                  disabled={question.options.length >= 10}
                  className="mt-2 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-700 hover:bg-stone-50 active:scale-95 disabled:opacity-40 transition"
                >
                  + Вариант
                </button>
              </div>
            ) : null}
          </li>
        ))}
      </ol>

      {questions.length > 0 && questions.length < MAX ? (
        <button
          type="button"
          onClick={() => add()}
          className="mt-3 w-full rounded-full bg-stone-900 px-4 py-3 text-sm font-bold text-white shadow-lg hover:brightness-110 active:scale-95 transition"
        >
          + Добавить вопрос
        </button>
      ) : null}
    </div>
  );
}
