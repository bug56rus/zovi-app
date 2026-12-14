import type { Metadata, ResolvingMetadata } from 'next';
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
import ScrollNav, { type NavSection } from '../../components/invite/ScrollNav';
import { resolveTheme, resolveFont, nonEmptyString } from '../../lib/invite-ui';
import { pageStyle } from '../../lib/invite-page-style';
import RsvpSection, { type RsvpGuest } from './RsvpSection';

/**
 * Local mirrors of the @code/db content model. Declared here so the web app
 * does not need to transpile the db workspace package.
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

interface InviteContent {
  blocks?: ContentBlockView[];
  greeting?: string;
  greetingSignature?: string;
  venue?: { name?: string; address?: string };
  timing?: TimingItemView[];
  outro?: string;
  outroSignature?: string;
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
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/i/${inviteToken}`, {
    cache: 'no-store',
  });
  if (!res.ok) return null;
  return res.json();
}

/** Absent block means "enabled": keeps legacy events rendering as before. */
function blockEnabled(content: InviteContent | null, kind: string): boolean {
  const block = content?.blocks?.find((item) => item.kind === kind);
  return block ? block.enabled !== false : true;
}

function blockHeading(content: InviteContent | null, kind: string) {
  const block = content?.blocks?.find((item) => item.kind === kind);
  return {
    kicker: nonEmptyString(block?.kicker) || undefined,
    title: nonEmptyString(block?.title) || undefined,
  };
}

type Props = {
  params: Promise<{ inviteToken: string }>;
};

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
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://bsbt-d92r-y79f.gw-1a.dockhost.net';
  const ogImageUrl = `${baseUrl}/api/og/${cleanToken}`;

  return {
    title: `${event.title} — Приглашение | Зови`,
    description: `${formattedDate}${event.location ? ` · ${event.location}` : ''}. Подтвердите участие!`,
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
  const theme = resolveTheme(event.templateId);
  const font = resolveFont(event.fontFamily);
  const style = pageStyle(event.templateId);
  const content = event.content ?? null;

  // Content first, legacy columns as fallback for events created before 0006.
  const greeting = nonEmptyString(content?.greeting) || nonEmptyString(event.description);
  const greetingSignature = nonEmptyString(content?.greetingSignature);
  const venue = nonEmptyString(content?.venue?.address) || nonEmptyString(event.location);
  const outro = nonEmptyString(content?.outro);
  const outroSignature = nonEmptyString(content?.outroSignature);

  const timingRows = Array.isArray(content?.timing) ? (content?.timing ?? []) : [];
  const showTiming = timingRows.length > 0 && blockEnabled(content, 'timing');
  const timingHeading = blockHeading(content, 'timing');

  const showGreeting = Boolean(greeting || greetingSignature) && blockEnabled(content, 'greeting');
  const showVenue = Boolean(venue) && blockEnabled(content, 'venue');
  const showCalendar = blockEnabled(content, 'calendar');
  const showCountdown = blockEnabled(content, 'countdown');
  const showOutro = blockEnabled(content, 'outro');

  const guestList = Array.isArray(guests) ? guests : [];

  const nav: NavSection[] = [
    { id: 'hero', label: 'Открытка' },
    ...(showGreeting ? [{ id: 'greeting', label: 'Приглашение' }] : []),
    ...(showCalendar ? [{ id: 'calendar', label: 'Дата' }] : []),
    ...(showVenue ? [{ id: 'venue', label: 'Место' }] : []),
    ...(showTiming ? [{ id: 'timing', label: 'Программа' }] : []),
    ...(showCountdown ? [{ id: 'countdown', label: 'Отсчёт' }] : []),
    { id: 'rsvp', label: 'Ответ' },
    ...(showOutro ? [{ id: 'outro', label: 'Финал' }] : []),
  ];

  let step = 0;
  const delay = () => ({ animationDelay: `${Math.min(step++, 7) * 90}ms` });

  return (
    <main className={`relative min-h-[100dvh] font-sans ${theme.page}`}>
      <style dangerouslySetInnerHTML={{ __html: style.css }} />
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{ backgroundImage: style.glow }}
        aria-hidden="true"
      />

      <ScrollNav sections={nav} theme={theme} />

      <div className="relative z-10 pt-14">
        <section id="hero" className="w-full max-w-md mx-auto px-4 pt-8 pb-4">
          <div className="zovi-rise" style={delay()}>
            <InviteCard
              title={event.title}
              dateTime={event.dateTime}
              location={event.location}
              coverImage={event.coverImage}
              textColor={event.textColor}
              fontFamily={event.fontFamily}
              textX={event.textX}
              textY={event.textY}
            />
          </div>
          <p className={`mt-6 text-center text-[10px] uppercase tracking-[0.3em] ${theme.muted}`}>
            Листайте вниз
          </p>
        </section>

        {showGreeting ? (
          <>
            <SectionDivider theme={theme} />
            <div className="zovi-rise" style={delay()}>
              <GreetingSection
                text={greeting}
                signature={greetingSignature}
                theme={theme}
                font={font}
              />
            </div>
          </>
        ) : null}

        {showCalendar ? (
          <>
            <SectionDivider theme={theme} />
            <div className="zovi-rise" style={delay()}>
              <CalendarSection dateTime={event.dateTime} theme={theme} font={font} />
            </div>
          </>
        ) : null}

        {showVenue ? (
          <>
            <SectionDivider theme={theme} />
            <div className="zovi-rise" style={delay()}>
              <VenueSection address={venue} theme={theme} font={font} />
            </div>
          </>
        ) : null}

        {showTiming ? (
          <>
            <SectionDivider theme={theme} />
            <div className="zovi-rise" style={delay()}>
              <TimingSection
                items={timingRows}
                theme={theme}
                font={font}
                kicker={timingHeading.kicker}
                title={timingHeading.title}
              />
            </div>
          </>
        ) : null}

        {showCountdown ? (
          <>
            <SectionDivider theme={theme} />
            <div className="zovi-rise" style={delay()}>
              <CountdownSection dateTime={event.dateTime} theme={theme} font={font} />
            </div>
          </>
        ) : null}

        <SectionDivider theme={theme} />
        <div className="zovi-rise" style={delay()}>
          <RsvpSection
            inviteToken={cleanToken}
            currentStatus={data.currentGuestStatus ?? undefined}
            templateId={event.templateId ?? undefined}
            showGuests={event.showGuests === true}
            guests={guestList}
            theme={theme}
            font={font}
          />
        </div>

        {showOutro ? (
          <>
            <SectionDivider theme={theme} />
            <div className="zovi-rise" style={delay()}>
              <OutroSection text={outro} signature={outroSignature} theme={theme} font={font} />
            </div>
          </>
        ) : null}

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
    </main>
  );
}