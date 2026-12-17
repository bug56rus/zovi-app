/**
 * Собирает каталог готовых открыток из apps/web/public/covers/<категория>/.
 * Надпись уже внутри картинки, поэтому текст поверх не накладывается.
 * Запуск: node scripts/covers-manifest.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join('apps', 'web', 'public', 'covers');
const OUT = path.join('apps', 'web', 'app', 'lib', 'covers.ts');

const META = {
  Wedding: { label: 'Свадьба', caption: 'Приглашение на свадьбу' },
  romantic: { label: 'Романтика', caption: 'Приглашение на праздник' },
  party: { label: 'Вечеринка', caption: 'Приглашение на вечеринку' },
  children: { label: 'Детский праздник', caption: 'Приглашение на праздник' },
  newyear: { label: 'Новый год', caption: 'Приглашение на Новый год' },
  business: { label: 'Корпоратив', caption: 'Приглашение на корпоратив' },
};
const ORDER = ['Wedding', 'romantic', 'party', 'children', 'newyear', 'business'];

if (!fs.existsSync(ROOT)) { console.error('нет папки', ROOT); process.exit(1); }

const dirs = fs.readdirSync(ROOT, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort((a, b) => {
    const ia = ORDER.indexOf(a); const ib = ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
  });

const categories = [];
for (const dir of dirs) {
  const files = fs.readdirSync(path.join(ROOT, dir))
    .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f))
    .sort((a, b) => a.localeCompare(b, 'ru'));
  if (files.length === 0) continue;
  const meta = META[dir] || { label: dir, caption: 'Приглашение на праздник' };
  categories.push({ id: dir, ...meta, covers: files.map((f) => `/covers/${dir}/${f}`) });
}

if (categories.length === 0) { console.error('в папках нет картинок'); process.exit(1); }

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
console.log('категорий:', categories.length, 'открыток:', total);
for (const c of categories) console.log(' ', c.label, '—', c.covers.length, '·', c.caption);
