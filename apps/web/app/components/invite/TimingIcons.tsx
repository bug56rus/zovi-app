/**
 * Single source of truth for timeline icons.
 * One style: 24x24 grid, 1.6 stroke, round caps and joins, no fills,
 * no scattered dots. Guest section and admin picker render the same shapes.
 * Keys match TIMING_ICON_KEYS in @code/db and must not be renamed.
 */
export interface TimingIconMeta {
  key: string;
  label: string;
}

export const TIMING_ICONS: readonly TimingIconMeta[] = [
  { key: 'gathering', label: 'Сбор гостей' },
  { key: 'ceremony', label: 'Церемония' },
  { key: 'banquet', label: 'Банкет' },
  { key: 'cake', label: 'Торт' },
  { key: 'dance', label: 'Танцы' },
  { key: 'photo', label: 'Фото' },
  { key: 'music', label: 'Музыка' },
  { key: 'fireworks', label: 'Салют' },
  { key: 'gift', label: 'Подарки' },
  { key: 'finish', label: 'Финал' },
];

export function timingIconLabel(key: string): string {
  return TIMING_ICONS.find((icon) => icon.key === key)?.label ?? 'Сбор гостей';
}

function Shape({ iconKey }: { iconKey: string }) {
  switch (iconKey) {
    case 'ceremony':
      return (
        <>
          <circle cx="9" cy="15" r="5" />
          <circle cx="15.5" cy="15" r="5" />
          <path d="M15.5 5.6l2.1 2.6-2.1 2.6-2.1-2.6z" />
        </>
      );
    case 'banquet':
      return (
        <>
          <path d="M6 3v6.4a2.2 2.2 0 0 0 4.4 0V3" />
          <path d="M8.2 3v6.4" />
          <path d="M8.2 11.6V21" />
          <path d="M17.6 3c-1.7 1.9-2.5 4-2.5 6.3 0 1.9.9 3 2.5 3s2.5-1.1 2.5-3c0-2.3-.8-4.4-2.5-6.3z" />
          <path d="M17.6 12.3V21" />
        </>
      );
    case 'cake':
      return (
        <>
          <path d="M4 20.6h16" />
          <path d="M5.8 20.6v-6.2h12.4v6.2" />
          <path d="M8 14.4V10h8v4.4" />
          <path d="M12 10V7.4" />
          <path d="M12 7.4c1.2-.8 1.2-2.2 0-3.6-1.2 1.4-1.2 2.8 0 3.6z" />
        </>
      );
    case 'dance':
      return (
        <>
          <circle cx="12" cy="14.2" r="6" />
          <path d="M12 8.2V4.4" />
          <path d="M9.4 4.4h5.2" />
          <path d="M6.3 12.2h11.4M6.3 16.2h11.4" />
          <path d="M12 8.2c-2.1 2.1-2.1 9.9 0 12M12 8.2c2.1 2.1 2.1 9.9 0 12" />
        </>
      );
    case 'photo':
      return (
        <>
          <path d="M3.2 8.6h3.4l1.4-2.4h8l1.4 2.4h3.4v10.8H3.2z" />
          <circle cx="12" cy="14" r="3.6" />
          <path d="M18.4 11.2h1.2" />
        </>
      );
    case 'music':
      return (
        <>
          <path d="M9 17.6V5.4l10-2v12.2" />
          <path d="M9 8.6l10-2" />
          <circle cx="6.5" cy="17.6" r="2.5" />
          <circle cx="16.5" cy="15.6" r="2.5" />
        </>
      );
    case 'fireworks':
      return (
        <>
          <circle cx="12" cy="12" r="1.7" />
          <path d="M12 8.3V3.6M12 15.7v4.7M8.3 12H3.6M15.7 12h4.7" />
          <path d="M9.4 9.4L6.5 6.5M14.6 14.6l2.9 2.9M14.6 9.4l2.9-2.9M9.4 14.6l-2.9 2.9" />
        </>
      );
    case 'gift':
      return (
        <>
          <path d="M4.6 11.6h14.8V20H4.6z" />
          <path d="M3.2 7.6h17.6v4H3.2z" />
          <path d="M12 7.6V20" />
          <path d="M12 7.6C9.6 7.6 7.2 7.1 7.2 5.4S9.9 3.2 12 7.6z" />
          <path d="M12 7.6c2.4 0 4.8-.5 4.8-2.2S14.1 3.2 12 7.6z" />
        </>
      );
    case 'finish':
      return (
        <>
          <path d="M20.2 14.6A8.6 8.6 0 0 1 9.4 3.8a8.6 8.6 0 1 0 10.8 10.8z" />
          <path d="M17.6 3.4l.85 1.75 1.75.85-1.75.85-.85 1.75-.85-1.75-1.75-.85 1.75-.85z" />
        </>
      );
    default:
      return (
        <>
          <circle cx="9.2" cy="8.2" r="3.2" />
          <path d="M3.6 19.6c0-3.1 2.5-5.2 5.6-5.2s5.6 2.1 5.6 5.2" />
          <path d="M16.2 5.4a3.2 3.2 0 0 1 0 5.6" />
          <path d="M17.4 14.8c1.9.7 3 2.4 3 4.8" />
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
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <Shape iconKey={iconKey} />
    </svg>
  );
}
