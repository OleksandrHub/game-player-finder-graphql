import { GraphQLScalarType } from 'graphql';
import type { Resolvers } from '../generated/graphql.js';
import { analyticsResolvers } from './analytics.js';
import { authResolvers } from './auth.js';
import { catalogResolvers } from './catalog.js';
import { geoResolvers } from './geo.js';
import { importResolvers } from './importData.js';
import { matchingResolvers } from './matching.js';
import { preferenceResolvers } from './preferences.js';
import { reviewResolvers } from './reviews.js';
import { scalarResolvers } from './scalars.js';
import { sessionResolvers } from './sessions.js';
import { userResolvers } from './user.js';

const base: Resolvers = {
  Query: { health: () => 'ok' },
};

export function mergeResolvers(parts: Resolvers[]): Resolvers {
  const merged: Record<string, object> = {};
  for (const part of parts) {
    for (const [type, fields] of Object.entries(part)) {
      merged[type] = fields instanceof GraphQLScalarType ? fields : { ...merged[type], ...fields };
    }
  }
  return merged as Resolvers;
}

export const resolvers: Resolvers = mergeResolvers([
  base,
  scalarResolvers,
  authResolvers,
  userResolvers,
  catalogResolvers,
  preferenceResolvers,
  sessionResolvers,
  reviewResolvers,
  matchingResolvers,
  importResolvers,
  analyticsResolvers,
  geoResolvers,
]);
