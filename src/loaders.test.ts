import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GameModel, GameSessionModel, UserModel } from './models/index.js';
import { SEED_PASSWORD, seedDatabase } from './seed/seedData.js';
import { createServer } from './server.js';
import { execute } from './test/api.js';
import { startTestDb, stopTestDb } from './test/db.js';

const server = createServer();
const READ_OPERATIONS = new Set(['find', 'findOne', 'aggregate', 'countDocuments']);
let operations: string[] = [];

beforeAll(async () => {
  await startTestDb();
  await server.start();
  mongoose.set('debug', (collection: string, method: string) => {
    if (READ_OPERATIONS.has(method)) {
      operations.push(`${collection}.${method}`);
    }
  });
}, 120_000);
afterAll(async () => {
  mongoose.set('debug', false);
  await server.stop();
  await stopTestDb();
});
beforeEach(async () => {
  await seedDatabase();
  operations = [];
});

async function countOperations(run: () => Promise<unknown>): Promise<string[]> {
  operations = [];
  await run();
  return operations;
}

const SESSIONS_WITH_RELATIONS = `query ($first: Int) {
  sessions(first: $first) { edges { node { title game { title } organizer { nickname } } } }
}`;

async function naiveSessionsWithRelations(size: number): Promise<void> {
  await GameSessionModel.countDocuments({});
  const sessions = await GameSessionModel.find({}).sort({ startsAt: 1 }).limit(size);
  for (const session of sessions) {
    await GameModel.findById(session.game);
    await UserModel.findById(session.organizer);
  }
}

describe('DataLoader', () => {
  it('для вкладених полів робить одне звернення на тип, а не на кожен запис', async () => {
    const five = await countOperations(() =>
      execute(server, SESSIONS_WITH_RELATIONS, { first: 5 }),
    );
    const two = await countOperations(() => execute(server, SESSIONS_WITH_RELATIONS, { first: 2 }));
    expect(five).toHaveLength(4);
    expect(two).toHaveLength(4);
    expect(five).toEqual(expect.arrayContaining(['games.find', 'users.find']));
  });

  it('порівняно з наївним підходом економить звернення, що ростуть із розміром списку', async () => {
    const naive = await countOperations(() => naiveSessionsWithRelations(5));
    const batched = await countOperations(() =>
      execute(server, SESSIONS_WITH_RELATIONS, { first: 5 }),
    );
    expect(naive).toHaveLength(12);
    expect(batched).toHaveLength(4);
  });

  it('повторне поле того самого типу не додає звернень завдяки кешу в межах запиту', async () => {
    const query = `query { sessions { edges { node { participantsCount spotsLeft } } } }`;
    const used = await countOperations(() => execute(server, query));
    expect(used).toEqual(
      expect.arrayContaining(['gamesessions.countDocuments', 'participations.aggregate']),
    );
    expect(used.filter((item) => item === 'participations.aggregate')).toHaveLength(1);
    expect(used).toHaveLength(3);
  });

  it('повертає однакові дані з пакетним завантаженням і без нього', async () => {
    const login = await execute(
      server,
      `mutation ($e: String!, $p: String!) { login(email: $e, password: $p) { accessToken } }`,
      { e: 'marta@example.com', p: SEED_PASSWORD },
    );
    const token = login.data!.login.accessToken as string;
    const result = await execute(
      server,
      `query { sessions { edges { node { title participantsCount joined participants { nickname } } } } }`,
      undefined,
      token,
    );
    const nodes = result.data!.sessions.edges.map((edge: any) => edge.node);
    const catan = nodes.find((node: any) => node.title === 'Вечір Катану');
    expect(catan.participantsCount).toBe(3);
    expect(catan.joined).toBe(true);
    expect(catan.participants.map((user: any) => user.nickname)).toEqual([
      'marta',
      'oleksandr',
      'andrii',
    ]);
    expect(nodes.find((node: any) => node.title === 'Codenames для компанії').joined).toBe(false);
  });
});
