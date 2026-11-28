import { Types } from 'mongoose';
import { badInput, checkId, requireUser, translateMongoError } from '../errors.js';
import type { Resolvers } from '../generated/graphql.js';
import { coverUrl } from '../covers.js';
import { GameModel, GenreModel } from '../models/index.js';
import {
  cursorObjectId,
  decodeCursor,
  encodeCursor,
  escapeRegex,
  pageSize,
  toConnection,
} from '../pagination.js';

export const catalogResolvers: Resolvers = {
  Query: {
    genres: async () => GenreModel.find().sort({ name: 1 }),
    game: async (_parent, { id }) => GameModel.findById(checkId(id, 'id')),
    games: async (_parent, { filter, first, after }) => {
      const size = pageSize(first);
      const conditions: object[] = [];
      if (filter?.type) {
        conditions.push({ type: filter.type });
      }
      if (filter?.genreId) {
        conditions.push({ genres: new Types.ObjectId(checkId(filter.genreId, 'genreId')) });
      }
      if (filter?.genreIds?.length) {
        conditions.push({
          genres: { $in: filter.genreIds.map((id) => new Types.ObjectId(checkId(id, 'genreIds'))) },
        });
      }
      if (filter?.search) {
        conditions.push({ title: { $regex: escapeRegex(filter.search), $options: 'i' } });
      }
      if (filter?.players != null) {
        conditions.push({
          minPlayers: { $lte: filter.players },
          maxPlayers: { $gte: filter.players },
        });
      }
      if (filter?.playersFrom != null || filter?.playersTo != null) {
        const from = filter.playersFrom ?? filter.playersTo!;
        const to = filter.playersTo ?? filter.playersFrom!;
        if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from) {
          throw badInput(
            'Діапазон гравців має складатися з цілих чисел, де playersFrom ≥ 1 і playersTo ≥ playersFrom',
            'playersFrom',
          );
        }
        conditions.push({ minPlayers: { $lte: from }, maxPlayers: { $gte: to } });
      }
      const where = conditions.length > 0 ? { $and: conditions } : {};
      const totalCount = await GameModel.countDocuments(where);
      const afterCondition = after
        ? { _id: { $gt: cursorObjectId(decodeCursor(after, 1)[0]!) } }
        : undefined;
      const docs = await GameModel.find(afterCondition ? { $and: [where, afterCondition] } : where)
        .sort({ _id: 1 })
        .limit(size + 1);
      return toConnection(docs, size, totalCount, (game) => encodeCursor([game._id.toString()]));
    },
  },
  Mutation: {
    createGenre: async (_parent, { name }, context) => {
      requireUser(context);
      try {
        return await GenreModel.create({ name });
      } catch (error) {
        throw translateMongoError(error);
      }
    },
    createGame: async (_parent, { input }, context) => {
      requireUser(context);
      const genreIds = [...new Set(input.genreIds ?? [])].map((id) => checkId(id, 'genreIds'));
      if (genreIds.length > 0) {
        const found = await GenreModel.countDocuments({ _id: { $in: genreIds } });
        if (found !== genreIds.length) {
          throw badInput('Один або кілька жанрів не існують', 'genreIds');
        }
      }
      try {
        return await GameModel.create({
          title: input.title,
          type: input.type,
          genres: genreIds,
          minPlayers: input.minPlayers,
          maxPlayers: input.maxPlayers,
          platform: input.platform ?? undefined,
          complexity: input.complexity ?? undefined,
        });
      } catch (error) {
        throw translateMongoError(error);
      }
    },
  },
  Genre: {
    id: (genre) => genre._id.toString(),
  },
  Game: {
    id: (game) => game._id.toString(),
    coverUrl: (game) => coverUrl(game.cover),
    genres: async (game, _args, context) => {
      const genres = await context.loaders.genreById.loadMany(
        game.genres.map((id) => id.toString()),
      );
      return genres
        .flatMap((genre) => (genre && !(genre instanceof Error) ? [genre] : []))
        .sort((a, b) => a.name.localeCompare(b.name));
    },
    averageRating: (game, _args, context) =>
      context.loaders.averageRatingByGame.load(game._id.toString()),
    reviews: (game, _args, context) => context.loaders.reviewsByGame.load(game._id.toString()),
  },
};
