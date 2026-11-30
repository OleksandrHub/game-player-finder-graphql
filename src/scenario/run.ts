import mongoose from 'mongoose';
import { ParticipationModel, PreferenceModel, UserModel } from '../models/index.js';
import { createServer } from '../server.js';
import { CONTROL_USER, formatControlExample, runControlExample } from './controlExample.js';

const mongoUri = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/game_player_finder';
await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
const server = createServer();
await server.start();
try {
  const previous = await UserModel.findOne({ nickname: CONTROL_USER.nickname });
  if (previous) {
    await PreferenceModel.deleteMany({ user: previous._id });
    await ParticipationModel.deleteMany({ user: previous._id });
    await UserModel.deleteOne({ _id: previous._id });
  }
  const result = await runControlExample(server);
  console.log(formatControlExample(result).join('\n'));
} finally {
  await server.stop();
  await mongoose.disconnect();
}
