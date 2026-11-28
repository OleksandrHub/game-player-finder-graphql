import { graphql } from '@/gql';

export const AnalyticsDocument = graphql(`
  query Analytics {
    popularGames(limit: 8) {
      fans
      averageInterest
      game {
        id
        title
        type
      }
    }
    genrePopularity {
      gamesCount
      preferencesCount
      averageInterest
      genre {
        id
        name
      }
    }
    sessionsByWeekday {
      weekday
      sessionsCount
      averageParticipants
    }
    topRatedGames(minReviews: 1, limit: 8) {
      averageRating
      reviewsCount
      game {
        id
        title
        type
      }
    }
  }
`);
