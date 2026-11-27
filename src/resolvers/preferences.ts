import { checkId, notFound, requireUser, translateMongoError } from '../errors.js';
import type { Resolvers } from '../generated/graphql.js';
import { GameModel, PreferenceModel } from '../models/index.js';

export const preferenceResolvers: Resolvers = {
  Mutation: {
    setPreference: async (_parent, { gameId, interestLevel }, context) => {
      const user = requireUser(context);
      const game = await GameModel.findById(checkId(gameId, 'gameId'));
      if (!game) {
        throw notFound('Гру');
      }
      const preference =
        (await PreferenceModel.findOne({ user: user._id, game: game._id })) ??
        new PreferenceModel({ user: user._id, game: game._id });
      preference.interestLevel = interestLevel;
      try {
        return await preference.save();
      } catch (error) {
        throw translateMongoError(error);
      }
    },
    removePreference: async (_parent, { gameId }, context) => {
      const user = requireUser(context);
      const result = await PreferenceModel.deleteOne({
        user: user._id,
        game: checkId(gameId, 'gameId'),
      });
      return result.deletedCount > 0;
    },
  },
  Preference: {
    id: (preference) => preference._id.toString(),
    user: async (preference, _args, context) =>
      (await context.loaders.userById.load(preference.user.toString()))!,
    game: async (preference, _args, context) =>
      (await context.loaders.gameById.load(preference.game.toString()))!,
  },
};
