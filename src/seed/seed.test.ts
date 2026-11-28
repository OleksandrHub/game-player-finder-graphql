import { afterAll, beforeAll, expect, it } from 'vitest';
import { startTestDb, stopTestDb } from '../test/db.js';
import { ParticipationModel } from '../models/index.js';
import { seedDatabase } from './seedData.js';

beforeAll(startTestDb, 120_000);
afterAll(stopTestDb);

it('заповнює всі сім колекцій узгоджено і повторно запускається', async () => {
  const first = await seedDatabase();
  const second = await seedDatabase();
  expect(second).toEqual(first);
  expect(first.genres).toBeGreaterThan(0);
  expect(first.participations).toBe(35);
  expect(await ParticipationModel.countDocuments()).toBe(35);
});
