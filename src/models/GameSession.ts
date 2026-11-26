import { Schema, model, type InferSchemaType, type Types } from 'mongoose';
import { ensureExists } from './ensureExists.js';
import { GameModel } from './Game.js';
import { UserModel } from './User.js';

export const SESSION_FORMATS = ['ONLINE', 'OFFLINE'] as const;

const gameSessionSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    game: { type: Schema.Types.ObjectId, ref: 'Game', required: true, index: true },
    organizer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    format: { type: String, enum: SESSION_FORMATS, required: true },
    city: {
      type: String,
      trim: true,
      maxlength: 60,
      required: [
        function (this: { format?: string }) {
          return this.format === 'OFFLINE';
        },
        'Для офлайн-сесії потрібно вказати місто',
      ],
    },
    startsAt: { type: Date, required: true },
    maxPlayers: {
      type: Number,
      required: true,
      min: 2,
      validate: { validator: Number.isInteger, message: 'maxPlayers має бути цілим числом' },
    },
  },
  { timestamps: true },
);

gameSessionSchema.index({ startsAt: 1 });

gameSessionSchema.pre('save', async function () {
  if (this.isModified('game')) {
    await ensureExists(GameModel, this.game, 'Гра');
  }
  if (this.isModified('organizer')) {
    await ensureExists(UserModel, this.organizer, 'Організатор');
  }
});

gameSessionSchema.post('deleteOne', { document: true, query: false }, async function (doc) {
  await doc.$model('Participation').deleteMany({ session: doc._id });
});

export type GameSessionDoc = InferSchemaType<typeof gameSessionSchema> & { _id: Types.ObjectId };
export const GameSessionModel = model('GameSession', gameSessionSchema);
