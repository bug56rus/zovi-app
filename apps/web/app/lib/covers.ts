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
    "caption": "Приглашение на праздник",
    "covers": [
      "/covers/romantic/Romantic-001.jpg",
      "/covers/romantic/Romantic-002.jpg",
      "/covers/romantic/Romantic-003.jpg"
    ]
  },
  {
    "id": "party",
    "label": "Вечеринка",
    "caption": "Приглашение на вечеринку",
    "covers": [
      "/covers/party/Party-001.jpg",
      "/covers/party/Party-002.jpg",
      "/covers/party/Party-003.jpg"
    ]
  },
  {
    "id": "children",
    "label": "Детский праздник",
    "caption": "Приглашение на праздник",
    "covers": [
      "/covers/children/Children-001.jpg",
      "/covers/children/Children-002.jpg",
      "/covers/children/Children-003.jpg"
    ]
  },
  {
    "id": "newyear",
    "label": "Новый год",
    "caption": "Приглашение на Новый год",
    "covers": [
      "/covers/newyear/NewYear-001.jpg",
      "/covers/newyear/NewYear-002.jpg",
      "/covers/newyear/NewYear-003.jpg",
      "/covers/newyear/NewYear-004.jpg"
    ]
  },
  {
    "id": "business",
    "label": "Корпоратив",
    "caption": "Приглашение на корпоратив",
    "covers": [
      "/covers/business/Business-001.jpg",
      "/covers/business/Business-002.jpg",
      "/covers/business/Business-003.jpg"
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
