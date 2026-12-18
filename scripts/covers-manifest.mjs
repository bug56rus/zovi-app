/**
 * Собирает каталог готовых открыток из apps/web/public/covers/<папка>/.
 * Надпись уже внутри картинки, поэтому текст поверх не накладывается.
 * Имена файлов кодируются в URL — пробелы и кириллица не ломают img src.
 * Запуск: node scripts/covers-manifest.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join('apps', 'web', 'public', 'covers');
const OUT = path.join('apps', 'web', 'app', 'lib', 'covers.ts');

const META = {
  wedding: { label: 'Свадьба', caption: 'Приглашение на свадьбу', rank: 0 },
  romantic: { label: 'Романтика', caption: 'Приглашение на вечер', rank: 1 },
  romance: { label: 'Романтика', caption: 'Приглашение на вечер', rank: 1 },
  party: { label: 'Вечеринка', caption: 'Приглашение на вечеринку', rank: 2 },
  children: { label: 'Детский праздник', caption: 'Приглашение на праздник', rank: 3 },
  kids: { label: 'Детский праздник', caption: 'Приглашение на праздник', rank: 3 },
  newyear: { label: 'Новый год', caption: 'Приглашение на Новый год', rank: 4 },
  ny: { label: 'Новый год', caption: 'Приглашение на Новый год', rank: 4 },
  business: { label: 'Корпоратив', caption: 'Приглашение на корпоратив', rank: 5 },
  corporate: { label: 'Корпоратив', caption: 'Приглашение на корпоратив', rank: 5 },
};

const isImage = (f) => /\.(jpe?g|png|webp|avif)$/i.test(f);

if (!fs.existsSync(ROOT)) {
  console.error('нет папки', ROOT);
  process.exit(1);
}

const dirs = fs.readdirSync(ROOT, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort((a, b) => {
    const ma = META[a.toLowerCase()]; const mb = META[b.toLowerCase()];
    return (ma?.rank ?? 99) - (mb?.rank ?? 99) || a.localeCompare(b);
  });

const categories = [];
const report = [];

for (const dir of dirs) {
  const files = fs.readdirSync(path.join(ROOT, dir)).filter(isImage).sort((a, b) => a.localeCompare(b, 'ru'));
  const meta = META[dir.toLowerCase()] ?? { label: dir, caption: 'Приглашение на праздник', rank: 99 };
  report.push({ dir, label: meta.label, count: files.length, known: Boolean(META[dir.toLowerCase()]) });
  if (files.length === 0) continue;
  categories.push({
    id: dir,
    label: meta.label,
    caption: meta.caption,
    covers: files.map((f) => `/covers/${dir}/${encodeURIComponent(f)}`),
  });
}

const body = `/** Сгенерировано scripts/covers-manifest.mjs. Не править вручную. */
export interface CoverCategory {
  id: string;
  label: string;
  caption: string;
  covers: readonly string[];
}

export const COVER_CATEGORIES: readonly CoverCategory[] = ${JSON.stringify(categories, null, 2)};

export const ALL_COVERS: readonly string[] = COVER_CATEGORIES.flatMap((c) => c.covers);

export const DEFAULT_COVER = ALL_COVERS[0] ?? '';

export function coverCategoryOf(cover?: string | null): CoverCategory | null {
  if (!cover) return null;
  return COVER_CATEGORIES.find((c) => c.covers.includes(cover)) ?? null;
}

export function coverCaption(cover?: string | null): string {
  return coverCategoryOf(cover)?.caption ?? 'Приглашение на праздник';
}

export function absoluteCoverUrl(cover: string, baseUrl: string): string {
  if (/^https?:\\/\\//i.test(cover)) return cover;
  return baseUrl.replace(/\\/$/, '') + (cover.startsWith('/') ? cover : '/' + cover);
}
`;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, body);

const total = categories.reduce((n, c) => n + c.covers.length, 0);
console.log('папок найдено:', dirs.length, '· категорий с картинками:', categories.length, '· открыток:', total);
for (const r of report) {
  const mark = r.count === 0 ? 'ПУСТО' : r.known ? '' : ' (имя папки не распознано)';
  console.log(`  ${String(r.count).padStart(2)}  ${r.label}  ← ${r.dir}${mark}`);
}
if (total === 0) console.log('ВНИМАНИЕ: картинок нет, галерея будет пустой');
