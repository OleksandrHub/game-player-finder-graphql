import { Schema, model, type InferSchemaType } from 'mongoose';

const CACHE_TTL_SECONDS = 30 * 24 * 60 * 60;

const citySchema = new Schema(
  {
    name: { type: String, required: true },
    country: { type: String },
    countryCode: { type: String },
  },
  { _id: false },
);

const citySearchSchema = new Schema({
  key: { type: String, required: true, unique: true },
  results: { type: [citySchema], default: [] },
  createdAt: { type: Date, default: Date.now, expires: CACHE_TTL_SECONDS },
});

export type CitySearchDoc = InferSchemaType<typeof citySearchSchema>;
export const CitySearchModel = model('CitySearch', citySearchSchema);
