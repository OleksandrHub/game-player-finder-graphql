import { graphql } from '@/gql';

export const HomeDocument = graphql(`
  query Home {
    similarPlayers(limit: 12) {
      score
      user {
        id
        nickname
        city
      }
      sharedGames {
        id
        title
      }
    }
    recommendedSessions(limit: 5) {
      score
      session {
        ...SessionCard
      }
    }
  }
`);
