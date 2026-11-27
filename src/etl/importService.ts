import type { Types } from 'mongoose';
import { GameModel } from '../models/index.js';
import { extractRecords, type ImportFormat } from './extract.js';
import { loadGames, loadPreferences } from './load.js';
import { transformGames, transformPreferences, type ImportIssue } from './transform.js';

export type ImportEntity = 'GAMES' | 'PREFERENCES';

export interface ImportRequest {
  entity: ImportEntity;
  format: ImportFormat;
  content: string;
  dryRun: boolean;
  userId?: Types.ObjectId;
}

export interface ImportReport {
  entity: ImportEntity;
  dryRun: boolean;
  total: number;
  valid: number;
  created: number;
  updated: number;
  skipped: number;
  issues: ImportIssue[];
}

function titleKey(title: string): string {
  return title.toLowerCase();
}

export async function runImport(request: ImportRequest): Promise<ImportReport> {
  const records = extractRecords(request.format, request.content);
  const base = { entity: request.entity, dryRun: request.dryRun, total: records.length };
  if (request.entity === 'GAMES') {
    const { valid, issues } = transformGames(records);
    const counts = await loadGames(
      valid.map((item) => item.value),
      request.dryRun,
    );
    return report(base, valid.length, counts, issues);
  }
  if (!request.userId) {
    throw new Error('Для імпорту уподобань потрібен користувач');
  }
  const { valid, issues } = transformPreferences(records);
  const games = await GameModel.find({
    title: { $in: valid.map((item) => item.value.gameTitle) },
  }).collation({ locale: 'en', strength: 2 });
  const gameByTitle = new Map(games.map((game) => [titleKey(game.title), game._id]));
  const resolved: { gameId: Types.ObjectId; interestLevel: number }[] = [];
  for (const { row, value } of valid) {
    const gameId = gameByTitle.get(titleKey(value.gameTitle));
    if (gameId) {
      resolved.push({ gameId, interestLevel: value.interestLevel });
    } else {
      issues.push({
        row,
        field: 'game',
        message: `Гру «${value.gameTitle}» не знайдено в каталозі`,
      });
    }
  }
  const counts = await loadPreferences(request.userId, resolved, request.dryRun);
  return report(base, resolved.length, counts, issues);
}

function report(
  base: Pick<ImportReport, 'entity' | 'dryRun' | 'total'>,
  valid: number,
  counts: { created: number; updated: number },
  issues: ImportIssue[],
): ImportReport {
  return {
    ...base,
    valid,
    ...counts,
    skipped: base.total - valid,
    issues: [...issues].sort((a, b) => a.row - b.row),
  };
}
