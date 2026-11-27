import { mkdir, writeFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { parseArgs } from 'node:util';
import mongoose, { Types } from 'mongoose';
import { PreferenceModel } from '../models/index.js';
import { findSimilarPlayers } from '../services/matching.js';

const GAMES_COUNT = 200;
const BATCH_SIZE = 20_000;
const REPETITIONS = 5;
const END_TO_END_MAX_USERS = 100_000;
const GAME_INDEX = 'game_1';

const { values } = parseArgs({
  options: { sizes: { type: 'string', default: '10000,100000,1000000' } },
});
const sizes = values.sizes!.split(',').map(Number);
if (sizes.some((size) => !Number.isInteger(size) || size < 1)) {
  throw new Error('--sizes має містити цілі додатні числа через кому');
}

const mongoUri =
  process.env.MONGODB_BENCH_URI ?? 'mongodb://127.0.0.1:27017/game_player_finder_bench';

interface Row {
  users: number;
  preferences: number;
  query: string;
  mode: 'без індексу' | 'з індексом';
  plan: 'COLLSCAN' | 'IXSCAN';
  docsExamined: number;
  keysExamined: number;
  returned: number;
  medianMs: number;
}

function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)]!;
}

async function generate(
  users: number,
  gameIds: Types.ObjectId[],
): Promise<{ firstUser: string; total: number }> {
  const random = createRandom(users);
  let batch: object[] = [];
  let total = 0;
  let firstUser = '';
  const flush = async () => {
    if (batch.length > 0) {
      await PreferenceModel.collection.insertMany(batch, { ordered: false });
      batch = [];
    }
  };
  for (let index = 0; index < users; index += 1) {
    const user = new Types.ObjectId();
    firstUser ||= user.toString();
    const count = 3 + Math.floor(random() * 6);
    const chosen = new Set<number>();
    while (chosen.size < count) {
      chosen.add(Math.floor(GAMES_COUNT * random() ** 2));
    }
    for (const gameIndex of chosen) {
      batch.push({
        user,
        game: gameIds[gameIndex],
        interestLevel: 1 + Math.floor(random() * 5),
      });
      total += 1;
    }
    if (batch.length >= BATCH_SIZE) {
      await flush();
    }
  }
  await flush();
  return { firstUser, total };
}

async function explainDistinct(games: Types.ObjectId[]) {
  const result = await mongoose.connection.db!.command({
    explain: {
      distinct: PreferenceModel.collection.collectionName,
      key: 'user',
      query: { game: { $in: games } },
    },
    verbosity: 'executionStats',
  });
  const stats = result.executionStats;
  return {
    plan: (JSON.stringify(result.queryPlanner.winningPlan).includes('IXSCAN')
      ? 'IXSCAN'
      : 'COLLSCAN') as Row['plan'],
    docsExamined: stats.totalDocsExamined as number,
    keysExamined: stats.totalKeysExamined as number,
    returned: stats.nReturned as number,
  };
}

async function measureQueries(
  users: number,
  preferences: number,
  mode: Row['mode'],
  scenarios: [string, Types.ObjectId[]][],
): Promise<Row[]> {
  const rows: Row[] = [];
  for (const [query, games] of scenarios) {
    const timings: number[] = [];
    for (let run = 0; run < REPETITIONS; run += 1) {
      const started = performance.now();
      await PreferenceModel.distinct('user', { game: { $in: games } });
      timings.push(performance.now() - started);
    }
    rows.push({
      users,
      preferences,
      query,
      mode,
      ...(await explainDistinct(games)),
      medianMs: Math.round(median(timings) * 10) / 10,
    });
  }
  return rows;
}

async function measureEndToEnd(
  users: number,
  preferences: number,
  mode: Row['mode'],
  userId: string,
): Promise<Row> {
  const timings: number[] = [];
  let returned = 0;
  for (let run = 0; run < 3; run += 1) {
    const started = performance.now();
    returned = (await findSimilarPlayers(userId, 10)).length;
    timings.push(performance.now() - started);
  }
  return {
    users,
    preferences,
    query: 'findSimilarPlayers (повний підбір)',
    mode,
    plan: mode === 'з індексом' ? 'IXSCAN' : 'COLLSCAN',
    docsExamined: 0,
    keysExamined: 0,
    returned,
    medianMs: Math.round(median(timings) * 10) / 10,
  };
}

await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
const gameIds = Array.from({ length: GAMES_COUNT }, () => new Types.ObjectId());
const results: Row[] = [];
const indexBuild: { users: number; milliseconds: number }[] = [];

for (const users of sizes) {
  console.log(`\n== ${users} користувачів ==`);
  await mongoose.connection.dropDatabase();
  await PreferenceModel.init();
  await PreferenceModel.collection.dropIndex(GAME_INDEX);
  const generationStarted = performance.now();
  const { firstUser, total } = await generate(users, gameIds);
  console.log(
    `Згенеровано ${total} уподобань за ${Math.round((performance.now() - generationStarted) / 1000)} с`,
  );
  const scenarios: [string, Types.ObjectId[]][] = [
    ['рідкісна гра', [gameIds[GAMES_COUNT - 1]!]],
    ['популярна гра', [gameIds[0]!]],
    ['п’ять різних ігор', [gameIds[1]!, gameIds[20]!, gameIds[60]!, gameIds[120]!, gameIds[199]!]],
  ];
  results.push(...(await measureQueries(users, total, 'без індексу', scenarios)));
  if (users <= END_TO_END_MAX_USERS) {
    results.push(await measureEndToEnd(users, total, 'без індексу', firstUser));
  }
  const built = performance.now();
  await PreferenceModel.collection.createIndex({ game: 1 }, { name: GAME_INDEX });
  indexBuild.push({ users, milliseconds: Math.round(performance.now() - built) });
  results.push(...(await measureQueries(users, total, 'з індексом', scenarios)));
  if (users <= END_TO_END_MAX_USERS) {
    results.push(await measureEndToEnd(users, total, 'з індексом', firstUser));
  }
}

console.table(
  results.map((row) => ({
    користувачів: row.users,
    запит: row.query,
    режим: row.mode,
    план: row.plan,
    'документів переглянуто': row.docsExamined,
    'ключів переглянуто': row.keysExamined,
    повернуто: row.returned,
    'медіана, мс': row.medianMs,
  })),
);
console.log('Час побудови індексу game_1, мс:', indexBuild);

await mkdir('docs', { recursive: true });
await writeFile('docs/benchmark-results.json', JSON.stringify({ results, indexBuild }, null, 2));
console.log('Результати збережено у docs/benchmark-results.json');
await mongoose.connection.dropDatabase();
await mongoose.disconnect();
