import type { Metadata, ResolvingMetadata } from 'next';
import type { ReactNode } from 'react';
import InviteCard from '../../components/InviteCard';
import {
  GreetingSection,
  CalendarSection,
  VenueSection,
  OutroSection,
  SectionDivider,
} from '../../components/invite/StaticSections';
import CountdownSection from '../../components/invite/Countdown';
import TimingSection from '../../components/invite/TimingSection';
import DressCodeSection from '../../components/invite/DressCodeSection';
import ScrollNav, { type NavSection } from '../../components/invite/ScrollNav';
import InviteExperience from '../../components/invite/InviteExperience';
import { resolveFont, nonEmptyString, buildCalendarGrid } from '../../lib/invite-ui';
import { resolvePalette } from '../../lib/palettes';
import RsvpSection, { type RsvpGuest } from './RsvpSection';

/**
 * Guest invitation page, block-driven and palette-driven.
 * The organizer's palette choice paints the page, the envelope veil and the wax
 * seal, so it is visible before the guest taps anything.
 */

interface ContentBlockView {
  kind: string;
  enabled: boolean;
  order: number;
  kicker: string;
  title: string;
}

interface TimingItemView {
  id: string;
  time: string;
  title: string;
  note: string;
  iconKey: string;
}

interface DressCodeView {
  palette?: string[];
  womenText?: string;
  menText?: string;
  womenLooks?: string[];
  menLooks?: string[];
}

interface InviteContent {
  blocks?: ContentBlockView[];
  greeting?: string;
  greetingSignature?: string;
  venue?: { name?: string; address?: string };
  timing?: TimingItemView[];
  dressCode?: DressCodeView;
  outro?: string;
  outroSignature?: string;
  music?: {
    enabled?: boolean;
    customUrl?: string;
    volume?: number;
    startAfterUnlock?: boolean;
  };
}

interface InviteEvent {
  title: string;
  dateTime: string;
  location?: string | null;
  description?: string | null;
  templateId?: string | null;
  showGuests?: boolean | null;
  coverImage?: string | null;
  textColor?: string | null;
  fontFamily?: string | null;
  textX?: number | null;
  textY?: number | null;
  content?: InviteContent | null;
}

interface InvitePayload {
  event: InviteEvent;
  guests: RsvpGuest[];
  currentGuestStatus?: string | null;
}

async function getEventData(inviteToken: string): Promise<InvitePayload | null> {
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base) return null;
  const res = await fetch(`${base}/i/${inviteToken}`, { cache: 'no-store' });
  if (!res.ok) return null;
  return res.json();
}

type Props = { params: Promise<{ inviteToken: string }> };

export async function generateMetadata(
  { params }: Props,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { inviteToken } = await params;
  const cleanToken = inviteToken.split(/[^a-zA-Z0-9]/)[0];
  const data = await getEventData(cleanToken);

  if (!data) return { title: 'Приглашение не найдено | Зови' };

  const { event } = data;
  const formattedDate = new Date(event.dateTime).toLocaleString('ru-RU');
  const place =
    nonEmptyString(event.content?.venue?.address) ||
    nonEmptyString(event.content?.venue?.name) ||
    nonEmptyString(event.location);
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://bsbt-d92r-y79f.gw-1a.dockhost.net';
  const ogImageUrl = `${baseUrl}/api/og/${cleanToken}`;

  return {
    title: `${event.title} — Приглашение | Зови`,
    description: `${formattedDate}${place ? ` · ${place}` : ''}. Подтвердите участие!`,
    openGraph: {
      title: event.title,
      description: 'Приглашение на мероприятие. Ждем вас!',
      type: 'website',
      siteName: 'Зови',
      images: [{ url: ogImageUrl, width: 768, height: 1024, alt: event.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: event.title,
      description: 'Приглашение на мероприятие. Ждем вас!',
      images: [ogImageUrl],
    },
  };
}

const IMPLEMENTED: ReadonlySet<string> = new Set([
  'hero',
  'greeting',
  'calendar',
  'venue',
  'timing',
  'dressCode',
  'countdown',
  'rsvp',
  'outro',
]);

const NAV_LABELS: Record<string, string> = {
  hero: 'Открытка',
  greeting: 'Приглашение',
  calendar: 'Дата',
  venue: 'Место',
  timing: 'Программа',
  dressCode: 'Дресс-код',
  countdown: 'Отсчёт',
  rsvp: 'Ответ',
  outro: 'Финал',
};

const DEFAULT_BLOCKS: ContentBlockView[] = [
  'hero',
  'greeting',
  'calendar',
  'venue',
  'timing',
  'dressCode',
  'countdown',
  'rsvp',
  'outro',
].map((kind, order) => ({ kind, enabled: true, order, kicker: '', title: '' }));

const STOP_WORDS: ReadonlySet<string> = new Set(['и', '&', 'and', 'the', 'на', 'в', 'для']);

function initialsOf(title: string): string {
  const words = title
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter((word) => word.length > 0 && !STOP_WORDS.has(word.toLowerCase()));

  if (words.length === 0) return '✦';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

function essential(kind: string): boolean {
  return kind === 'hero' || kind === 'rsvp';
}

function textList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item) => nonEmptyString(item)) : [];
}

export default async function InvitePage({ params }: Props) {
  const { inviteToken } = await params;
  const cleanToken = inviteToken.split(/[^a-zA-Z0-9]/)[0];
  const data = await getEventData(cleanToken);

  if (!data) {
    return (
      <main className="min-h-[100dvh] bg-gray-900 text-white flex items-center justify-center font-sans p-6">
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 p-8 rounded-3xl text-center shadow-2xl">
          <h1 className="text-3xl font-bold mb-2">Приглашение не найдено 😢</h1>
        </div>
      </main>
    );
  }

  const { event, guests } = data;
  const palette = resolvePalette(event.templateId);
  const theme = palette.tokens;
  const font = resolveFont(event.fontFamily);
  const content = event.content ?? null;

  const greetingText = nonEmptyString(content?.greeting) || nonEmptyString(event.description);
  const greetingSignature = nonEmptyString(content?.greetingSignature);
  const venueName = nonEmptyString(content?.venue?.name);
  const venueAddress = nonEmptyString(content?.venue?.address) || nonEmptyString(event.location);
  const timingRows = Array.isArray(content?.timing) ? (content?.timing ?? []) : [];
  const outroText = nonEmptyString(content?.outro);
  const outroSignature = nonEmptyString(content?.outroSignature);
  const guestList = Array.isArray(guests) ? guests : [];

  const dressCode = {
    palette: textList(content?.dressCode?.palette),
    womenText: nonEmptyString(content?.dressCode?.womenText),
    menText: nonEmptyString(content?.dressCode?.menText),
    womenLooks: textList(content?.dressCode?.womenLooks),
    menLooks: textList(content?.dressCode?.menLooks),
  };

  const envelopeBlock = content?.blocks?.find((block) => block.kind === 'envelope');
  const envelopeEnabled = envelopeBlock?.enabled === true;
  const monogram = nonEmptyString(envelopeBlock?.title) || initialsOf(event.title);
  const caption = nonEmptyString(envelopeBlock?.kicker) || 'Нажмите на конверт';

  const musicVolume = typeof content?.music?.volume === 'number' ? content.music.volume : 40;
  const music = {
    enabled: content?.music?.enabled === true,
    url: nonEmptyString(content?.music?.customUrl),
    volume: Math.min(100, Math.max(0, musicVolume)),
    startAfterUnlock: content?.music?.startAfterUnlock !== false,
  };

  const hasGreeting = Boolean(greetingText || greetingSignature);
  const hasVenue = Boolean(venueName || venueAddress);
  const hasTiming = timingRows.some(
    (row) => nonEmptyString(row?.title) || nonEmptyString(row?.time),
  );
  const hasDressCode =
    dressCode.palette.length > 0 ||
    Boolean(dressCode.womenText || dressCode.menText) ||
    dressCode.womenLooks.length > 0 ||
    dressCode.menLooks.length > 0;
  const hasDate = buildCalendarGrid(event.dateTime) !== null;

  const hasData = (kind: string): boolean => {
    switch (kind) {
      case 'greeting':
        return hasGreeting;
      case 'venue':
        return hasVenue;
      case 'timing':
        return hasTiming;
      case 'dressCode':
        return hasDressCode;
      case 'calendar':
      case 'countdown':
        return hasDate;
      default:
        return true;
    }
  };

  const source = Array.isArray(content?.blocks) && content?.blocks?.length
    ? (content?.blocks as ContentBlockView[])
    : DEFAULT_BLOCKS;

  const ordered = source
    .filter((block) => block && IMPLEMENTED.has(block.kind))
    .filter((block) => block.enabled !== false || essential(block.kind))
    .filter((block) => hasData(block.kind))
    .slice()
    .sort((a, b) => a.order - b.order);

  const renderBlock = (block: ContentBlockView): ReactNode => {
    const heading = {
      kicker: nonEmptyString(block.kicker) || undefined,
      title: nonEmptyString(block.title) || undefined,
    };

    switch (block.kind) {
      case 'hero':
        return (
          <section id="hero" className="w-full max-w-md mx-auto px-4 pt-8 pb-4">
            {heading.kicker ? (
              <p className={`text-center text-[10px] font-semibold uppercase tracking-[0.3em] mb-3 ${theme.muted}`}>
                {heading.kicker}
              </p>
            ) : null}
            {heading.title ? (
              <h2 className="text-center text-3xl leading-tight mb-6" style={{ fontFamily: font }}>
                {heading.title}
              </h2>
            ) : null}
            <InviteCard
              title={event.title}
              dateTime={event.dateTime}
              location={venueAddress || venueName}
              coverImage={event.coverImage}
              textColor={event.textColor}
              fontFamily={event.fontFamily}
              textX={event.textX}
              textY={event.textY}
            />
            <p className={`mt-6 text-center text-[10px] uppercase tracking-[0.3em] ${theme.muted}`}>
              Листайте вниз
            </p>
          </section>
        );

      case 'greeting':
        return (
          <GreetingSection
            text={greetingText}
            signature={greetingSignature}
            theme={theme}
            font={font}
            {...heading}
          />
        );

      case 'calendar':
        return <CalendarSection dateTime={event.dateTime} theme={theme} font={font} {...heading} />;

      case 'venue':
        return (
          <VenueSection
            name={venueName}
            address={venueAddress}
            theme={theme}
            font={font}
            {...heading}
          />
        );

      case 'timing':
        return (
          <TimingSection
            items={timingRows}
            theme={theme}
            font={font}
            kicker={heading.kicker}
            title={heading.title}
          />
        );

      case 'dressCode':
        return (
          <DressCodeSection
            value={dressCode}
            theme={theme}
            font={font}
            kicker={heading.kicker}
            title={heading.title}
          />
        );

      case 'countdown':
        return <CountdownSection dateTime={event.dateTime} theme={theme} font={font} />;

      case 'rsvp':
        return (
          <RsvpSection
            inviteToken={cleanToken}
            currentStatus={data.currentGuestStatus ?? undefined}
            templateId={event.templateId ?? undefined}
            showGuests={event.showGuests === true}
            guests={guestList}
            theme={theme}
            font={font}
          />
        );

      case 'outro':
        return (
          <OutroSection
            text={outroText}
            signature={outroSignature}
            theme={theme}
            font={font}
            {...heading}
          />
        );

      default:
        return null;
    }
  };

  const sections = ordered.map((block) => ({ id: block.kind, node: renderBlock(block) }));
  const nav: NavSection[] = sections.map((section) => ({
    id: section.id,
    label: NAV_LABELS[section.id] ?? section.id,
  }));

  const scriptFonts = new Set(['Great Vibes', 'Caveat']);
  const isScript = scriptFonts.has((event.fontFamily || 'Great Vibes').trim());
  const fontCss = `
    .zovi-typed, .zovi-typed * { font-family: inherit; }
    .zovi-script p, .zovi-script li { font-size: 1.16em; line-height: 1.62; }
    .zovi-script { letter-spacing: 0.008em; }
  `;

  let step = 0;
  const delay = () => ({ animationDelay: `${Math.min(step++, 7) * 90}ms` });

  return (
    <main
      className={`relative min-h-[100dvh] zovi-typed ${isScript ? 'zovi-script' : ''} ${theme.page}`}
      style={{ fontFamily: font }}
    >
      <style dangerouslySetInnerHTML={{ __html: palette.css + fontCss }} />
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{ backgroundImage: palette.glowImage }}
        aria-hidden="true"
      />

      <InviteExperience
        envelopeEnabled={envelopeEnabled}
        monogram={monogram}
        caption={caption}
        theme={theme}
        font={font}
        music={music}
        sealImage={palette.sealImage}
        veilImage={palette.glowImage}
      >
        <ScrollNav sections={nav} theme={theme} />

        <div className="relative z-10 pt-14">
          {sections.map((section, index) => (
            <div key={section.id}>
              {index > 0 ? <SectionDivider theme={theme} /> : null}
              <div className="zovi-rise" style={delay()}>
                {section.node}
              </div>
            </div>
          ))}

          <div className="pb-14 pt-2 text-center">
            <a
              href="/admin"
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full transition-all hover:scale-105 active:scale-95 ${theme.sheet}`}
            >
              <span className="text-base">✨</span>
              <span className={`text-xs font-medium ${theme.muted}`}>Создать своё приглашение в Зови</span>
            </a>
          </div>
        </div>
      </InviteExperience>
    </main>
  );
}
