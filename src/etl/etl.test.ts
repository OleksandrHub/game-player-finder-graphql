import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { signAccessToken } from '../auth/tokens.js';
import { GameModel, GenreModel, PreferenceModel, UserModel } from '../models/index.js';
import { createServer } from '../server.js';
import { execute } from '../test/api.js';
import { clearTestDb, startTestDb, stopTestDb } from '../test/db.js';
import { parseCsv } from './csv.js';
import { ImportFormatError } from './errors.js';
import { extractRecords } from './extract.js';
import { runImport } from './importService.js';
import { transformGames, transformPreferences } from './transform.js';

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

const GAMES_CSV = [
  'title,type,genres,minPlayers,maxPlayers,platform,complexity',
  'Azul,BOARD,Абстрактна,2,4,,1.8',
  'Valorant,video,Шутер;Тактична,5,5,PC,',
  'Broken,CARD,Стратегія,2,4,,',
  'Dixit,BOARD,Асоціації,6,3,,1.2',
  'azul,BOARD,Абстрактна,2,4,,',
].join('\n');

async function createUser(nickname: string) {
  const user = new UserModel({ nickname, email: `${nickname}@example.com` });
  user.set('password', 'password123');
  return user.save();
}

describe('CSV та вилучення записів', () => {
  it('розбирає лапки, коми в полях, подвійні лапки, CRLF і BOM', () => {
    const rows = parseCsv('﻿a,b\r\n"x, y","он ""так"""\r\n\r\n1,2');
    expect(rows).toEqual([
      ['a', 'b'],
      ['x, y', 'он "так"'],
      ['1', '2'],
    ]);
  });

  it('відхиляє структурно некоректні дані', () => {
    expect(() => parseCsv('a,b\n"незакрито')).toThrow(ImportFormatError);
    expect(() => extractRecords('CSV', 'a,b\n1,2,3')).toThrow(/3 полів/);
    expect(() => extractRecords('CSV', 'a,a\n1,2')).toThrow(/унікальними/);
    expect(() => extractRecords('JSON', '{')).toThrow(/синтаксис/);
    expect(() => extractRecords('JSON', '{"a":1}')).toThrow(/масив/);
    expect(() => extractRecords('JSON', '[1]')).toThrow(/не є об’єктом/);
  });

  it('читає однакові записи з CSV та JSON', () => {
    const csv = extractRecords('CSV', 'title,minPlayers\nAzul,2');
    const json = extractRecords('JSON', '[{"title":"Azul","minPlayers":"2"}]');
    expect(csv).toEqual(json);
  });
});

describe('валідація', () => {
  it('знаходить помилки в іграх із номерами записів і полями', () => {
    const { valid, issues } = transformGames(extractRecords('CSV', GAMES_CSV));
    expect(valid.map((item) => item.value.title)).toEqual(['Azul', 'Valorant']);
    expect(valid[1]!.value).toMatchObject({ type: 'VIDEO', genres: ['Шутер', 'Тактична'] });
    expect(issues).toEqual([
      { row: 3, field: 'type', message: 'Тип має бути BOARD або VIDEO' },
      { row: 4, field: 'maxPlayers', message: 'maxPlayers не може бути меншим за minPlayers' },
      { row: 5, field: 'title', message: 'Дублікат запису в межах файлу' },
    ]);
  });

  it('приймає жанри як масив у JSON та перевіряє довжину назви жанру', () => {
    const ok = transformGames([
      {
        title: 'A1',
        type: 'BOARD',
        genres: ['Стратегія', 'стратегія'],
        minPlayers: 1,
        maxPlayers: 2,
      },
    ]);
    expect(ok.valid[0]!.value.genres).toEqual(['Стратегія']);
    const bad = transformGames([
      { title: 'A1', type: 'BOARD', genres: 'X', minPlayers: 1, maxPlayers: 2 },
    ]);
    expect(bad.issues[0]).toMatchObject({ field: 'genres' });
  });

  it('перевіряє рівень інтересу в уподобаннях', () => {
    const { valid, issues } = transformPreferences([
      { game: 'Azul', interestLevel: '4' },
      { game: 'Dixit', interestLevel: 7 },
      { game: '', interestLevel: 3 },
    ]);
    expect(valid).toHaveLength(1);
    expect(issues.map((item) => [item.row, item.field])).toEqual([
      [2, 'interestLevel'],
      [3, 'game'],
    ]);
  });
});

describe('завантаження', () => {
  it('імпортує коректні ігри та жанри, повторний імпорт оновлює записи', async () => {
    const first = await runImport({
      entity: 'GAMES',
      format: 'CSV',
      content: GAMES_CSV,
      dryRun: false,
    });
    expect(first).toMatchObject({ total: 5, valid: 2, created: 2, updated: 0, skipped: 3 });
    expect(await GameModel.countDocuments()).toBe(2);
    expect(await GenreModel.countDocuments()).toBe(3);
    const second = await runImport({
      entity: 'GAMES',
      format: 'CSV',
      content: GAMES_CSV,
      dryRun: false,
    });
    expect(second).toMatchObject({ created: 0, updated: 2 });
    expect(await GameModel.countDocuments()).toBe(2);
    expect(await GenreModel.countDocuments()).toBe(3);
  });

  it('використовує наявний жанр без урахування регістру й не створює дублікатів', async () => {
    const existing = await GenreModel.create({ name: 'стратегія' });
    const content = [
      'title,type,genres,minPlayers,maxPlayers',
      'Wingspan,BOARD,Стратегія;Економічна,1,5',
      'Azul,BOARD,СТРАТЕГІЯ;економічна,2,4',
    ].join('\n');
    const report = await runImport({ entity: 'GAMES', format: 'CSV', content, dryRun: false });
    expect(report).toMatchObject({ created: 2, skipped: 0 });
    const genres = (await GenreModel.find().sort({ name: 1 })).map((genre) => genre.name);
    expect(genres).toEqual(['Економічна', 'стратегія']);
    const wingspan = await GameModel.findOne({ title: 'Wingspan' });
    expect(wingspan!.genres.map(String)).toContain(existing._id.toString());
  });

  it('у режимі dryRun нічого не записує, але рахує створення й оновлення', async () => {
    const content = 'title,type,minPlayers,maxPlayers\nAzul,BOARD,2,4\nDixit,BOARD,3,6';
    await runImport({
      entity: 'GAMES',
      format: 'CSV',
      content: 'title,type,minPlayers,maxPlayers\nAzul,BOARD,2,4',
      dryRun: false,
    });
    const report = await runImport({ entity: 'GAMES', format: 'CSV', content, dryRun: true });
    expect(report).toMatchObject({ dryRun: true, valid: 2, created: 1, updated: 1 });
    expect(await GameModel.countDocuments()).toBe(1);
  });

  it('оновлює поля гри та прибирає відсутні необов’язкові', async () => {
    const header = 'title,type,minPlayers,maxPlayers,platform,complexity\n';
    await runImport({
      entity: 'GAMES',
      format: 'CSV',
      content: `${header}Azul,BOARD,2,4,PC,3`,
      dryRun: false,
    });
    await runImport({
      entity: 'GAMES',
      format: 'CSV',
      content: `${header}Azul,BOARD,2,5,,`,
      dryRun: false,
    });
    const game = (await GameModel.findOne({ title: 'Azul' }).lean())!;
    expect(game.maxPlayers).toBe(5);
    expect(game.platform).toBeUndefined();
    expect(game.complexity).toBeUndefined();
  });

  it('імпортує уподобання користувача й повідомляє про невідомі ігри', async () => {
    const user = await createUser('player-a');
    await GameModel.create({ title: 'Azul', type: 'BOARD', minPlayers: 2, maxPlayers: 4 });
    const content = JSON.stringify([
      { game: 'azul', interestLevel: 4 },
      { game: 'Unknown', interestLevel: 3 },
    ]);
    const report = await runImport({
      entity: 'PREFERENCES',
      format: 'JSON',
      content,
      dryRun: false,
      userId: user._id,
    });
    expect(report).toMatchObject({ total: 2, valid: 1, created: 1, skipped: 1 });
    expect(report.issues).toEqual([
      { row: 2, field: 'game', message: 'Гру «Unknown» не знайдено в каталозі' },
    ]);
    const again = await runImport({
      entity: 'PREFERENCES',
      format: 'JSON',
      content: JSON.stringify([{ game: 'Azul', interestLevel: 2 }]),
      dryRun: false,
      userId: user._id,
    });
    expect(again).toMatchObject({ created: 0, updated: 1 });
    expect((await PreferenceModel.findOne({ user: user._id }))!.interestLevel).toBe(2);
  });
});

describe('GraphQL importData', () => {
  const MUTATION = `mutation ($input: ImportInput!) {
    importData(input: $input) { entity dryRun total valid created updated skipped issues { row field message } }
  }`;

  it('вимагає автентифікації', async () => {
    const result = await execute(server, MUTATION, {
      input: { entity: 'GAMES', format: 'CSV', content: GAMES_CSV },
    });
    expect(result.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });

  it('повертає звіт та відхиляє некоректний формат файлу', async () => {
    const user = await createUser('player-a');
    const token = await signAccessToken(user._id.toString());
    const ok = await execute(
      server,
      MUTATION,
      { input: { entity: 'GAMES', format: 'CSV', content: GAMES_CSV } },
      token,
    );
    expect(ok.errors).toBeUndefined();
    expect(ok.data!.importData).toMatchObject({
      entity: 'GAMES',
      dryRun: false,
      total: 5,
      valid: 2,
      created: 2,
      skipped: 3,
    });
    expect(ok.data!.importData.issues).toHaveLength(3);
    const broken = await execute(
      server,
      MUTATION,
      { input: { entity: 'GAMES', format: 'JSON', content: '{' } },
      token,
    );
    expect(broken.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });
});
