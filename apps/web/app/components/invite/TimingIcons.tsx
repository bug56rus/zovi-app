/**
 * Timeline icon set: thin geometric line art, 24x24 grid, 1.25 stroke,
 * round caps and joins, no fills, no decorative dots.
 * Thematic sets are curated shortcuts; the "all" set exposes every icon.
 * `access` is kept for the future free/subscription split and does not gate now.
 * Keys match TIMING_ICON_KEYS in @code/db.
 */
export interface TimingIconMeta {
  key: string;
  label: string;
}

export const TIMING_ICONS: readonly TimingIconMeta[] = [
  { key: 'gathering', label: 'Сбор гостей' },
  { key: 'ceremony', label: 'Кольца' },
  { key: 'banquet', label: 'Банкет' },
  { key: 'cake', label: 'Торт' },
  { key: 'dance', label: 'Танцы' },
  { key: 'photo', label: 'Фото' },
  { key: 'music', label: 'Музыка' },
  { key: 'fireworks', label: 'Салют' },
  { key: 'gift', label: 'Подарки' },
  { key: 'finish', label: 'Финал' },
  { key: 'toast', label: 'Тост' },
  { key: 'bouquet', label: 'Букет' },
  { key: 'candles', label: 'Свечи' },
  { key: 'balloons', label: 'Шары' },
  { key: 'surprise', label: 'Сюрприз' },
  { key: 'karaoke', label: 'Микрофон' },
  { key: 'confetti', label: 'Конфетти' },
  { key: 'cocktail', label: 'Коктейль' },
  { key: 'dj', label: 'Диджей' },
  { key: 'medal', label: 'Медаль' },
  { key: 'speech', label: 'Речь' },
  { key: 'keynote', label: 'Доклад' },
  { key: 'coffee', label: 'Кофе-брейк' },
  { key: 'networking', label: 'Нетворкинг' },
  { key: 'transfer', label: 'Трансфер' },
];

export interface TimingIconGroup {
  id: string;
  label: string;
  access: 'free' | 'subscription' | 'open';
  note: string;
  keys: readonly string[];
}

export const TIMING_ICON_GROUPS: readonly TimingIconGroup[] = [
  {
    id: 'wedding', label: 'Свадьба', access: 'subscription', note: 'подборка свадьбы · все иконки открыты',
    keys: ['ceremony', 'toast', 'bouquet', 'banquet', 'cake', 'dance', 'photo', 'music', 'gift', 'transfer', 'gathering', 'speech', 'coffee', 'fireworks', 'finish'],
  },
  {
    id: 'birthday', label: 'День рождения', access: 'free', note: 'подборка дня рождения · все иконки открыты',
    keys: ['cake', 'candles', 'balloons', 'surprise', 'gift', 'karaoke', 'confetti', 'dance', 'photo', 'music', 'gathering', 'transfer', 'cocktail', 'fireworks', 'finish'],
  },
  {
    id: 'party', label: 'Вечеринка', access: 'free', note: 'подборка вечеринки · все иконки открыты',
    keys: ['gathering', 'cocktail', 'dj', 'dance', 'karaoke', 'confetti', 'fireworks', 'music', 'photo', 'toast', 'banquet', 'transfer', 'gift', 'speech', 'finish'],
  },
  {
    id: 'anniversary', label: 'Юбилей', access: 'free', note: 'подборка юбилея · все иконки открыты',
    keys: ['medal', 'speech', 'toast', 'banquet', 'cake', 'gathering', 'photo', 'music', 'gift', 'transfer', 'coffee', 'networking', 'candles', 'fireworks', 'finish'],
  },
  {
    id: 'corporate', label: 'Корпоратив', access: 'subscription', note: 'подборка корпоратива · все иконки открыты',
    keys: ['gathering', 'keynote', 'coffee', 'networking', 'medal', 'banquet', 'transfer', 'speech', 'photo', 'music', 'toast', 'gift', 'cocktail', 'fireworks', 'finish'],
  },
  {
    id: 'all', label: 'Все', access: 'open', note: '25 иконок · сейчас доступно всё',
    keys: TIMING_ICONS.map((icon) => icon.key),
  },
];

export function timingIconLabel(key: string): string {
  return TIMING_ICONS.find((icon) => icon.key === key)?.label ?? 'Сбор гостей';
}

export function groupForIcon(key: string): string {
  return (
    TIMING_ICON_GROUPS.find((group) => group.id !== 'all' && group.keys.includes(key))?.id ?? 'all'
  );
}

function Shape({ iconKey }: { iconKey: string }) {
  switch (iconKey) {
    case 'ceremony':
      return (
        <>
          <circle cx="9.6" cy="14.2" r="5.2" />
          <circle cx="16.2" cy="15.4" r="4" />
        </>
      );
    case 'banquet':
      return (
        <>
          <path d="M7 3v6a2 2 0 0 0 4 0V3" />
          <path d="M9 11v10" />
          <path d="M17 3c-1.5 1.7-2.2 3.6-2.2 5.6 0 1.7.7 2.6 2.2 2.6s2.2-.9 2.2-2.6C19.2 6.6 18.5 4.7 17 3z" />
          <path d="M17 11.2V21" />
        </>
      );
    case 'cake':
      return (
        <>
          <path d="M4 20h16" />
          <path d="M6 20v-6h12v6" />
          <path d="M8.5 14v-4h7v4" />
          <path d="M12 10V7.6" />
          <path d="M12 7.6c1-.7 1-1.9 0-3-1 1.1-1 2.3 0 3z" />
        </>
      );
    case 'dance':
      return (
        <>
          <circle cx="12" cy="14" r="5.5" />
          <path d="M12 8.5V5" />
          <path d="M9.5 5h5" />
          <path d="M6.7 12.2h10.6M6.7 15.8h10.6" />
          <path d="M12 8.5c-1.9 2-1.9 9 0 11M12 8.5c1.9 2 1.9 9 0 11" />
        </>
      );
    case 'photo':
      return (
        <>
          <path d="M3.5 8.5h3.2l1.3-2h7.8l1.3 2h3.4v10.5H3.5z" />
          <circle cx="12" cy="13.8" r="3.4" />
        </>
      );
    case 'music':
      return (
        <>
          <path d="M9 17.5V5.5l9-1.8v11.8" />
          <circle cx="6.8" cy="17.5" r="2.2" />
          <circle cx="15.8" cy="15.5" r="2.2" />
        </>
      );
    case 'fireworks':
      return (
        <>
          <path d="M12 12V5M12 12v7M12 12H5M12 12h7" />
          <path d="M12 12L7.4 7.4M12 12l4.6 4.6M12 12l4.6-4.6M12 12L7.4 16.6" />
        </>
      );
    case 'gift':
      return (
        <>
          <path d="M4.5 11.5h15V20h-15z" />
          <path d="M3.5 7.5h17v4h-17z" />
          <path d="M12 7.5V20" />
          <path d="M12 7.5C9.8 7.5 7.5 7 7.5 5.5S10 3.4 12 7.5z" />
          <path d="M12 7.5c2.2 0 4.5-.5 4.5-2S14 3.4 12 7.5z" />
        </>
      );
    case 'finish':
      return <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />;
    case 'toast':
      return (
        <>
          <path d="M6 4h4l-.5 5.5a1.5 1.5 0 0 1-3 0z" />
          <path d="M8 11v7M6 18h4" />
          <path d="M14 4h4l-.5 5.5a1.5 1.5 0 0 1-3 0z" />
          <path d="M16 11v7M14 18h4" />
        </>
      );
    case 'bouquet':
      return (
        <>
          <circle cx="9.4" cy="7.4" r="2.2" />
          <circle cx="14.6" cy="7.4" r="2.2" />
          <circle cx="12" cy="11" r="2.2" />
          <path d="M9.6 9.6L11 15M14.4 9.6L13 15M12 13.2V15" />
          <path d="M9 15h6l-1 5h-4z" />
        </>
      );
    case 'candles':
      return (
        <>
          <path d="M5 20h14" />
          <path d="M7.5 20v-7.5M12 20v-8.5M16.5 20v-7.5" />
          <path d="M7.5 12.5c.9-.6.9-1.7 0-2.6-.9.9-.9 2 0 2.6z" />
          <path d="M12 11.5c.9-.6.9-1.7 0-2.6-.9.9-.9 2 0 2.6z" />
          <path d="M16.5 12.5c.9-.6.9-1.7 0-2.6-.9.9-.9 2 0 2.6z" />
        </>
      );
    case 'balloons':
      return (
        <>
          <ellipse cx="9" cy="8" rx="3.2" ry="4" />
          <ellipse cx="15.6" cy="9.6" rx="2.8" ry="3.4" />
          <path d="M9 12c0 3 3 3.4 3 7" />
          <path d="M15.6 13c0 2.4-2.6 3-2.6 6" />
        </>
      );
    case 'surprise':
      return (
        <>
          <path d="M4.5 12h15v8h-15z" />
          <path d="M3.5 8.5h17V12h-17z" />
          <path d="M12 8.5V20" />
          <path d="M8 5.6l1.2 1.2M16 5.6l-1.2 1.2M12 3.4v1.7" />
        </>
      );
    case 'karaoke':
      return (
        <>
          <rect x="9.5" y="3" width="5" height="9" rx="2.5" />
          <path d="M6.5 11a5.5 5.5 0 0 0 11 0" />
          <path d="M12 16.5V20M9 20h6" />
        </>
      );
    case 'confetti':
      return (
        <>
          <path d="M3.5 20.5l3.8-8.6 4.8 4.8z" />
          <path d="M12.5 4.5v2M16.6 6.6l-1.4 1.4M19.5 10.5h-2M14.6 12.6l1.5 1.5" />
        </>
      );
    case 'cocktail':
      return (
        <>
          <path d="M4.5 5h15l-7.5 8z" />
          <path d="M12 13v6M8.5 19h7" />
          <path d="M16 5.5l2.5-2.5" />
        </>
      );
    case 'dj':
      return (
        <>
          <path d="M5 14v-2a7 7 0 0 1 14 0v2" />
          <rect x="3.4" y="13.4" width="3.6" height="6.2" rx="1.6" />
          <rect x="17" y="13.4" width="3.6" height="6.2" rx="1.6" />
        </>
      );
    case 'medal':
      return (
        <>
          <circle cx="12" cy="15" r="5" />
          <path d="M9 10.4L7 3.5h10l-2 6.9" />
          <path d="M12 12.8l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" />
        </>
      );
    case 'speech':
      return (
        <>
          <path d="M4.5 5.5h15v9h-8l-4 3.5v-3.5h-3z" />
          <path d="M8 9h8M8 11.5h5" />
        </>
      );
    case 'keynote':
      return (
        <>
          <path d="M3.5 4.5h17v10h-17z" />
          <path d="M12 14.5V19M8.5 19h7" />
          <path d="M7 11l3-3 2.5 2.5L17 7" />
        </>
      );
    case 'coffee':
      return (
        <>
          <path d="M5 8h11v5.5a5.5 5.5 0 0 1-11 0z" />
          <path d="M16 9.5h1.8a2.2 2.2 0 0 1 0 4.4H16" />
          <path d="M4 20h13" />
          <path d="M8 5V3.5M11.5 5V3.5" />
        </>
      );
    case 'networking':
      return (
        <>
          <circle cx="6" cy="7" r="2.2" />
          <circle cx="18" cy="7" r="2.2" />
          <circle cx="12" cy="17.4" r="2.2" />
          <path d="M7.6 8.7l3 6.4M16.4 8.7l-3 6.4M8.2 7h7.6" />
        </>
      );
    case 'transfer':
      return (
        <>
          <path d="M4.5 5.5h15v10h-15z" />
          <path d="M4.5 10.5h15" />
          <path d="M7.5 15.5v1.8M16.5 15.5v1.8" />
          <path d="M7 12.8h1.6M15.4 12.8H17" />
        </>
      );
    default:
      return (
        <>
          <circle cx="9.5" cy="8.5" r="3" />
          <path d="M4 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
          <path d="M16 6.2a3 3 0 0 1 0 4.6" />
          <path d="M17.5 14.4c1.6.7 2.5 2.3 2.5 4.6" />
        </>
      );
  }
}

export function TimingIcon({
  iconKey,
  size = 24,
  className = '',
}: {
  iconKey: string;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <Shape iconKey={iconKey} />
    </svg>
  );
}
