import { Types } from 'mongoose';
import { badInput, checkId, requireUser, translateMongoError } from '../errors.js';
import type { Resolvers } from '../generated/graphql.js';
import { GameModel, GenreModel, ReviewModel } from '../models/index.js';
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
      if (filter?.search) {
        conditions.push({ title: { $regex: escapeRegex(filter.search), $options: 'i' } });
      }
      if (filter?.players != null) {
        conditions.push({
          minPlayers: { $lte: filter.players },
          maxPlayers: { $gte: filter.players },
        });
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
    genres: async (game) => GenreModel.find({ _id: { $in: game.genres } }).sort({ name: 1 }),
    averageRating: async (game) => {
      const [row] = await ReviewModel.aggregate<{ average: number }>([
        { $match: { game: game._id } },
        { $group: { _id: null, average: { $avg: '$rating' } } },
      ]);
      return row ? Math.round(row.average * 100) / 100 : null;
    },
    reviews: async (game) => ReviewModel.find({ game: game._id }).sort({ createdAt: -1 }),
  },
};
