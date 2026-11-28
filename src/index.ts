import mongoose from 'mongoose';
import { createContext } from './context.js';
import { syncCovers } from './covers.js';
import { createHttpServer } from './http.js';
import { createServer } from './server.js';

const port = Number(process.env.PORT ?? 4000);
const mongoUri = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/game_player_finder';

await mongoose.connect(mongoUri);
console.log('MongoDB підключено');
console.log(`Обкладинок знайдено: ${await syncCovers()}`);

const apollo = createServer();
await apollo.start();
createHttpServer(apollo, createContext).listen(port, () => {
  console.log(`GraphQL API: http://localhost:${port}/`);
});
