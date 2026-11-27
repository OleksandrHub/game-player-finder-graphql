import { Types } from 'mongoose';
import { badInput } from './errors.js';

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export function pageSize(first: number | null | undefined): number {
  const size = first ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(size) || size < 1 || size > MAX_PAGE_SIZE) {
    throw badInput(`Параметр first має бути цілим числом від 1 до ${MAX_PAGE_SIZE}`, 'first');
  }
  return size;
}

export function encodeCursor(parts: (string | number)[]): string {
  return Buffer.from(parts.join('|')).toString('base64url');
}

export function decodeCursor(cursor: string, length: number): string[] {
  const parts = Buffer.from(cursor, 'base64url').toString('utf8').split('|');
  if (parts.length !== length) {
    throw badInput('Некоректний курсор', 'after');
  }
  return parts;
}

export function cursorObjectId(value: string): Types.ObjectId {
  if (!Types.ObjectId.isValid(value) || value.length !== 24) {
    throw badInput('Некоректний курсор', 'after');
  }
  return new Types.ObjectId(value);
}

export function toConnection<T>(
  docs: T[],
  size: number,
  totalCount: number,
  cursorOf: (doc: T) => string,
) {
  const page = docs.slice(0, size);
  const last = page.at(-1);
  return {
    edges: page.map((node) => ({ cursor: cursorOf(node), node })),
    pageInfo: { hasNextPage: docs.length > size, endCursor: last ? cursorOf(last) : null },
    totalCount,
  };
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
