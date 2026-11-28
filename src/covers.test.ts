import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createContext } from './context.js';
import { coverSlug, syncCovers } from './covers.js';
import { createHttpServer } from './http.js';
import { GameModel } from './models/index.js';
import { createServer } from './server.js';
import { clearTestDb, startTestDb, stopTestDb } from './test/db.js';

let dir: string;

beforeAll(async () => {
  await startTestDb();
  dir = await mkdtemp(path.join(os.tmpdir(), 'covers-'));
  await writeFile(path.join(dir, 'catan.jpg'), 'jpeg-bytes');
  await writeFile(path.join(dir, 'Counter-Strike 2.png'), 'png-bytes');
  await writeFile(path.join(dir, 'notes.txt'), 'ignored');
}, 120_000);
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
  await stopTestDb();
});
beforeEach(clearTestDb);

const game = (title: string) =>
  GameModel.create({ title, type: 'BOARD', genres: [], minPlayers: 2, maxPlayers: 4 });

describe('обкладинки ігор', () => {
  it('будує однаковий ключ для назви гри й назви файлу', () => {
    expect(coverSlug('Ticket to Ride')).toBe('ticket-to-ride');
    expect(coverSlug('Counter-Strike 2')).toBe('counter-strike-2');
    expect(coverSlug('Вечір Катану!')).toBe('вечір-катану');
  });

  it('прив’язує файли до ігор за назвою і знімає зниклі', async () => {
    await game('Catan');
    await game('Counter-Strike 2');
    await GameModel.create({
      title: 'Azul',
      type: 'BOARD',
      genres: [],
      minPlayers: 2,
      maxPlayers: 4,
      cover: 'azul.jpg',
    });
    expect(await syncCovers(dir)).toBe(2);
    const covers = Object.fromEntries(
      (await GameModel.find()).map((item) => [item.title, item.cover ?? null]),
    );
    expect(covers).toEqual({
      Catan: 'catan.jpg',
      'Counter-Strike 2': 'Counter-Strike 2.png',
      Azul: null,
    });
  });

  it('віддає файл обкладинки та GraphQL через один HTTP-сервер', async () => {
    await game('Catan');
    await syncCovers(dir);
    const apollo = createServer();
    await apollo.start();
    const http = createHttpServer(apollo, createContext, dir);
    await new Promise<void>((resolve) => http.listen(0, resolve));
    const base = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
    try {
      const image = await fetch(`${base}/covers/catan.jpg`);
      expect(image.status).toBe(200);
      expect(image.headers.get('content-type')).toBe('image/jpeg');
      expect(await image.text()).toBe('jpeg-bytes');
      expect((await fetch(`${base}/covers/..%2F..%2Fetc%2Fpasswd.jpg`)).status).toBe(404);
      expect((await fetch(`${base}/covers/notes.txt`)).status).toBe(404);
      const response = await fetch(base, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query: '{ games { edges { node { title coverUrl } } } }' }),
      });
      const result = (await response.json()) as {
        data: { games: { edges: { node: { title: string; coverUrl: string | null } }[] } };
      };
      expect(result.data.games.edges[0]!.node).toEqual({
        title: 'Catan',
        coverUrl: '/covers/catan.jpg',
      });
    } finally {
      await new Promise((resolve) => http.close(resolve));
      await apollo.stop();
    }
  });
});
