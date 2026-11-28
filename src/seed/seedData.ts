import {
  GameModel,
  GameSessionModel,
  GenreModel,
  ParticipationModel,
  PreferenceModel,
  ReviewModel,
  UserModel,
} from '../models/index.js';
import type { Types } from 'mongoose';

export const SEED_PASSWORD = 'password123';

export const gameSeeds = [
  {
    title: 'Catan',
    type: 'BOARD',
    genres: ['стратегія', 'торгівля'],
    minPlayers: 3,
    maxPlayers: 4,
    complexity: 2.3,
  },
  {
    title: 'Carcassonne',
    type: 'BOARD',
    genres: ['стратегія', 'тайли'],
    minPlayers: 2,
    maxPlayers: 5,
    complexity: 1.9,
  },
  {
    title: 'Pandemic',
    type: 'BOARD',
    genres: ['кооператив', 'стратегія'],
    minPlayers: 2,
    maxPlayers: 4,
    complexity: 2.4,
  },
  {
    title: 'Ticket to Ride',
    type: 'BOARD',
    genres: ['родинна', 'стратегія'],
    minPlayers: 2,
    maxPlayers: 5,
    complexity: 1.8,
  },
  {
    title: 'Codenames',
    type: 'BOARD',
    genres: ['вечіркова', 'слова'],
    minPlayers: 4,
    maxPlayers: 8,
    complexity: 1.3,
  },
  {
    title: 'Gloomhaven',
    type: 'BOARD',
    genres: ['кооператив', 'RPG'],
    minPlayers: 1,
    maxPlayers: 4,
    complexity: 3.9,
  },
  {
    title: 'Dota 2',
    type: 'VIDEO',
    genres: ['MOBA', 'командна'],
    minPlayers: 2,
    maxPlayers: 10,
    platform: 'PC',
  },
  {
    title: 'Counter-Strike 2',
    type: 'VIDEO',
    genres: ['шутер', 'командна'],
    minPlayers: 2,
    maxPlayers: 10,
    platform: 'PC',
  },
  {
    title: 'Minecraft',
    type: 'VIDEO',
    genres: ['пісочниця', 'кооператив'],
    minPlayers: 1,
    maxPlayers: 8,
    platform: 'PC/Console',
  },
  {
    title: 'Rocket League',
    type: 'VIDEO',
    genres: ['спорт', 'командна'],
    minPlayers: 2,
    maxPlayers: 8,
    platform: 'PC/Console',
  },
  {
    title: 'Among Us',
    type: 'VIDEO',
    genres: ['вечіркова', 'соціальна дедукція'],
    minPlayers: 4,
    maxPlayers: 15,
    platform: 'PC/Mobile',
  },
  {
    title: 'Helldivers 2',
    type: 'VIDEO',
    genres: ['шутер', 'кооператив'],
    minPlayers: 1,
    maxPlayers: 4,
    platform: 'PC/PlayStation',
  },
];

export const userSeeds = [
  { nickname: 'oleksandr', city: 'Тернопіль', languages: ['uk', 'en'] },
  { nickname: 'marta', city: 'Тернопіль', languages: ['uk'] },
  { nickname: 'taras', city: 'Львів', languages: ['uk', 'en'] },
  { nickname: 'iryna', city: 'Київ', languages: ['uk', 'en'] },
  { nickname: 'andrii', city: 'Тернопіль', languages: ['uk'] },
  { nickname: 'sofiia', city: 'Львів', languages: ['uk', 'en'] },
  { nickname: 'bohdan', city: 'Одеса', languages: ['uk'] },
  { nickname: 'olena', city: 'Київ', languages: ['uk', 'en'] },
];

const interestSeeds: Record<string, Record<string, number>> = {
  oleksandr: {
    Catan: 5,
    Pandemic: 4,
    Gloomhaven: 4,
    'Dota 2': 5,
    'Helldivers 2': 4,
    'Counter-Strike 2': 3,
  },
  marta: { Catan: 4, Carcassonne: 5, Pandemic: 5, 'Ticket to Ride': 4, Codenames: 3 },
  taras: {
    'Dota 2': 5,
    'Counter-Strike 2': 5,
    'Rocket League': 3,
    'Among Us': 2,
    'Helldivers 2': 3,
  },
  iryna: { Codenames: 5, 'Among Us': 4, 'Ticket to Ride': 4, Carcassonne: 3, Minecraft: 3 },
  andrii: { Catan: 5, Pandemic: 5, Gloomhaven: 5, 'Helldivers 2': 5, 'Dota 2': 3 },
  sofiia: { Minecraft: 5, 'Among Us': 5, 'Rocket League': 4, Codenames: 4 },
  bohdan: { 'Counter-Strike 2': 5, 'Dota 2': 4, 'Rocket League': 5, 'Helldivers 2': 3 },
  olena: { Carcassonne: 5, 'Ticket to Ride': 5, Pandemic: 3, Codenames: 4 },
};

function at(daysFromNow: number, hour: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hour, 0, 0, 0);
  return date;
}

const sessionSeeds = [
  {
    title: 'Вечір Катану',
    game: 'Catan',
    organizer: 'marta',
    format: 'OFFLINE',
    city: 'Тернопіль',
    startsAt: at(3, 18),
    maxPlayers: 4,
    players: ['oleksandr', 'andrii'],
  },
  {
    title: 'Рейтингові катки в Dota 2',
    game: 'Dota 2',
    organizer: 'taras',
    format: 'ONLINE',
    startsAt: at(1, 20),
    maxPlayers: 10,
    players: ['bohdan', 'oleksandr', 'andrii'],
  },
  {
    title: 'Кооператив у Helldivers 2',
    game: 'Helldivers 2',
    organizer: 'andrii',
    format: 'ONLINE',
    startsAt: at(2, 21),
    maxPlayers: 4,
    players: ['oleksandr', 'taras'],
  },
  {
    title: 'Codenames для компанії',
    game: 'Codenames',
    organizer: 'iryna',
    format: 'OFFLINE',
    city: 'Київ',
    startsAt: at(5, 17),
    maxPlayers: 6,
    players: ['olena', 'sofiia'],
  },
  {
    title: 'Gloomhaven: нова кампанія',
    game: 'Gloomhaven',
    organizer: 'oleksandr',
    format: 'OFFLINE',
    city: 'Тернопіль',
    startsAt: at(7, 16),
    maxPlayers: 4,
    players: ['andrii', 'marta'],
  },
  {
    title: 'Вечір Каркасона',
    game: 'Carcassonne',
    organizer: 'andrii',
    format: 'OFFLINE',
    city: 'Тернопіль',
    startsAt: at(4, 19),
    maxPlayers: 4,
    players: ['olena'],
  },
  {
    title: 'Pandemic онлайн',
    game: 'Pandemic',
    organizer: 'iryna',
    format: 'ONLINE',
    startsAt: at(6, 20),
    maxPlayers: 5,
    players: ['olena', 'sofiia'],
  },
  {
    title: 'Контр-Страйк: команда',
    game: 'Counter-Strike 2',
    organizer: 'bohdan',
    format: 'ONLINE',
    startsAt: at(4, 21),
    maxPlayers: 6,
    players: ['taras'],
  },
  {
    title: 'Ticket to Ride у Києві',
    game: 'Ticket to Ride',
    organizer: 'olena',
    format: 'OFFLINE',
    city: 'Київ',
    startsAt: at(8, 18),
    maxPlayers: 5,
    players: ['iryna'],
  },
  {
    title: 'Каркасон у кав’ярні',
    game: 'Carcassonne',
    organizer: 'andrii',
    format: 'OFFLINE',
    city: 'Тернопіль',
    startsAt: at(-4, 18),
    maxPlayers: 5,
    players: ['oleksandr', 'marta'],
  },
  {
    title: 'Codenames на день народження',
    game: 'Codenames',
    organizer: 'iryna',
    format: 'OFFLINE',
    city: 'Київ',
    startsAt: at(-9, 19),
    maxPlayers: 8,
    players: ['olena', 'sofiia', 'oleksandr'],
  },
  {
    title: 'Нічний Helldivers 2',
    game: 'Helldivers 2',
    organizer: 'bohdan',
    format: 'ONLINE',
    startsAt: at(-2, 22),
    maxPlayers: 4,
    players: ['oleksandr', 'taras'],
  },
] as const;

const reviewSeeds: {
  author: string;
  game: string;
  session?: string;
  rating: number;
  text?: string;
}[] = [
  { author: 'marta', game: 'Catan', rating: 5, text: 'Класика, яка не набридає.' },
  {
    author: 'andrii',
    game: 'Gloomhaven',
    rating: 5,
    text: 'Найглибша кампанія з усіх, що пробував.',
  },
  { author: 'taras', game: 'Dota 2', rating: 4, text: 'Складна, але затягує.' },
  { author: 'iryna', game: 'Codenames', rating: 5, text: 'Ідеально для компанії з шести людей.' },
  { author: 'olena', game: 'Ticket to Ride', rating: 4 },
  { author: 'sofiia', game: 'Among Us', rating: 4, text: 'Весело з друзями в голосовому чаті.' },
  {
    author: 'andrii',
    game: 'Carcassonne',
    session: 'Каркасон у кав’ярні',
    rating: 5,
    text: 'Затишний вечір, плитки складалися ідеально.',
  },
  {
    author: 'marta',
    game: 'Carcassonne',
    session: 'Каркасон у кав’ярні',
    rating: 4,
    text: 'Хотілося ще одну партію.',
  },
  {
    author: 'iryna',
    game: 'Codenames',
    session: 'Codenames на день народження',
    rating: 5,
    text: 'Сміялися весь вечір.',
  },
  {
    author: 'taras',
    game: 'Helldivers 2',
    session: 'Нічний Helldivers 2',
    rating: 4,
    text: 'Гарна командна гра, хоча сервери трохи лагали.',
  },
];

function resolve<T>(map: Map<string, T>, key: string): T {
  const value = map.get(key);
  if (value === undefined) {
    throw new Error(`Seed: не знайдено «${key}»`);
  }
  return value;
}

export interface SeedSummary {
  genres: number;
  games: number;
  users: number;
  preferences: number;
  sessions: number;
  participations: number;
  reviews: number;
}

export async function seedDatabase(): Promise<SeedSummary> {
  await Promise.all([
    ReviewModel.deleteMany({}),
    ParticipationModel.deleteMany({}),
    GameSessionModel.deleteMany({}),
    PreferenceModel.deleteMany({}),
    GameModel.deleteMany({}),
    GenreModel.deleteMany({}),
    UserModel.deleteMany({}),
  ]);
  await Promise.all([
    GenreModel.init(),
    GameModel.init(),
    UserModel.init(),
    PreferenceModel.init(),
    ParticipationModel.init(),
  ]);

  const genreNames = [...new Set(gameSeeds.flatMap((game) => game.genres))];
  const genreDocs = await GenreModel.insertMany(genreNames.map((name) => ({ name })));
  const genreId = new Map<string, Types.ObjectId>(genreDocs.map((doc) => [doc.name, doc._id]));

  const gameDocs = await GameModel.insertMany(
    gameSeeds.map(({ genres, ...rest }) => ({
      ...rest,
      genres: genres.map((name) => resolve(genreId, name)),
    })),
  );
  const gameId = new Map<string, Types.ObjectId>(gameDocs.map((doc) => [doc.title, doc._id]));

  const userId = new Map<string, Types.ObjectId>();
  for (const seed of userSeeds) {
    const user = new UserModel({ ...seed, email: `${seed.nickname}@example.com` });
    user.set('password', SEED_PASSWORD);
    await user.save();
    userId.set(seed.nickname, user._id);
  }

  const preferenceDocs = Object.entries(interestSeeds).flatMap(([nickname, byGame]) =>
    Object.entries(byGame).map(([title, interestLevel]) => ({
      user: resolve(userId, nickname),
      game: resolve(gameId, title),
      interestLevel,
    })),
  );
  await PreferenceModel.insertMany(preferenceDocs);

  let participations = 0;
  const sessionId = new Map<string, Types.ObjectId>();
  for (const { game, organizer, players, ...rest } of sessionSeeds) {
    const session = await GameSessionModel.create({
      ...rest,
      game: resolve(gameId, game),
      organizer: resolve(userId, organizer),
    });
    sessionId.set(rest.title, session._id);
    for (const nickname of [organizer, ...players]) {
      await ParticipationModel.create({ session: session._id, user: resolve(userId, nickname) });
      participations += 1;
    }
  }

  for (const { author, game, session, ...rest } of reviewSeeds) {
    await ReviewModel.create({
      ...rest,
      author: resolve(userId, author),
      game: resolve(gameId, game),
      session: session ? resolve(sessionId, session) : undefined,
    });
  }

  return {
    genres: genreDocs.length,
    games: gameDocs.length,
    users: userId.size,
    preferences: preferenceDocs.length,
    sessions: sessionSeeds.length,
    participations,
    reviews: reviewSeeds.length,
  };
}
