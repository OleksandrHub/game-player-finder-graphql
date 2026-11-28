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
import { SEED_PASSWORD, seedDatabase } from '../seed/seedData.js';
import { createServer } from '../server.js';
import { execute } from '../test/api.js';
import { startTestDb, stopTestDb } from '../test/db.js';

const server = createServer();

beforeAll(async () => {
  await startTestDb();
  await server.start();
}, 120_000);
afterAll(async () => {
  await server.stop();
  await stopTestDb();
});
beforeEach(async () => {
  await seedDatabase();
});

async function tokenOf(nickname: string): Promise<string> {
  const result = await execute(
    server,
    `mutation ($e: String!, $p: String!) { login(email: $e, password: $p) { accessToken } }`,
    { e: `${nickname}@example.com`, p: SEED_PASSWORD },
  );
  return result.data!.login.accessToken as string;
}

async function gameId(title: string): Promise<string> {
  return (await GameModel.findOne({ title }))!._id.toString();
}

async function sessionId(title: string): Promise<string> {
  return (await GameSessionModel.findOne({ title }))!._id.toString();
}

const code = (result: { errors?: ReadonlyArray<{ extensions?: Record<string, unknown> }> }) =>
  result.errors?.[0]?.extensions?.code;

describe('каталог ігор', () => {
  it('фільтрує за типом, жанром, назвою та кількістю гравців', async () => {
    const query = `query ($f: GameFilter) { games(filter: $f) { totalCount edges { node { title } } } }`;
    const video = await execute(server, query, { f: { type: 'VIDEO' } });
    expect(video.data!.games.totalCount).toBe(6);
    const genre = await GenreModel.findOne({ name: 'кооператив' });
    const coop = await execute(server, query, { f: { genreId: genre!._id.toString() } });
    expect(coop.data!.games.edges.map((e: any) => e.node.title).sort()).toEqual([
      'Gloomhaven',
      'Helldivers 2',
      'Minecraft',
      'Pandemic',
    ]);
    const search = await execute(server, query, { f: { search: 'cat' } });
    expect(search.data!.games.edges).toHaveLength(1);
    const players = await execute(server, query, { f: { players: 8, type: 'BOARD' } });
    expect(players.data!.games.edges.map((e: any) => e.node.title)).toEqual(['Codenames']);
  });

  it('фільтрує за кількома жанрами та діапазоном гравців', async () => {
    const query = `query ($f: GameFilter) { games(filter: $f) { totalCount edges { node { title } } } }`;
    const coop = await GenreModel.findOne({ name: 'кооператив' });
    const moba = await GenreModel.findOne({ name: 'MOBA' });
    const genres = await execute(server, query, {
      f: { genreIds: [coop!._id.toString(), moba!._id.toString()] },
    });
    expect(genres.data!.games.edges.map((e: any) => e.node.title).sort()).toEqual([
      'Dota 2',
      'Gloomhaven',
      'Helldivers 2',
      'Minecraft',
      'Pandemic',
    ]);
    const range = await execute(server, query, {
      f: { playersFrom: 6, playersTo: 8, type: 'BOARD' },
    });
    expect(range.data!.games.edges.map((e: any) => e.node.title)).toEqual(['Codenames']);
    const five = await execute(server, query, {
      f: { playersFrom: 5, playersTo: 5, type: 'BOARD' },
    });
    expect(five.data!.games.edges.map((e: any) => e.node.title).sort()).toEqual([
      'Carcassonne',
      'Codenames',
      'Ticket to Ride',
    ]);
    const invalid = await execute(server, query, { f: { playersFrom: 6, playersTo: 3 } });
    expect(code(invalid)).toBe('BAD_USER_INPUT');
  });

  it('пагінує курсором без повторів і перевіряє розмір сторінки', async () => {
    const query = `query ($first: Int, $after: String) {
      games(first: $first, after: $after) { totalCount pageInfo { hasNextPage endCursor } edges { node { id } } }
    }`;
    const seen: string[] = [];
    let after: string | null = null;
    for (let page = 0; page < 3; page += 1) {
      const result: any = await execute(server, query, { first: 5, after });
      seen.push(...result.data.games.edges.map((e: any) => e.node.id));
      expect(result.data.games.totalCount).toBe(12);
      after = result.data.games.pageInfo.endCursor;
      if (!result.data.games.pageInfo.hasNextPage) {
        break;
      }
    }
    expect(new Set(seen).size).toBe(12);
    expect(code(await execute(server, query, { first: 0 }))).toBe('BAD_USER_INPUT');
    expect(code(await execute(server, query, { first: 5, after: 'xyz' }))).toBe('BAD_USER_INPUT');
  });

  it('створює гру лише для автентифікованого користувача й перевіряє жанри', async () => {
    const mutation = `mutation ($i: CreateGameInput!) { createGame(input: $i) { id title genres { name } averageRating } }`;
    const genre = await GenreModel.findOne({ name: 'шутер' });
    const input = {
      title: 'Terraforming Mars',
      type: 'BOARD',
      genreIds: [genre!._id.toString()],
      minPlayers: 1,
      maxPlayers: 5,
    };
    expect(code(await execute(server, mutation, { i: input }))).toBe('UNAUTHENTICATED');
    const token = await tokenOf('marta');
    const created = await execute(server, mutation, { i: input }, token);
    expect(created.data!.createGame).toMatchObject({
      title: 'Terraforming Mars',
      genres: [{ name: 'шутер' }],
      averageRating: null,
    });
    const unknownGenre = await execute(
      server,
      mutation,
      { i: { ...input, title: 'Other', genreIds: ['0123456789abcdef01234567'] } },
      token,
    );
    expect(code(unknownGenre)).toBe('BAD_USER_INPUT');
    const invalidRange = await execute(
      server,
      mutation,
      { i: { ...input, title: 'Range', minPlayers: 6 } },
      token,
    );
    expect(code(invalidRange)).toBe('BAD_USER_INPUT');
  });
});

describe('уподобання', () => {
  const SET = `mutation ($g: ID!, $l: Int!) { setPreference(gameId: $g, interestLevel: $l) { interestLevel game { title } } }`;

  it('створює й оновлює одне уподобання на гру, відхиляє некоректні значення', async () => {
    const token = await tokenOf('bohdan');
    const game = await gameId('Minecraft');
    await execute(server, SET, { g: game, l: 3 }, token);
    const updated = await execute(server, SET, { g: game, l: 5 }, token);
    expect(updated.data!.setPreference).toEqual({ interestLevel: 5, game: { title: 'Minecraft' } });
    const user = await UserModel.findOne({ nickname: 'bohdan' });
    expect(await PreferenceModel.countDocuments({ user: user!._id, game })).toBe(1);
    expect(code(await execute(server, SET, { g: game, l: 6 }, token))).toBe('BAD_USER_INPUT');
    expect(code(await execute(server, SET, { g: '0123456789abcdef01234567', l: 3 }, token))).toBe(
      'NOT_FOUND',
    );
    expect(code(await execute(server, SET, { g: game, l: 3 }))).toBe('UNAUTHENTICATED');
  });

  it('видаляє уподобання', async () => {
    const token = await tokenOf('bohdan');
    const game = await gameId('Rocket League');
    const remove = `mutation ($g: ID!) { removePreference(gameId: $g) }`;
    expect((await execute(server, remove, { g: game }, token)).data!.removePreference).toBe(true);
    expect((await execute(server, remove, { g: game }, token)).data!.removePreference).toBe(false);
  });
});

describe('сесії та участь', () => {
  const CREATE = `mutation ($i: CreateSessionInput!) {
    createSession(input: $i) { id participantsCount spotsLeft joined organizer { nickname } }
  }`;
  const future = () => new Date(Date.now() + 3 * 86_400_000).toISOString();

  it('створює сесію, а організатор автоматично стає учасником', async () => {
    const token = await tokenOf('olena');
    const input = {
      title: 'Carcassonne вдома',
      gameId: await gameId('Carcassonne'),
      format: 'OFFLINE',
      city: 'Київ',
      startsAt: future(),
      maxPlayers: 4,
    };
    const result = await execute(server, CREATE, { i: input }, token);
    expect(result.data!.createSession).toMatchObject({
      participantsCount: 1,
      spotsLeft: 3,
      joined: true,
      organizer: { nickname: 'olena' },
    });
  });

  it('перевіряє правила створення сесії', async () => {
    const token = await tokenOf('olena');
    const base = {
      title: 'Тест',
      gameId: await gameId('Catan'),
      format: 'ONLINE',
      startsAt: future(),
      maxPlayers: 4,
    };
    expect(code(await execute(server, CREATE, { i: base }))).toBe('UNAUTHENTICATED');
    expect(
      code(
        await execute(server, CREATE, { i: { ...base, startsAt: '2020-01-01T10:00:00Z' } }, token),
      ),
    ).toBe('BAD_USER_INPUT');
    expect(code(await execute(server, CREATE, { i: { ...base, maxPlayers: 6 } }, token))).toBe(
      'BAD_USER_INPUT',
    );
    expect(code(await execute(server, CREATE, { i: { ...base, format: 'OFFLINE' } }, token))).toBe(
      'BAD_USER_INPUT',
    );
    const badDate = await execute(
      server,
      CREATE,
      { i: { ...base, startsAt: 'not-a-date' } },
      token,
    );
    expect(badDate.errors).toBeDefined();
  });

  it('дозволяє змінювати й скасовувати сесію лише організатору', async () => {
    const id = await sessionId('Вечір Катану');
    const update = `mutation ($id: ID!, $i: UpdateSessionInput!) { updateSession(id: $id, input: $i) { title maxPlayers } }`;
    const stranger = await tokenOf('taras');
    expect(code(await execute(server, update, { id, i: { title: 'Чужа зміна' } }, stranger))).toBe(
      'FORBIDDEN',
    );
    expect(
      code(
        await execute(server, `mutation ($id: ID!) { cancelSession(id: $id) }`, { id }, stranger),
      ),
    ).toBe('FORBIDDEN');
    const organizer = await tokenOf('marta');
    const ok = await execute(
      server,
      update,
      { id, i: { title: 'Новий Катан', maxPlayers: 4 } },
      organizer,
    );
    expect(ok.data!.updateSession).toEqual({ title: 'Новий Катан', maxPlayers: 4 });
    const tooSmall = await execute(server, update, { id, i: { maxPlayers: 2 } }, organizer);
    expect(code(tooSmall)).toBe('BAD_USER_INPUT');
  });

  it('керує участю: контроль повторів, місткості, виходу організатора', async () => {
    const id = await sessionId('Вечір Катану');
    const join = `mutation ($id: ID!) { joinSession(id: $id) { participantsCount spotsLeft joined } }`;
    const leave = `mutation ($id: ID!) { leaveSession(id: $id) { participantsCount } }`;
    const bohdan = await tokenOf('bohdan');
    const joined = await execute(server, join, { id }, bohdan);
    expect(joined.data!.joinSession).toEqual({ participantsCount: 4, spotsLeft: 0, joined: true });
    expect(code(await execute(server, join, { id }, bohdan))).toBe('BAD_USER_INPUT');
    expect(code(await execute(server, join, { id }, await tokenOf('sofiia')))).toBe(
      'BAD_USER_INPUT',
    );
    expect(code(await execute(server, leave, { id }, await tokenOf('marta')))).toBe(
      'BAD_USER_INPUT',
    );
    expect(
      (await execute(server, leave, { id }, bohdan)).data!.leaveSession.participantsCount,
    ).toBe(3);
    expect(code(await execute(server, leave, { id }, bohdan))).toBe('BAD_USER_INPUT');
  });

  it('видаляє участі разом зі скасованою сесією', async () => {
    const id = await sessionId('Вечір Катану');
    await execute(
      server,
      `mutation ($id: ID!) { cancelSession(id: $id) }`,
      { id },
      await tokenOf('marta'),
    );
    expect(await ParticipationModel.countDocuments({ session: id })).toBe(0);
    expect(
      (await execute(server, `query ($id: ID!) { session(id: $id) { id } }`, { id })).data!.session,
    ).toBeNull();
  });

  it('фільтрує сесії за кількома іграми та містами', async () => {
    const query = `query ($f: SessionFilter) { sessions(filter: $f) { edges { node { title } } } }`;
    const games = await execute(server, query, {
      f: { gameIds: [await gameId('Catan'), await gameId('Dota 2')] },
    });
    expect(games.data!.sessions.edges.map((e: any) => e.node.title).sort()).toEqual([
      'Вечір Катану',
      'Рейтингові катки в Dota 2',
    ]);
    const cities = await execute(server, query, { f: { cities: ['київ', 'Тернопіль'] } });
    const titles = cities.data!.sessions.edges.map((e: any) => e.node.title);
    expect(titles).toContain('Codenames для компанії');
    expect(titles).toContain('Вечір Катану');
    expect(titles).not.toContain('Рейтингові катки в Dota 2');
  });

  it('повертає міста, у яких є сесії', async () => {
    const result = await execute(server, `query { sessionCities }`);
    expect(result.data!.sessionCities).toEqual(['Київ', 'Тернопіль']);
  });

  it('фільтрує сесії та пагінує за часом початку', async () => {
    const query = `query ($f: SessionFilter, $first: Int, $after: String) {
      sessions(filter: $f, first: $first, after: $after) { totalCount pageInfo { hasNextPage endCursor } edges { node { title startsAt } } }
    }`;
    const online = await execute(server, query, { f: { format: 'ONLINE' } });
    expect(online.data!.sessions.totalCount).toBe(4);
    const city = await execute(server, query, { f: { city: 'Київ' } });
    expect(city.data!.sessions.edges.map((e: any) => e.node.title)).toEqual([
      'Codenames для компанії',
      'Ticket to Ride у Києві',
    ]);
    const first: any = await execute(server, query, { first: 2 });
    const second: any = await execute(server, query, {
      first: 2,
      after: first.data.sessions.pageInfo.endCursor,
    });
    const titles = [...first.data.sessions.edges, ...second.data.sessions.edges].map(
      (e: any) => e.node.title,
    );
    expect(new Set(titles).size).toBe(4);
    const times = [...first.data.sessions.edges, ...second.data.sessions.edges].map(
      (e: any) => e.node.startsAt,
    );
    expect([...times].sort()).toEqual(times);
  });
});

describe('відгуки', () => {
  const ADD = `mutation ($i: AddReviewInput!) { addReview(input: $i) { rating game { averageRating } } }`;

  it('додає відгук, рахує середню оцінку й забороняє дубль', async () => {
    const game = await gameId('Pandemic');
    const olena = await tokenOf('olena');
    const first = await execute(
      server,
      ADD,
      { i: { gameId: game, rating: 4, text: 'Добре' } },
      olena,
    );
    expect(first.data!.addReview.game.averageRating).toBe(4);
    const second = await execute(
      server,
      ADD,
      { i: { gameId: game, rating: 5 } },
      await tokenOf('marta'),
    );
    expect(second.data!.addReview.game.averageRating).toBe(4.5);
    expect(code(await execute(server, ADD, { i: { gameId: game, rating: 3 } }, olena))).toBe(
      'BAD_USER_INPUT',
    );
    expect(
      code(await execute(server, ADD, { i: { gameId: game, rating: 9 } }, await tokenOf('taras'))),
    ).toBe('BAD_USER_INPUT');
    expect(code(await execute(server, ADD, { i: { gameId: game, rating: 3 } }))).toBe(
      'UNAUTHENTICATED',
    );
  });

  it('дозволяє автору змінити й видалити власний відгук', async () => {
    const game = await gameId('Pandemic');
    const olena = await tokenOf('olena');
    const created = await execute(
      server,
      `mutation ($i: AddReviewInput!) { addReview(input: $i) { id } }`,
      { i: { gameId: game, rating: 3, text: 'Так собі' } },
      olena,
    );
    const id = created.data!.addReview.id as string;
    const UPDATE = `mutation ($id: ID!, $i: UpdateReviewInput!) { updateReview(id: $id, input: $i) { rating text game { averageRating } } }`;
    const updated = await execute(server, UPDATE, { id, i: { rating: 5, text: '' } }, olena);
    expect(updated.data!.updateReview).toEqual({
      rating: 5,
      text: null,
      game: { averageRating: 5 },
    });
    expect(
      code(await execute(server, UPDATE, { id, i: { rating: 1 } }, await tokenOf('marta'))),
    ).toBe('FORBIDDEN');
    expect(code(await execute(server, UPDATE, { id, i: { rating: 8 } }, olena))).toBe(
      'BAD_USER_INPUT',
    );
    const DELETE = `mutation ($id: ID!) { deleteReview(id: $id) }`;
    expect(code(await execute(server, DELETE, { id }, await tokenOf('taras')))).toBe('FORBIDDEN');
    expect((await execute(server, DELETE, { id }, olena)).data!.deleteReview).toBe(true);
    expect(code(await execute(server, DELETE, { id }, olena))).toBe('NOT_FOUND');
  });

  it('вимагає участі в завершеній сесії тієї самої гри', async () => {
    const game = (await GameModel.findOne({ title: 'Catan' }))!;
    const organizer = (await UserModel.findOne({ nickname: 'marta' }))!;
    const past = await GameSessionModel.create({
      title: 'Минулий Катан',
      game: game._id,
      organizer: organizer._id,
      format: 'ONLINE',
      startsAt: new Date(Date.now() - 86_400_000),
      maxPlayers: 4,
    });
    await ParticipationModel.create({ session: past._id, user: organizer._id });
    const input = { gameId: game._id.toString(), sessionId: past._id.toString(), rating: 5 };
    expect(code(await execute(server, ADD, { i: input }, await tokenOf('taras')))).toBe(
      'FORBIDDEN',
    );
    expect(
      (await execute(server, ADD, { i: input }, await tokenOf('marta'))).errors,
    ).toBeUndefined();
    const upcoming = await sessionId('Вечір Катану');
    expect(
      code(
        await execute(
          server,
          ADD,
          { i: { ...input, sessionId: upcoming } },
          await tokenOf('oleksandr'),
        ),
      ),
    ).toBe('BAD_USER_INPUT');
    const wrongGame = { ...input, gameId: await gameId('Dota 2') };
    expect(code(await execute(server, ADD, { i: wrongGame }, await tokenOf('marta')))).toBe(
      'BAD_USER_INPUT',
    );
    expect(await ReviewModel.countDocuments({ session: past._id })).toBe(1);
  });
});

describe('профіль користувача', () => {
  it('показує пошту лише власнику та повертає вкладені дані', async () => {
    const target = (await UserModel.findOne({ nickname: 'marta' }))!._id.toString();
    const query = `query ($id: ID!) { user(id: $id) { nickname email preferences { interestLevel game { title } } organizedSessions { title } joinedSessions { title } } }`;
    const other = await execute(server, query, { id: target }, await tokenOf('taras'));
    expect(other.data!.user.email).toBeNull();
    expect(other.data!.user.preferences).toHaveLength(5);
    expect(other.data!.user.organizedSessions).toHaveLength(1);
    const self = await execute(server, query, { id: target }, await tokenOf('marta'));
    expect(self.data!.user.email).toBe('marta@example.com');
    expect(self.data!.user.joinedSessions.length).toBeGreaterThan(0);
    expect(code(await execute(server, query, { id: 'bad' }))).toBe('BAD_USER_INPUT');
  });
});
