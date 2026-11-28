import { useQuery } from '@apollo/client/react';
import { lazy, Suspense, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { GuestHomeDocument } from '@/api/home';
import { routes } from '@/app/routes';
import { useLoginLink } from '@/auth/useLoginLink';
import { ButtonLink, Card, Chip, Skeleton } from '@/components/ui';
import { GameCover } from '@/features/games/GameCover';
import { isWebGLAvailable } from '@/features/graph/webgl';
import { SessionCard } from '@/features/sessions/SessionCard';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { formatNumber } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';

const AuthScene = lazy(() => import('@/features/auth/AuthScene'));

export function GuestHome() {
  const { t, i18n } = useTranslation();
  const { fx } = useTheme();
  const reduced = usePrefersReducedMotion();
  const webgl = useMemo(() => isWebGLAvailable(), []);
  const registerLink = useLoginLink('register');
  const { data, loading } = useQuery(GuestHomeDocument);
  const showScene = webgl && fx === 'high' && !reduced;

  const features = [
    { key: 'catalog', to: routes.games },
    { key: 'similar', to: registerLink.to },
    { key: 'sessions', to: routes.sessions },
  ] as const;

  return (
    <section className="page">
      <div className="hero">
        {showScene ? (
          <Suspense fallback={null}>
            <AuthScene className="hero-bg" />
          </Suspense>
        ) : null}
        <div className="hero-body">
          <h1>{t('auth.heroTitle')}</h1>
          <p>{t('auth.heroText')}</p>
          <div className="profile-actions">
            <ButtonLink {...registerLink}>{t('guest.ctaRegister')}</ButtonLink>
            <ButtonLink variant="secondary" to={routes.games}>
              {t('guest.ctaCatalog')}
            </ButtonLink>
          </div>
        </div>
      </div>

      <div className="feature-grid">
        {features.map((feature) => (
          <Card key={feature.key} interactive className="feature-card">
            <h2>{t(`guest.features.${feature.key}.title`)}</h2>
            <p>{t(`guest.features.${feature.key}.text`)}</p>
            <Link className="feature-link" to={feature.to} state={registerLink.state}>
              {t(`guest.features.${feature.key}.action`)} →
            </Link>
          </Card>
        ))}
      </div>

      <div>
        <div className="page-head">
          <h2 className="block-title">{t('guest.popularTitle')}</h2>
          <Link className="back-link" to={routes.games}>
            {t('guest.allGames')} →
          </Link>
        </div>
        <div className="games-grid">
          {loading && !data
            ? Array.from({ length: 4 }, (_, index) => (
                <Card key={index} className="game-card">
                  <Skeleton height={120} />
                  <Skeleton height={20} width="60%" />
                </Card>
              ))
            : (data?.popularGames ?? []).map((item) => (
                <Card key={item.game.id} interactive className="game-card">
                  <GameCover
                    title={item.game.title}
                    type={item.game.type}
                    src={item.game.coverUrl}
                  />
                  <div className="game-card-body">
                    <h3 className="game-title">
                      <Link
                        className="session-link"
                        to={`${routes.games}?q=${encodeURIComponent(item.game.title)}`}
                      >
                        {item.game.title}
                      </Link>
                    </h3>
                    <p className="game-meta">
                      <span>{t('guest.fans', { count: item.fans })}</span>
                      <span>
                        {t('guest.avgInterest', {
                          value: formatNumber(item.averageInterest, i18n.language),
                        })}
                      </span>
                    </p>
                    <div className="game-genres">
                      {item.game.genres.slice(0, 2).map((genre) => (
                        <Chip key={genre.id}>{genre.name}</Chip>
                      ))}
                    </div>
                  </div>
                </Card>
              ))}
        </div>
      </div>

      <div>
        <div className="page-head">
          <h2 className="block-title">{t('guest.sessionsTitle')}</h2>
          <Link className="back-link" to={routes.sessions}>
            {t('guest.allSessions')} →
          </Link>
        </div>
        {data && data.sessions.edges.length === 0 ? (
          <Card>
            <p className="profile-meta">{t('home.sessionsEmpty')}</p>
          </Card>
        ) : (
          <div className="sessions-list">
            {(data?.sessions.edges ?? []).map((edge) => (
              <SessionCard
                key={edge.node.id}
                session={edge.node}
                busy={false}
                onJoin={() => undefined}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
