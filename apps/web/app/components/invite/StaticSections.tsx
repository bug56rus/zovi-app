import type { ReactNode } from 'react';
import {
  buildCalendarGrid,
  buildMapUrl,
  formatEventDate,
  formatEventTime,
  formatWeekday,
  nonEmptyString,
  WEEKDAYS_SHORT,
  type ThemeTokens,
} from '../../lib/invite-ui';

/**
 * Static sections of the invitation scroll page.
 *
 * All of these are server components: no state, no effects, no client JS.
 * Every section returns null when its source data is empty, so an organizer
 * who left a field blank never shows the guest an empty shell.
 *
 * `kicker` and `title` accept the per-block overrides stored in
 * content.blocks[], so the heading editor changes what the guest actually sees.
 *
 * Typography rule: headings use the event display font, body copy stays in
 * the UI sans stack. Script fonts are beautiful at 30px and unreadable at 15px.
 */

export interface SectionCommon {
  theme: ThemeTokens;
  /** CSS font-family value from resolveFont(). */
  font: string;
  kicker?: string;
  title?: string;
}

/* ------------------------------------------------------------------ */
/* Ornaments and shells                                                */
/* ------------------------------------------------------------------ */

function Spark({ className = '' }: { className?: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M7 0.5L8.9 5.1L13.5 7L8.9 8.9L7 13.5L5.1 8.9L0.5 7L5.1 5.1Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function Ornament({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-px w-12 bg-current opacity-20" />
      <Spark className="opacity-45" />
      <span className="h-px w-12 bg-current opacity-20" />
    </div>
  );
}

export function SectionDivider({ theme }: { theme: ThemeTokens }) {
  return (
    <div className="w-full max-w-md mx-auto px-6" aria-hidden="true">
      <div className={`h-px w-full ${theme.divider}`} />
    </div>
  );
}

interface ShellProps extends SectionCommon {
  id: string;
  children: ReactNode;
}

export function SectionShell({ id, kicker, title, theme, font, children }: ShellProps) {
  return (
    <section id={id} className="w-full max-w-md mx-auto px-4 py-12 sm:py-16">
      {kicker ? (
        <p
          className={`text-center text-[10px] font-semibold uppercase tracking-[0.3em] mb-4 ${theme.muted}`}
        >
          {kicker}
        </p>
      ) : null}
      {title ? (
        <h2
          className="text-center text-3xl sm:text-4xl leading-tight mb-7"
          style={{ fontFamily: font }}
        >
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Greeting                                                            */
/* ------------------------------------------------------------------ */

export interface GreetingSectionProps extends SectionCommon {
  text?: string | null;
  signature?: string | null;
}

export function GreetingSection({
  text,
  signature,
  theme,
  font,
  kicker,
  title,
}: GreetingSectionProps) {
  const body = nonEmptyString(text);
  const sign = nonEmptyString(signature);
  if (!body && !sign) return null;

  return (
    <SectionShell
      id="greeting"
      kicker={nonEmptyString(kicker) || 'Приглашение'}
      title={nonEmptyString(title) || 'Дорогие гости!'}
      theme={theme}
      font={font}
    >
      <div className={`rounded-3xl px-6 py-8 sm:px-8 backdrop-blur-xl shadow-xl ${theme.sheet}`}>
        <Ornament className="mb-6" />
        {body ? (
          <p className="text-center text-[15px] sm:text-base leading-[1.75] whitespace-pre-line">
            {body}
          </p>
        ) : null}
        {sign ? (
          <p className="mt-7 text-center text-2xl leading-snug" style={{ fontFamily: font }}>
            {sign}
          </p>
        ) : null}
        <Ornament className="mt-6" />
      </div>
    </SectionShell>
  );
}

/* ------------------------------------------------------------------ */
/* Calendar                                                            */
/* ------------------------------------------------------------------ */

export interface CalendarSectionProps extends SectionCommon {
  dateTime: string;
}

export function CalendarSection({ dateTime, theme, font, kicker, title }: CalendarSectionProps) {
  const grid = buildCalendarGrid(dateTime);
  if (!grid) return null;

  const weekday = formatWeekday(dateTime);
  const time = formatEventTime(dateTime);

  return (
    <SectionShell
      id="calendar"
      kicker={nonEmptyString(kicker) || 'Сохраните дату'}
      title={nonEmptyString(title) || `${grid.monthLabel} ${grid.year}`}
      theme={theme}
      font={font}
    >
      <div className={`rounded-3xl p-5 sm:p-6 backdrop-blur-xl shadow-xl ${theme.card}`}>
        <div className="grid grid-cols-7 gap-1.5 mb-2">
          {WEEKDAYS_SHORT.map((label) => (
            <div
              key={label}
              className={`text-center text-[10px] font-semibold uppercase tracking-wider py-1 ${theme.muted}`}
            >
              {label}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {grid.cells.map((cell, index) => {
            if (cell.isEventDay) {
              return (
                <div
                  key={index}
                  className={`aspect-square rounded-full flex items-center justify-center text-sm font-bold shadow-lg scale-110 ${theme.accent}`}
                >
                  {cell.day}
                </div>
              );
            }
            return (
              <div
                key={index}
                className={`aspect-square rounded-full flex items-center justify-center text-sm ${
                  cell.inMonth ? `font-medium ${theme.accentSoft}` : 'opacity-25 font-normal'
                }`}
              >
                {cell.day}
              </div>
            );
          })}
        </div>

        <div className={`mt-6 pt-5 border-t ${theme.border}`}>
          <p className={`text-center text-xs uppercase tracking-[0.2em] capitalize ${theme.muted}`}>
            {weekday}
          </p>
          <p className="mt-2 text-center text-2xl leading-tight" style={{ fontFamily: font }}>
            {formatEventDate(dateTime)}
          </p>
          {time ? (
            <p className={`mt-1 text-center text-sm font-medium ${theme.muted}`}>
              Начало в {time}
            </p>
          ) : null}
        </div>
      </div>
    </SectionShell>
  );
}

/* ------------------------------------------------------------------ */
/* Venue                                                               */
/* ------------------------------------------------------------------ */

export interface VenueSectionProps extends SectionCommon {
  address?: string | null;
  name?: string | null;
}

export function VenueSection({ address, name, theme, font, kicker, title }: VenueSectionProps) {
  const place = nonEmptyString(address);
  const venueName = nonEmptyString(name);
  if (!place && !venueName) return null;

  const mapUrl = buildMapUrl(place || venueName, 'yandex');
  const heading = nonEmptyString(title) || venueName;

  return (
    <SectionShell
      id="venue"
      kicker={nonEmptyString(kicker) || 'Место проведения'}
      theme={theme}
      font={font}
    >
      <div className={`rounded-3xl overflow-hidden backdrop-blur-xl shadow-xl ${theme.card}`}>
        {/* Decorative map illustration. Not a real map: the button below opens one. */}
        <div className="relative h-36 sm:h-44" aria-hidden="true">
          <svg viewBox="0 0 400 180" className="absolute inset-0 w-full h-full" fill="none">
            <g stroke="currentColor" strokeWidth="1" opacity="0.14">
              <path d="M0 40H400M0 92H400M0 140H400" />
              <path d="M60 0V180M150 0V180M250 0V180M340 0V180" />
            </g>
            <path
              d="M0 140C70 140 110 92 180 92C250 92 290 40 400 40"
              stroke="currentColor"
              strokeWidth="3"
              opacity="0.3"
              strokeLinecap="round"
            />
            <circle cx="180" cy="92" r="26" fill="currentColor" opacity="0.08" />
          </svg>
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full">
            <svg width="30" height="38" viewBox="0 0 30 38" fill="none" aria-hidden="true">
              <path
                d="M15 1C7.3 1 1 7.2 1 14.9C1 25 15 37 15 37C15 37 29 25 29 14.9C29 7.2 22.7 1 15 1Z"
                fill="currentColor"
                opacity="0.85"
              />
              <circle cx="15" cy="14.5" r="5" fill="white" opacity="0.9" />
            </svg>
          </div>
        </div>

        <div className="px-6 pb-7 pt-2">
          {heading ? (
            <p className="text-center text-xl sm:text-2xl leading-snug" style={{ fontFamily: font }}>
              {heading}
            </p>
          ) : null}
          {place && heading !== place ? (
            <p className={`mt-2 text-center text-sm leading-relaxed ${theme.muted}`}>{place}</p>
          ) : null}
          {mapUrl ? (
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`mt-6 flex items-center justify-center gap-2 w-full rounded-2xl px-5 py-3.5 text-sm font-semibold shadow-lg transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] ${theme.accent}`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M12 21s7-6.3 7-11a7 7 0 10-14 0c0 4.7 7 11 7 11z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="2" />
              </svg>
              Открыть в Яндекс Картах
            </a>
          ) : null}
        </div>
      </div>
    </SectionShell>
  );
}

/* ------------------------------------------------------------------ */
/* Outro                                                               */
/* ------------------------------------------------------------------ */

export interface OutroSectionProps extends SectionCommon {
  text?: string | null;
  signature?: string | null;
}

export function OutroSection({ text, signature, theme, font, kicker, title }: OutroSectionProps) {
  const body = nonEmptyString(text);
  const sign = nonEmptyString(signature);

  return (
    <SectionShell
      id="outro"
      kicker={nonEmptyString(kicker) || undefined}
      theme={theme}
      font={font}
    >
      <div className="text-center">
        <Ornament className="mb-7" />
        <p className="text-4xl sm:text-5xl leading-tight" style={{ fontFamily: font }}>
          {nonEmptyString(title) || 'Ждём вас!'}
        </p>
        {body ? (
          <p className={`mt-5 text-[15px] leading-[1.75] whitespace-pre-line ${theme.muted}`}>
            {body}
          </p>
        ) : null}
        {sign ? (
          <p className="mt-6 text-2xl leading-snug" style={{ fontFamily: font }}>
            {sign}
          </p>
        ) : null}
        <Ornament className="mt-7" />
      </div>
    </SectionShell>
  );
}