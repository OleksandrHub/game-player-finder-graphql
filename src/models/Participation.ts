import { Schema, model, type InferSchemaType, type Types } from 'mongoose';
import { GameSessionModel } from './GameSession.js';
import { UserModel } from './User.js';
import { ensureExists } from './ensureExists.js';
import { RuleViolation } from './errors.js';

const participationSchema = new Schema({
  session: { type: Schema.Types.ObjectId, ref: 'GameSession', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  joinedAt: { type: Date, default: Date.now },
});

participationSchema.index({ session: 1, user: 1 }, { unique: true });
participationSchema.index({ user: 1 });

participationSchema.pre('save', async function () {
  if (!this.isNew) {
    return;
  }
  await ensureExists(UserModel, this.user, 'Користувач');
  const session = await GameSessionModel.findById(this.session).select('maxPlayers');
  if (!session) {
    throw new RuleViolation(`Сесія з ідентифікатором ${this.session.toString()} не існує`);
  }
  const taken = await ParticipationModel.countDocuments({ session: this.session });
  if (taken >= session.maxPlayers) {
    throw new RuleViolation('Сесія заповнена');
  }
});

export type ParticipationDoc = InferSchemaType<typeof participationSchema> & {
  _id: Types.ObjectId;
};
export const ParticipationModel = model('Participation', participationSchema);
