import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { verifyPassword } from '../auth/password.js';
import { clearTestDb, startTestDb, stopTestDb } from '../test/db.js';
import {
  GameModel,
  GameSessionModel,
  GenreModel,
  ParticipationModel,
  PreferenceModel,
  ReviewModel,
  UserModel,
} from './index.js';

beforeAll(startTestDb, 120_000);
afterAll(stopTestDb);
beforeEach(clearTestDb);

async function buildUser(fields: { nickname: string; email: string }, password: string) {
  const user = new UserModel(fields);
  user.set('password', password);
  return user.save();
}

async function createUser(nickname: string) {
  return buildUser({ nickname, email: `${nickname}@example.com` }, 'password123');
}

async function createGame(title = 'Catan') {
  const genre = await GenreModel.create({ name: `Стратегія ${title}` });
  return GameModel.create({
    title,
    type: 'BOARD',
    genres: [genre._id],
    minPlayers: 3,
    maxPlayers: 4,
  });
}

describe('User', () => {
  it('хешує пароль у pre save і не зберігає відкритий текст', async () => {
    const user = await createUser('olena');
    const stored = await UserModel.findById(user._id).select('+passwordHash');
    expect(stored?.passwordHash).not.toContain('password123');
    expect(await verifyPassword('password123', stored!.passwordHash!)).toBe(true);
    expect(await verifyPassword('wrong-password', stored!.passwordHash!)).toBe(false);
  });

  it('відхиляє короткий пароль, некоректну пошту та дубль пошти', async () => {
    await expect(buildUser({ nickname: 'ab', email: 'ab@example.com' }, 'short')).rejects.toThrow(
      /щонайменше 8/,
    );
    await expect(
      buildUser({ nickname: 'abc', email: 'not-an-email' }, 'password123'),
    ).rejects.toThrow(/електронної пошти/);
    await createUser('first');
    await expect(
      buildUser({ nickname: 'second', email: 'first@example.com' }, 'password123'),
    ).rejects.toThrow(/duplicate key/);
  });

  it('не повертає passwordHash за замовчуванням', async () => {
    const user = await createUser('olena');
    const found = await UserModel.findById(user._id);
    expect(found?.passwordHash).toBeUndefined();
  });
});

describe('Game', () => {
  it('відхиляє maxPlayers менший за minPlayers', async () => {
    await expect(
      GameModel.create({ title: 'Bad', type: 'BOARD', minPlayers: 4, maxPlayers: 2 }),
    ).rejects.toThrow(/maxPlayers/);
  });
});

describe('Preference', () => {
  it('перевіряє існування посилань і унікальність пари', async () => {
    const user = await createUser('olena');
    const game = await createGame();
    await PreferenceModel.create({ user: user._id, game: game._id, interestLevel: 5 });
    await expect(
      PreferenceModel.create({ user: user._id, game: game._id, interestLevel: 3 }),
    ).rejects.toThrow(/duplicate key/);
    await expect(
      PreferenceModel.create({ user: user._id, game: new GameModel()._id, interestLevel: 3 }),
    ).rejects.toThrow(/Гра/);
  });

  it('приймає лише цілі значення 1–5', async () => {
    const user = await createUser('olena');
    const game = await createGame();
    await expect(
      PreferenceModel.create({ user: user._id, game: game._id, interestLevel: 2.5 }),
    ).rejects.toThrow(/цілим/);
  });
});

describe('GameSession і Participation', () => {
  async function createSession(maxPlayers = 2) {
    const organizer = await createUser('organizer');
    const game = await createGame();
    return GameSessionModel.create({
      title: 'Вечір Catan',
      game: game._id,
      organizer: organizer._id,
      format: 'OFFLINE',
      city: 'Тернопіль',
      startsAt: new Date(Date.now() + 86_400_000),
      maxPlayers,
    });
  }

  it('вимагає місто для офлайн-сесії', async () => {
    const organizer = await createUser('organizer');
    const game = await createGame();
    await expect(
      GameSessionModel.create({
        title: 'Без міста',
        game: game._id,
        organizer: organizer._id,
        format: 'OFFLINE',
        startsAt: new Date(),
        maxPlayers: 3,
      }),
    ).rejects.toThrow(/місто/);
  });

  it('не допускає перевищення місткості сесії', async () => {
    const session = await createSession(2);
    const [a, b, c] = await Promise.all([createUser('a1'), createUser('b1'), createUser('c1')]);
    await ParticipationModel.create({ session: session._id, user: a._id });
    await ParticipationModel.create({ session: session._id, user: b._id });
    await expect(ParticipationModel.create({ session: session._id, user: c._id })).rejects.toThrow(
      /заповнена/,
    );
  });

  it('каскадно видаляє участі після видалення сесії', async () => {
    const session = await createSession(3);
    const user = await createUser('guest');
    await ParticipationModel.create({ session: session._id, user: user._id });
    await session.deleteOne();
    expect(await ParticipationModel.countDocuments({ session: session._id })).toBe(0);
  });
});

describe('Review', () => {
  it('відхиляє оцінку поза діапазоном і неіснуючу гру', async () => {
    const user = await createUser('olena');
    const game = await createGame();
    await expect(
      ReviewModel.create({ author: user._id, game: game._id, rating: 6 }),
    ).rejects.toThrow();
    await expect(
      ReviewModel.create({ author: user._id, game: new GameModel()._id, rating: 4 }),
    ).rejects.toThrow(/Гра/);
    const ok = await ReviewModel.create({
      author: user._id,
      game: game._id,
      rating: 4,
      text: 'Чудово',
    });
    expect(ok.rating).toBe(4);
  });
});
