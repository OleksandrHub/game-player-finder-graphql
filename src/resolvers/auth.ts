import * as authService from '../auth/authService.js';
import type { Context } from '../context.js';
import { requireUser, translateMongoError } from '../errors.js';
import type { Resolvers } from '../generated/graphql.js';
import { UserModel } from '../models/index.js';

async function authenticate(
  result: Promise<authService.AuthResult>,
  context: Context,
): Promise<authService.AuthResult> {
  const authResult = await result;
  context.user = authResult.user;
  return authResult;
}

export const authResolvers: Resolvers = {
  Query: {
    me: (_parent, _args, context) => context.user,
  },
  Mutation: {
    register: (_parent, { input }, context) =>
      authenticate(
        authService.register({
          nickname: input.nickname,
          email: input.email,
          password: input.password,
          city: input.city ?? undefined,
          languages: input.languages ?? undefined,
        }),
        context,
      ),
    login: (_parent, { email, password }, context) =>
      authenticate(authService.login(email, password), context),
    refreshToken: (_parent, { refreshToken }, context) =>
      authenticate(authService.refresh(refreshToken), context),
    logout: (_parent, { refreshToken }) => authService.logout(refreshToken),
    logoutAll: (_parent, _args, context) => authService.logoutAll(requireUser(context)._id),
    updateProfile: async (_parent, { input }, context) => {
      const user = requireUser(context);
      const changes = {
        ...(input.nickname != null && { nickname: input.nickname }),
        ...(input.city != null && { city: input.city }),
        ...(input.languages != null && { languages: input.languages }),
      };
      try {
        const updated = await UserModel.findByIdAndUpdate(
          user._id,
          { $set: changes },
          { returnDocument: 'after', runValidators: true },
        );
        return updated!;
      } catch (error) {
        throw translateMongoError(error);
      }
    },
  },
};
