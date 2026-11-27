import type { RawRecord } from './extract.js';

export interface ImportIssue {
  row: number;
  field?: string;
  message: string;
}

export interface GameRow {
  title: string;
  type: 'BOARD' | 'VIDEO';
  genres: string[];
  minPlayers: number;
  maxPlayers: number;
  platform?: string;
  complexity?: number;
}

export interface PreferenceRow {
  gameTitle: string;
  interestLevel: number;
}

export interface TransformResult<T> {
  valid: { row: number; value: T }[];
  issues: ImportIssue[];
}

type FieldResult<T> = { ok: true; value: T } | { ok: false; message: string };

function text(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number'
    ? String(value).replace(/\s+/g, ' ').trim()
    : '';
}

function integer(value: unknown, label: string, min: number, max: number): FieldResult<number> {
  const raw = text(value);
  const number = Number(raw);
  if (raw === '' || !Number.isInteger(number) || number < min || number > max) {
    return { ok: false, message: `${label} має бути цілим числом від ${min} до ${max}` };
  }
  return { ok: true, value: number };
}

function genreNames(value: unknown): FieldResult<string[]> {
  const parts = Array.isArray(value) ? value.map(text) : text(value).split(/[;|]/).map(text);
  const names: string[] = [];
  for (const name of parts.filter((part) => part !== '')) {
    if (name.length < 2 || name.length > 40) {
      return { ok: false, message: `Назва жанру «${name}» має містити від 2 до 40 символів` };
    }
    if (!names.some((existing) => existing.toLowerCase() === name.toLowerCase())) {
      names.push(name);
    }
  }
  return { ok: true, value: names };
}

function transformGame(record: RawRecord): { value?: GameRow; issues: Omit<ImportIssue, 'row'>[] } {
  const issues: Omit<ImportIssue, 'row'>[] = [];
  const title = text(record.title);
  if (title === '' || title.length > 100) {
    issues.push({ field: 'title', message: 'Назва обов’язкова і не довша за 100 символів' });
  }
  const type = text(record.type).toUpperCase();
  if (type !== 'BOARD' && type !== 'VIDEO') {
    issues.push({ field: 'type', message: 'Тип має бути BOARD або VIDEO' });
  }
  const minPlayers = integer(record.minPlayers, 'minPlayers', 1, 1000);
  const maxPlayers = integer(record.maxPlayers, 'maxPlayers', 1, 1000);
  if (!minPlayers.ok) {
    issues.push({ field: 'minPlayers', message: minPlayers.message });
  }
  if (!maxPlayers.ok) {
    issues.push({ field: 'maxPlayers', message: maxPlayers.message });
  }
  if (minPlayers.ok && maxPlayers.ok && maxPlayers.value < minPlayers.value) {
    issues.push({ field: 'maxPlayers', message: 'maxPlayers не може бути меншим за minPlayers' });
  }
  const genres = genreNames(record.genres);
  if (!genres.ok) {
    issues.push({ field: 'genres', message: genres.message });
  }
  const platform = text(record.platform);
  if (platform.length > 40) {
    issues.push({ field: 'platform', message: 'Платформа не довша за 40 символів' });
  }
  const complexityRaw = text(record.complexity);
  const complexity = Number(complexityRaw);
  if (complexityRaw !== '' && !(complexity >= 1 && complexity <= 5)) {
    issues.push({ field: 'complexity', message: 'Складність має бути числом від 1 до 5' });
  }
  if (issues.length > 0 || !minPlayers.ok || !maxPlayers.ok || !genres.ok) {
    return { issues };
  }
  return {
    issues,
    value: {
      title,
      type: type as GameRow['type'],
      genres: genres.value,
      minPlayers: minPlayers.value,
      maxPlayers: maxPlayers.value,
      ...(platform !== '' ? { platform } : {}),
      ...(complexityRaw !== '' ? { complexity } : {}),
    },
  };
}

function transformPreference(record: RawRecord): {
  value?: PreferenceRow;
  issues: Omit<ImportIssue, 'row'>[];
} {
  const issues: Omit<ImportIssue, 'row'>[] = [];
  const gameTitle = text(record.game);
  if (gameTitle === '') {
    issues.push({ field: 'game', message: 'Назва гри обов’язкова' });
  }
  const interest = integer(record.interestLevel, 'interestLevel', 1, 5);
  if (!interest.ok) {
    issues.push({ field: 'interestLevel', message: interest.message });
  }
  if (issues.length > 0 || !interest.ok) {
    return { issues };
  }
  return { issues, value: { gameTitle, interestLevel: interest.value } };
}

function transformAll<T>(
  records: RawRecord[],
  convert: (record: RawRecord) => { value?: T; issues: Omit<ImportIssue, 'row'>[] },
  keyOf: (value: T) => string,
  duplicateField: string,
): TransformResult<T> {
  const valid: TransformResult<T>['valid'] = [];
  const issues: ImportIssue[] = [];
  const seen = new Set<string>();
  records.forEach((record, index) => {
    const row = index + 1;
    const result = convert(record);
    issues.push(...result.issues.map((issue) => ({ row, ...issue })));
    if (result.value === undefined) {
      return;
    }
    const key = keyOf(result.value).toLowerCase();
    if (seen.has(key)) {
      issues.push({ row, field: duplicateField, message: 'Дублікат запису в межах файлу' });
      return;
    }
    seen.add(key);
    valid.push({ row, value: result.value });
  });
  return { valid, issues };
}

export function transformGames(records: RawRecord[]): TransformResult<GameRow> {
  return transformAll(records, transformGame, (game) => game.title, 'title');
}

export function transformPreferences(records: RawRecord[]): TransformResult<PreferenceRow> {
  return transformAll(records, transformPreference, (item) => item.gameTitle, 'game');
}
