import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAuth } from '@/auth/AuthProvider';
import { useLoginLink } from '@/auth/useLoginLink';
import { Button, ButtonLink, Card, Chip, ProgressBar } from '@/components/ui';
import { GameCover } from '@/features/games/GameCover';
import type { SessionCardFragment } from '@/gql/graphql';
import { isPast } from '@/lib/format';

type SessionCardProps = {
  session: SessionCardFragment;
  busy: boolean;
  onJoin: () => void;
  match?: string;
  footer?: ReactNode;
};

const MAX_AVATARS = 4;

export function SessionCard({ session, busy, onJoin, match, footer }: SessionCardProps) {
  const { t, i18n } = useTranslation();
  const { status, user } = useAuth();
  const loginLink = useLoginLink();
  const started = isPast(session.startsAt);
  const filled = (session.participantsCount / session.maxPlayers) * 100;
  const canJoin = !session.joined && !started && session.spotsLeft > 0;
  const isOrganizer = session.organizer.id === user?.id;
  const date = new Date(session.startsAt);
  const lang = i18n.language;
  const extra = session.participants.length - MAX_AVATARS;

  let action: ReactNode;
  if (started) {
    action = <span className="session-joined">{t('sessions.finished')}</span>;
  } else if (session.joined) {
    action = (
      <span className="session-badge">
        {isOrganizer ? t('sessions.youOrganize') : t('sessions.youJoined')}
      </span>
    );
  } else if (canJoin && status !== 'authenticated') {
    action = <ButtonLink {...loginLink}>{t('sessions.join')}</ButtonLink>;
  } else if (canJoin) {
    action = (
      <Button onClick={onJoin} disabled={busy}>
        {t('sessions.join')}
      </Button>
    );
  } else {
    action = <span className="session-joined">{t('sessions.full')}</span>;
  }

  return (
    <Card
      interactive
      className={started ? 'session-card session-past' : 'session-card'}
      aria-busy={busy || undefined}
    >
      <div className="session-date" aria-hidden="true">
        <span className="session-day">
          {new Intl.DateTimeFormat(lang, { day: 'numeric' }).format(date)}
        </span>
        <span className="session-month">
          {new Intl.DateTimeFormat(lang, { month: 'short' }).format(date)}
        </span>
        <span className="session-time">
          {new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit' }).format(date)}
        </span>
      </div>
      <div className="session-thumb">
        <GameCover
          title={session.game.title}
          type={session.game.type}
          src={session.game.coverUrl}
        />
      </div>
      <div className="session-main">
        <h2 className="session-title">
          <Link className="session-link" to={`/sessions/${session.id}`}>
            {session.title}
          </Link>
        </h2>
        <p className="game-meta">
          <span>{session.game.title}</span>
          <span>{t('sessions.byOrganizer', { name: session.organizer.nickname })}</span>
        </p>
        <div className="session-tags">
          <Chip>
            {session.format === 'ONLINE'
              ? t('sessions.formatOnline')
              : `${t('sessions.formatOffline')}${session.city ? `, ${session.city}` : ''}`}
          </Chip>
          {match ? <Chip>{t('home.match', { percent: match })}</Chip> : null}
        </div>
        <div className="session-fill">
          <ProgressBar value={filled} label={t('sessions.fill')} />
          <span className="session-count">
            {started || session.spotsLeft === 0
              ? t('sessions.participants', {
                  current: session.participantsCount,
                  max: session.maxPlayers,
                })
              : t('sessions.spotsLeft', { count: session.spotsLeft })}
          </span>
        </div>
      </div>
      <div
        className="session-people"
        aria-label={t('sessions.participants', {
          current: session.participantsCount,
          max: session.maxPlayers,
        })}
      >
        {session.participants.slice(0, MAX_AVATARS).map((participant) => (
          <span key={participant.id} className="avatar avatar-stack" title={participant.nickname}>
            {participant.nickname.slice(0, 2).toUpperCase()}
          </span>
        ))}
        {extra > 0 ? <span className="avatar avatar-stack avatar-more">{`+${extra}`}</span> : null}
      </div>
      <div className="session-action">{action}</div>
      {footer ? <div className="session-footer">{footer}</div> : null}
    </Card>
  );
}
