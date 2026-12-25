import type { Metadata, ResolvingMetadata } from 'next';
import fs from 'node:fs';
import path from 'node:path';
import type { ReactNode } from 'react';
import {
  SectionDivider,
} from '../../components/invite/StaticSections';
import CalendarCard from '../../components/invite/CalendarCard';
import VenueCard from '../../components/invite/VenueCard';
import GreetingLetter from '../../components/invite/GreetingLetter';
import CountdownCard from '../../components/invite/CountdownCard';
import OutroCard from '../../components/invite/OutroCard';
import TimingCard from '../../components/invite/TimingCard';
import DressCodeCard from '../../components/invite/DressCodeCard';
import ScrollNav, { type NavSection } from '../../components/invite/ScrollNav';
import InviteExperience from '../../components/invite/InviteExperience';
import { resolveFont, nonEmptyString, buildCalendarGrid } from '../../lib/invite-ui';
import { resolvePalette } from '../../lib/palettes';
import { DEFAULT_TRACK_URL } from '../../lib/audio';
import { coverCaption, absoluteCoverUrl } from '../../lib/covers';
import RsvpCard from './RsvpCard';
import { ExtraSections , FormatCard, GiftsCard, PhotoGroupCard, TransferCard} from '../../components/invite/ExtraCards';
import type { RsvpGuest } from './RsvpSection';

/**
 * Guest invitation: envelope, then a scroll of sections.
 * The cover card is NOT part of the scroll — it lives in the messenger link
 * preview and in the organizer's panel. The letter opens the invitation.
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
  survey?: { enabled?: boolean; questions?: { id: string; label: string; type: string; required?: boolean; options?: string[] }[] };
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
  const caption = coverCaption(event.coverImage);
  const cover = nonEmptyString(event.coverImage);
  const shareImage = cover ? absoluteCoverUrl(cover, baseUrl) : '';
  const summary = `${event.title} · ${formattedDate}${place ? ` · ${place}` : ''}`;
  const images = shareImage ? [{ url: shareImage, alt: caption }] : [];

  return {
    title: `${caption} — ${event.title}`,
    description: summary,
    openGraph: {
      title: caption,
      description: summary,
      type: 'website',
      siteName: 'Зови',
      images,
    },
    twitter: {
      card: shareImage ? 'summary_large_image' : 'summary',
      title: caption,
      description: summary,
      images: shareImage ? [shareImage] : [],
    },
  };
}

/** Scroll sections only. `hero` is deliberately absent: the cover is not a section. */
const IMPLEMENTED: ReadonlySet<string> = new Set([
  'greeting',
  'calendar',
  'venue',
  'timing',
  'dressCode',
  'countdown',
  'rsvp',
  'outro', 'format', 'gifts', 'photoGroup', 'transfer']);

const NAV_LABELS: Record<string, string> = {
  greeting: 'Приглашение',
  calendar: 'Дата',
  venue: 'Место',
  timing: 'Программа',
  dressCode: 'Дресс-код',
  countdown: 'Отсчёт',
  rsvp: 'Ответ',
  outro: 'Финал',
};

const ALL_KINDS: readonly string[] = [
  'envelope', 'hero', 'greeting', 'calendar', 'venue', 'timing', 'dressCode',
  'rsvp', 'format', 'gifts', 'photoGroup', 'transfer', 'outro', 'countdown',
];

const DEFAULT_ENABLED: ReadonlySet<string> = new Set([
  'envelope', 'hero', 'greeting', 'calendar', 'venue', 'timing', 'rsvp', 'outro', 'countdown',
]);

/**
 * Список секций всегда полный: сохранённые значения важнее, недостающие
 * kinds добавляются с дефолтом. Иначе старое событие молча теряет секцию.
 */
function completeBlocks(raw: unknown): ContentBlockView[] {
  const stored = Array.isArray(raw)
    ? raw.filter((b): b is Partial<ContentBlockView> => Boolean(b) && typeof (b as ContentBlockView).kind === 'string')
    : [];
  const byKind = new Map<string, Partial<ContentBlockView>>();
  for (const block of stored) byKind.set(String(block.kind), block);

  const out: ContentBlockView[] = [];
  ALL_KINDS.forEach((kind, index) => {
    const saved = byKind.get(kind);
    byKind.delete(kind);
    const order = typeof saved?.order === 'number' && Number.isFinite(saved.order) ? saved.order : index;
    out.push({
      kind,
      enabled: saved ? saved.enabled === true : DEFAULT_ENABLED.has(kind),
      order,
      kicker: typeof saved?.kicker === 'string' ? saved.kicker : '',
      title: typeof saved?.title === 'string' ? saved.title : '',
    });
  });

  let tail = ALL_KINDS.length;
  for (const block of byKind.values()) {
    out.push({
      kind: String(block.kind),
      enabled: block.enabled === true,
      order: typeof block.order === 'number' ? block.order : tail++,
      kicker: typeof block.kicker === 'string' ? block.kicker : '',
      title: typeof block.title === 'string' ? block.title : '',
    });
  }

  return out.sort((a, b) => a.order - b.order).map((block, index) => ({ ...block, order: index }));
}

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

function textList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item) => nonEmptyString(item)) : [];
}


/** Сервер сам смотрит папку public/video: путь детерминирован, без клиентских проб. */
function findEnvelopeVideo(): { src: string | null; poster: string | null; files: string[] } {
  const roots = [
    path.join(process.cwd(), 'public', 'video'),
    path.join(process.cwd(), 'apps', 'web', 'public', 'video'),
  ];
  for (const dir of roots) {
    let files: string[] = [];
    try { files = fs.readdirSync(dir); } catch { continue; }
    const videos = files.filter((f) => /\.(mp4|webm|m4v|mov)$/i.test(f));
    if (videos.length === 0) continue;
    const pick =
      videos.find((f) => /^envelope\./i.test(f)) ??
      videos.find((f) => /\.mp4$/i.test(f)) ??
      videos[0];
    const poster = files.find((f) => /^envelope-poster\./i.test(f)) ?? null;
    return {
      src: encodeURI(`/video/${pick}`),
      poster: poster ? encodeURI(`/video/${poster}`) : null,
      files,
    };
  }
  return { src: null, poster: null, files: [] };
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
  const envelopeVideo = findEnvelopeVideo();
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
    url: nonEmptyString(content?.music?.customUrl) || DEFAULT_TRACK_URL,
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
      case 'format':
        return Array.isArray(content?.format?.chips) && content.format.chips.length > 0 || Boolean(content?.format?.note?.trim());
      case 'gifts':
        return Array.isArray(content?.gifts?.chips) && content.gifts.chips.length > 0 || Boolean(content?.gifts?.note?.trim()) || (Array.isArray(content?.gifts?.avoid) && content.gifts.avoid.length > 0);
      case 'photoGroup':
        return Boolean(content?.photoGroup?.albumUrl?.trim() || content?.photoGroup?.hashtag?.trim() || content?.photoGroup?.note?.trim());
      case 'transfer':
        return Boolean(content?.transfer?.meetPoint?.trim() || content?.transfer?.departTime?.trim() || content?.transfer?.returnTime?.trim() || content?.transfer?.vehicle?.trim() || content?.transfer?.note?.trim());
      case 'music':
        return content?.music?.enabled === true || (typeof content?.music?.volume === 'number' && content.music.volume > 0) || Boolean(content?.music?.customUrl?.trim()) || Boolean(content?.music?.trackId?.trim());
      default:
        return true;
    }
  };

  const ordered = completeBlocks(content?.blocks)
    .filter((block) => IMPLEMENTED.has(block.kind))
    .filter((block) => block.enabled)
    .filter((block) => hasData(block.kind));

  const renderBlock = (block: ContentBlockView): ReactNode => {
    const heading = {
      kicker: nonEmptyString(block.kicker) || undefined,
      title: nonEmptyString(block.title) || undefined,
    };

    switch (block.kind) {
      case 'greeting':
        return (
          <GreetingLetter
            text={greetingText}
            signature={greetingSignature}
            theme={theme}
            font={font}
            {...heading}
          />
        );

      case 'calendar':
        return (
          <CalendarCard
            dateTime={event.dateTime}
            videoSrc={envelopeVideo.src}
        videoPoster={envelopeVideo.poster}
        accent={palette.scroll[2]}
        dark={palette.dark}
        eventTitle={event.title}
        venueName={venueName}
            place={venueAddress || venueName}
            theme={theme}
            font={font}
            accent={palette.scroll[2]}
            {...heading}
          />
        );

      case 'venue':
        return (
          <VenueCard
            name={venueName}
            address={venueAddress}
            theme={theme}
            font={font}
            accent={palette.scroll[2]}
            {...heading}
          />
        );

      case 'timing':
        return (
          <TimingCard
            items={timingRows}
            dateTime={event.dateTime}
            eventTitle={event.title}
            place={venueAddress || venueName}
            theme={theme}
            font={font}
            accent={palette.scroll[2]}
            kicker={heading.kicker}
            title={heading.title}
          />
        );

      case 'dressCode':
        return (
          <DressCodeCard
            value={dressCode}
            theme={theme}
            font={font}
            accent={palette.scroll[2]}
            kicker={heading.kicker}
            title={heading.title}
          />
        );

      case 'countdown':
        return (
          <CountdownCard
            dateTime={event.dateTime}
            theme={theme}
            font={font}
            accent={palette.scroll[2]}
            {...heading}
          />
        );

      case 'rsvp':
        return (
          <RsvpCard
            inviteToken={cleanToken}
            currentStatus={data.currentGuestStatus ?? undefined}
            survey={content?.survey}
            showGuests={event.showGuests === true}
            guests={guestList}
            theme={theme}
            font={font}
            accent={palette.scroll[2]}
            kicker={heading.kicker}
            title={heading.title}
          />
        );

      case 'outro':
        return (
          <OutroCard
            text={outroText}
            signature={outroSignature}
            eventTitle={event.title}
            theme={theme}
            font={font}
            accent={palette.scroll[2]}
            {...heading}
          />
        );

      case 'format':
        return (
          <FormatCard
            value={content?.format}
            theme={theme}
            font={font}
            accent={palette.scroll[2]}
            {...heading}
          />
        );

      case 'gifts':
        return (
          <GiftsCard
            value={content?.gifts}
            theme={theme}
            font={font}
            accent={palette.scroll[2]}
            {...heading}
          />
        );

      case 'photoGroup':
        return (
          <PhotoGroupCard
            value={content?.photoGroup}
            theme={theme}
            font={font}
            accent={palette.scroll[2]}
            {...heading}
          />
        );

      case 'transfer':
        return (
          <TransferCard
            value={content?.transfer}
            theme={theme}
            font={font}
            accent={palette.scroll[2]}
            {...heading}
          />
        );

      case 'music':
        return null; // музыка управляется через InviteExperience, не рендерится как секция

      default:
        return null;
    }
  };

  // Countdown всегда внизу, остальные по порядку из админки
  const countdownBlock = ordered.find((b) => b.kind === 'countdown');
  const otherBlocks = ordered.filter((b) => b.kind !== 'countdown');
  const finalOrdered = countdownBlock ? [...otherBlocks, countdownBlock] : otherBlocks;

  const sections = finalOrdered.map((block) => ({ id: block.kind, node: renderBlock(block) }));
  const nav: NavSection[] = sections.map((section) => ({
    id: section.id,
    label: NAV_LABELS[section.id] ?? section.id,
  }));

  let step = 0;
  const delay = () => ({ animationDelay: `${Math.min(step++, 7) * 90}ms` });

  return (
    <main data-envelope-video={envelopeVideo.src ?? 'none'} data-video-files={envelopeVideo.files.join('|') || 'empty'} className={`relative min-h-[100dvh] font-sans ${theme.page}`}>
      <style dangerouslySetInnerHTML={{ __html: palette.css }} />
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

        <div className="relative z-10 pt-16">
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
