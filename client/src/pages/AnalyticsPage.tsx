import { useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { AnalyticsDocument } from '@/api/analytics';
import { describeError } from '@/api/describeError';
import { routes } from '@/app/routes';
import { Card, ErrorState, Segmented, Skeleton } from '@/components/ui';
import { BarList } from '@/features/analytics/BarList';
import { WeekdayChart, weekdayName } from '@/features/analytics/WeekdayChart';
import { formatNumber } from '@/lib/format';

type View = 'chart' | 'table';

const GENRE_LIMIT = 8;

function gameLink(title: string) {
  return (
    <Link className="bar-link" to={`${routes.games}?q=${encodeURIComponent(title)}`}>
      {title}
    </Link>
  );
}

export function AnalyticsPage() {
  const { t, i18n } = useTranslation();
  const { data, loading, error, refetch } = useQuery(AnalyticsDocument, {
    fetchPolicy: 'cache-and-network',
  });
  const [view, setView] = useState<View>('chart');
  const [allGenres, setAllGenres] = useState(false);
  const lang = i18n.language;
  const num = (value: number) => formatNumber(value, lang);

  let content;
  if (!data && loading) {
    content = (
      <div className="analytics-grid" aria-hidden="true">
        {[0, 1, 2, 3].map((key) => (
          <Card key={key}>
            <Skeleton height={22} width="40%" />
            <Skeleton height={180} />
          </Card>
        ))}
      </div>
    );
  } else if (!data) {
    content = <ErrorState message={describeError(t, error)} onRetry={() => void refetch()} />;
  } else {
    const genres = [...data.genrePopularity].sort(
      (left, right) => right.preferencesCount - left.preferencesCount,
    );
    const totalSessions = data.sessionsByWeekday.reduce((sum, day) => sum + day.sessionsCount, 0);
    const busiest = [...data.sessionsByWeekday].sort(
      (left, right) => right.sessionsCount - left.sessionsCount,
    )[0];
    const topGame = data.popularGames[0];
    const topRated = data.topRatedGames[0];

    const stats = [
      {
        key: 'topGame' as const,
        value: topGame?.game.title ?? '–',
        note: topGame ? t('analytics.fansNote', { count: topGame.fans }) : '',
      },
      {
        key: 'topGenre' as const,
        value: genres[0]?.genre.name ?? '–',
        note: genres[0] ? t('analytics.prefsNote', { count: genres[0].preferencesCount }) : '',
      },
      {
        key: 'busiestDay' as const,
        value: busiest ? weekdayName(busiest.weekday, lang, 'long') : '–',
        note: t('analytics.sessionsNote', { count: totalSessions }),
      },
      {
        key: 'topRated' as const,
        value: topRated?.game.title ?? '–',
        note: topRated ? `★ ${num(topRated.averageRating)}` : '',
      },
    ];

    const popularRows = data.popularGames.map((item) => ({
      id: item.game.id,
      label: gameLink(item.game.title),
      value: item.fans,
      display: String(item.fans),
      detail: t('analytics.popularDetail', {
        title: item.game.title,
        count: item.fans,
        avg: num(item.averageInterest),
      }),
    }));

    const shownGenres = allGenres ? genres : genres.slice(0, GENRE_LIMIT);
    const genreRows = shownGenres.map((item) => ({
      id: item.genre.id,
      label: item.genre.name,
      value: item.preferencesCount,
      display: String(item.preferencesCount),
      detail: t('analytics.genreDetail', {
        name: item.genre.name,
        count: item.preferencesCount,
        games: item.gamesCount,
        avg: num(item.averageInterest),
      }),
    }));

    const ratedRows = data.topRatedGames.map((item) => ({
      id: item.game.id,
      label: gameLink(item.game.title),
      value: item.averageRating,
      display: num(item.averageRating),
      detail: t('analytics.ratedDetail', {
        title: item.game.title,
        rating: num(item.averageRating),
        count: item.reviewsCount,
      }),
    }));

    content = (
      <>
        <div className="stat-grid">
          {stats.map((stat) => (
            <Card key={stat.key} className="stat-tile">
              <span className="stat-label">{t(`analytics.stats.${stat.key}`)}</span>
              <strong className="stat-value">{stat.value}</strong>
              <span className="stat-note">{stat.note}</span>
            </Card>
          ))}
        </div>
        <div className="analytics-grid">
          <Card>
            <h2 className="block-title">{t('analytics.popularTitle')}</h2>
            <p className="chart-sub">{t('analytics.popularSub')}</p>
            {view === 'chart' ? (
              <BarList rows={popularRows} />
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('analytics.colGame')}</th>
                    <th>{t('analytics.colFans')}</th>
                    <th>{t('analytics.colInterest')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.popularGames.map((item) => (
                    <tr key={item.game.id}>
                      <td>{item.game.title}</td>
                      <td>{item.fans}</td>
                      <td>{num(item.averageInterest)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
          <Card>
            <h2 className="block-title">{t('analytics.genreTitle')}</h2>
            <p className="chart-sub">{t('analytics.genreSub')}</p>
            {view === 'chart' ? (
              <BarList rows={genreRows} />
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('analytics.colGenre')}</th>
                    <th>{t('analytics.colPrefs')}</th>
                    <th>{t('analytics.colGames')}</th>
                    <th>{t('analytics.colInterest')}</th>
                  </tr>
                </thead>
                <tbody>
                  {shownGenres.map((item) => (
                    <tr key={item.genre.id}>
                      <td>{item.genre.name}</td>
                      <td>{item.preferencesCount}</td>
                      <td>{item.gamesCount}</td>
                      <td>{num(item.averageInterest)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {genres.length > GENRE_LIMIT ? (
              <button
                type="button"
                className="chart-more"
                onClick={() => setAllGenres((value) => !value)}
              >
                {allGenres
                  ? t('analytics.genresLess')
                  : t('analytics.genresAll', { count: genres.length })}
              </button>
            ) : null}
          </Card>
          <Card>
            <h2 className="block-title">{t('analytics.weekTitle')}</h2>
            <p className="chart-sub">{t('analytics.weekSub')}</p>
            {view === 'chart' ? (
              <WeekdayChart days={data.sessionsByWeekday} />
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('analytics.colDay')}</th>
                    <th>{t('analytics.colSessions')}</th>
                    <th>{t('analytics.colAvgPlayers')}</th>
                  </tr>
                </thead>
                <tbody>
                  {[...data.sessionsByWeekday]
                    .sort((left, right) => left.weekday - right.weekday)
                    .map((day) => (
                      <tr key={day.weekday}>
                        <td>{weekdayName(day.weekday, lang, 'long')}</td>
                        <td>{day.sessionsCount}</td>
                        <td>{num(day.averageParticipants)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}
          </Card>
          <Card>
            <h2 className="block-title">{t('analytics.ratedTitle')}</h2>
            <p className="chart-sub">{t('analytics.ratedSub')}</p>
            {data.topRatedGames.length === 0 ? (
              <p className="profile-meta">{t('analytics.ratedEmpty')}</p>
            ) : view === 'chart' ? (
              <BarList rows={ratedRows} max={5} />
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('analytics.colGame')}</th>
                    <th>{t('analytics.colRating')}</th>
                    <th>{t('analytics.colReviews')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topRatedGames.map((item) => (
                    <tr key={item.game.id}>
                      <td>{item.game.title}</td>
                      <td>{num(item.averageRating)}</td>
                      <td>{item.reviewsCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </div>
      </>
    );
  }

  return (
    <section className="page">
      <div className="page-head">
        <div>
          <h1>{t('pages.analytics')}</h1>
          <p className="profile-meta page-sub">{t('analytics.intro')}</p>
        </div>
        <Segmented
          compact
          label={t('analytics.viewLabel')}
          value={view}
          onChange={setView}
          options={[
            { value: 'chart', label: t('analytics.viewChart') },
            { value: 'table', label: t('analytics.viewTable') },
          ]}
        />
      </div>
      {content}
    </section>
  );
}
