import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer: MongoMemoryServer | undefined;

export async function startTestDb(): Promise<void> {
  const externalUri = process.env.TEST_MONGODB_URI;
  if (externalUri) {
    await mongoose.connect(externalUri);
  } else {
    memoryServer = await MongoMemoryServer.create();
    await mongoose.connect(memoryServer.getUri('test'));
  }
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
}

export async function clearTestDb(): Promise<void> {
  await Promise.all(Object.values(mongoose.models).map((m) => m.deleteMany({})));
}

export async function stopTestDb(): Promise<void> {
  if (process.env.TEST_MONGODB_URI) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
  await memoryServer?.stop();
}
