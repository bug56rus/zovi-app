/**
 * Roadmap calendar for «Зови».
 *
 * Sources: docs/roadmap/roadmap.json (intent) plus the real git history
 * (facts). An item carrying `match` strings is marked done automatically as
 * soon as a matching commit exists; its date and hash come from that commit.
 * By default the OLDEST match wins, because that is when the work landed.
 * Set `pick: "newest"` for items whose final state came from a later commit,
 * and `skipAuto: true` to keep an item under manual control.
 *
 * git is invoked with execFileSync and an argument array: no shell is involved,
 * so characters like | in the format string cannot be interpreted as a pipe.
 * If git history is unavailable the run aborts instead of writing a hollow
 * calendar.
 *
 * Usage from the repo root:
 *   node scripts/roadmap.mjs sync
 *   node scripts/roadmap.mjs done <id>
 *   node scripts/roadmap.mjs start <id>
 *   node scripts/roadmap.mjs plan <id> <YYYY-MM-DD>
 *   node scripts/roadmap.mjs note <YYYY-MM-DD> <text>
 *   node scripts/roadmap.mjs list
 *
 * Exports written on every run:
 *   docs/roadmap/CALENDAR.md    day-by-day log
 *   docs/roadmap/calendar.csv   same rows for Excel / Numbers / Sheets
 *   docs/roadmap/ROADMAP.md     checklist by phase
 *   docs/roadmap/roadmap.csv    checklist for spreadsheets
 *   docs/roadmap/roadmap.ics    all-day events for Apple / Google Calendar
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const DIR = path.join('docs', 'roadmap');
const DATA = path.join(DIR, 'roadmap.json');

const STATUS_LABEL = {
  done: 'готово',
  in_progress: 'в работе',
  planned: 'запланировано',
};

function today() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function read() {
  return JSON.parse(fs.readFileSync(DATA, 'utf8'));
}

function write(data) {
  fs.writeFileSync(DATA, JSON.stringify(data, null, 2) + '\n');
}

function commits() {
  let raw = '';
  try {
    raw = execFileSync('git', ['log', '--date=short', '--format=%H|%ad|%s'], {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    });
  } catch (error) {
    console.error('git log не отработал:', error.message);
    console.error('Календарь без истории бессмыслен — прерываю, файлы не перезаписаны.');
    process.exit(1);
  }
  const list = raw
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [hash, date, ...rest] = line.split('|');
      return { hash: hash.slice(0, 7), date, subject: rest.join('|') };
    });
  if (list.length === 0) {
    console.error('git log вернул пусто — прерываю, файлы не перезаписаны.');
    process.exit(1);
  }
  return list;
}

function phaseOf(subject) {
  const s = subject.toLowerCase();
  const rules = [
    ['P3', ['envelope', 'seal', 'soundtrack', 'music player', 'monogram']],
    ['P5', ['palette', 'theme', 'great vibes', 'font', 'typography']],
    ['P4', ['timing', 'icon', 'dress', 'block', 'content editor', 'editor', 'place and greeting', 'roadmap']],
    ['P6', ['docker', 'billing', 'tier', 'prod', 'export']],
    ['P1', ['memory', 'workflow', 'gitignore', 'migration', 'cors', 'privacy']],
    ['P2', ['guest', 'invite', 'scroll', 'card', 'rsvp', 'og']],
  ];
  for (const [phase, keys] of rules) {
    if (keys.some((key) => s.includes(key))) return phase;
  }
  return 'P2';
}

/** git log is newest-first; oldest match is when the work actually landed. */
function evidence(item, log) {
  if (!Array.isArray(item.match) || item.match.length === 0) return null;
  const hits = log.filter((entry) => {
    const s = entry.subject.toLowerCase();
    return item.match.some((m) => s.includes(String(m).toLowerCase()));
  });
  if (hits.length === 0) return null;
  return item.pick === 'newest' ? hits[0] : hits[hits.length - 1];
}

/** B: a matching commit closes the item without a manual command. */
function applyAuto(data, log) {
  let changed = false;
  for (const item of data.items) {
    if (item.skipAuto) continue;
    const hit = evidence(item, log);
    if (!hit) continue;
    if (item.status !== 'done') {
      item.status = 'done';
      item.autoDone = true;
      changed = true;
      console.log(`auto-done: ${item.id} (${hit.date}, ${hit.hash})`);
    }
    if (item.date !== hit.date || item.commit !== hit.hash) {
      item.date = hit.date;
      item.commit = hit.hash;
      changed = true;
    }
  }
  return changed;
}

function csvCell(value) {
  const text = value === undefined || value === null ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function csv(rows) {
  return '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

function noteOf(item) {
  const parts = [];
  if (item.note) parts.push(item.note);
  if (item.autoDone) parts.push('отмечено по коммиту');
  return parts.join(' · ');
}

function build(data, log) {
  const phases = data.phases;

  const enriched = data.items.map((item) => {
    const hit = evidence(item, log);
    return {
      ...item,
      date: item.status === 'done' ? item.date || hit?.date || '' : item.planned || '',
      commit: item.commit || hit?.hash || '',
      note: noteOf(item),
    };
  });

  const rows = [];
  for (const entry of log) {
    rows.push({
      date: entry.date,
      type: 'коммит',
      phase: phaseOf(entry.subject),
      title: entry.subject,
      status: 'готово',
      commit: entry.hash,
      note: '',
    });
  }
  for (const m of data.milestones || []) {
    rows.push({
      date: m.date,
      type: 'веха',
      phase: m.phase || 'P6',
      title: m.text,
      status: m.status || 'готово',
      commit: '',
      note: m.note || '',
    });
  }
  for (const item of enriched) {
    if (item.status === 'planned' || item.status === 'in_progress') {
      rows.push({
        date: item.date || '',
        type: 'план',
        phase: item.phase,
        title: item.title,
        status: STATUS_LABEL[item.status],
        commit: '',
        note: item.note || '',
      });
    }
  }
  rows.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));

  const byDate = new Map();
  for (const row of rows) {
    const key = row.date || 'без даты';
    if (!byDate.has(key)) byDate.set(key, []);
    byDate.get(key).push(row);
  }

  const doneCount = enriched.filter((i) => i.status === 'done').length;
  const progressCount = enriched.filter((i) => i.status === 'in_progress').length;
  const plannedCount = enriched.filter((i) => i.status === 'planned').length;

  let md = `# Календарь дорожной карты — ${data.project}\n\n`;
  md += `Собрано: ${today()} · Milestone: ${data.milestone}\n\n`;
  md += `Готово: **${doneCount}** · В работе: **${progressCount}** · Запланировано: **${plannedCount}**\n\n`;
  md += `Даты и хеши — из реальной истории git. Задача с \`match\` закрывается автоматически по коммиту.\n\n`;
  md += `Выгрузка: \`calendar.csv\`, \`roadmap.csv\`, \`roadmap.ics\`.\n\n---\n\n`;

  for (const [date, list] of byDate) {
    md += `## ${date}\n\n`;
    md += `| Тип | Фаза | Что | Статус | Коммит |\n|---|---|---|---|---|\n`;
    for (const row of list) {
      const phase = `${row.phase} ${phases[row.phase] || ''}`.trim();
      md += `| ${row.type} | ${phase} | ${row.title} | ${row.status} | ${row.commit || '—'} |\n`;
    }
    md += '\n';
  }

  let rm = `# Дорожная карта — ${data.project}\n\nСобрано: ${today()}\n\n`;
  for (const [id, name] of Object.entries(phases)) {
    const list = enriched.filter((item) => item.phase === id);
    if (list.length === 0) continue;
    const done = list.filter((item) => item.status === 'done').length;
    rm += `## ${id}. ${name} — ${done}/${list.length}\n\n`;
    rm += `| Статус | Задача | Дата | Коммит | Заметка |\n|---|---|---|---|---|\n`;
    for (const item of list) {
      const mark = item.status === 'done' ? '✅' : item.status === 'in_progress' ? '🔄' : '⬜';
      rm += `| ${mark} ${STATUS_LABEL[item.status]} | ${item.title} | ${item.date || '—'} | ${item.commit || '—'} | ${item.note || ''} |\n`;
    }
    rm += '\n';
  }

  const stamp = today().replace(/-/g, '') + 'T000000Z';
  let ics = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Zovi//Roadmap//RU\r\nCALSCALE:GREGORIAN\r\n';
  for (const item of enriched) {
    if (!item.date) continue;
    ics += 'BEGIN:VEVENT\r\n';
    ics += `UID:zovi-roadmap-${item.id}@zovi\r\n`;
    ics += `DTSTAMP:${stamp}\r\n`;
    ics += `DTSTART;VALUE=DATE:${item.date.replace(/-/g, '')}\r\n`;
    ics += `SUMMARY:${STATUS_LABEL[item.status]}: ${item.title}\r\n`;
    ics += `DESCRIPTION:${item.phase} ${phases[item.phase] || ''}${item.commit ? ' · ' + item.commit : ''}\r\n`;
    ics += 'END:VEVENT\r\n';
  }
  ics += 'END:VCALENDAR\r\n';

  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(path.join(DIR, 'CALENDAR.md'), md);
  fs.writeFileSync(path.join(DIR, 'ROADMAP.md'), rm);
  fs.writeFileSync(
    path.join(DIR, 'calendar.csv'),
    csv([['дата', 'тип', 'фаза', 'что', 'статус', 'коммит', 'заметка'],
      ...rows.map((r) => [r.date, r.type, r.phase, r.title, r.status, r.commit, r.note])]),
  );
  fs.writeFileSync(
    path.join(DIR, 'roadmap.csv'),
    csv([['id', 'фаза', 'задача', 'статус', 'дата', 'коммит', 'заметка'],
      ...enriched.map((i) => [i.id, i.phase, i.title, STATUS_LABEL[i.status], i.date, i.commit, i.note])]),
  );
  fs.writeFileSync(path.join(DIR, 'roadmap.ics'), ics);

  console.log(`коммитов: ${log.length} · строк: ${rows.length} · готово ${doneCount}/${enriched.length}`);
  console.log('записано: CALENDAR.md, ROADMAP.md, calendar.csv, roadmap.csv, roadmap.ics');
}

const [command, ...args] = process.argv.slice(2);
const data = read();
const log = commits();
if (applyAuto(data, log)) write(data);

function find(id) {
  const item = data.items.find((entry) => entry.id === id);
  if (!item) {
    console.error(`неизвестный id: ${id}`);
    console.error('доступные: ' + data.items.map((entry) => entry.id).join(', '));
    process.exit(1);
  }
  return item;
}

switch (command) {
  case 'done': {
    const item = find(args[0]);
    item.status = 'done';
    item.date = today();
    item.autoDone = false;
    item.skipAuto = true;
    write(data);
    console.log(`готово вручную: ${item.id} (${item.date})`);
    break;
  }
  case 'start': {
    const item = find(args[0]);
    item.status = 'in_progress';
    write(data);
    console.log(`в работе: ${item.id}`);
    break;
  }
  case 'plan': {
    const item = find(args[0]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(args[1] || '')) {
      console.error('usage: plan <id> <YYYY-MM-DD>');
      process.exit(1);
    }
    item.planned = args[1];
    write(data);
    console.log(`запланировано: ${item.id} → ${args[1]}`);
    break;
  }
  case 'note': {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(args[0] || '') || !args[1]) {
      console.error('usage: note <YYYY-MM-DD> <text>');
      process.exit(1);
    }
    data.milestones = data.milestones || [];
    data.milestones.push({ date: args[0], text: args.slice(1).join(' ') });
    write(data);
    console.log('веха добавлена');
    break;
  }
  case 'list': {
    for (const item of data.items) {
      console.log(`${item.status.padEnd(12)} ${item.phase} ${item.id.padEnd(14)} ${item.title}`);
    }
    break;
  }
  case 'sync':
  case undefined:
    break;
  default:
    console.error(`неизвестная команда: ${command}`);
    process.exit(1);
}

build(data, log);
