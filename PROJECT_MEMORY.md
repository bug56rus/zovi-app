# PROJECT_MEMORY — «Зови» (Zovi)

Обновлено: 16 декабря 2026. Milestone: 24 декабря 2026 (8 дней).

Этот файл — единственная точка входа для нового чата. Прочитай его целиком,
затем выполни команды из раздела «Как продолжить» и только потом пиши код.

---

## 1. Продукт

PWA для приватных мероприятий: свадьба, день рождения, корпоратив.
Организатор создаёт событие, получает набор персональных ссылок, рассылает их
в мессенджерах. Гость открывает ссылку и видит скролл-приглашение из блоков,
которые организатор включил и упорядочил сам.

Конкуренты (invite.me, proinvitee на Tilda) продают такие сайты за ~19 000 ₽.
Наше отличие: self-service, блочная структура, приватность.

### Приватностная граница (не нарушать)

- В базе **нет** контактов организатора: ни телефона, ни мессенджеров.
  У гостя уже есть канал — чат, где ему пришла ссылка.
- Имена гостей **не хранятся на сервере**. Карта «inviteToken → имя» лежит
  только в `localStorage` устройства организатора.
- Гостю показываются только статусы («Гость 1 ✅»), без ФИО.
- Адрес площадки хранить можно: он описывает событие, а не человека.
- В `content.ts` заявлено шифрование свободных ответов гостя на клиенте.
  **Это заявленное намерение, а не реализованная функция.** Сейчас RSVP
  передаёт только статус. Не считать шифрование готовым.

---

## 2. Окружение

| Что | Значение |
|---|---|
| Машина | MacBook M4, 24 ГБ RAM |
| Docker локально | **не установлен**, контейнеры собирает Dockhost |
| Репозиторий | `~/Desktop/event-app` |
| Remote | `https://github.com/bug56rus/zovi-app.git`, ветка `main` |
| Node | v24.21.0 |
| Next.js | 15.5.29, App Router |
| API | Fastify + TypeScript, порт 3000 |
| Web | Next.js, порт 3001 |
| БД локально | `postgresql://postgres:dev@localhost:5432/eventapp` |
| БД прод | Neon PostgreSQL (serverless) |
| Прод web | `https://bsbt-d92r-y79f.gw-1a.dockhost.net` |
| Память web-контейнера | 256 MiB |

### Запуск (два терминала)

    cd ~/Desktop/event-app
    npm run dev --workspace=apps/api

    cd ~/Desktop/event-app
    npm run dev --workspace=apps/web

`Ctrl+C` жать **в том же терминале**, иначе порт занят. Если залип:

    lsof -ti:3000 | xargs kill -9

### Файлы окружения (все в .gitignore)

`.env` (корень):

    DATABASE_URL=postgresql://postgres:dev@localhost:5432/eventapp
    NEXT_PUBLIC_API_URL=http://localhost:3000
    EXPO_PUBLIC_API_URL=http://localhost:3000

`apps/api/.env`:

    DATABASE_URL=postgresql://postgres:dev@localhost:5432/eventapp
    CORS_ORIGINS=https://bsbt-d92r-y79f.gw-1a.dockhost.net,http://localhost:3001,http://192.168.1.163:3001

`apps/web/.env.local`:

    NEXT_PUBLIC_API_URL=http://localhost:3000

**Важно:** Next.js читает `.env.local` из `apps/web`, не из корня.
`NEXT_PUBLIC_*` вшивается в бандл при старте — после правки нужен перезапуск.
`dotenv.config()` в API читается один раз при старте.

В проде `CORS_ORIGINS` **не задавать** — сработает дефолт (только боевой домен).

### .gitignore

    node_modules/
    .env
    .env.*
    !.env.example
    dist/
    .next/
    .expo/
    out/
    *.tsbuildinfo
    *.log
    smoke-*.ts
    smoke-*.tsx
    *.dump
    .DS_Store

`.env.example` **обязан остаться в git** — это шаблон без секретов.
Никогда не добавлять `*.sql`: в `packages/db/migrations` лежит история схемы.

---

## 3. Структура репозитория

    apps/api/src/index.ts                     все 8 роутов, один файл
    apps/web/app/
      admin/page.tsx                          создание события + список (215 строк, НЕ ТРОГАЛИ)
      admin/[eventId]/page.tsx                панель события, статистика, инвайты
      admin/[eventId]/content/page.tsx        редактор наполнения
      i/[inviteToken]/page.tsx                гостевая страница, block-driven
      i/[inviteToken]/RsvpSection.tsx         обёртка анкеты
      i/[inviteToken]/RsvpButtons.tsx         ОРИГИНАЛ, не менять
      components/InviteCard.tsx               открытка 3:4 для гостя
      components/PreviewCard.tsx              превью с перетаскиванием для редактора
      components/CoverPicker.tsx              выбор обложки
      components/PositionPicker.tsx           (был до нас)
      components/ThemeSwitcher.tsx            (был до нас)
      components/invite/StaticSections.tsx    Greeting / Calendar / Venue / Outro + SectionShell
      components/invite/Countdown.tsx         таймер
      components/invite/TimingSection.tsx     программа дня, рисованная лента
      components/invite/ScrollNav.tsx         фиксированная шапка, scroll-spy, прогресс
      components/invite/InviteExperience.tsx  конверт + саундтрек (клиентский)
      components/admin/BlocksEditor.tsx       видимость, порядок, заголовки блоков
      components/admin/TimingEditor.tsx       редактор пунктов программы (203 строки)
      components/admin/MusicEditor.tsx        звук: тумблер, громкость, ссылка
      lib/invite-ui.ts                        токены тем + чистые хелперы
      lib/invite-page-style.ts                скроллбар и свечение по темам
    packages/db/src/index.ts                  export * from './types/content'
    packages/db/src/types/content.ts          модель контента, 666 строк
    packages/db/migrations/                   7 миграций

`@code/db` в `package.json` имеет `main: src/index.ts` — исходники, не `dist`.
Устаревшего билда нет. Web **не импортирует** `@code/db`: типы дублируются
локально, чтобы не требовать `transpilePackages` в Next.

---

## 4. Модель данных

Две таблицы: `events`, `invites`. Всё наполнение — в одной jsonb-колонке
`events.content` (миграция 0006). Журнал миграций знает 7 записей, в папке
ровно 7 файлов — на проде применять нечего.

### EventContent (реальная форма, проверена по файлу)

    {
      schemaVersion: number,
      blocks: ContentBlock[],        // {id, kind, enabled, order, kicker, title}
      greeting: string,
      greetingSignature: string,
      venue: { name, address, lat, lng, mapProvider, mapUrl, taxiUrl },
      timing: TimingItem[],          // {id, time 'HH:mm', title, note, iconKey}
      dressCode: { palette, womenText, menText, womenLooks, menLooks },
      gifts: string,
      formatNote: string,
      transfer: string,
      photoGroupUrl: string,
      photoGroupText: string,
      outro: string,
      outroSignature: string,
      music: { enabled, trackId, customUrl, volume, startAfterUnlock },
      survey: { enabled, deadline, allowChangeAnswer, askPartySize, questions, thankYouText }
    }

**Никакого `sections`-map нет.** Видимость и порядок — только в `blocks[]`.

14 блоков: `envelope, hero, greeting, calendar, venue, timing, dressCode,
countdown, gifts, format, transfer, rsvp, photoGroup, outro`.
`essential: true` у `hero` и `rsvp` — выключить нельзя, `normalizeBlocks`
принудительно их включает.

10 иконок тайминга: `gathering, ceremony, banquet, cake, dance, photo, music,
fireworks, gift, finish`.

Экспорты `content.ts`: `CONTENT_SCHEMA_VERSION, BLOCK_KINDS, BLOCK_META,
TIMING_ICON_KEYS, PRESENCE_QUESTION_ID, DRINKS_QUESTION_ID, emptyContent,
normalizeContent, sortBlocks, enabledBlocks, findBlock, isBlockEnabled,
isBlockKind, blockMeta` и все типы.

`normalizeContent(raw)` принимает что угодно, включая `NULL` у старых строк,
и возвращает полный валидный объект. Чистая функция: без I/O, `Date.now()`,
`Math.random()` — иначе ломается hydration.

Порядок по умолчанию (`DEFAULT_BLOCK_SEEDS`): envelope, hero, greeting,
calendar, venue, timing, dressCode, countdown, gifts, format, transfer,
rsvp, photoGroup, outro. Программа стоит **пятой**; у тестового события
мы переставили её второй вручную.

### Дефолты, которые важно помнить

| Поле | БД | API POST | Форма админки |
|---|---|---|---|
| `text_color` | `#ffffff` | `#000000` | `#000000` |
| `font_family` | `Montserrat` | `Great Vibes` | `Great Vibes` |
| `text_x/text_y` | 50 | `Math.round` | 50 |

Белый текст в БД + светлая заглушка = невидимая открытка. Починено в
`InviteCard` подбором яркости заглушки под цвет текста.

---

## 5. API — контракты

Авторизация админки: заголовок `x-admin-token`, сверяется с `events.admin_token`.

| Роут | Что делает |
|---|---|
| `GET /health` | `{status:'ok'}` |
| `POST /events` | создаёт событие, возвращает `adminToken`, `publicToken` |
| `GET /events/:eventId` | событие + `content` нормализованный + `invites[]` |
| `PATCH /events/:eventId` | редактирование, включая `content`, `templateId`, `showGuests` |
| `POST /events/:eventId/invites` | `{count}` → новые инвайты |
| `DELETE /events/:eventId/invites/:inviteId` | удаление инвайта |
| `GET /i/:inviteToken` | публичный payload гостя |
| `POST /i/:inviteToken/rsvp` | статус + cookie `guest_magic_token` |

### PATCH content — слияние, не замена

    let nextContent = normalizeContent(event.content);
    if (content !== undefined) {
      const patch = asPlainObject(content);           // объект, не массив, не строка
      if (!patch) return 400;
      nextContent = normalizeContent({ ...nextContent, ...patch });
      if (JSON.stringify(nextContent).length > 65536) return 413;
    }

Частичный патч **не затирает** остальные секции. Проверено смоук-тестом.
Если `content` не прислан, колонка всё равно перезаписывается нормализованным
значением — `NULL` у старых событий материализуется в дефолты. Для гостя
разницы нет.

### Payload гостя

    event: { title, dateTime, location, description, templateId, showGuests,
             coverImage, coverPosition, textColor, fontFamily, textX, textY, content }
    currentGuestStatus, guests: [{status}]

Статусы RSVP: `going | maybe | not_going`.

### CORS

`CORS_ORIGINS` (через запятую), дефолт — боевой домен. Гостевая страница
ходит в API **с сервера Next**, поэтому CORS ей не мешает; голосование идёт
из браузера и CORS требует.

---

## 6. Гостевая страница

`app/i/[inviteToken]/page.tsx` — серверный компонент, **block-driven**:

1. `getEventData` тянет payload, при отсутствии `NEXT_PUBLIC_API_URL` возвращает `null`.
2. Тексты берутся из `content`, с фолбэком на легаси-колонки:
   `greeting || description`, `venue.address || location`.
3. Видимость решается **по данным** (`hasData`), ДО создания React-элементов.
   Элемент всегда truthy, даже если компонент вернёт `null` — иначе в шапке
   появляются пустые табы. Это был реальный баг.
4. Фильтры: `IMPLEMENTED` (что реализовано) → `enabled || essential` → `hasData`
   → сортировка по `order`.
5. Секции рендерятся в порядке блоков, между ними `SectionDivider`.
6. Всё обёрнуто в `InviteExperience` (конверт + музыка).

Реализовано 8 скролл-секций: `hero, greeting, calendar, venue, timing,
countdown, rsvp, outro`. Плюс `envelope` как оверлей.
Не реализовано 5: `dressCode, gifts, format, transfer, photoGroup` —
в редакторе помечены «скоро» и заблокированы.

`ScrollNav` — фиксированная шапка, scroll-spy, полоса прогресса, кнопка «Ответить».

---

## 7. Дизайн-система

Темы: `classic` (тёмный графит), `light` (светлый), `kids` (жёлто-розовый).
`resolveTheme(templateId)` → `ThemeTokens { page, card, sheet, accent,
accentSoft, muted, border, divider }`.

`pageStyle(templateId)` → CSS скроллбара + радиальное свечение,
`scroll-margin-top: 76px`, анимация `.zovi-rise`, `prefers-reduced-motion` guard.

### Типографика — принятое решение

| Что | Шрифт |
|---|---|
| Открытка: название, дата, место | **всегда Great Vibes** |
| Письмо конверта, печать, подпись под конвертом | **всегда Great Vibes** |
| Заголовки секций скролла | шрифт организатора (`fontFamily`) |
| Основной текст | UI sans |

Селект шрифта в админке подписан «Шрифт заголовков секций» — он живой,
не мёртвый контрол. Открытка от него не зависит.

Размеры на открытке: заголовок `14cqw`, дата `9.5cqw`, место `8.5cqw`,
контейнер `containerType: inline-size`, ширина текстового блока `88%`.

### Хелперы lib/invite-ui.ts

`resolveTheme, resolveFont, nonEmptyString, clampPercent, formatEventDate,
formatEventTime, formatWeekday, buildCalendarGrid, buildMapUrl, zonedParts,
WEEKDAYS_SHORT, type ThemeTokens`.

Часовой пояс события — **Europe/Moscow, фиксированный UTC+3** (без DST с 2014).
Даты форматируются своими массивами месяцев, без суффикса «г.».
`zonedParts` обязателен: `getUTCDate()` отмечал в календаре не тот день
для событий после 21:00 Москвы.

---

## 8. Конверт и саундтрек

`components/invite/InviteExperience.tsx` — клиентский компонент, принимает
`children` (серверный контент), `envelopeEnabled`, `monogram`, `caption`,
`theme`, `font`, `music`.

### Конверт

- Фазы: `closed → opening → open`, переход через 1150 мс.
- Скролл заблокирован (`body.overflow: hidden`), пока фаза не `open`.
- Клапан — **SVG-треугольник**, не `clip-path`: иначе крупная печать обрезается.
- Печать: `clamp(78px, 27vw, 108px)`, текст `clamp(34px, 12vw, 54px)`,
  позиция `top: 82%` клапана — лежит на стыке клапана и корпуса.
- Сургуч тёмный, инициалы **белые**, Great Vibes, с тенью.
- Письмо — чистый кремовый лист с двойной волосяной рамкой, **без надписей**.
- Монограмма: `blocks[envelope].title`, фолбэк — `initialsOf(event.title)`
  (первая буква первого и последнего значимого слова, служебные «и/&/на/в/для»
  отбрасываются; одно слово → первые две буквы).
- Подпись: `blocks[envelope].kicker`, фолбэк «Нажмите на конверт».

### Саундтрек — синтезируется кодом

Никаких mp3-файлов, лицензий и сети. Работает офлайн, не может отдать 404.

- Web Audio: колокольчиковый арпеджио (sine + triangle на 2.008×),
  медленный pad-аккорд, convolution reverb с генерируемым импульсом (2.4 с).
- Ре-мажорная пентатоника, 8 частот, паттерн из 16 шагов, шаг 0.62 с.
- 4 pad-аккорда, смена каждые 8 шагов.
- Планировщик: `setInterval` 220 мс, горизонт 0.8 с.
- Master gain = `volume/100 * 0.55`, плавные рампы при mute/unmute.
- **AudioContext создаётся и resume() вызывается синхронно в обработчике тапа** —
  iOS Safari иначе не даст звука.
- `customUrl` организатора имеет приоритет; при `onError` автоматический
  фолбэк на встроенную мелодию.
- Кнопка: фиксирована `top-[4.25rem] right-3`, пилюля «Музыка» / «Тихо»,
  эквалайзер из полосок при игре, `aria-pressed`.
- При размонтировании: clearInterval + `ctx.close()`.

---

## 9. Админка

| Роут | Назначение |
|---|---|
| `/admin` | создание события + список сохранённых |
| `/admin/<id>` | панель: превью, статистика, инвайты, кнопка «🧩 Наполнение приглашения» |
| `/admin/<id>/content` | редактор наполнения |

### localStorage

| Ключ | Содержимое |
|---|---|
| `saved_events` | список `{id, title, dateTime, adminToken}` |
| `admin_token_<eventId>` | токен администратора |
| `guest_names_<eventId>` | карта «inviteId → имя гостя», только на устройстве |

### Редактор наполнения

Секции: Секции приглашения (`BlocksEditor`) → Обращение → Программа дня
(`TimingEditor`) → Место → Финал → Музыка (`MusicEditor`).

- Загрузка `GET /events/:id` с `x-admin-token` из localStorage.
- Держит **весь** объект content в state и отправляет целиком — поля, которых
  нет в UI (`dressCode`, `survey`), проходят насквозь без потерь.
- `dirty` по сравнению с JSON-снимком, кнопки «Сохранить» / «Отменить», `Cmd+S`.
- «Превью» открывает гостевую страницу первого инвайта.
- Ошибки: нет токена / нет `NEXT_PUBLIC_API_URL` / 403 — понятные экраны.

`BlocksEditor`: тумблеры, стрелки ↑↓, кнопка «Т» для заголовков.
`essential` заблокированы, нереализованные помечены «скоро».
Для `envelope` те же два поля = монограмма и подпись под конвертом.

`MusicEditor`: тумблер, ползунок 0–100, пресеты 25/45/70, чекбокс
«Включать после открытия конверта», поле https-ссылки с бейджем состояния
(«встроенная мелодия» / «свой трек» / «нужна https-ссылка»).

### Время события

`datetime-local` показывает **московское** время через `zonedParts`,
обратно отправляется как `${value}:00+03:00`.
Раньше `toISOString().slice(0,16)` подставлял UTC, а парсинг обратно читал
локальное время — **каждое сохранение сдвигало событие на 3 часа**.

---

## 10. Журнал починенных багов

| Баг | Причина | Фикс |
|---|---|---|
| Календарь отмечал не тот день | `getUTCDate()` вместо пояса события | `zonedParts()` |
| Невидимый текст без обложки | белый текст на светлой заглушке | яркость заглушки от цвета текста |
| Суффикс «г.» в датах | `Intl` с `year:'numeric'` | свои массивы месяцев |
| Пустые табы в шапке | проверка React-элемента вместо данных | `hasData` до создания элементов |
| Голосование не работало локально | CORS только на боевой домен | `CORS_ORIGINS` |
| Событие уезжало на 3 часа | UTC в `datetime-local` | `+03:00` явно |
| `content` обнулился | `jsonb_set` строгий: `NULL`-аргумент → `NULL` | `COALESCE` + `content ? 'blocks'` |
| Прод не собирался | `TimingEditor.tsx` не был в git | коммит `74d2eb8` |
| `RsvpButtons.tsx` перезаписан | вставили код в существующий файл | `git restore` |
| `node -e` падал с SyntaxError | zsh раскрывает `!!` внутри двойных кавычек | временные файлы вместо инлайна |

---

## 11. Правила работы

### Порядок работы над каждым шагом

Согласовано с пользователем и проверено на практике. Это лучший формат
общения по этому проекту. Не отступать от него.

1. **Сначала слова, без кода.** По-русски: что собираюсь сделать, зачем,
   какие файлы затронуты, что изменится для пользователя. Если есть варианты —
   показать их и спросить, какой брать.
2. **Обсуждение.** Пользователь отвечает, выбирает, правит замысел.
   Код не писать, пока он не согласился.
3. **Потом код — одним Bash-блоком.** Файлы создаются через `cat > путь << 'EOF'`.
   Не давать блоки «вставь в редактор»: такие вставки терялись и обрезались,
   из-за этого прод несколько раз не собирался.
4. **Проверки в том же блоке:** `grep -c`, `tail -1`, `npx tsc --noEmit`.
5. **В конце — отдельный Bash-блок с git:**

       git add <явные пути>
       git commit -m "feat(web): ..."
       git push origin main
       git status --short

6. **Таблица проверки в браузере:** действие → ожидание.

### Передача кода

Проверенный шаблон. Кавычки вокруг метки обязательны: без них shell раскроет
`$`, обратные кавычки и `!`.

    cd ~/Desktop/event-app
    unsetopt BANG_HIST 2>/dev/null; set +H 2>/dev/null
    cat > apps/web/app/components/Example.tsx << 'FILE_EOF'
    ...полное содержимое файла целиком...
    FILE_EOF
    grep -c "ключевая строка" apps/web/app/components/Example.tsx
    tail -1 apps/web/app/components/Example.tsx
    npx tsc --noEmit -p apps/web/tsconfig.json

Для точечных правок в больших файлах — временный node-скрипт: читает файл,
проверяет якоря, заменяет, пишет обратно, печатает число замен. Скрипт удаляется
после запуска. Так правились ключи иконок в `content.ts`, заголовок программы,
префилл легаси-полей и снятие `ThemeSwitcher`.

### Формат ответов

- Объяснения, советы, разбор ошибок — **на русском**.
- Код, имена файлов, переменные, commit-сообщения — **на английском**.
- **Полное содержимое каждого файла целиком**, с явным путём. Никогда фрагменты.
- Git-команды в стиле Conventional Commits.
- Инструкция по тестированию обязательна.
- Никакого кода до согласования замысла.

### Дисциплина git

**`git status --short` ПОСЛЕ каждого коммита. Пустой вывод — единственное
доказательство, что в репозитории ровно то, что работает локально.**
Пропущенный `git add` одного файла сломал сборку прода на несколько коммитов.

Миграция применяется **до** деплоя кода, который её использует.

### Смоук-тесты

Временный файл `apps/web/smoke-*.tsx` или `apps/api/smoke-*.ts`,
запуск `npx tsx <file>`, затем `rm`. Паттерн `smoke-*` в `.gitignore`.

Для `renderToStaticMarkup` под tsx нужен шим:

    import React from 'react';
    (globalThis as unknown as { React: typeof React }).React = React;

### Ловушки shell

- `!!` внутри **двойных** кавычек в zsh = подстановка истории. Одинарные защищают.
- Сложный `node -e` не писать инлайном — только временным файлом.
- JSON для psql — heredoc с dollar-quoting:

        psql "$DATABASE_URL" <<'SQL'
        UPDATE events SET content = $json$ { ... } $json$::jsonb WHERE title = '...';
        SQL

- `jsonb_set` строгий: любой `NULL`-аргумент даёт `NULL`. Всегда `COALESCE`
  и проверка существования ключа.

---

## 12. Открытые долги и риски

| # | Долг | Статус |
|---|---|---|
| 1 | Прод не проверен после конверта и музыки | **не проверено** |
| 2 | Фикс сдвига времени не проверен в браузере | **не проверено** |
| 3 | API-контейнер крутит `npm run dev` (tsx watch) в проде | не оптимизировано |
| 4 | Нет `.dockerignore`; `COPY . .` после `npm ci` затирает linux-бинарники | риск |
| 5 | `PreviewCard` форматирует дату без timeZone | расхождение с гостем |
| 6 | 5 блоков не реализованы: dressCode, gifts, format, transfer, photoGroup | помечены «скоро» |
| 7 | `survey.questions` не рендерятся, RSVP использует легаси-кнопки | модель есть, UI нет |
| 8 | Шифрование свободных ответов гостя заявлено, но не реализовано | не делать вид, что готово |
| 9 | OG-картинка не знает про content | legacy |

---

## 13. Roadmap

| Фаза | Что | Статус |
|---|---|---|
| 1 | Конверт + саундтрек + редактор звука | **готово** |
| 2 | Dress code с кружками-палитрой; анкета полями-подчёркиваниями | следующая |
| 3 | Редакционная типографика капсом как вариант; свои фото на секции | позже |

### Осознанно НЕ копируем у конкурентов

- **Контакты координатора с телефоном** — ломает приватностную границу.
- **Лицензионные фото-фактуры** (георгина, шёлк) — не можем ship-ить.
- **Многоступенчатый визард анкеты** — ломает одностраничный скролл.
- **Чужие mp3 в бандле** — лицензии. Только синтез + своя ссылка.

---

## 14. Тестовые данные

Локальная БД `eventapp`:

| Событие | inviteToken | Особенности |
|---|---|---|
| Вечеринка | `6afffae8` | обложка party, чёрный текст, 24.12.2026 19:00 МСК, программа 4 пункта, музыка вкл |
| День рождения Маши | `e0b3a9e1`, `9493665a` | без обложки, белый текст, программы нет |

`eventId` «Вечеринки»: `d77d1761-a866-46de-8596-fb8cfeef2598`.

Папки обложек: `business, children, newyear, party, romantic, Wedding`
в `apps/web/public/covers/`.

Программа «Вечеринки»: 18:00 Сбор гостей (gathering), 19:00 Начало праздника
(ceremony), 20:30 Ужин (banquet), 22:00 Торт (cake).

---

## 15. Коммиты (проверенные хеши)

    74d2eb8 fix(web): track timing editor component required by content editor
    37c5ffa feat(web): synthesise invitation soundtrack with mute control
    a7e002b style(web): lower wax seal to the envelope flap tip
    ea263e9 feat(web): enlarge white wax seal, remove lettering from envelope sheet
    680a6af fix(web): decide section visibility from data, not from react elements
    5b18354 feat(web): support per-block heading overrides and venue name
    e3ec80a feat(api): accept content patch with merge, allow template and showGuests update
    61c45db feat(web): render timing section from event content blocks
    d6bbe2c fix(web): match card placeholder brightness to text color

Плюс более ранние: скролл-раскладка, gitignore, конверт с монограммой,
Great Vibes на открытке, ссылка на редактор из панели, фикс часового пояса,
редактор блоков. Последний коммит — `feat(web): let organizer control
soundtrack from content editor`.

---

## 16. Как продолжить в новом чате

Первое сообщение новому ассистенту:

> Прочитай `PROJECT_MEMORY.md` в корне репозитория. Это проект «Зови».
> Работай по разделу 11: сначала словами о замысле и обсуждение, потом код
> одним Bash-блоком через heredoc с проверками, в конце отдельный блок с git
> и `git status --short`. Объяснения на русском, код и коммиты на английском.

Затем выполнить:

    cd ~/Desktop/event-app
    git status --short
    git log --oneline -5
    npx tsc --noEmit -p apps/web/tsconfig.json
    npx tsc --noEmit -p apps/api/tsconfig.json
    find apps/web/app -name "page.tsx" | sort
    git ls-files apps/web/app/components | sort

Ожидаем: чистое дерево, оба `tsc` пустые, все компоненты в git.

Ближайшая задача по приоритету: **закрыть долги 1 и 2** (проверить прод и
фикс времени), затем фаза 2 — dress code и элегантная анкета.
