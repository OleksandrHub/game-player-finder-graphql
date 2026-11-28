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

export const GuestHomeDocument = graphql(`
  query GuestHome {
    popularGames(limit: 4) {
      fans
      averageInterest
      game {
        id
        title
        type
        coverUrl
        genres {
          id
          name
        }
      }
    }
    sessions(first: 3) {
      totalCount
      edges {
        node {
          ...SessionCard
        }
      }
    }
  }
`);
