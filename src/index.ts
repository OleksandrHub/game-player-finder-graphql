import { startStandaloneServer } from '@apollo/server/standalone';
import mongoose from 'mongoose';
import { createContext } from './context.js';
import { createServer } from './server.js';

const port = Number(process.env.PORT ?? 4000);
const mongoUri = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/game_player_finder';

await mongoose.connect(mongoUri);
console.log('MongoDB підключено');

const { url } = await startStandaloneServer(createServer(), {
  listen: { port },
  context: ({ req }) => createContext(req.headers.authorization),
});
console.log(`GraphQL API: ${url}`);
