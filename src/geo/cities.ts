import { CitySearchModel } from '../models/index.js';

export interface CitySuggestion {
  name: string;
  country?: string | null;
  countryCode?: string | null;
}

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

interface NominatimItem {
  name?: string;
  addresstype?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    country?: string;
    country_code?: string;
  };
}

const ENDPOINT = 'https://nominatim.openstreetmap.org/search';
const MIN_QUERY = 2;
const MAX_RESULTS = 8;
const REQUEST_GAP_MS = 1100;
const TIMEOUT_MS = 4000;
const SETTLEMENTS = new Set(['city', 'town', 'village', 'municipality', 'hamlet']);
export const EXCLUDED_COUNTRIES: ReadonlySet<string> = new Set(['RU']);

export const FALLBACK_CITIES: readonly CitySuggestion[] = [
  'Київ',
  'Харків',
  'Одеса',
  'Дніпро',
  'Львів',
  'Запоріжжя',
  'Кривий Ріг',
  'Миколаїв',
  'Вінниця',
  'Херсон',
  'Полтава',
  'Чернігів',
  'Черкаси',
  'Хмельницький',
  'Житомир',
  'Суми',
  'Рівне',
  'Івано-Франківськ',
  'Тернопіль',
  'Луцьк',
  'Біла Церква',
  'Кропивницький',
  'Кременчук',
  'Ужгород',
  'Чернівці',
  'Кам’янець-Подільський',
  'Мукачево',
  'Дрогобич',
  'Бровари',
  'Ірпінь',
].map((name) => ({ name, country: 'Україна', countryCode: 'UA' }));

function normalize(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

function fallback(query: string): CitySuggestion[] {
  const needle = normalize(query);
  return FALLBACK_CITIES.filter((city) => city.name.toLowerCase().startsWith(needle)).slice(
    0,
    MAX_RESULTS,
  );
}

function parse(items: NominatimItem[]): CitySuggestion[] {
  const seen = new Set<string>();
  const results: CitySuggestion[] = [];
  for (const item of items) {
    if (item.addresstype && !SETTLEMENTS.has(item.addresstype)) {
      continue;
    }
    const name = item.name ?? item.address?.city ?? item.address?.town ?? item.address?.village;
    if (!name) {
      continue;
    }
    const countryCode = item.address?.country_code?.toUpperCase() ?? null;
    if (countryCode && EXCLUDED_COUNTRIES.has(countryCode)) {
      continue;
    }
    const country = item.address?.country ?? null;
    const key = `${name}|${country ?? ''}`.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    results.push({
      name,
      country,
      countryCode,
    });
  }
  return results.slice(0, MAX_RESULTS);
}

export function createCityService(
  options: { fetch?: Fetch; gapMs?: number; userAgent?: string } = {},
) {
  const fetchImpl: Fetch = options.fetch ?? ((url, init) => fetch(url, init));
  const gapMs = options.gapMs ?? REQUEST_GAP_MS;
  const userAgent =
    options.userAgent ??
    `GamePlayerFinder/1.0 (coursework${process.env.NOMINATIM_EMAIL ? `; ${process.env.NOMINATIM_EMAIL}` : ''})`;
  let queue: Promise<unknown> = Promise.resolve();
  let lastRequest = 0;

  const throttled = <T>(task: () => Promise<T>): Promise<T> => {
    const run = queue.then(async () => {
      const wait = lastRequest + gapMs - Date.now();
      if (wait > 0) {
        await new Promise((resolve) => setTimeout(resolve, wait));
      }
      lastRequest = Date.now();
      return task();
    });
    queue = run.catch(() => undefined);
    return run;
  };

  return {
    async suggest(query: string, language?: string | null): Promise<CitySuggestion[]> {
      const normalized = normalize(query);
      if (normalized.length < MIN_QUERY) {
        return [];
      }
      const lang = (language ?? 'uk').slice(0, 5);
      const key = `${lang}:${normalized}`;
      const cached = await CitySearchModel.findOne({ key }).lean();
      if (cached) {
        return cached.results.filter(
          (city) => !city.countryCode || !EXCLUDED_COUNTRIES.has(city.countryCode),
        );
      }
      try {
        const params = new URLSearchParams({
          q: normalized,
          format: 'jsonv2',
          addressdetails: '1',
          featureType: 'settlement',
          limit: String(MAX_RESULTS * 2),
          'accept-language': lang,
        });
        const response = await throttled(() =>
          fetchImpl(`${ENDPOINT}?${params}`, {
            headers: { 'user-agent': userAgent, accept: 'application/json' },
            signal: AbortSignal.timeout(TIMEOUT_MS),
          }),
        );
        if (!response.ok) {
          throw new Error(`Nominatim ${response.status}`);
        }
        const results = parse((await response.json()) as NominatimItem[]);
        await CitySearchModel.updateOne(
          { key },
          { $set: { results, createdAt: new Date() } },
          { upsert: true },
        );
        return results;
      } catch {
        return fallback(normalized);
      }
    },
  };
}

export const cityService = createCityService();
