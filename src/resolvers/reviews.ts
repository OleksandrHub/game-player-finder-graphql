import {
  badInput,
  checkId,
  forbidden,
  notFound,
  requireUser,
  translateMongoError,
} from '../errors.js';
import type { Resolvers } from '../generated/graphql.js';
import { GameModel, GameSessionModel, ParticipationModel, ReviewModel } from '../models/index.js';

export const reviewResolvers: Resolvers = {
  Mutation: {
    addReview: async (_parent, { input }, context) => {
      const user = requireUser(context);
      const game = await GameModel.findById(checkId(input.gameId, 'gameId'));
      if (!game) {
        throw notFound('Гру');
      }
      let sessionId;
      if (input.sessionId) {
        const session = await GameSessionModel.findById(checkId(input.sessionId, 'sessionId'));
        if (!session) {
          throw notFound('Сесію');
        }
        if (!session.game.equals(game._id)) {
          throw badInput('Сесія відбувалась з іншої гри', 'sessionId');
        }
        if (session.startsAt.getTime() > Date.now()) {
          throw badInput('Відгук можна залишити лише після початку сесії', 'sessionId');
        }
        if (!(await ParticipationModel.exists({ session: session._id, user: user._id }))) {
          throw forbidden('Відгук до сесії може залишити лише її учасник');
        }
        sessionId = session._id;
      }
      const duplicate = await ReviewModel.exists({
        author: user._id,
        game: game._id,
        session: sessionId ?? { $exists: false },
      });
      if (duplicate) {
        throw badInput('Ви вже залишили відгук про цю гру');
      }
      try {
        return await ReviewModel.create({
          author: user._id,
          game: game._id,
          session: sessionId,
          rating: input.rating,
          text: input.text ?? undefined,
        });
      } catch (error) {
        throw translateMongoError(error);
      }
    },
    updateReview: async (_parent, { id, input }, context) => {
      const user = requireUser(context);
      const review = await ReviewModel.findById(checkId(id, 'id'));
      if (!review) {
        throw notFound('Відгук');
      }
      if (!review.author.equals(user._id)) {
        throw forbidden('Змінювати відгук може лише його автор');
      }
      if (input.rating != null) {
        review.rating = input.rating;
      }
      if (input.text != null) {
        review.text = input.text.trim() === '' ? undefined : input.text;
      }
      try {
        return await review.save();
      } catch (error) {
        throw translateMongoError(error);
      }
    },
    deleteReview: async (_parent, { id }, context) => {
      const user = requireUser(context);
      const review = await ReviewModel.findById(checkId(id, 'id'));
      if (!review) {
        throw notFound('Відгук');
      }
      if (!review.author.equals(user._id)) {
        throw forbidden('Видалити відгук може лише його автор');
      }
      await review.deleteOne();
      return true;
    },
  },
  Review: {
    id: (review) => review._id.toString(),
    author: async (review, _args, context) =>
      (await context.loaders.userById.load(review.author.toString()))!,
    game: async (review, _args, context) =>
      (await context.loaders.gameById.load(review.game.toString()))!,
    session: (review, _args, context) =>
      review.session ? context.loaders.sessionById.load(review.session.toString()) : null,
  },
};
