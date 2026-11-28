import { graphql } from '@/gql';

export const GamesDocument = graphql(`
  query Games($filter: GameFilter, $first: Int, $after: String) {
    games(filter: $filter, first: $first, after: $after) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        cursor
        node {
          id
          title
          type
          coverUrl
          minPlayers
          maxPlayers
          platform
          complexity
          averageRating
          genres {
            id
            name
          }
        }
      }
    }
  }
`);

export const GenresDocument = graphql(`
  query Genres {
    genres {
      id
      name
    }
  }
`);

export const MyPreferencesDocument = graphql(`
  query MyPreferences {
    me {
      id
      preferences {
        id
        interestLevel
        game {
          id
        }
      }
    }
  }
`);

export const SetPreferenceDocument = graphql(`
  mutation SetPreference($gameId: ID!, $interestLevel: Int!) {
    setPreference(gameId: $gameId, interestLevel: $interestLevel) {
      id
      interestLevel
      game {
        id
      }
    }
  }
`);

export const RemovePreferenceDocument = graphql(`
  mutation RemovePreference($gameId: ID!) {
    removePreference(gameId: $gameId)
  }
`);

export const GameDocument = graphql(`
  query Game($id: ID!) {
    game(id: $id) {
      id
      title
      type
      coverUrl
      minPlayers
      maxPlayers
      platform
      complexity
      averageRating
      genres {
        id
        name
      }
      reviews {
        ...ReviewItem
      }
    }
    sessions(filter: { gameIds: [$id], upcomingOnly: false }, first: 50) {
      totalCount
      edges {
        node {
          ...SessionCard
        }
      }
    }
  }
`);
