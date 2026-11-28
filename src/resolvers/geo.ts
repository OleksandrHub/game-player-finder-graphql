import { cityService } from '../geo/cities.js';
import { listLanguages } from '../geo/languages.js';
import type { Resolvers } from '../generated/graphql.js';
import { GameSessionModel } from '../models/index.js';

export const geoResolvers: Resolvers = {
  Query: {
    citySuggestions: (_parent, { query, language }) => cityService.suggest(query, language),
    languages: (_parent, { locale }) => listLanguages(locale),
    sessionCities: async () => {
      const cities: string[] = await GameSessionModel.distinct('city', {
        city: { $exists: true, $nin: [null, ''] },
      });
      return cities.sort((left, right) => left.localeCompare(right, 'uk'));
    },
  },
};
