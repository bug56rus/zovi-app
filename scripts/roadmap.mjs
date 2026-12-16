/**
 * Roadmap calendar for «Зови».
 *
 * Source of truth: docs/roadmap/roadmap.json (statuses) plus the real git
 * history (dates and hashes). Nothing is invented: a done item gets its date
 * from the newest commit whose subject matches one of its `match` strings.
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
import { execSync } from 'node:child_process';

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
    raw = execSync('git log --date=short --format=%H|%ad|%s', {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    });
  } catch {
    console.warn('git log unavailable — calendar will contain roadmap rows only');
    return [];
  }
  return raw
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [hash, date, ...rest] = line.split('|');
      return { hash: hash.slice(0, 7), date, subject: rest.join('|') };
    });
}

function phaseOf(subject, data) {
  const s = subject.toLowerCase();
  const rules = [
    ['P3', ['envelope', 'seal', 'soundtrack', 'music player', 'monogram']],
    ['P5', ['palette', 'theme', 'great vibes', 'font', 'typography']],
    ['P4', ['timing', 'icon', 'dress', 'block', 'content editor', 'editor', 'place and greeting']],
    ['P6', ['docker', 'billing', 'tier', 'prod']],
    ['P1', ['memory', 'workflow', 'gitignore', 'migration', 'cors', 'privacy']],
    ['P2', ['guest', 'invite', 'scroll', 'card', 'rsvp', 'og']],
  ];
  for (const [phase, keys] of rules) {
    if (keys.some((key) => s.includes(key))) return phase;
  }
  return 'P2';
}

function evidence(item, log) {
  if (!Array.isArray(item.match)) return null;
  for (const entry of log) {
    const s = entry.subject.toLowerCase();
    if (item.match.some((m) => s.includes(String(m).toLowerCase()))) return entry;
  }
  return null;
}

function csvCell(value) {
  const text = value === undefined || value === null ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function csv(rows) {
  return '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

function icsDate(iso) {
  return iso.replace(/-/g, '');
}

function build(data) {
  const log = commits();
  const phases = data.phases;

  const enriched = data.items.map((item) => {
    const hit = evidence(item, log);
    return {
      ...item,
      date: item.status === 'done' ? item.date || hit?.date || '' : item.planned || '',
      commit: hit?.hash || '',
      evidence: hit?.subject || '',
    };
  });

  /* ---------- calendar rows ---------- */
  const rows = [];
  for (const entry of log) {
    rows.push({
      date: entry.date,
      type: 'коммит',
      phase: phaseOf(entry.subject, data),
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

  /* ---------- CALENDAR.md ---------- */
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
  md += `Даты и хеши берутся из реальной истории git. Статусы — из \`roadmap.json\`.\n\n`;
  md += `Выгрузка: \`calendar.csv\` (Excel/Numbers/Sheets), \`roadmap.csv\`, \`roadmap.ics\` (Apple/Google Calendar).\n\n---\n\n`;

  for (const [date, list] of byDate) {
    md += `## ${date}\n\n`;
    md += `| Тип | Фаза | Что | Статус | Коммит |\n|---|---|---|---|---|\n`;
    for (const row of list) {
      const phase = `${row.phase} ${phases[row.phase] || ''}`.trim();
      md += `| ${row.type} | ${phase} | ${row.title} | ${row.status} | ${row.commit || '—'} |\n`;
    }
    md += '\n';
  }

  /* ---------- ROADMAP.md ---------- */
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

  /* ---------- ICS ---------- */
  const stamp = today().replace(/-/g, '') + 'T000000Z';
  let ics = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Zovi//Roadmap//RU\r\nCALSCALE:GREGORIAN\r\n';
  for (const item of enriched) {
    if (!item.date) continue;
    ics += 'BEGIN:VEVENT\r\n';
    ics += `UID:zovi-roadmap-${item.id}@zovi\r\n`;
    ics += `DTSTAMP:${stamp}\r\n`;
    ics += `DTSTART;VALUE=DATE:${icsDate(item.date)}\r\n`;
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
      ...enriched.map((i) => [i.id, i.phase, i.title, STATUS_LABEL[i.status], i.date, i.commit, i.note || ''])]),
  );
  fs.writeFileSync(path.join(DIR, 'roadmap.ics'), ics);

  console.log(`commits: ${log.length} · rows: ${rows.length} · done ${doneCount}/${enriched.length}`);
  console.log('written: CALENDAR.md, ROADMAP.md, calendar.csv, roadmap.csv, roadmap.ics');
}

const [command, ...args] = process.argv.slice(2);
const data = read();

function find(id) {
  const item = data.items.find((entry) => entry.id === id);
  if (!item) {
    console.error(`unknown id: ${id}`);
    console.error('available: ' + data.items.map((entry) => entry.id).join(', '));
    process.exit(1);
  }
  return item;
}

switch (command) {
  case 'done': {
    const item = find(args[0]);
    item.status = 'done';
    item.date = today();
    write(data);
    console.log(`done: ${item.id} (${item.date})`);
    break;
  }
  case 'start': {
    const item = find(args[0]);
    item.status = 'in_progress';
    write(data);
    console.log(`in progress: ${item.id}`);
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
    console.log(`planned: ${item.id} → ${args[1]}`);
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
    console.log('milestone added');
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
    console.error(`unknown command: ${command}`);
    process.exit(1);
}

build(read());
