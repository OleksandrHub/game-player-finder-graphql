import { Types } from 'mongoose';
import {
  badInput,
  checkId,
  forbidden,
  notFound,
  requireUser,
  translateMongoError,
} from '../errors.js';
import type { Resolvers } from '../generated/graphql.js';
import {
  GameModel,
  GameSessionModel,
  ParticipationModel,
  UserModel,
  type GameDoc,
  type GameSessionDoc,
} from '../models/index.js';
import {
  cursorObjectId,
  decodeCursor,
  encodeCursor,
  pageSize,
  toConnection,
} from '../pagination.js';

async function loadSession(id: string) {
  const session = await GameSessionModel.findById(checkId(id, 'id'));
  if (!session) {
    throw notFound('Сесію');
  }
  return session;
}

function ensureNotStarted(session: GameSessionDoc): void {
  if (session.startsAt.getTime() <= Date.now()) {
    throw badInput('Сесія вже розпочалась');
  }
}

function ensureCapacityFitsGame(game: GameDoc, maxPlayers: number): void {
  if (maxPlayers < game.minPlayers || maxPlayers > game.maxPlayers) {
    throw badInput(
      `Для гри «${game.title}» кількість учасників має бути від ${game.minPlayers} до ${game.maxPlayers}`,
      'maxPlayers',
    );
  }
}

function ensureFuture(date: Date): void {
  if (date.getTime() <= Date.now()) {
    throw badInput('Час початку має бути в майбутньому', 'startsAt');
  }
}

export const sessionResolvers: Resolvers = {
  Query: {
    session: async (_parent, { id }) => GameSessionModel.findById(checkId(id, 'id')),
    sessions: async (_parent, { filter, first, after }) => {
      const size = pageSize(first);
      const conditions: object[] = [];
      if (filter?.format) {
        conditions.push({ format: filter.format });
      }
      if (filter?.gameId) {
        conditions.push({ game: new Types.ObjectId(checkId(filter.gameId, 'gameId')) });
      }
      if (filter?.city) {
        conditions.push({ city: filter.city });
      }
      if (filter?.upcomingOnly ?? true) {
        conditions.push({ startsAt: { $gte: new Date() } });
      }
      const where = conditions.length > 0 ? { $and: conditions } : {};
      const totalCount = await GameSessionModel.countDocuments(where);
      let afterCondition: object | undefined;
      if (after) {
        const [time, id] = decodeCursor(after, 2);
        const startsAt = new Date(Number(time));
        if (Number.isNaN(startsAt.getTime())) {
          throw badInput('Некоректний курсор', 'after');
        }
        afterCondition = {
          $or: [{ startsAt: { $gt: startsAt } }, { startsAt, _id: { $gt: cursorObjectId(id!) } }],
        };
      }
      const docs = await GameSessionModel.find(
        afterCondition ? { $and: [where, afterCondition] } : where,
      )
        .sort({ startsAt: 1, _id: 1 })
        .limit(size + 1);
      return toConnection(docs, size, totalCount, (session) =>
        encodeCursor([session.startsAt.getTime(), session._id.toString()]),
      );
    },
  },
  Mutation: {
    createSession: async (_parent, { input }, context) => {
      const user = requireUser(context);
      const game = await GameModel.findById(checkId(input.gameId, 'gameId'));
      if (!game) {
        throw notFound('Гру');
      }
      ensureFuture(input.startsAt);
      ensureCapacityFitsGame(game, input.maxPlayers);
      let session;
      try {
        session = await GameSessionModel.create({
          title: input.title,
          game: game._id,
          organizer: user._id,
          format: input.format,
          city: input.city ?? undefined,
          startsAt: input.startsAt,
          maxPlayers: input.maxPlayers,
        });
        await ParticipationModel.create({ session: session._id, user: user._id });
      } catch (error) {
        await session?.deleteOne();
        throw translateMongoError(error);
      }
      return session;
    },
    updateSession: async (_parent, { id, input }, context) => {
      const user = requireUser(context);
      const session = await loadSession(id);
      if (!session.organizer.equals(user._id)) {
        throw forbidden('Змінювати сесію може лише її організатор');
      }
      ensureNotStarted(session);
      if (input.title != null) {
        session.title = input.title;
      }
      if (input.format != null) {
        session.format = input.format;
      }
      if (input.city !== undefined) {
        session.city = input.city ?? undefined;
      }
      if (input.startsAt != null) {
        ensureFuture(input.startsAt);
        session.startsAt = input.startsAt;
      }
      if (input.maxPlayers != null) {
        const game = (await GameModel.findById(session.game))!;
        ensureCapacityFitsGame(game, input.maxPlayers);
        const joined = await ParticipationModel.countDocuments({ session: session._id });
        if (input.maxPlayers < joined) {
          throw badInput(
            `У сесії вже ${joined} учасників, місткість не може бути меншою`,
            'maxPlayers',
          );
        }
        session.maxPlayers = input.maxPlayers;
      }
      try {
        return await session.save();
      } catch (error) {
        throw translateMongoError(error);
      }
    },
    cancelSession: async (_parent, { id }, context) => {
      const user = requireUser(context);
      const session = await loadSession(id);
      if (!session.organizer.equals(user._id)) {
        throw forbidden('Скасувати сесію може лише її організатор');
      }
      await session.deleteOne();
      return true;
    },
    joinSession: async (_parent, { id }, context) => {
      const user = requireUser(context);
      const session = await loadSession(id);
      ensureNotStarted(session);
      if (await ParticipationModel.exists({ session: session._id, user: user._id })) {
        throw badInput('Ви вже приєднались до цієї сесії');
      }
      try {
        await ParticipationModel.create({ session: session._id, user: user._id });
      } catch (error) {
        throw translateMongoError(error);
      }
      return session;
    },
    leaveSession: async (_parent, { id }, context) => {
      const user = requireUser(context);
      const session = await loadSession(id);
      ensureNotStarted(session);
      if (session.organizer.equals(user._id)) {
        throw badInput('Організатор не може вийти зі своєї сесії, її можна лише скасувати');
      }
      const result = await ParticipationModel.deleteOne({ session: session._id, user: user._id });
      if (result.deletedCount === 0) {
        throw badInput('Ви не є учасником цієї сесії');
      }
      return session;
    },
  },
  GameSession: {
    id: (session) => session._id.toString(),
    game: async (session) => (await GameModel.findById(session.game))!,
    organizer: async (session) => (await UserModel.findById(session.organizer))!,
    participants: async (session) => {
      const participations = await ParticipationModel.find({ session: session._id }).sort({
        joinedAt: 1,
      });
      const users = await UserModel.find({ _id: { $in: participations.map((item) => item.user) } });
      const byId = new Map(users.map((user) => [user._id.toString(), user]));
      return participations.flatMap((item) => byId.get(item.user.toString()) ?? []);
    },
    participantsCount: async (session) =>
      ParticipationModel.countDocuments({ session: session._id }),
    spotsLeft: async (session) =>
      session.maxPlayers - (await ParticipationModel.countDocuments({ session: session._id })),
    joined: async (session, _args, context) =>
      context.user
        ? Boolean(await ParticipationModel.exists({ session: session._id, user: context.user._id }))
        : false,
  },
};
