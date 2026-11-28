import { graphql } from '@/gql';

export const PlayerDocument = graphql(`
  query Player($id: ID!) {
    user(id: $id) {
      id
      nickname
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
      organizedSessions {
        ...SessionCard
      }
    }
  }
`);

export const SimilarPlayersDocument = graphql(`
  query SimilarPlayers($limit: Int) {
    similarPlayers(limit: $limit) {
      score
      user {
        id
      }
      sharedGames {
        id
        title
        type
        coverUrl
      }
    }
  }
`);
