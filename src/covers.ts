import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { GameModel } from './models/index.js';

export const COVERS_DIR = path.resolve(process.env.COVERS_DIR ?? 'covers');

export const COVER_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
};

export function coverSlug(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

export function coverUrl(file: string | null | undefined): string | null {
  return file ? `/covers/${encodeURIComponent(file)}` : null;
}

export async function syncCovers(dir = COVERS_DIR): Promise<number> {
  let files: string[];
  try {
    files = await readdir(dir);
  } catch {
    return 0;
  }
  const bySlug = new Map<string, string>();
  for (const file of files.sort()) {
    const extension = path.extname(file).toLowerCase();
    if (COVER_TYPES[extension]) {
      bySlug.set(coverSlug(path.basename(file, extension)), file);
    }
  }
  const games = await GameModel.find({}, { title: 1, cover: 1 });
  const operations = games.flatMap((game) => {
    const file = bySlug.get(coverSlug(game.title)) ?? null;
    if ((game.cover ?? null) === file) {
      return [];
    }
    return [
      {
        updateOne: {
          filter: { _id: game._id },
          update: file ? { $set: { cover: file } } : { $unset: { cover: 1 } },
        },
      },
    ];
  });
  if (operations.length > 0) {
    await GameModel.bulkWrite(operations);
  }
  return games.filter((game) => bySlug.has(coverSlug(game.title))).length;
}
