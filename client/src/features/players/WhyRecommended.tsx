import { useQuery } from '@apollo/client/react';
import { useTranslation } from 'react-i18next';
import { SimilarPlayersDocument } from '@/api/players';
import { Card, ProgressBar, Skeleton } from '@/components/ui';
import { GameCover } from '@/features/games/GameCover';
import { usePreferences } from '@/features/games/usePreferences';
import { formatPercent } from '@/lib/format';

const SIMILAR_LIMIT = 50;

type WhyRecommendedProps = {
  playerId: string;
  playerLevels: ReadonlyMap<string, number>;
};

export function WhyRecommended({ playerId, playerLevels }: WhyRecommendedProps) {
  const { t, i18n } = useTranslation();
  const { data, loading } = useQuery(SimilarPlayersDocument, {
    variables: { limit: SIMILAR_LIMIT },
  });
  const { levelOf } = usePreferences();

  if (loading && !data) {
    return (
      <Card aria-hidden="true">
        <Skeleton height={22} width="40%" />
        <Skeleton height={14} />
      </Card>
    );
  }

  const match = data?.similarPlayers.find((item) => item.user.id === playerId);
  if (!match) {
    return (
      <Card>
        <h2 className="block-title">{t('players.whyTitle')}</h2>
        <p className="profile-meta">{t('players.whyNone')}</p>
      </Card>
    );
  }

  const percent = formatPercent(match.score, i18n.language);

  return (
    <Card>
      <h2 className="block-title">{t('players.whyTitle')}</h2>
      <div className="why-score">
        <span className="why-percent">{percent}</span>
        <div className="why-bar">
          <ProgressBar value={match.score * 100} label={t('players.similarity')} />
          <span className="profile-meta">{t('players.whyText', { percent })}</span>
        </div>
      </div>
      <h3 className="why-subtitle">
        {t('players.sharedTitle', { total: match.sharedGames.length })}
      </h3>
      <ul className="shared-list">
        {match.sharedGames.map((game) => (
          <li key={game.id} className="shared-item">
            <div className="shared-thumb">
              <GameCover title={game.title} type={game.type} src={game.coverUrl} />
            </div>
            <span className="shared-title">{game.title}</span>
            <span className="shared-levels">
              {t('players.levels', {
                mine: levelOf(game.id) ?? '–',
                theirs: playerLevels.get(game.id) ?? '–',
              })}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
