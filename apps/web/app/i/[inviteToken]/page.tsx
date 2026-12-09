import RsvpButtons from './RsvpButtons';
import type { Metadata, ResolvingMetadata } from 'next';
import InviteCard from '../../components/InviteCard';
import {
  GreetingSection,
  CalendarSection,
  VenueSection,
  OutroSection,
  SectionDivider,
  SectionShell,
} from '../../components/invite/StaticSections';
import CountdownSection from '../../components/invite/Countdown';
import ScrollNav, { type NavSection } from '../../components/invite/ScrollNav';
import { resolveTheme, resolveFont, nonEmptyString } from '../../lib/invite-ui';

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
}

interface InviteGuest {
  status?: string | null;
}

interface InvitePayload {
  event: InviteEvent;
  guests: InviteGuest[];
  currentGuestStatus?: string | null;
}

async function getEventData(inviteToken: string): Promise<InvitePayload | null> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/i/${inviteToken}`, {
    cache: 'no-store',
  });
  if (!res.ok) return null;
  return res.json();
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
      description: `Приглашение на мероприятие. Ждем вас!`,
      type: 'website',
      siteName: 'Зови',
      images: [{ url: ogImageUrl, width: 768, height: 1024, alt: event.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: event.title,
      description: `Приглашение на мероприятие. Ждем вас!`,
      images: [ogImageUrl],
    },
  };
}

const SCROLLBAR: Record<string, { track: string; thumb: string; hover: string }> = {
  classic: { track: '#0a0a0a', thumb: '#3d3d3d', hover: '#5f5f5f' },
  light: { track: '#f3f4f6', thumb: '#c3c8cf', hover: '#98a0aa' },
  kids: { track: '#fef08a', thumb: '#a5b4fc', hover: '#6366f1' },
};

const GLOW: Record<string, string> = {
  classic:
    'radial-gradient(60% 40% at 15% 8%, rgba(255,255,255,0.07), transparent 70%), radial-gradient(50% 35% at 85% 30%, rgba(148,163,184,0.10), transparent 70%)',
  light:
    'radial-gradient(60% 40% at 12% 6%, rgba(99,102,241,0.10), transparent 70%), radial-gradient(50% 35% at 88% 26%, rgba(236,72,153,0.08), transparent 70%)',
  kids:
    'radial-gradient(60% 40% at 18% 8%, rgba(99,102,241,0.16), transparent 70%), radial-gradient(55% 38% at 84% 28%, rgba(244,114,182,0.16), transparent 70%)',
};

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
  const templateKey = typeof event.templateId === 'string' ? event.templateId : 'kids';
  const bar = SCROLLBAR[templateKey] ?? SCROLLBAR.kids;
  const glow = GLOW[templateKey] ?? GLOW.kids;

  const greeting = nonEmptyString(event.description);
  const venue = nonEmptyString(event.location);
  const guestList = Array.isArray(guests) ? guests : [];

  const nav: NavSection[] = [
    { id: 'hero', label: 'Открытка' },
    ...(greeting ? [{ id: 'greeting', label: 'Приглашение' }] : []),
    { id: 'calendar', label: 'Дата' },
    ...(venue ? [{ id: 'venue', label: 'Место' }] : []),
    { id: 'countdown', label: 'Отсчёт' },
    { id: 'rsvp', label: 'Ответ' },
    { id: 'outro', label: 'Финал' },
  ];

  const css = `
    html { scroll-behavior: smooth; }
    body { scrollbar-width: thin; scrollbar-color: ${bar.thumb} ${bar.track}; }
    body::-webkit-scrollbar { width: 10px; }
    body::-webkit-scrollbar-track { background: ${bar.track}; }
    body::-webkit-scrollbar-thumb { background: ${bar.thumb}; border-radius: 999px; border: 2px solid ${bar.track}; }
    body::-webkit-scrollbar-thumb:hover { background: ${bar.hover}; }
    .zovi-nav-scroll { scrollbar-width: none; }
    .zovi-nav-scroll::-webkit-scrollbar { height: 0; width: 0; }
    section[id] { scroll-margin-top: 76px; }
    @keyframes zovi-rise { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: none; } }
    .zovi-rise { animation: zovi-rise 0.75s cubic-bezier(0.22, 1, 0.36, 1) both; }
    @media (prefers-reduced-motion: reduce) {
      html { scroll-behavior: auto; }
      .zovi-rise { animation: none; }
    }
  `;

  let step = 0;
  const delay = () => ({ animationDelay: `${Math.min(step++, 6) * 90}ms` });

  return (
    <main className={`relative min-h-[100dvh] font-sans ${theme.page}`}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{ backgroundImage: glow }}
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

        {greeting ? (
          <>
            <SectionDivider theme={theme} />
            <div className="zovi-rise" style={delay()}>
              <GreetingSection text={greeting} theme={theme} font={font} />
            </div>
          </>
        ) : null}

        <SectionDivider theme={theme} />
        <div className="zovi-rise" style={delay()}>
          <CalendarSection dateTime={event.dateTime} theme={theme} font={font} />
        </div>

        {venue ? (
          <>
            <SectionDivider theme={theme} />
            <div className="zovi-rise" style={delay()}>
              <VenueSection address={venue} theme={theme} font={font} />
            </div>
          </>
        ) : null}

        <SectionDivider theme={theme} />
        <div className="zovi-rise" style={delay()}>
          <CountdownSection dateTime={event.dateTime} theme={theme} font={font} />
        </div>

        <SectionDivider theme={theme} />
        <div className="zovi-rise" style={delay()}>
          <SectionShell id="rsvp" kicker="Ваш ответ" title="Подтвердите участие" theme={theme} font={font}>
            <div className={`rounded-3xl p-6 backdrop-blur-xl shadow-xl ${theme.sheet}`}>
              <RsvpButtons
                inviteToken={cleanToken}
                currentStatus={data.currentGuestStatus}
                templateId={event.templateId}
              />

              {event.showGuests ? (
                <div className={`mt-7 pt-6 border-t ${theme.border}`}>
                  <h3 className={`text-xs font-semibold mb-4 uppercase tracking-[0.2em] text-center ${theme.muted}`}>
                    Уже ответили ({guestList.length})
                  </h3>
                  <div className="flex flex-wrap justify-center gap-2">
                    {guestList.map((g, i) => (
                      <div
                        key={i}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 ${theme.accentSoft}`}
                      >
                        <span>{g.status === 'going' ? '✅' : g.status === 'maybe' ? '🤔' : '❌'}</span>
                        <span>Гость {i + 1}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </SectionShell>
        </div>

        <SectionDivider theme={theme} />
        <div className="zovi-rise" style={delay()}>
          <OutroSection theme={theme} font={font} />
        </div>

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