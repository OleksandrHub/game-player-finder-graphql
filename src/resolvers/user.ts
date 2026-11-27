import { checkId } from '../errors.js';
import type { Resolvers } from '../generated/graphql.js';
import {
  GameSessionModel,
  ParticipationModel,
  PreferenceModel,
  ReviewModel,
  UserModel,
} from '../models/index.js';

export const userResolvers: Resolvers = {
  Query: {
    user: async (_parent, { id }) => UserModel.findById(checkId(id, 'id')),
  },
  User: {
    id: (user) => user._id.toString(),
    email: (user, _args, context) =>
      context.user && context.user._id.equals(user._id) ? user.email : null,
    preferences: async (user) => PreferenceModel.find({ user: user._id }),
    organizedSessions: async (user) =>
      GameSessionModel.find({ organizer: user._id }).sort({ startsAt: 1 }),
    joinedSessions: async (user) => {
      const participations = await ParticipationModel.find({ user: user._id });
      return GameSessionModel.find({
        _id: { $in: participations.map((item) => item.session) },
      }).sort({
        startsAt: 1,
      });
    },
    reviews: async (user) => ReviewModel.find({ author: user._id }).sort({ createdAt: -1 }),
  },
};
