import RsvpButtons from './RsvpButtons';
import { SectionShell } from '../../components/invite/StaticSections';
import type { ThemeTokens } from '../../lib/invite-ui';

export interface RsvpGuest {
  status?: string | null;
}

export interface RsvpSectionProps {
  inviteToken: string;
  currentStatus?: string;
  templateId?: string;
  showGuests: boolean;
  guests: RsvpGuest[];
  theme: ThemeTokens;
  font: string;
}

const MARK_GOING = '✅';
const MARK_MAYBE = '🤔';
const MARK_DECLINED = '❌';

function markFor(status?: string | null): string {
  if (status === 'going') return MARK_GOING;
  if (status === 'maybe') return MARK_MAYBE;
  return MARK_DECLINED;
}

export default function RsvpSection({
  inviteToken,
  currentStatus,
  templateId,
  showGuests,
  guests,
  theme,
  font,
}: RsvpSectionProps) {
  return (
    <SectionShell id="rsvp" kicker="Ваш ответ" title="Подтвердите участие" theme={theme} font={font}>
      <div className={`rounded-3xl p-6 backdrop-blur-xl shadow-xl ${theme.sheet}`}>
        <RsvpButtons
          inviteToken={inviteToken}
          currentStatus={currentStatus}
          templateId={templateId}
        />

        {showGuests ? (
          <div className={`mt-7 pt-6 border-t ${theme.border}`}>
            <h3 className={`text-xs font-semibold mb-4 uppercase tracking-[0.2em] text-center ${theme.muted}`}>
              Уже ответили ({guests.length})
            </h3>
            <div className="flex flex-wrap justify-center gap-2">
              {guests.map((guest, index) => (
                <div
                  key={index}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 ${theme.accentSoft}`}
                >
                  <span>{markFor(guest.status)}</span>
                  <span>Гость {index + 1}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </SectionShell>
  );
}