import mongoose from 'mongoose';
import { syncCovers } from '../covers.js';
import { SEED_PASSWORD, seedDatabase } from './seedData.js';

const mongoUri = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/game_player_finder';

await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
const summary = await seedDatabase();
console.log('Базу заповнено тестовими даними:', summary);
console.log(`Обкладинок знайдено: ${await syncCovers()}`);
console.log(`Вхід: <нік>@example.com, пароль «${SEED_PASSWORD}»`);
await mongoose.disconnect();
