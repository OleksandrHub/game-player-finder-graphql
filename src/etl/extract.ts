import { parseCsv } from './csv.js';
import { ImportFormatError } from './errors.js';

export type ImportFormat = 'CSV' | 'JSON';
export type RawRecord = Record<string, unknown>;

export const MAX_RECORDS = 5000;
export const MAX_CONTENT_LENGTH = 1_000_000;

function extractCsv(content: string): RawRecord[] {
  const rows = parseCsv(content);
  const header = rows[0]?.map((name) => name.trim());
  if (!header) {
    throw new ImportFormatError('CSV порожній: очікується рядок із заголовками');
  }
  if (new Set(header).size !== header.length || header.includes('')) {
    throw new ImportFormatError('Заголовки CSV мають бути непорожніми та унікальними');
  }
  return rows.slice(1).map((cells, index) => {
    if (cells.length > header.length) {
      throw new ImportFormatError(
        `Запис ${index + 1}: ${cells.length} полів, а в заголовку ${header.length}`,
      );
    }
    return Object.fromEntries(header.map((name, position) => [name, cells[position] ?? '']));
  });
}

function extractJson(content: string): RawRecord[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new ImportFormatError('JSON має некоректний синтаксис');
  }
  if (!Array.isArray(parsed)) {
    throw new ImportFormatError('JSON має містити масив об’єктів');
  }
  parsed.forEach((item, index) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw new ImportFormatError(`Запис ${index + 1} не є об’єктом`);
    }
  });
  return parsed as RawRecord[];
}

export function extractRecords(format: ImportFormat, content: string): RawRecord[] {
  if (content.length > MAX_CONTENT_LENGTH) {
    throw new ImportFormatError(`Розмір даних перевищує ${MAX_CONTENT_LENGTH} символів`);
  }
  const records = format === 'CSV' ? extractCsv(content) : extractJson(content);
  if (records.length > MAX_RECORDS) {
    throw new ImportFormatError(`Кількість записів перевищує ${MAX_RECORDS}`);
  }
  return records;
}
