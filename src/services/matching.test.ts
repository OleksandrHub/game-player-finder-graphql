import type { Types } from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { signAccessToken } from '../auth/tokens.js';
import {
  GameModel,
  GameSessionModel,
  ParticipationModel,
  PreferenceModel,
  UserModel,
} from '../models/index.js';
import { createServer } from '../server.js';
import { execute } from '../test/api.js';
import { clearTestDb, startTestDb, stopTestDb } from '../test/db.js';
import { findSimilarPlayers, recommendSessions } from './matching.js';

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

async function createUser(nickname: string, city?: string) {
  const user = new UserModel({ nickname, email: `${nickname}@example.com`, city });
  user.set('password', 'password123');
  return user.save();
}

async function createGame(title: string) {
  return GameModel.create({ title, type: 'BOARD', minPlayers: 2, maxPlayers: 6 });
}

async function like(
  user: { _id: Types.ObjectId },
  game: { _id: Types.ObjectId },
  interestLevel: number,
) {
  await PreferenceModel.create({ user: user._id, game: game._id, interestLevel });
}

async function createDataset() {
  const a = await createUser('player-a');
  const b = await createUser('player-b');
  const c = await createUser('player-c');
  const d = await createUser('player-d');
  const g1 = await createGame('G1');
  const g2 = await createGame('G2');
  const g3 = await createGame('G3');
  await like(a, g1, 5);
  await like(a, g2, 5);
  await like(b, g1, 5);
  await like(b, g2, 5);
  await like(b, g3, 1);
  await like(c, g1, 5);
  await like(d, g3, 5);
  return { a, b, c, d, g1, g2, g3 };
}

describe('findSimilarPlayers', () => {
  it('рахує косинусну подібність і впорядковує за спаданням', async () => {
    const { a, b, c, g1, g2 } = await createDataset();
    const result = await findSimilarPlayers(a._id.toString(), 5);
    expect(result.map((item) => item.userId)).toEqual([b._id.toString(), c._id.toString()]);
    expect(result[0]!.score).toBeCloseTo(0.9901, 4);
    expect(result[1]!.score).toBeCloseTo(0.7071, 4);
    expect(result[0]!.sharedGameIds.sort()).toEqual([g1._id.toString(), g2._id.toString()].sort());
  });

  it('не повертає гравців без спільних ігор і обмежує кількість', async () => {
    const { a, d } = await createDataset();
    const all = await findSimilarPlayers(a._id.toString(), 5);
    expect(all.map((item) => item.userId)).not.toContain(d._id.toString());
    expect(await findSimilarPlayers(a._id.toString(), 1)).toHaveLength(1);
  });

  it('повертає порожній список, якщо користувач не має вподобань', async () => {
    const { d } = await createDataset();
    await PreferenceModel.deleteMany({ user: d._id });
    expect(await findSimilarPlayers(d._id.toString())).toEqual([]);
  });
});

describe('recommendSessions', () => {
  it('враховує інтерес, місто, заповненість і участь', async () => {
    const { a, b, c, g1, g2, g3 } = await createDataset();
    await UserModel.updateOne({ _id: a._id }, { city: 'Тернопіль' });
    const user = (await UserModel.findById(a._id))!;
    const future = new Date(Date.now() + 86_400_000);
    const make = (title: string, game: { _id: Types.ObjectId }, extra: Record<string, unknown>) =>
      GameSessionModel.create({
        title,
        game: game._id,
        organizer: c._id,
        startsAt: future,
        maxPlayers: 2,
        format: 'ONLINE',
        ...extra,
      });
    const withSimilar = await make('Є схожий гравець', g1, {});
    const alone = await make('Без учасників', g2, {});
    const otherCity = await make('Інше місто', g1, { format: 'OFFLINE', city: 'Київ' });
    const noInterest = await make('Не цікава гра', g3, {});
    const full = await make('Заповнена', g2, {});
    await ParticipationModel.create({ session: withSimilar._id, user: b._id });
    await ParticipationModel.create({ session: full._id, user: b._id });
    await ParticipationModel.create({ session: full._id, user: c._id });
    const result = await recommendSessions(user, 10);
    const ids = result.map((item) => item.sessionId);
    expect(ids).toEqual([withSimilar._id.toString(), alone._id.toString()]);
    expect(result[0]!.score).toBeCloseTo(0.7 + 0.3 * 0.9901, 3);
    expect(result[1]!.score).toBeCloseTo(0.7, 4);
    expect(ids).not.toContain(otherCity._id.toString());
    expect(ids).not.toContain(noInterest._id.toString());
    expect(ids).not.toContain(full._id.toString());
  });
});

describe('GraphQL similarPlayers та recommendedSessions', () => {
  const SIMILAR = `query ($limit: Int) {
    similarPlayers(limit: $limit) { score user { nickname } sharedGames { title } }
  }`;
  const RECOMMENDED = `query { recommendedSessions { score session { title } } }`;

  it('вимагає автентифікації', async () => {
    const similar = await execute(server, SIMILAR);
    const recommended = await execute(server, RECOMMENDED);
    expect(similar.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
    expect(recommended.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });

  it('повертає схожих гравців із назвами спільних ігор', async () => {
    const { a, b } = await createDataset();
    const token = await signAccessToken(a._id.toString());
    const result = await execute(server, SIMILAR, { limit: 2 }, token);
    expect(result.errors).toBeUndefined();
    const first = result.data!.similarPlayers[0];
    expect(first.user.nickname).toBe(b.nickname);
    expect(first.score).toBeCloseTo(0.9901, 4);
    expect(first.sharedGames.map((game: { title: string }) => game.title).sort()).toEqual([
      'G1',
      'G2',
    ]);
  });

  it('відхиляє некоректний limit', async () => {
    const { a } = await createDataset();
    const token = await signAccessToken(a._id.toString());
    const result = await execute(server, SIMILAR, { limit: 0 }, token);
    expect(result.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });
});
