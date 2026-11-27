import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { parseArgs } from 'node:util';
import mongoose from 'mongoose';
import { UserModel } from '../models/index.js';
import { runImport, type ImportEntity } from './importService.js';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    user: { type: 'string' },
    'dry-run': { type: 'boolean', default: false },
  },
});
const [entityName, file] = positionals;
const entities: Record<string, ImportEntity> = { games: 'GAMES', preferences: 'PREFERENCES' };
const entity = entities[entityName ?? ''];

if (!entity || !file) {
  console.error(
    'Використання: pnpm import:data <games|preferences> <файл.csv|файл.json> [--user <нік>] [--dry-run]',
  );
  process.exit(1);
}

const extension = extname(file).toLowerCase();
if (extension !== '.csv' && extension !== '.json') {
  console.error('Підтримуються лише файли .csv та .json');
  process.exit(1);
}

const mongoUri = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/game_player_finder';
await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
try {
  const user = values.user ? await UserModel.findOne({ nickname: values.user }) : null;
  if (entity === 'PREFERENCES' && !user) {
    throw new Error('Для імпорту уподобань вкажіть існуючого користувача: --user <нік>');
  }
  const report = await runImport({
    entity,
    format: extension === '.csv' ? 'CSV' : 'JSON',
    content: await readFile(file, 'utf8'),
    dryRun: values['dry-run'],
    ...(user ? { userId: user._id } : {}),
  });
  console.dir(report, { depth: null });
} finally {
  await mongoose.disconnect();
}
