import type { Types } from 'mongoose';
import { GameModel, GenreModel, PreferenceModel } from '../models/index.js';
import type { GameRow } from './transform.js';

export interface LoadCounts {
  created: number;
  updated: number;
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
  const names = [...new Set(rows.flatMap((row) => row.genres))];
  if (names.length > 0) {
    await GenreModel.bulkWrite(
      names.map((name) => ({
        updateOne: { filter: { name }, update: { $setOnInsert: { name } }, upsert: true },
      })),
    );
  }
  const genreIds = new Map(
    (await GenreModel.find({ name: { $in: names } })).map((genre) => [genre.name, genre._id]),
  );
  const result = await GameModel.bulkWrite(
    rows.map((row) => ({
      updateOne: {
        filter: { title: row.title },
        update: {
          $set: {
            type: row.type,
            genres: row.genres.map((name) => genreIds.get(name)!),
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
