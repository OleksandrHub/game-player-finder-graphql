import type { Model, Types } from 'mongoose';

export async function ensureExists(
  target: Model<any>,
  id: Types.ObjectId,
  label: string,
): Promise<void> {
  const found = await target.exists({ _id: id });
  if (!found) {
    throw new Error(`${label} з ідентифікатором ${id.toString()} не існує`);
  }
}
