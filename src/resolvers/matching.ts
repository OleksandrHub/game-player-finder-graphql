import { badInput, requireUser } from '../errors.js';
import type { Resolvers } from '../generated/graphql.js';
import { findSimilarPlayers, recommendSessions } from '../services/matching.js';

const MAX_RESULTS = 50;

function resultLimit(limit: number | null | undefined): number {
  const value = limit ?? 5;
  if (!Number.isInteger(value) || value < 1 || value > MAX_RESULTS) {
    throw badInput(`Параметр limit має бути цілим числом від 1 до ${MAX_RESULTS}`, 'limit');
  }
  return value;
}

export const matchingResolvers: Resolvers = {
  Query: {
    similarPlayers: async (_parent, { limit }, context) => {
      const user = requireUser(context);
      const results = await findSimilarPlayers(user._id.toString(), resultLimit(limit));
      return Promise.all(
        results.map(async (result) => {
          const games = await context.loaders.gameById.loadMany(result.sharedGameIds);
          return {
            user: (await context.loaders.userById.load(result.userId))!,
            score: result.score,
            sharedGames: games.flatMap((game) => (game && !(game instanceof Error) ? [game] : [])),
          };
        }),
      );
    },
    recommendedSessions: async (_parent, { limit }, context) => {
      const user = requireUser(context);
      const results = await recommendSessions(user, resultLimit(limit));
      return Promise.all(
        results.map(async (result) => ({
          session: (await context.loaders.sessionById.load(result.sessionId))!,
          score: result.score,
        })),
      );
    },
  },
};
