import { graphql } from '@/gql';

export const HealthDocument = graphql(`
  query Health {
    health
  }
`);
