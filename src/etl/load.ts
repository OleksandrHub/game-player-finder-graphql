import type { Types } from 'mongoose';
import { GameModel, GenreModel, PreferenceModel } from '../models/index.js';
import type { GameRow } from './transform.js';

export interface LoadCounts {
  created: number;
  updated: number;
}

const GENRE_COLLATION = { locale: 'uk', strength: 2 } as const;

function genreKey(name: string): string {
  return name.toLocaleLowerCase('uk');
}

async function resolveGenres(allNames: string[]): Promise<Map<string, Types.ObjectId>> {
  const firstByKey = new Map<string, string>();
  for (const name of allNames) {
    if (!firstByKey.has(genreKey(name))) {
      firstByKey.set(genreKey(name), name);
    }
  }
  const names = [...firstByKey.values()];
  const ids = new Map<string, Types.ObjectId>();
  if (names.length === 0) {
    return ids;
  }
  const existing = await GenreModel.find({ name: { $in: names } }).collation(GENRE_COLLATION);
  for (const genre of existing) {
    ids.set(genreKey(genre.name), genre._id);
  }
  const missing = names.filter((name) => !ids.has(genreKey(name)));
  if (missing.length > 0) {
    const created = await GenreModel.insertMany(missing.map((name) => ({ name })));
    for (const genre of created) {
      ids.set(genreKey(genre.name), genre._id);
    }
  }
  return ids;
}

export async function loadGames(rows: GameRow[], dryRun: boolean): Promise<LoadCounts> {
  if (rows.length === 0) {
    return { created: 0, updated: 0 };
  }
  const titles = rows.map((row) => row.title);
  if (dryRun) {
    const existing = await GameModel.countDocuments({ title: { $in: titles } });
    return { created: rows.length - existing, updated: existing };
  }
  const genreIds = await resolveGenres(rows.flatMap((row) => row.genres));
  const result = await GameModel.bulkWrite(
    rows.map((row) => ({
      updateOne: {
        filter: { title: row.title },
        update: {
          $set: {
            type: row.type,
            genres: row.genres.map((name) => genreIds.get(genreKey(name))!),
            minPlayers: row.minPlayers,
            maxPlayers: row.maxPlayers,
            ...(row.platform !== undefined ? { platform: row.platform } : {}),
            ...(row.complexity !== undefined ? { complexity: row.complexity } : {}),
          },
          $unset: {
            ...(row.platform === undefined ? { platform: '' } : {}),
            ...(row.complexity === undefined ? { complexity: '' } : {}),
          },
        },
        upsert: true,
      },
    })),
  );
  return { created: result.upsertedCount, updated: result.matchedCount };
}

export async function loadPreferences(
  userId: Types.ObjectId,
  items: { gameId: Types.ObjectId; interestLevel: number }[],
  dryRun: boolean,
): Promise<LoadCounts> {
  if (items.length === 0) {
    return { created: 0, updated: 0 };
  }
  if (dryRun) {
    const existing = await PreferenceModel.countDocuments({
      user: userId,
      game: { $in: items.map((item) => item.gameId) },
    });
    return { created: items.length - existing, updated: existing };
  }
  const result = await PreferenceModel.bulkWrite(
    items.map((item) => ({
      updateOne: {
        filter: { user: userId, game: item.gameId },
        update: { $set: { interestLevel: item.interestLevel } },
        upsert: true,
      },
    })),
  );
  return { created: result.upsertedCount, updated: result.matchedCount };
}
