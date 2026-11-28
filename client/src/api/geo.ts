import { graphql } from '@/gql';

export const CitySuggestionsDocument = graphql(`
  query CitySuggestions($query: String!, $language: String) {
    citySuggestions(query: $query, language: $language) {
      name
      country
      countryCode
    }
  }
`);

export const LanguagesDocument = graphql(`
  query Languages($locale: String) {
    languages(locale: $locale) {
      code
      name
    }
  }
`);

export const SessionCitiesDocument = graphql(`
  query SessionCities {
    sessionCities
  }
`);
