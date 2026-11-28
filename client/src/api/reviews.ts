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

export const UpdateReviewDocument = graphql(`
  mutation UpdateReview($id: ID!, $input: UpdateReviewInput!) {
    updateReview(id: $id, input: $input) {
      ...ReviewItem
    }
  }
`);

export const DeleteReviewDocument = graphql(`
  mutation DeleteReview($id: ID!) {
    deleteReview(id: $id)
  }
`);
