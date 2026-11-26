import type { Resolvers } from '../generated/graphql.js';
import { authResolvers } from './auth.js';
import { userResolvers } from './user.js';

const base: Resolvers = {
  Query: { health: () => 'ok' },
};

export const resolvers: Resolvers = [base, authResolvers, userResolvers].reduce<Resolvers>(
  (merged, part) => ({
    ...merged,
    ...part,
    Query: { ...merged.Query, ...part.Query },
    Mutation: { ...merged.Mutation, ...part.Mutation },
  }),
  {},
);
