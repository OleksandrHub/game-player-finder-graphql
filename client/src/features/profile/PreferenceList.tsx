import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { routes } from '@/app/routes';
import { Button, ButtonLink, Card, InterestScale } from '@/components/ui';
import { GameCover } from '@/features/games/GameCover';
import { usePreferences } from '@/features/games/usePreferences';

export type PreferenceItem = {
  id: string;
  interestLevel: number;
  game: { id: string; title: string; type: 'BOARD' | 'VIDEO'; coverUrl?: string | null };
};

type PreferenceListProps = { items: ReadonlyArray<PreferenceItem> };

export function PreferenceList({ items }: PreferenceListProps) {
  const { t } = useTranslation();
  const { choose, pending } = usePreferences();

  const sorted = [...items].sort(
    (left, right) =>
      right.interestLevel - left.interestLevel || left.game.title.localeCompare(right.game.title),
  );

  return (
    <Card>
      <div className="page-head">
        <h2>{t('profile.gamesTitle', { total: sorted.length })}</h2>
        <ButtonLink to={routes.import} variant="secondary" className="btn-sm">
          {t('pages.import')}
        </ButtonLink>
      </div>
      {sorted.length === 0 ? (
        <div className="profile-empty">
          <p>{t('profile.gamesEmpty')}</p>
          <ButtonLink to={routes.games} variant="secondary">
            {t('profile.gamesOpenCatalog')}
          </ButtonLink>
        </div>
      ) : (
        <ul className="pref-list">
          {sorted.map((item) => (
            <li
              key={item.id}
              className="pref-item"
              aria-busy={pending.has(item.game.id) || undefined}
            >
              <div className="pref-thumb">
                <GameCover title={item.game.title} type={item.game.type} src={item.game.coverUrl} />
              </div>
              <div className="pref-info">
                <Link
                  className="pref-title"
                  to={`${routes.games}?q=${encodeURIComponent(item.game.title)}`}
                >
                  {item.game.title}
                </Link>
                <span className="pref-type">
                  {t(item.game.type === 'BOARD' ? 'games.typeBoard' : 'games.typeVideo')}
                </span>
              </div>
              <InterestScale
                size="sm"
                value={item.interestLevel}
                onChange={(level) => void choose(item.game.id, level)}
                label={t('games.interestFor', { title: item.game.title })}
              />
              <Button
                variant="ghost"
                className="pref-remove"
                aria-label={t('profile.gamesRemove', { title: item.game.title })}
                onClick={() => void choose(item.game.id, item.interestLevel)}
              >
                {t('common.remove')}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
