import { Schema, model, type InferSchemaType, type Types } from 'mongoose';

const genreSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, minlength: 2, maxlength: 40 },
  },
  { timestamps: true },
);

export type GenreDoc = InferSchemaType<typeof genreSchema> & { _id: Types.ObjectId };
export const GenreModel = model('Genre', genreSchema);
