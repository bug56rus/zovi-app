/** Сгенерировано scripts/covers-manifest.mjs. Не править вручную. */
export interface CoverCategory {
  id: string;
  label: string;
  caption: string;
  covers: readonly string[];
}

export const COVER_CATEGORIES: readonly CoverCategory[] = [
  {
    "id": "Wedding",
    "label": "Свадьба",
    "caption": "Приглашение на свадьбу",
    "covers": [
      "/covers/Wedding/001.png",
      "/covers/Wedding/002.png",
      "/covers/Wedding/003.png",
      "/covers/Wedding/004.png"
    ]
  },
  {
    "id": "romantic",
    "label": "Романтика",
    "caption": "Приглашение на вечер",
    "covers": [
      "/covers/romantic/001.png",
      "/covers/romantic/002.png",
      "/covers/romantic/003.png"
    ]
  },
  {
    "id": "party",
    "label": "Вечеринка",
    "caption": "Приглашение на вечеринку",
    "covers": [
      "/covers/party/001.png",
      "/covers/party/002.png",
      "/covers/party/003.png",
      "/covers/party/004.png"
    ]
  },
  {
    "id": "children",
    "label": "Детский праздник",
    "caption": "Приглашение на праздник",
    "covers": [
      "/covers/children/001.png",
      "/covers/children/002.png",
      "/covers/children/003.png"
    ]
  },
  {
    "id": "newyear",
    "label": "Новый год",
    "caption": "Приглашение на Новый год",
    "covers": [
      "/covers/newyear/001.png",
      "/covers/newyear/002.png",
      "/covers/newyear/003.png"
    ]
  },
  {
    "id": "business",
    "label": "Корпоратив",
    "caption": "Приглашение на корпоратив",
    "covers": [
      "/covers/business/001.png",
      "/covers/business/002.png"
    ]
  }
];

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
  if (/^https?:\/\//i.test(cover)) return cover;
  return baseUrl.replace(/\/$/, '') + (cover.startsWith('/') ? cover : '/' + cover);
}
