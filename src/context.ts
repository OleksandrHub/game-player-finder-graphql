import { verifyAccessToken } from './auth/tokens.js';
import { createLoaders, type Loaders } from './loaders.js';
import { UserModel, type UserDoc } from './models/index.js';

export interface Context {
  user: UserDoc | null;
  loaders: Loaders;
}

export async function createContext(authorization: string | undefined): Promise<Context> {
  const context: Context = { user: null, loaders: createLoaders(() => context.user?._id) };
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7).trim() : undefined;
  if (!token) {
    return context;
  }
  const userId = await verifyAccessToken(token);
  if (userId && /^[0-9a-fA-F]{24}$/.test(userId)) {
    context.user = await UserModel.findById(userId);
  }
  return context;
}
