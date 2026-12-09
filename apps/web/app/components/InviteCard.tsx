import {
  clampPercent,
  formatEventDate,
  formatEventTime,
  nonEmptyString,
  resolveFont,
} from '../lib/invite-ui';

/**
 * Presentation-only invitation card, 3:4.
 *
 * Server component on purpose: no state, no handlers, no client JS.
 * Geometry and type scale match the editor preview (PreviewCard) and the
 * OG image route, so what the organizer positioned is what the guest sees.
 *
 * Do NOT add editor chrome here (dashed borders, drag handles, hints).
 * That belongs to PreviewCard, which stays untouched.
 */
export interface InviteCardProps {
  title: string;
  dateTime: string;
  location?: string | null;
  coverImage?: string | null;
  textColor?: string | null;
  fontFamily?: string | null;
  /** Integer percent, 5..95. */
  textX?: number | null;
  textY?: number | null;
  className?: string;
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
  const x = clampPercent(textX, 50);
  const y = clampPercent(textY, 50);

  const date = formatEventDate(dateTime);
  const time = formatEventTime(dateTime);
  const dateLine = time ? `${date} · ${time}` : date;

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
        <div className="absolute inset-0 bg-gradient-to-br from-gray-200 to-gray-300" />
      )}

      <div
        className="absolute flex flex-col w-[85%]"
        style={{
          left: `${x}%`,
          top: `${y}%`,
          transform: 'translate(-50%, -50%)',
          fontFamily: font,
        }}
      >
        <h1
          className="text-[8cqw] font-bold mb-[1.5cqw] tracking-tight drop-shadow-lg text-center leading-tight"
          style={{ color }}
        >
          {heading}
        </h1>

        <div
          className="space-y-[1.5cqw] text-[7cqw] font-medium drop-shadow-md text-center"
          style={{ color, opacity: 0.95 }}
        >
          <p>{dateLine}</p>
          {place ? <p>📍 {place}</p> : null}
        </div>
      </div>
    </div>
  );
}