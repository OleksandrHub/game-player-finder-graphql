import { useTranslation } from 'react-i18next';
import { ButtonLink, Chip } from '@/components/ui';
import { formatPercent } from '@/lib/format';
import type { GraphPlayer } from './layout';

type PlayerCardProps = {
  player: GraphPlayer;
  pinned: boolean;
  onClose: () => void;
};

const MAX_TITLES = 3;

export function PlayerCard({ player, pinned, onClose }: PlayerCardProps) {
  const { t, i18n } = useTranslation();
  const extra = player.sharedTitles.length - MAX_TITLES;

  return (
    <div className="graph-card-info" aria-live="polite">
      <div className="graph-info-head">
        <span className="avatar" aria-hidden="true">
          {player.nickname.slice(0, 2).toUpperCase()}
        </span>
        <div className="graph-info-name">
          <strong>{player.nickname}</strong>
          {player.city ? <small>{player.city}</small> : null}
        </div>
        <span className="similar-score">{formatPercent(player.score, i18n.language)}</span>
        {pinned ? (
          <button
            type="button"
            className="icon-btn graph-info-close"
            aria-label={t('common.close')}
            onClick={onClose}
          >
            ×
          </button>
        ) : null}
      </div>
      <p className="graph-info-text">{t('home.shared', { total: player.sharedCount })}</p>
      {player.sharedTitles.length > 0 ? (
        <div className="session-tags">
          {player.sharedTitles.slice(0, MAX_TITLES).map((title) => (
            <Chip key={title}>{title}</Chip>
          ))}
          {extra > 0 ? <Chip>{`+${extra}`}</Chip> : null}
        </div>
      ) : null}
      {pinned ? (
        <ButtonLink to={`/players/${player.id}`}>{t('home.openProfile')}</ButtonLink>
      ) : (
        <p className="graph-info-hint">{t('home.cardHint')}</p>
      )}
    </div>
  );
}
