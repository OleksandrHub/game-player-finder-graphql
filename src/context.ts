import { verifyAccessToken } from './auth/tokens.js';
import { UserModel, type UserDoc } from './models/index.js';

export interface Context {
  user: UserDoc | null;
}

export async function createContext(authorization: string | undefined): Promise<Context> {
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7).trim() : undefined;
  if (!token) {
    return { user: null };
  }
  const userId = await verifyAccessToken(token);
  if (!userId || !/^[0-9a-fA-F]{24}$/.test(userId)) {
    return { user: null };
  }
  return { user: await UserModel.findById(userId) };
}
