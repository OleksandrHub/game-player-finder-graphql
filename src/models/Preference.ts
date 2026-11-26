import { Schema, model, type InferSchemaType, type Types } from 'mongoose';
import { ensureExists } from './ensureExists.js';
import { GameModel } from './Game.js';
import { UserModel } from './User.js';

const preferenceSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    game: { type: Schema.Types.ObjectId, ref: 'Game', required: true },
    interestLevel: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: 'interestLevel має бути цілим числом від 1 до 5',
      },
    },
  },
  { timestamps: true },
);

preferenceSchema.index({ user: 1, game: 1 }, { unique: true });
preferenceSchema.index({ game: 1 });

preferenceSchema.pre('save', async function () {
  if (this.isModified('user')) {
    await ensureExists(UserModel, this.user, 'Користувач');
  }
  if (this.isModified('game')) {
    await ensureExists(GameModel, this.game, 'Гра');
  }
});

export type PreferenceDoc = InferSchemaType<typeof preferenceSchema> & { _id: Types.ObjectId };
export const PreferenceModel = model('Preference', preferenceSchema);
