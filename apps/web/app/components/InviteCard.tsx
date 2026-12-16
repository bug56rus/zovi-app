import {
  clampPercent,
  formatEventDate,
  formatEventTime,
  nonEmptyString,
  resolveFont,
} from '../lib/invite-ui';

/**
 * Guest card. The organizer's font choice drives every line on it:
 * title, date and place. Script faces get a larger optical size because
 * their x-height is small; geometric faces stay compact.
 */
export interface InviteCardProps {
  title: string;
  dateTime: string;
  location?: string | null;
  coverImage?: string | null;
  textColor?: string | null;
  fontFamily?: string | null;
  textX?: number | null;
  textY?: number | null;
  className?: string;
}

const SCRIPT_FONTS: ReadonlySet<string> = new Set(['Great Vibes', 'Caveat']);

function isLightColor(value: string): boolean {
  const match = /^#?([0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return false;
  const packed = Number.parseInt(match[1], 16);
  const r = (packed >> 16) & 255;
  const g = (packed >> 8) & 255;
  const b = packed & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 140;
}

export default function InviteCard({
  title,
  dateTime,
  location,
  coverImage,
  textColor,
  fontFamily,
  textX,
  textY,
  className = '',
}: InviteCardProps) {
  const heading = nonEmptyString(title) || 'Приглашение';
  const place = nonEmptyString(location);
  const cover = nonEmptyString(coverImage);
  const color = nonEmptyString(textColor) || '#000000';
  const font = resolveFont(fontFamily);
  const script = SCRIPT_FONTS.has((fontFamily || 'Great Vibes').trim());
  const x = clampPercent(textX, 50);
  const y = clampPercent(textY, 50);

  const date = formatEventDate(dateTime);
  const time = formatEventTime(dateTime);
  const dateLine = time ? `${date} · ${time}` : date;

  const titleSize = script ? 'text-[15cqw]' : 'text-[10.5cqw]';
  const dateSize = script ? 'text-[10cqw]' : 'text-[7cqw]';
  const placeSize = script ? 'text-[9cqw]' : 'text-[6.5cqw]';
  const weight = script ? '' : 'font-semibold';

  const placeholder = isLightColor(color)
    ? 'bg-gradient-to-br from-slate-800 via-slate-900 to-black'
    : 'bg-gradient-to-br from-gray-100 via-gray-200 to-gray-300';

  return (
    <div
      style={{ containerType: 'inline-size' }}
      className={`relative w-full aspect-[3/4] rounded-3xl overflow-hidden shadow-2xl border border-black/10 ${className}`}
    >
      {cover ? (
        <img
          src={cover}
          alt={heading}
          loading="eager"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className={`absolute inset-0 ${placeholder}`} />
      )}

      <div
        className="absolute flex flex-col w-[88%]"
        style={{
          left: `${x}%`,
          top: `${y}%`,
          transform: 'translate(-50%, -50%)',
          fontFamily: font,
          color,
        }}
      >
        <h1 className={`${titleSize} ${weight} drop-shadow-lg text-center leading-[1.06]`}>
          {heading}
        </h1>

        <div className="mt-[2.5cqw] text-center drop-shadow-md">
          <p className={`${dateSize} leading-[1.2]`}>{dateLine}</p>
          {place ? <p className={`mt-[1.2cqw] ${placeSize} leading-[1.2]`}>📍 {place}</p> : null}
        </div>
      </div>
    </div>
  );
}
