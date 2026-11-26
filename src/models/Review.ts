import { Schema, model, type InferSchemaType, type Types } from 'mongoose';
import { ensureExists } from './ensureExists.js';
import { GameModel } from './Game.js';
import { GameSessionModel } from './GameSession.js';
import { UserModel } from './User.js';

const reviewSchema = new Schema(
  {
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    game: { type: Schema.Types.ObjectId, ref: 'Game', required: true },
    session: { type: Schema.Types.ObjectId, ref: 'GameSession' },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: { validator: Number.isInteger, message: 'rating має бути цілим числом від 1 до 5' },
    },
    text: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true },
);

reviewSchema.index({ game: 1 });
reviewSchema.index({ author: 1 });

reviewSchema.pre('save', async function () {
  if (this.isModified('author')) {
    await ensureExists(UserModel, this.author, 'Автор');
  }
  if (this.isModified('game')) {
    await ensureExists(GameModel, this.game, 'Гра');
  }
  if (this.session && this.isModified('session')) {
    await ensureExists(GameSessionModel, this.session, 'Сесія');
  }
});

export type ReviewDoc = InferSchemaType<typeof reviewSchema> & { _id: Types.ObjectId };
export const ReviewModel = model('Review', reviewSchema);
