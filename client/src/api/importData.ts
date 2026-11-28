import { graphql } from '@/gql';

export const ImportDataDocument = graphql(`
  mutation ImportData($input: ImportInput!) {
    importData(input: $input) {
      entity
      dryRun
      total
      valid
      created
      updated
      skipped
      issues {
        row
        field
        message
      }
    }
  }
`);
