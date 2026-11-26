import type { Resolvers } from '../generated/graphql.js';

export const userResolvers: Resolvers = {
  User: {
    id: (user) => user._id.toString(),
    email: (user, _args, context) =>
      context.user && context.user._id.equals(user._id) ? user.email : null,
  },
};
