import { graphql } from '@/gql';

export const ReviewItemFragment = graphql(`
  fragment ReviewItem on Review {
    id
    rating
    text
    createdAt
    author {
      id
      nickname
    }
    session {
      id
      title
    }
  }
`);

export const AddReviewDocument = graphql(`
  mutation AddReview($input: AddReviewInput!) {
    addReview(input: $input) {
      ...ReviewItem
    }
  }
`);
