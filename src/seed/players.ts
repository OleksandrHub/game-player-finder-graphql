import { parseArgs } from 'node:util';
import mongoose, { type Types } from 'mongoose';
import { runImport } from '../etl/importService.js';
import { GameModel, GenreModel, UserModel } from '../models/index.js';
import { SEED_PASSWORD } from './seedData.js';

// #region data
const FIRST_NAMES = [
  'dmytro',
  'oksana',
  'yurii',
  'kateryna',
  'maksym',
  'anna',
  'vasyl',
  'nataliia',
  'roman',
  'yuliia',
  'serhii',
  'tetiana',
  'ivan',
  'khrystyna',
  'pavlo',
  'viktoriia',
  'denys',
  'mariia',
  'artem',
  'daryna',
  'mykola',
  'alina',
  'volodymyr',
  'sofiia',
  'ostap',
  'zoriana',
  'vlad',
  'iryna',
  'nazar',
  'solomiia',
];
const CITIES = [
  'Тернопіль',
  'Львів',
  'Київ',
  'Одеса',
  'Харків',
  'Дніпро',
  'Івано-Франківськ',
  'Луцьк',
  'Рівне',
  'Вінниця',
  'Чернівці',
  'Ужгород',
  'Хмельницький',
  'Житомир',
  'Полтава',
];
const EXTRA_LANGUAGES: [string, number][] = [
  ['en', 0.45],
  ['pl', 0.12],
  ['de', 0.06],
];
// #endregion

// #region random
function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(random: () => number, items: readonly T[]): T {
  return items[Math.floor(random() * items.length)] as T;
}

function between(random: () => number, min: number, max: number): number {
  return min + Math.floor(random() * (max - min + 1));
}
// #endregion

// #region generation
interface CatalogGame {
  title: string;
  genres: string[];
}

function preferencesCsv(random: () => number, catalog: CatalogGame[], genres: string[]): string {
  const favorite = pick(random, genres);
  const liked = catalog.filter((game) => game.genres.includes(favorite));
  const others = catalog.filter((game) => !game.genres.includes(favorite));
  const chosen = new Map<string, number>();
  const likedCount = Math.min(liked.length, between(random, 2, 4));
  while (chosen.size < likedCount) chosen.set(pick(random, liked).title, between(random, 3, 5));
  const total = Math.min(catalog.length, likedCount + between(random, 1, 3));
  while (chosen.size < total && others.length > 0) {
    const title = pick(random, others).title;
    if (!chosen.has(title)) chosen.set(title, between(random, 1, 4));
  }
  const rows = [...chosen].map(([title, level]) => `"${title}",${level}`);
  if (random() < 0.1)
    rows.push(random() < 0.5 ? '"Unknown Quest",4' : `"${pick(random, catalog).title}",7`);
  return ['game,interestLevel', ...rows].join('\n');
}

async function ensureUser(
  nickname: string,
  city: string,
  languages: string[],
): Promise<Types.ObjectId> {
  const existing = await UserModel.findOne({ nickname });
  if (existing) return existing._id;
  const user = new UserModel({ nickname, email: `${nickname}@example.com`, city, languages });
  user.set('password', SEED_PASSWORD);
  await user.save();
  return user._id;
}
// #endregion

const { values } = parseArgs({
  options: {
    count: { type: 'string', default: '100' },
    seed: { type: 'string', default: '2026' },
  },
});
const count = Number(values.count);
if (!Number.isInteger(count) || count < 1 || count > 1000) {
  console.error('Використання: pnpm seed:players [--count <1..1000>] [--seed <число>]');
  process.exit(1);
}

const mongoUri = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/game_player_finder';
await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
try {
  const genreDocs = await GenreModel.find().lean();
  const genreName = new Map(genreDocs.map((doc) => [doc._id.toString(), doc.name]));
  const catalog: CatalogGame[] = (await GameModel.find().lean()).map((game) => ({
    title: game.title,
    genres: game.genres.map((id) => genreName.get(id.toString()) ?? ''),
  }));
  if (catalog.length === 0) throw new Error('Каталог порожній: спочатку виконайте pnpm seed');
  const genres = [...new Set(catalog.flatMap((game) => game.genres))].filter(Boolean);

  const random = createRandom(Number(values.seed));
  const totals = { users: 0, created: 0, updated: 0, skipped: 0, issues: 0 };
  for (let index = 1; index <= count; index += 1) {
    const nickname = `${pick(random, FIRST_NAMES)}${String(index).padStart(3, '0')}`;
    const languages = [
      'uk',
      ...EXTRA_LANGUAGES.filter(([, chance]) => random() < chance).map(([code]) => code),
    ];
    const userId = await ensureUser(nickname, pick(random, CITIES), languages);
    const report = await runImport({
      entity: 'PREFERENCES',
      format: 'CSV',
      content: preferencesCsv(random, catalog, genres),
      dryRun: false,
      userId,
    });
    totals.users += 1;
    totals.created += report.created;
    totals.updated += report.updated;
    totals.skipped += report.skipped;
    totals.issues += report.issues.length;
  }
  console.log('Гравців додано через імпорт уподобань:', totals);
  console.log(`Вхід: <нік>@example.com, пароль «${SEED_PASSWORD}»`);
} finally {
  await mongoose.disconnect();
}
