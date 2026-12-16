'use client';

import { useRef, useState } from 'react';

const fontMap: Record<string, string> = {
  'Montserrat': 'var(--font-montserrat)',
  'Playfair Display': 'var(--font-playfair)',
  'Great Vibes': 'var(--font-great-vibes)',
  'Caveat': 'var(--font-caveat)',
  'Oswald': 'var(--font-oswald)',
  'Literata': 'var(--font-literata)',
  'Poiret One': 'var(--font-poiret)',
};

const SCRIPT_FONTS = new Set(['Great Vibes', 'Caveat']);

export default function PreviewCard({
  title, dateTime, location, description,
  coverImage, textColor, fontFamily,
  textX = 50, textY = 50, onPositionChange
}: any) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const currentFont = fontMap[fontFamily] || fontMap['Great Vibes'];
  const script = SCRIPT_FONTS.has(String(fontFamily || 'Great Vibes').trim());

  const titleSize = script ? 'text-[15cqw]' : 'text-[10.5cqw]';
  const dateSize = script ? 'text-[10cqw]' : 'text-[7cqw]';
  const placeSize = script ? 'text-[9cqw]' : 'text-[6.5cqw]';
  const noteSize = script ? 'text-[8cqw]' : 'text-[5.8cqw]';
  const weight = script ? '' : 'font-semibold';

  let displayDate = 'Дата не выбрана';
  if (dateTime) {
    try {
      displayDate = new Date(dateTime).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    } catch (e) {}
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    let newX = (textX || 50) + (e.movementX / rect.width) * 100;
    let newY = (textY || 50) + (e.movementY / rect.height) * 100;
    newX = Math.max(10, Math.min(90, newX));
    newY = Math.max(10, Math.min(90, newY));
    onPositionChange(newX, newY);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  return (
    <div className="w-full mb-6">
      <p className="text-sm opacity-80 font-medium mb-2 ml-2 flex items-center gap-2">
        <span>👆</span> Потяните текст, чтобы переместить его
      </p>

      <div
        ref={cardRef}
        style={{ containerType: 'inline-size' }}
        className="relative w-full aspect-[3/4] rounded-2xl overflow-hidden shadow-xl border border-black/10 select-none touch-none bg-gray-100"
      >
        {coverImage ? (
          <img src={coverImage} alt="Cover" className="absolute inset-0 w-full h-full object-cover pointer-events-none" />
        ) : (
          <div className="absolute inset-0 bg-gray-300 pointer-events-none" />
        )}

        <div
          className={`
            absolute flex flex-col cursor-grab active:cursor-grabbing w-[88%] p-[3cqw] rounded-xl
            border-2 border-dashed transition-all duration-75
            ${isDragging
              ? 'border-indigo-400 bg-black/10 scale-105 shadow-2xl z-20'
              : 'border-white/40 hover:border-white/80 hover:bg-black/5 z-10'}
          `}
          style={{
            left: `${textX}%`,
            top: `${textY}%`,
            transform: 'translate(-50%, -50%)',
            fontFamily: currentFont,
            color: textColor || '#000000',
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          <div className="absolute -top-[4cqw] -right-[4cqw] bg-indigo-500 text-white rounded-full w-[8cqw] h-[8cqw] flex items-center justify-center shadow-lg pointer-events-none">
            <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="w-[4cqw] h-[4cqw]">
              <path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/>
            </svg>
          </div>

          <h1 className={`${titleSize} ${weight} drop-shadow-md leading-[1.06] text-center pointer-events-none`}>
            {title || 'Название'}
          </h1>

          <div className="mt-[2.5cqw] text-center drop-shadow-sm pointer-events-none">
            <p className={`${dateSize} leading-[1.2]`}>{displayDate}</p>
            {location && <p className={`mt-[1.2cqw] ${placeSize} leading-[1.2]`}>📍 {location}</p>}
            {description && <p className={`mt-[1.8cqw] ${noteSize} opacity-85 leading-[1.25]`}>{description}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
