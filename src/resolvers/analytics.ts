import { badInput } from '../errors.js';
import type { Resolvers } from '../generated/graphql.js';
import {
  genrePopularity,
  popularGames,
  sessionsByWeekday,
  topRatedGames,
} from '../analytics/analytics.js';

const MAX_LIMIT = 50;

function limitOf(value: number | null | undefined, fallback: number): number {
  const limit = value ?? fallback;
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw badInput(`Параметр limit має бути цілим числом від 1 до ${MAX_LIMIT}`, 'limit');
  }
  return limit;
}

export const analyticsResolvers: Resolvers = {
  Query: {
    popularGames: async (_parent, { limit }, context) => {
      const rows = await popularGames(limitOf(limit, 10));
      const games = await context.loaders.gameById.loadMany(rows.map((row) => row.gameId));
      return rows.flatMap((row, index) => {
        const game = games[index];
        return game && !(game instanceof Error)
          ? [{ game, fans: row.fans, averageInterest: row.averageInterest }]
          : [];
      });
    },
    genrePopularity: async (_parent, _args, context) => {
      const rows = await genrePopularity();
      const genres = await context.loaders.genreById.loadMany(rows.map((row) => row.genreId));
      return rows.flatMap((row, index) => {
        const genre = genres[index];
        return genre && !(genre instanceof Error)
          ? [
              {
                genre,
                gamesCount: row.gamesCount,
                preferencesCount: row.preferencesCount,
                averageInterest: row.averageInterest,
              },
            ]
          : [];
      });
    },
    sessionsByWeekday: async () => sessionsByWeekday(),
    topRatedGames: async (_parent, { minReviews, limit }, context) => {
      const rows = await topRatedGames(Math.max(minReviews ?? 1, 1), limitOf(limit, 10));
      const games = await context.loaders.gameById.loadMany(rows.map((row) => row.gameId));
      return rows.flatMap((row, index) => {
        const game = games[index];
        return game && !(game instanceof Error)
          ? [{ game, averageRating: row.averageRating, reviewsCount: row.reviewsCount }]
          : [];
      });
    },
  },
};
