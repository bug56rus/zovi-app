/** Ищет ролик конверта и кладёт его в apps/web/public/video/envelope.<ext>. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const DEST = path.join('apps', 'web', 'public', 'video');
const VIDEO = /\.(mp4|m4v|webm|mov)$/i;
const SKIP = new Set(['node_modules', '.next', '.git', 'dist', 'build']);
const HINT = /envelope|конверт|invite|приглаш|wedding|свад|vow/i;

fs.mkdirSync(DEST, { recursive: true });

function walk(dir, depth, out) {
  if (depth < 0) return out;
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    if (SKIP.has(e.name)) continue;
    const full = path.join(dir, e.name);
    try {
      if (e.isDirectory()) walk(full, depth - 1, out);
      else if (VIDEO.test(e.name)) out.push({ file: full, mtime: fs.statSync(full).mtimeMs, size: fs.statSync(full).size });
    } catch { /* недоступно */ }
  }
  return out;
}

const home = os.homedir();
const found = [
  ...walk(DEST, 1, []),
  ...walk(path.join('apps', 'web', 'public'), 4, []),
  ...walk('.', 1, []),
  ...walk(path.join(home, 'Downloads'), 1, []),
  ...walk(path.join(home, 'Desktop'), 1, []),
];

const unique = [...new Map(found.map((f) => [path.resolve(f.file), f])).values()];
unique.sort((a, b) => (HINT.test(b.file) ? 1 : 0) - (HINT.test(a.file) ? 1 : 0) || b.mtime - a.mtime);

console.log('--- найденные видео ---');
for (const f of unique.slice(0, 12)) {
  console.log(`  ${(f.size / 1048576).toFixed(2)} МБ  ${new Date(f.mtime).toLocaleString('ru-RU')}  ${f.file}`);
}
if (unique.length === 0) console.log('  ничего не найдено');

const inPlace = unique.find((f) => path.resolve(path.dirname(f.file)) === path.resolve(DEST));
const chosen = inPlace ?? unique[0] ?? null;

if (!chosen) {
  console.log('ИТОГ: ролика нет. Положи файл сюда:', path.join(DEST, 'envelope.mp4'));
  process.exit(0);
}

const ext = path.extname(chosen.file).toLowerCase();
const target = path.join(DEST, `envelope${ext}`);
if (path.resolve(chosen.file) !== path.resolve(target)) {
  fs.copyFileSync(chosen.file, target);
  console.log('скопирован:', chosen.file, '→', target);
} else {
  console.log('уже на месте:', target);
}
for (const f of fs.readdirSync(DEST)) {
  if (VIDEO.test(f) && f !== `envelope${ext}`) {
    fs.unlinkSync(path.join(DEST, f));
    console.log('убран лишний:', f);
  }
}
console.log('ИТОГ: /video/' + `envelope${ext}`);
if (ext === '.mov') console.log('ВНИМАНИЕ: .mov может не декодироваться в Chrome — лучше .mp4 (H.264)');
