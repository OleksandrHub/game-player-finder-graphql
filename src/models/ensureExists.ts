import type { Model, Types } from 'mongoose';
import { RuleViolation } from './errors.js';

export async function ensureExists(
  target: Model<any>,
  id: Types.ObjectId,
  label: string,
): Promise<void> {
  const found = await target.exists({ _id: id });
  if (!found) {
    throw new RuleViolation(`${label} з ідентифікатором ${id.toString()} не існує`);
  }
}
