import DataLoader from 'dataloader';
import { Types } from 'mongoose';
import {
  GameModel,
  GameSessionModel,
  GenreModel,
  ParticipationModel,
  PreferenceModel,
  ReviewModel,
  UserModel,
  type GameDoc,
  type GameSessionDoc,
  type GenreDoc,
  type PreferenceDoc,
  type ReviewDoc,
  type UserDoc,
} from './models/index.js';

function oids(ids: readonly string[]): Types.ObjectId[] {
  return ids.map((id) => new Types.ObjectId(id));
}

function byId<T extends { _id: Types.ObjectId }>(keys: readonly string[], docs: T[]): (T | null)[] {
  const map = new Map(docs.map((doc) => [doc._id.toString(), doc]));
  return keys.map((key) => map.get(key) ?? null);
}

function groupBy<T>(keys: readonly string[], docs: T[], keyOf: (doc: T) => string): T[][] {
  const groups = new Map<string, T[]>();
  for (const doc of docs) {
    const key = keyOf(doc);
    groups.set(key, [...(groups.get(key) ?? []), doc]);
  }
  return keys.map((key) => groups.get(key) ?? []);
}

export function createLoaders(currentUserId: () => Types.ObjectId | undefined) {
  const userById = new DataLoader<string, UserDoc | null>(async (ids) =>
    byId(ids, await UserModel.find({ _id: { $in: ids } })),
  );
  const gameById = new DataLoader<string, GameDoc | null>(async (ids) =>
    byId(ids, await GameModel.find({ _id: { $in: ids } })),
  );
  const genreById = new DataLoader<string, GenreDoc | null>(async (ids) =>
    byId(ids, await GenreModel.find({ _id: { $in: ids } })),
  );
  const sessionById = new DataLoader<string, GameSessionDoc | null>(async (ids) =>
    byId(ids, await GameSessionModel.find({ _id: { $in: ids } })),
  );

  const participantCountBySession = new DataLoader<string, number>(async (ids) => {
    const rows = await ParticipationModel.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { session: { $in: oids(ids) } } },
      { $group: { _id: '$session', count: { $sum: 1 } } },
    ]);
    const counts = new Map(rows.map((row) => [row._id.toString(), row.count]));
    return ids.map((id) => counts.get(id) ?? 0);
  });

  const participantsBySession = new DataLoader<string, UserDoc[]>(async (ids) => {
    const participations = await ParticipationModel.find({ session: { $in: ids } }).sort({
      joinedAt: 1,
    });
    const userIds = [...new Set(participations.map((item) => item.user.toString()))];
    const users = await userById.loadMany(userIds);
    const byUser = new Map(
      users.flatMap((user) =>
        user && !(user instanceof Error) ? [[user._id.toString(), user] as const] : [],
      ),
    );
    return groupBy(ids, participations, (item) => item.session.toString()).map((items) =>
      items.flatMap((item) => byUser.get(item.user.toString()) ?? []),
    );
  });

  const joinedBySession = new DataLoader<string, boolean>(async (ids) => {
    const userId = currentUserId();
    if (!userId) {
      return ids.map(() => false);
    }
    const rows = await ParticipationModel.find({ user: userId, session: { $in: ids } }).select(
      'session',
    );
    const joined = new Set(rows.map((row) => row.session.toString()));
    return ids.map((id) => joined.has(id));
  });

  const averageRatingByGame = new DataLoader<string, number | null>(async (ids) => {
    const rows = await ReviewModel.aggregate<{ _id: Types.ObjectId; average: number }>([
      { $match: { game: { $in: oids(ids) } } },
      { $group: { _id: '$game', average: { $avg: '$rating' } } },
    ]);
    const averages = new Map(
      rows.map((row) => [row._id.toString(), Math.round(row.average * 100) / 100]),
    );
    return ids.map((id) => averages.get(id) ?? null);
  });

  const reviewsByGame = new DataLoader<string, ReviewDoc[]>(async (ids) =>
    groupBy(ids, await ReviewModel.find({ game: { $in: ids } }).sort({ createdAt: -1 }), (review) =>
      review.game.toString(),
    ),
  );
  const reviewsByAuthor = new DataLoader<string, ReviewDoc[]>(async (ids) =>
    groupBy(
      ids,
      await ReviewModel.find({ author: { $in: ids } }).sort({ createdAt: -1 }),
      (review) => review.author.toString(),
    ),
  );
  const preferencesByUser = new DataLoader<string, PreferenceDoc[]>(async (ids) =>
    groupBy(ids, await PreferenceModel.find({ user: { $in: ids } }), (preference) =>
      preference.user.toString(),
    ),
  );
  const organizedSessionsByUser = new DataLoader<string, GameSessionDoc[]>(async (ids) =>
    groupBy(
      ids,
      await GameSessionModel.find({ organizer: { $in: ids } }).sort({ startsAt: 1 }),
      (session) => session.organizer.toString(),
    ),
  );
  const joinedSessionsByUser = new DataLoader<string, GameSessionDoc[]>(async (ids) => {
    const participations = await ParticipationModel.find({ user: { $in: ids } });
    const sessionIds = [...new Set(participations.map((item) => item.session.toString()))];
    const sessions = await GameSessionModel.find({ _id: { $in: sessionIds } }).sort({
      startsAt: 1,
    });
    const order = new Map(sessions.map((session, index) => [session._id.toString(), index]));
    return groupBy(ids, participations, (item) => item.user.toString()).map((items) =>
      items
        .map((item) => sessions[order.get(item.session.toString()) ?? -1])
        .flatMap((session) => (session ? [session] : []))
        .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime()),
    );
  });

  return {
    userById,
    gameById,
    genreById,
    sessionById,
    participantCountBySession,
    participantsBySession,
    joinedBySession,
    averageRatingByGame,
    reviewsByGame,
    reviewsByAuthor,
    preferencesByUser,
    organizedSessionsByUser,
    joinedSessionsByUser,
  };
}

export type Loaders = ReturnType<typeof createLoaders>;
