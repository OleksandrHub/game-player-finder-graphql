import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  schema: 'src/schema.graphql',
  generates: {
    'src/generated/graphql.ts': {
      plugins: ['typescript', 'typescript-resolvers'],
      config: {
        useTypeImports: true,
        contextType: '../context.js#Context',
        scalars: { DateTime: 'Date' },
        mappers: {
          User: '../models/User.js#UserDoc',
          Genre: '../models/Genre.js#GenreDoc',
          Game: '../models/Game.js#GameDoc',
          Preference: '../models/Preference.js#PreferenceDoc',
          GameSession: '../models/GameSession.js#GameSessionDoc',
          Review: '../models/Review.js#ReviewDoc',
        },
      },
    },
  },
};

export default config;
