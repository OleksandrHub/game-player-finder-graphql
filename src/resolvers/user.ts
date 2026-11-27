import { checkId } from '../errors.js';
import type { Resolvers } from '../generated/graphql.js';
import { UserModel } from '../models/index.js';

export const userResolvers: Resolvers = {
  Query: {
    user: async (_parent, { id }) => UserModel.findById(checkId(id, 'id')),
  },
  User: {
    id: (user) => user._id.toString(),
    email: (user, _args, context) =>
      context.user && context.user._id.equals(user._id) ? user.email : null,
    preferences: (user, _args, context) =>
      context.loaders.preferencesByUser.load(user._id.toString()),
    organizedSessions: (user, _args, context) =>
      context.loaders.organizedSessionsByUser.load(user._id.toString()),
    joinedSessions: (user, _args, context) =>
      context.loaders.joinedSessionsByUser.load(user._id.toString()),
    reviews: (user, _args, context) => context.loaders.reviewsByAuthor.load(user._id.toString()),
  },
};
