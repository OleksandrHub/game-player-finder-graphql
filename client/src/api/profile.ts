import { graphql } from '@/gql';

export const ProfileDocument = graphql(`
  query Profile {
    me {
      id
      nickname
      email
      city
      languages
      createdAt
      preferences {
        id
        interestLevel
        game {
          id
          title
          type
          coverUrl
        }
      }
    }
  }
`);

export const UpdateProfileDocument = graphql(`
  mutation UpdateProfile($input: UpdateProfileInput!) {
    updateProfile(input: $input) {
      id
      nickname
      email
      city
      languages
    }
  }
`);
