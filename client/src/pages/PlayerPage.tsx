import { useQuery } from '@apollo/client/react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { PlayerDocument } from '@/api/players';
import { describeError } from '@/api/describeError';
import { routes } from '@/app/routes';
import { useAuth } from '@/auth/AuthProvider';
import { useLoginLink } from '@/auth/useLoginLink';
import { ButtonLink, Card, Chip, ErrorState, Skeleton } from '@/components/ui';
import { GameCover } from '@/features/games/GameCover';
import { WhyRecommended } from '@/features/players/WhyRecommended';
import { SessionCard } from '@/features/sessions/SessionCard';
import { useSessionActions } from '@/features/sessions/useSessionActions';
import { isPast } from '@/lib/format';

const MAX_SESSIONS = 4;

function PlayerSkeleton() {
  return (
    <Card aria-hidden="true">
      <Skeleton height={64} width={64} circle />
      <Skeleton height={28} width="40%" />
      <Skeleton height={16} width="25%" />
    </Card>
  );
}

export function PlayerPage() {
  const { t, i18n } = useTranslation();
  const { id = '' } = useParams();
  const { user: me, status } = useAuth();
  const loginLink = useLoginLink();
  const actions = useSessionActions();
  const { data, loading, error, refetch } = useQuery(PlayerDocument, { variables: { id } });
  const player = data?.user;

  const levels = useMemo(
    () => new Map((player?.preferences ?? []).map((item) => [item.game.id, item.interestLevel])),
    [player],
  );

  let content;
  if (!player && loading) {
    content = <PlayerSkeleton />;
  } else if (!player) {
    content = (
      <ErrorState
        message={error ? describeError(t, error) : t('errors.notFound')}
        onRetry={error ? () => void refetch() : undefined}
      />
    );
  } else {
    const isMe = player.id === me?.id;
    const games = [...player.preferences].sort(
      (left, right) =>
        right.interestLevel - left.interestLevel || left.game.title.localeCompare(right.game.title),
    );
    const sessions = player.organizedSessions
      .filter((session) => !isPast(session.startsAt))
      .slice(0, MAX_SESSIONS);
    const registered = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'long' }).format(
      new Date(player.createdAt),
    );

    content = (
      <div className="player-layout">
        <Card className="player-head">
          <span className="avatar avatar-lg" aria-hidden="true">
            {player.nickname.slice(0, 2).toUpperCase()}
          </span>
          <div className="player-head-body">
            <h1>{player.nickname}</h1>
            <p className="profile-meta">
              {player.city ? `${player.city} · ` : ''}
              {t('players.since', { date: registered })}
            </p>
            <div className="session-tags">
              {player.languages.map((code) => (
                <Chip key={code}>{t(`auth.lang.${code as 'uk' | 'en' | 'pl'}`, code)}</Chip>
              ))}
            </div>
          </div>
          {isMe ? (
            <ButtonLink to={routes.profile} variant="secondary">
              {t('players.itsYou')}
            </ButtonLink>
          ) : null}
        </Card>

        {isMe ? null : status === 'authenticated' ? (
          <WhyRecommended playerId={player.id} playerLevels={levels} />
        ) : (
          <Card className="empty-state">
            <h2 className="block-title">{t('players.whyTitle')}</h2>
            <p>{t('players.whyGuest')}</p>
            <ButtonLink {...loginLink}>{t('nav.login')}</ButtonLink>
          </Card>
        )}

        <Card>
          <h2 className="block-title">{t('players.gamesTitle', { total: games.length })}</h2>
          {games.length === 0 ? (
            <p className="profile-meta">{t('players.gamesEmpty')}</p>
          ) : (
            <ul className="shared-list">
              {games.map((item) => (
                <li key={item.id} className="shared-item">
                  <div className="shared-thumb">
                    <GameCover
                      title={item.game.title}
                      type={item.game.type}
                      src={item.game.coverUrl}
                    />
                  </div>
                  <Link
                    className="pref-title"
                    to={`${routes.games}?q=${encodeURIComponent(item.game.title)}`}
                  >
                    {item.game.title}
                  </Link>
                  <span className="shared-levels">
                    {t('players.level', { value: item.interestLevel })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="player-sessions">
          <h2 className="block-title">{t('players.sessionsTitle')}</h2>
          {sessions.length === 0 ? (
            <Card>
              <p className="profile-meta">{t('players.sessionsEmpty')}</p>
            </Card>
          ) : (
            <div className="sessions-list">
              {sessions.map((session) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  busy={actions.busyId === session.id}
                  onJoin={() => void actions.join(session.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <section className="page">
      <Link className="back-link" to={routes.games}>
        ← {t('players.back')}
      </Link>
      {content}
    </section>
  );
}
