import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAuth } from '@/auth/AuthProvider';
import { useLoginLink } from '@/auth/useLoginLink';
import { ButtonLink, Card, Chip, InterestScale } from '@/components/ui';
import { useTilt } from '@/hooks/useTilt';
import { formatNumber } from '@/lib/format';
import { GameCover } from './GameCover';

export type GameCardData = {
  id: string;
  title: string;
  type: 'BOARD' | 'VIDEO';
  coverUrl?: string | null;
  minPlayers: number;
  maxPlayers: number;
  platform?: string | null;
  complexity?: number | null;
  averageRating?: number | null;
  genres: ReadonlyArray<{ id: string; name: string }>;
};

type GameCardProps = {
  game: GameCardData;
  level: number | null;
  busy: boolean;
  onChoose: (level: number) => void;
};

const MAX_GENRES = 3;

export function GameCard({ game, level, busy, onChoose }: GameCardProps) {
  const { t, i18n } = useTranslation();
  const tilt = useTilt();
  const { status } = useAuth();
  const loginLink = useLoginLink();
  const range =
    game.minPlayers === game.maxPlayers
      ? String(game.minPlayers)
      : `${game.minPlayers}–${game.maxPlayers}`;
  const visibleGenres = game.genres.slice(0, MAX_GENRES);

  return (
    <Card interactive className="game-card tilt" aria-busy={busy || undefined} {...tilt}>
      <GameCover title={game.title} type={game.type} src={game.coverUrl} />
      <div className="game-card-body">
        <h2 className="game-title">
          <Link className="session-link" to={`/games/${game.id}`}>
            {game.title}
          </Link>
        </h2>
        <p className="game-meta">
          <span>{t(game.type === 'BOARD' ? 'games.typeBoard' : 'games.typeVideo')}</span>
          <span>{t('games.players', { range })}</span>
          {game.platform ? <span>{game.platform}</span> : null}
        </p>
        <p className="game-meta">
          {game.complexity != null ? (
            <span>
              {t('games.complexity', { value: formatNumber(game.complexity, i18n.language) })}
            </span>
          ) : null}
          <span>
            {game.averageRating != null
              ? t('games.rating', { value: formatNumber(game.averageRating, i18n.language) })
              : t('games.noRating')}
          </span>
        </p>
        <div className="game-genres">
          {visibleGenres.map((genre) => (
            <Chip key={genre.id}>{genre.name}</Chip>
          ))}
        </div>
      </div>
      <div className="game-interest">
        <span className="game-interest-label">{t('games.interest')}</span>
        {status === 'authenticated' ? (
          <InterestScale
            size="sm"
            value={level}
            onChange={onChoose}
            label={t('games.interestFor', { title: game.title })}
          />
        ) : (
          <ButtonLink variant="secondary" className="btn-sm" {...loginLink}>
            {t('games.loginToRate')}
          </ButtonLink>
        )}
      </div>
    </Card>
  );
}
