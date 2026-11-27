import { badInput, requireUser, translateMongoError } from '../errors.js';
import { ImportFormatError } from '../etl/errors.js';
import type { ImportFormat } from '../etl/extract.js';
import { runImport, type ImportEntity } from '../etl/importService.js';
import type { Resolvers } from '../generated/graphql.js';

export const importResolvers: Resolvers = {
  Mutation: {
    importData: async (_parent, { input }, context) => {
      const user = requireUser(context);
      try {
        const entity = String(input.entity) as ImportEntity;
        const report = await runImport({
          entity,
          format: String(input.format) as ImportFormat,
          content: input.content,
          dryRun: input.dryRun ?? false,
          userId: user._id,
        });
        return { ...report, entity: input.entity };
      } catch (error) {
        if (error instanceof ImportFormatError) {
          throw badInput(error.message, 'content');
        }
        throw translateMongoError(error);
      }
    },
  },
};
