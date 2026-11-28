import { afterAll, beforeAll, expect, it } from 'vitest';
import { seedDatabase } from '../seed/seedData.js';
import { createServer } from '../server.js';
import { startTestDb, stopTestDb } from '../test/db.js';
import { runControlExample } from './controlExample.js';

const server = createServer();

beforeAll(async () => {
  await startTestDb();
  await server.start();
}, 120_000);
afterAll(async () => {
  await server.stop();
  await stopTestDb();
});

it('контрольний приклад: від реєстрації до рекомендацій і приєднання', async () => {
  await seedDatabase();
  const result = await runControlExample(server);

  expect(result.similarPlayers.map((item) => item.user.nickname)).toEqual([
    'andrii',
    'oleksandr',
    'marta',
    'olena',
  ]);
  expect(result.similarPlayers.map((item) => item.score)).toEqual([0.8127, 0.7246, 0.593, 0.196]);
  expect(result.similarPlayers[0]!.sharedGames.map((game) => game.title).sort()).toEqual([
    'Catan',
    'Gloomhaven',
    'Pandemic',
  ]);

  expect(result.recommended.map((item) => item.session.title)).toEqual([
    'Вечір Катану',
    'Gloomhaven: нова кампанія',
    'Pandemic онлайн',
  ]);
  expect(result.recommended.map((item) => item.score)).toEqual([0.913, 0.633, 0.5796]);

  expect(result.joined).toEqual({
    title: 'Вечір Катану',
    participantsCount: 4,
    spotsLeft: 0,
    joined: true,
  });
  expect(result.recommendedAfterJoin.map((item) => item.session.title)).toEqual([
    'Gloomhaven: нова кампанія',
    'Pandemic онлайн',
  ]);
  expect(
    result.popularGames.map((item) => [item.game.title, item.fans, item.averageInterest]),
  ).toEqual([
    ['Catan', 4, 4.75],
    ['Pandemic', 4, 4.2],
    ['Ticket to Ride', 3, 4.33],
  ]);
}, 60_000);
