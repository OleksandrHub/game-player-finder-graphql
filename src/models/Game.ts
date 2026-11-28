import { Schema, model, type InferSchemaType, type Types } from 'mongoose';

export const GAME_TYPES = ['BOARD', 'VIDEO'] as const;

const gameSchema = new Schema(
  {
    title: { type: String, required: true, unique: true, trim: true, maxlength: 100 },
    type: { type: String, enum: GAME_TYPES, required: true },
    genres: { type: [{ type: Schema.Types.ObjectId, ref: 'Genre' }], default: [] },
    minPlayers: { type: Number, required: true, min: 1 },
    maxPlayers: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: function (this: { minPlayers: number }, value: number) {
          return value >= this.minPlayers;
        },
        message: 'maxPlayers не може бути меншим за minPlayers',
      },
    },
    platform: { type: String, trim: true, maxlength: 40 },
    complexity: { type: Number, min: 1, max: 5 },
    cover: { type: String, trim: true, maxlength: 200 },
  },
  { timestamps: true },
);

gameSchema.index({ type: 1 });
gameSchema.index({ genres: 1 });

export type GameDoc = InferSchemaType<typeof gameSchema> & { _id: Types.ObjectId };
export const GameModel = model('Game', gameSchema);
