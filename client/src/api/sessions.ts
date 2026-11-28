import { graphql } from '@/gql';

export const SessionCardFragment = graphql(`
  fragment SessionCard on GameSession {
    id
    title
    format
    city
    startsAt
    maxPlayers
    participantsCount
    spotsLeft
    joined
    game {
      id
      title
      type
      coverUrl
    }
    organizer {
      id
      nickname
    }
    participants {
      id
      nickname
    }
  }
`);

export const SessionsDocument = graphql(`
  query Sessions($filter: SessionFilter, $first: Int, $after: String) {
    sessions(filter: $filter, first: $first, after: $after) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        cursor
        node {
          ...SessionCard
        }
      }
    }
  }
`);

export const SessionDocument = graphql(`
  query Session($id: ID!) {
    session(id: $id) {
      ...SessionCard
      participants {
        id
        nickname
        city
      }
      game {
        minPlayers
        maxPlayers
        platform
        reviews {
          ...ReviewItem
        }
        genres {
          id
          name
        }
      }
    }
  }
`);

export const GameOptionsDocument = graphql(`
  query GameOptions {
    games(first: 100) {
      edges {
        node {
          id
          title
          type
          coverUrl
          minPlayers
          maxPlayers
        }
      }
    }
  }
`);

export const CreateSessionDocument = graphql(`
  mutation CreateSession($input: CreateSessionInput!) {
    createSession(input: $input) {
      ...SessionCard
    }
  }
`);

export const JoinSessionDocument = graphql(`
  mutation JoinSession($id: ID!) {
    joinSession(id: $id) {
      ...SessionCard
      participants {
        id
        nickname
        city
      }
    }
  }
`);

export const LeaveSessionDocument = graphql(`
  mutation LeaveSession($id: ID!) {
    leaveSession(id: $id) {
      ...SessionCard
      participants {
        id
        nickname
        city
      }
    }
  }
`);

export const CancelSessionDocument = graphql(`
  mutation CancelSession($id: ID!) {
    cancelSession(id: $id)
  }
`);

export const MySessionsDocument = graphql(`
  query MySessions {
    me {
      id
      joinedSessions {
        ...SessionCard
      }
      reviews {
        id
        rating
        text
        session {
          id
        }
        game {
          id
        }
      }
    }
  }
`);
