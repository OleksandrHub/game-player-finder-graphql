import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CitySearchModel } from '../models/index.js';
import { clearTestDb, startTestDb, stopTestDb } from '../test/db.js';
import { createCityService } from './cities.js';
import { invalidLanguages, listLanguages } from './languages.js';

beforeAll(startTestDb, 120_000);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const nominatim = [
  { name: 'Варшава', addresstype: 'city', address: { country: 'Польща', country_code: 'pl' } },
  { name: 'Варшава', addresstype: 'city', address: { country: 'Польща', country_code: 'pl' } },
  { name: 'Варна', addresstype: 'city', address: { country: 'Болгарія', country_code: 'bg' } },
  { name: 'Вараксино', addresstype: 'village', address: { country: 'Росія', country_code: 'ru' } },
  { name: 'Мазовецьке воєводство', addresstype: 'state', address: { country: 'Польща' } },
];

describe('мови', () => {
  it('повертає ISO 639-1 з локалізованими назвами', () => {
    const uk = listLanguages('uk');
    expect(uk.length).toBeGreaterThan(150);
    expect(uk.find((item) => item.code === 'pl')?.name).toBe('Польська');
    expect(listLanguages('en').find((item) => item.code === 'pl')?.name).toBe('Polish');
    expect(invalidLanguages(['uk', 'xx', 'en'])).toEqual(['xx']);
  });
});

describe('підказки міст', () => {
  it('розбирає відповідь, прибирає дублі, не-населені пункти й міста Росії та кешує результат', async () => {
    const fetch = vi.fn(
      async (_url: string, _init: RequestInit) =>
        new Response(JSON.stringify(nominatim), { status: 200 }),
    );
    const service = createCityService({ fetch, gapMs: 0 });
    const first = await service.suggest('  Вар ', 'uk');
    expect(first).toEqual([
      { name: 'Варшава', country: 'Польща', countryCode: 'PL' },
      { name: 'Варна', country: 'Болгарія', countryCode: 'BG' },
    ]);
    expect(fetch).toHaveBeenCalledTimes(1);
    const url = new URL(fetch.mock.calls[0]![0]);
    expect(url.searchParams.get('accept-language')).toBe('uk');
    expect(url.searchParams.get('q')).toBe('вар');
    expect(await service.suggest('вар', 'uk')).toEqual(first);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(await CitySearchModel.countDocuments()).toBe(1);
  });

  it('повертає локальний перелік, якщо сервіс недоступний, і не кешує помилку', async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit): Promise<Response> => {
      throw new Error('offline');
    });
    const service = createCityService({ fetch, gapMs: 0 });
    expect((await service.suggest('Терн', 'uk')).map((city) => city.name)).toEqual(['Тернопіль']);
    expect(await service.suggest('т', 'uk')).toEqual([]);
    expect(await CitySearchModel.countDocuments()).toBe(0);
  });
});
