import type { UserDoc } from './models/index.js';

export interface Context {
  user: UserDoc | null;
}
