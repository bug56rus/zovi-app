import {
  clampPercent,
  formatEventDate,
  formatEventTime,
  nonEmptyString,
} from '../lib/invite-ui';

/** The whole card is written in the ceremonial script: title, date and place. */
const SCRIPT_FONT = 'var(--font-great-vibes)';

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
  textX,
  textY,
  className = '',
}: InviteCardProps) {
  const heading = nonEmptyString(title) || 'Приглашение';
  const place = nonEmptyString(location);
  const cover = nonEmptyString(coverImage);
  const color = nonEmptyString(textColor) || '#000000';
  const x = clampPercent(textX, 50);
  const y = clampPercent(textY, 50);

  const date = formatEventDate(dateTime);
  const time = formatEventTime(dateTime);
  const dateLine = time ? `${date} · ${time}` : date;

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
          fontFamily: SCRIPT_FONT,
          color,
        }}
      >
        <h1 className="text-[14cqw] drop-shadow-lg text-center leading-[1.02]">
          {heading}
        </h1>

        <div className="mt-[2cqw] text-center drop-shadow-md">
          <p className="text-[9.5cqw] leading-[1.15]">{dateLine}</p>
          {place ? <p className="mt-[1cqw] text-[8.5cqw] leading-[1.15]">📍 {place}</p> : null}
        </div>
      </div>
    </div>
  );
}