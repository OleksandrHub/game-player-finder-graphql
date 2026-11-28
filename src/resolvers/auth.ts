import * as authService from '../auth/authService.js';
import type { Context } from '../context.js';
import { badInput, requireUser, translateMongoError } from '../errors.js';
import { invalidLanguages } from '../geo/languages.js';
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

function checkLanguages(languages: readonly string[] | null | undefined): void {
  const invalid = invalidLanguages(languages ?? []);
  if (invalid.length > 0) {
    throw badInput(`Невідомі коди мов: ${invalid.join(', ')}`, 'languages');
  }
}

export const authResolvers: Resolvers = {
  Query: {
    me: (_parent, _args, context) => context.user,
  },
  Mutation: {
    register: (_parent, { input }, context) => {
      checkLanguages(input.languages);
      return authenticate(
        authService.register({
          nickname: input.nickname,
          email: input.email,
          password: input.password,
          city: input.city ?? undefined,
          languages: input.languages ?? undefined,
        }),
        context,
      );
    },
    login: (_parent, { email, password }, context) =>
      authenticate(authService.login(email, password), context),
    refreshToken: (_parent, { refreshToken }, context) =>
      authenticate(authService.refresh(refreshToken), context),
    logout: (_parent, { refreshToken }) => authService.logout(refreshToken),
    logoutAll: (_parent, _args, context) => authService.logoutAll(requireUser(context)._id),
    updateProfile: async (_parent, { input }, context) => {
      const user = requireUser(context);
      checkLanguages(input.languages);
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
