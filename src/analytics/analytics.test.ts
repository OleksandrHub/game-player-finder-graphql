import type { Types } from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  GameModel,
  GameSessionModel,
  GenreModel,
  ParticipationModel,
  PreferenceModel,
  ReviewModel,
  UserModel,
} from '../models/index.js';
import { createServer } from '../server.js';
import { execute } from '../test/api.js';
import { clearTestDb, startTestDb, stopTestDb } from '../test/db.js';
import { genrePopularity, popularGames, sessionsByWeekday, topRatedGames } from './analytics.js';

const server = createServer();

beforeAll(async () => {
  await startTestDb();
  await server.start();
}, 120_000);
afterAll(async () => {
  await server.stop();
  await stopTestDb();
});
beforeEach(clearTestDb);

async function createUser(nickname: string) {
  const user = new UserModel({ nickname, email: `${nickname}@example.com` });
  user.set('password', 'password123');
  return user.save();
}

async function createDataset() {
  const a = await createUser('player-a');
  const b = await createUser('player-b');
  const c = await createUser('player-c');
  const genreX = await GenreModel.create({ name: 'Жанр X' });
  const genreY = await GenreModel.create({ name: 'Жанр Y' });
  const make = (title: string, genres: Types.ObjectId[]) =>
    GameModel.create({ title, type: 'BOARD', genres, minPlayers: 2, maxPlayers: 6 });
  const g1 = await make('G1', [genreX._id]);
  const g2 = await make('G2', [genreX._id, genreY._id]);
  const g3 = await make('G3', [genreY._id]);
  const likes: [typeof a, typeof g1, number][] = [
    [a, g1, 5],
    [a, g2, 3],
    [b, g1, 3],
    [c, g1, 4],
    [c, g3, 2],
  ];
  for (const [user, game, interestLevel] of likes) {
    await PreferenceModel.create({ user: user._id, game: game._id, interestLevel });
  }
  const session = (title: string, startsAt: string) =>
    GameSessionModel.create({
      title,
      game: g1._id,
      organizer: a._id,
      format: 'ONLINE',
      startsAt: new Date(startsAt),
      maxPlayers: 4,
    });
  const monday1 = await session('Пн 1', '2026-12-07T12:00:00Z');
  await session('Пн 2', '2026-12-07T15:00:00Z');
  const wednesday = await session('Ср', '2026-12-09T12:00:00Z');
  await ParticipationModel.create({ session: monday1._id, user: a._id });
  await ParticipationModel.create({ session: monday1._id, user: b._id });
  await ParticipationModel.create({ session: wednesday._id, user: c._id });
  await ReviewModel.create({ author: a._id, game: g1._id, rating: 5 });
  await ReviewModel.create({ author: b._id, game: g1._id, rating: 4 });
  await ReviewModel.create({ author: a._id, game: g2._id, rating: 5 });
  return { g1, g2, g3, genreX, genreY };
}

describe('аналітичні агрегації', () => {
  it('рахує популярність ігор', async () => {
    const { g1, g2, g3 } = await createDataset();
    expect(await popularGames(10)).toEqual([
      { gameId: g1._id.toString(), fans: 3, averageInterest: 4 },
      { gameId: g2._id.toString(), fans: 1, averageInterest: 3 },
      { gameId: g3._id.toString(), fans: 1, averageInterest: 2 },
    ]);
    expect(await popularGames(1)).toHaveLength(1);
  });

  it('групує вподобання за жанрами через зв’язок з іграми', async () => {
    const { genreX, genreY } = await createDataset();
    expect(await genrePopularity()).toEqual([
      {
        genreId: genreX._id.toString(),
        gamesCount: 2,
        preferencesCount: 4,
        averageInterest: 3.75,
      },
      {
        genreId: genreY._id.toString(),
        gamesCount: 2,
        preferencesCount: 2,
        averageInterest: 2.5,
      },
    ]);
  });

  it('рахує сесії та середню кількість учасників за днями тижня', async () => {
    await createDataset();
    const rows = await sessionsByWeekday();
    expect(rows).toHaveLength(7);
    expect(rows[0]).toEqual({ weekday: 1, sessionsCount: 2, averageParticipants: 1 });
    expect(rows[2]).toEqual({ weekday: 3, sessionsCount: 1, averageParticipants: 1 });
    expect(rows.filter((row) => row.sessionsCount === 0)).toHaveLength(5);
  });

  it('впорядковує ігри за оцінкою та враховує мінімум відгуків', async () => {
    const { g1, g2 } = await createDataset();
    expect(await topRatedGames(1, 10)).toEqual([
      { gameId: g2._id.toString(), averageRating: 5, reviewsCount: 1 },
      { gameId: g1._id.toString(), averageRating: 4.5, reviewsCount: 2 },
    ]);
    expect(await topRatedGames(2, 10)).toEqual([
      { gameId: g1._id.toString(), averageRating: 4.5, reviewsCount: 2 },
    ]);
  });
});

describe('GraphQL аналітика', () => {
  it('доступна без автентифікації й повертає вкладені об’єкти', async () => {
    await createDataset();
    const result = await execute(
      server,
      `query {
        popularGames(limit: 2) { fans averageInterest game { title } }
        genrePopularity { preferencesCount genre { name } }
        sessionsByWeekday { weekday sessionsCount averageParticipants }
        topRatedGames(minReviews: 2) { averageRating reviewsCount game { title } }
      }`,
    );
    expect(result.errors).toBeUndefined();
    expect(result.data!.popularGames[0]).toMatchObject({ fans: 3, game: { title: 'G1' } });
    expect(result.data!.genrePopularity[0]).toMatchObject({ genre: { name: 'Жанр X' } });
    expect(result.data!.sessionsByWeekday).toHaveLength(7);
    expect(result.data!.topRatedGames).toEqual([
      { averageRating: 4.5, reviewsCount: 2, game: { title: 'G1' } },
    ]);
  });

  it('відхиляє некоректний limit', async () => {
    const result = await execute(server, `query { popularGames(limit: 0) { fans } }`);
    expect(result.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });
});
