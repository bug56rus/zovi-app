/** Находит ролик конверта, при необходимости переносит его в public/video и пишет путь. */
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.join('apps', 'web', 'public', 'video');
const OUT = path.join('apps', 'web', 'app', 'lib', 'envelope-video.ts');
const VIDEO = /\.(mp4|webm|m4v|mov)$/i;
const IMAGE = /\.(jpe?g|png|webp|avif)$/i;
const SKIP = new Set(['node_modules', '.next', '.git', 'dist', 'build']);

fs.mkdirSync(DIR, { recursive: true });

function walk(dir, depth, out) {
  if (depth < 0) return out;
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const entry of entries) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, depth - 1, out);
    else if (VIDEO.test(entry.name)) out.push(full);
  }
  return out;
}

let videos = fs.readdirSync(DIR).filter((f) => VIDEO.test(f));

if (videos.length === 0) {
  const found = [...walk(path.join('apps', 'web', 'public'), 4, []), ...walk('.', 1, [])];
  if (found.length > 0) {
    const source = found[0];
    const ext = path.extname(source).toLowerCase();
    const target = path.join(DIR, `envelope${ext}`);
    fs.copyFileSync(source, target);
    console.log('ролик найден вне папки и скопирован:', source, '→', target);
    videos = fs.readdirSync(DIR).filter((f) => VIDEO.test(f));
  }
}

const posters = fs.readdirSync(DIR).filter((f) => IMAGE.test(f));
const preferred =
  videos.find((f) => /^envelope\.(mp4|webm|m4v)$/i.test(f)) ??
  videos.find((f) => /\.mp4$/i.test(f)) ??
  videos.find((f) => /\.webm$/i.test(f)) ??
  videos[0] ?? null;
const poster = posters.find((f) => /^envelope-poster\./i.test(f)) ?? posters[0] ?? null;

const src = preferred ? encodeURI(`/video/${preferred}`) : null;
const posterSrc = poster ? encodeURI(`/video/${poster}`) : null;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, `/** Сгенерировано scripts/video-manifest.mjs. Не править вручную. */
export const ENVELOPE_VIDEO_SRC: string | null = ${src ? `'${src}'` : 'null'};
export const ENVELOPE_VIDEO_POSTER: string | null = ${posterSrc ? `'${posterSrc}'` : 'null'};
`);

console.log('--- содержимое public/video ---');
for (const f of fs.readdirSync(DIR)) {
  const mb = (fs.statSync(path.join(DIR, f)).size / 1048576).toFixed(2);
  console.log(`  ${f} — ${mb} МБ`);
}
console.log('выбран:', preferred ?? 'НЕТ ВИДЕО');
console.log('постер:', poster ?? 'нет');
if (preferred && /\.mov$/i.test(preferred)) console.log('ВНИМАНИЕ: .mov часто не декодируется в Chrome — нужен .mp4 (H.264)');
