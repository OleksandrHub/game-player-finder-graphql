import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { SessionCardFragment } from '@/gql/graphql';
import { useAuth } from '@/auth/AuthProvider';
import { useLoginLink } from '@/auth/useLoginLink';
import { Button, ButtonLink, Card, Chip, ProgressBar } from '@/components/ui';
import { GameCover } from '@/features/games/GameCover';
import { formatDateTime, isPast } from '@/lib/format';

type SessionCardProps = {
  session: SessionCardFragment;
  busy: boolean;
  onJoin: () => void;
  match?: string;
};

export function SessionCard({ session, busy, onJoin, match }: SessionCardProps) {
  const { t, i18n } = useTranslation();
  const { status } = useAuth();
  const loginLink = useLoginLink();
  const started = isPast(session.startsAt);
  const filled = (session.participantsCount / session.maxPlayers) * 100;
  const canJoin = !session.joined && !started && session.spotsLeft > 0;

  return (
    <Card interactive className="session-card" aria-busy={busy || undefined}>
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
          <span>{formatDateTime(session.startsAt, i18n.language)}</span>
        </p>
        <div className="session-tags">
          <Chip>
            {session.format === 'ONLINE'
              ? t('sessions.formatOnline')
              : `${t('sessions.formatOffline')}${session.city ? `, ${session.city}` : ''}`}
          </Chip>
          {started ? <Chip>{t('sessions.started')}</Chip> : null}
          {match ? <Chip>{t('home.match', { percent: match })}</Chip> : null}
        </div>
        <div className="session-fill">
          <ProgressBar value={filled} label={t('sessions.fill')} />
          <span className="session-count">
            {t('sessions.participants', {
              current: session.participantsCount,
              max: session.maxPlayers,
            })}
          </span>
        </div>
      </div>
      <div className="session-action">
        {session.joined ? (
          <span className="session-joined">{t('sessions.youJoined')}</span>
        ) : canJoin && status !== 'authenticated' ? (
          <ButtonLink {...loginLink}>{t('sessions.join')}</ButtonLink>
        ) : canJoin ? (
          <Button onClick={onJoin} disabled={busy}>
            {t('sessions.join')}
          </Button>
        ) : (
          <span className="session-joined">
            {started ? t('sessions.started') : t('sessions.full')}
          </span>
        )}
      </div>
    </Card>
  );
}
